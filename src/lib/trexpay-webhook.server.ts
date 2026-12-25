import { readRecord, readText } from "./payment-response";
import { findTrexpayOrderCharge, getTrexpayCredentials, verifyTrexpaySignature, TREXPAY_ID } from "./trexpay.server";
import { paymentAmountMatches } from "./payment-validation";
import { sameToken } from "./kirvus.server";

type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
type Effects = {
  secret: string;
  lookup: (id: string) => Promise<{ paid: boolean; status: string; amount: number }>;
  observe: (orderId: string, outcome: string) => Promise<void>;
  confirm: (orderId: string) => Promise<void>;
};
export async function handleTrexpayWebhook(request: Request, client: AdminClient, effects?: Effects) {
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 32_768) return new Response("aviso muito grande", { status: 413 });
    body = readRecord(JSON.parse(raw));
  } catch { return new Response("aviso inválido", { status: 400 }); }
  const id = readText(readRecord(body["data"])["idTransaction"]).trim();
  if (!TREXPAY_ID.test(id)) return new Response("aviso inválido", { status: 400 });
  const { data: order, error } = await client.from("pix_orders")
    .select("id,amount,provider_webhook_token").eq("provider", "trexpay").eq("charge_id", id).maybeSingle();
  if (error) return new Response("indisponível", { status: 503 });
  if (!order) return new Response("ok");
  try {
    let verified = effects;
    if (!verified) {
      const creds = await getTrexpayCredentials(client);
      if (!creds) return new Response("indisponível", { status: 503 });
      const { observePayment } = await import("./payment-observation.server");
      const { confirmOrderPaid } = await import("./pix-confirm.server");
      verified = {
        secret: creds.secret,
        lookup: charge => findTrexpayOrderCharge(client, creds, charge),
        observe: (orderId, outcome) => observePayment(client, orderId, "trexpay", "webhook_lookup", outcome),
        confirm: async orderId => { await confirmOrderPaid(client, orderId); },
      };
    }
    // Quem chama precisa trazer o código secreto deste pedido ou a assinatura da TrexPay.
    const token = new URL(request.url).searchParams.get("t");
    const authorized = (Boolean(order.provider_webhook_token) && sameToken(order.provider_webhook_token ?? "", token))
      || await verifyTrexpaySignature(verified.secret, body);
    if (!authorized) return new Response("aviso não autorizado", { status: 401 });
    // O status do aviso nunca vale como pagamento: só a consulta feita pela loja na TrexPay.
    const charge = await verified.lookup(id);
    if (charge.paid && !paymentAmountMatches(order.amount, charge.amount)) {
      await verified.observe(order.id, "amount_mismatch");
      return new Response("valor divergente", { status: 409 });
    }
    await verified.observe(order.id, charge.paid ? "paid_lookup" : charge.status);
    if (charge.paid) await verified.confirm(order.id);
    return new Response("ok");
  } catch { return new Response("erro ao conferir", { status: 502 }); }
}
