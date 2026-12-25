import { readRecord, readText } from "./payment-response";
import { requirePaymentCustomer } from "./payment-customer";
import { providerBases } from "./payment-providers";
import { PixProviderRequestError, PixProviderResponseError, randomToken, type ProviderCategory } from "./freepay-hidefy.server";

/**
 * TrexPay (Pix). Docs: https://app.trexpay.com.br/documentacao e /llm.txt
 * - Autenticação: `token` e `secret` no corpo JSON de cada chamada (sempre POST).
 * - Valores em reais com ponto decimal (100.00), mínimo 2.00 (a documentação diz 1.00).
 * - POST /api/wallet/deposit/payment cria o Pix; POST /api/status devolve só o status.
 * - Aviso: token aleatório por pedido no endereço de postback ou assinatura HMAC; o
 *   pagamento só é confirmado depois de consultar o status na própria TrexPay.
 */
type AdminClient = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];
export type TrexpayCredentials = { token: string; secret: string; webhookUrl: string | null };
export type TrexpayInput = {
  amount: number; shippingFee?: number;
  items: { id: string; title: string; price: number; quantity: number }[];
  customer: Record<string, string>;
  externalRef?: string | null; postbackUrl?: string | null;
};
export const TREXPAY_ID = /^[A-Za-z0-9_-]{1,160}$/;

export function trexpayCredentialsFromRow(row: { provider?: string | null; public_key: string | null; secret_key: string | null; webhook_url: string | null } | null): TrexpayCredentials | null {
  if (row?.provider !== "trexpay" || !row.public_key?.trim() || !row.secret_key?.trim()) return null;
  return { token: row.public_key.trim(), secret: row.secret_key.trim(), webhookUrl: row.webhook_url || null };
}
export async function getTrexpayCredentials(client: AdminClient) {
  const { data, error } = await client.from("payment_apis").select("provider,public_key,secret_key,webhook_url").eq("provider", "trexpay").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível ler as credenciais TrexPay.");
  return trexpayCredentialsFromRow(data);
}

const digits = (value: string | undefined) => (value ?? "").replace(/\D/g, "");
/** A TrexPay recusa depósitos abaixo de R$ 2,00. */
const TREXPAY_MIN_CENTS = 200;
const cents = (value: number) => Math.round(value * 100);
/** A documentação mostra o documento com máscara (123.456.789-00). */
function maskedDocument(raw: string) {
  return raw.length === 14
    ? raw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")
    : raw.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}
/** Telefone com DDI e DDD, como a TrexPay exige (+5511999999999). */
function phoneWithCountry(raw: string) {
  return `+${raw.startsWith("55") && raw.length >= 12 ? raw : `55${raw}`}`;
}

/** Corpo da cobrança sem as credenciais, para validar o pedido antes de chamar a TrexPay. */
export function trexpayPayload(input: TrexpayInput) {
  const c = input.customer;
  const document = c["documento"] || c["cpf"] || "";
  requirePaymentCustomer({ email: c["email"] ?? "", documento: document });
  if (!input.externalRef) throw new Error("Pedido sem identificador.");
  const name = (c["nome"] ?? "").trim();
  if (!name) throw new Error("Informe o nome completo para gerar o Pix.");
  const phone = digits(c["telefone"]);
  if (phone.length < 10) throw new Error("Informe um telefone com DDD para gerar o Pix.");
  const total = input.items.reduce((sum, item) => sum + cents(item.price) * Math.max(1, Math.round(item.quantity)), 0) + cents(input.shippingFee ?? 0);
  if (total !== cents(input.amount) || total < TREXPAY_MIN_CENTS) throw new Error("Valor do pedido inválido.");
  return {
    amount: total / 100,
    debtor_name: name.slice(0, 160),
    email: (c["email"] ?? "").trim().slice(0, 160),
    debtor_document_number: maskedDocument(digits(document)),
    phone: phoneWithCountry(phone),
    method_pay: "pix",
  };
}

function failureCategory(body: unknown, status: number): ProviderCategory {
  if (status === 429) return "rate_limited";
  if (status === 502 || status === 503) return "acquirer_unavailable";
  // Só categorias conhecidas saem daqui, nunca o texto da plataforma ou dados do comprador.
  const text = JSON.stringify(body ?? "").slice(0, 4000).toLowerCase();
  if (/(document|cpf|cnpj)/.test(text)) return "invalid_document";
  if (/e-?mail/.test(text)) return "invalid_email";
  if (/(phone|telefone)/.test(text)) return "invalid_phone";
  if (/(amount|valor)/.test(text)) return "amount_mismatch";
  return "provider_failure";
}
async function call(path: string, body: unknown): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(`${providerBases.trexpay}${path}`, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(20_000),
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch { throw new PixProviderResponseError("transport"); }
  if (!response.ok) {
    let error: unknown = null;
    try { error = await response.json(); } catch { /* o status basta */ }
    throw new PixProviderRequestError(response.status, failureCategory(error, response.status));
  }
  try { return readRecord(await response.json()); } catch { throw new PixProviderResponseError("invalid_response"); }
}

export async function createTrexpayCharge(creds: TrexpayCredentials, input: TrexpayInput) {
  const payload = trexpayPayload(input);
  if (!input.postbackUrl) throw new Error("Endereço de confirmação indisponível.");
  const callback = new URL(input.postbackUrl);
  if (callback.protocol !== "https:") throw new Error("Endereço de confirmação inválido.");
  const token = randomToken(); callback.searchParams.set("t", token);
  // Uma única chamada: a TrexPay não tem chave de idempotência, então nunca repetir este POST.
  const raw = await call("/api/wallet/deposit/payment", { token: creds.token, secret: creds.secret, postback: callback.toString(), ...payload });
  if (raw["success"] === false || readText(raw["status"]).toLowerCase() === "error") throw new PixProviderRequestError(422, failureCategory(raw["error"] ?? raw["message"], 422));
  // A TrexPay real devolve os campos na raiz; a documentação mostra dentro de `data`. Aceitar os dois.
  const nested = readRecord(raw["data"]);
  const data = Object.keys(nested).length > 0 ? nested : raw;
  const id = readText(data["idTransaction"]).trim();
  const code = readText(data["qrcode"]).trim();
  if (!TREXPAY_ID.test(id) || !code.startsWith("000201")) throw new PixProviderResponseError("missing_pix");
  const seconds = Number(data["expires_in"]);
  return { chargeId: id, qrcode: code, webhookToken: token,
    expiresAt: Number.isFinite(seconds) && seconds > 0 ? new Date(Date.now() + seconds * 1000).toISOString() : null };
}

const STATUS: Record<string, string> = { PAID_OUT: "paid", WAITING_FOR_APPROVAL: "waiting_payment", RELEASE: "expired", EXPIRED: "expired", FAILED: "failed", CANCELLED: "cancelled" };
/** A documentação mostra só o idTransaction, mas a TrexPay recusa a consulta sem token e secret. */
export async function findTrexpayCharge(creds: TrexpayCredentials, id: string) {
  if (!TREXPAY_ID.test(id)) throw new PixProviderResponseError("invalid_response");
  const raw = await call("/api/status", { token: creds.token, secret: creds.secret, idTransaction: id });
  const reported = readText(raw["status"]).trim().toUpperCase();
  if (!reported) throw new PixProviderResponseError("invalid_response");
  return { status: STATUS[reported] ?? reported.toLowerCase(), paid: reported === "PAID_OUT" };
}
/**
 * A consulta da TrexPay não informa valor. O valor conferido é o do pedido que criou
 * esta cobrança: o QR Code foi emitido com esse valor fixo e só ele pode ser pago.
 */
export async function findTrexpayOrderCharge(client: AdminClient, creds: TrexpayCredentials, id: string) {
  const charge = await findTrexpayCharge(creds, id);
  const { data, error } = await client.from("pix_orders").select("amount").eq("provider", "trexpay").eq("charge_id", id).maybeSingle();
  if (error) throw new PixProviderResponseError("invalid_response");
  return { ...charge, amount: data?.amount ?? 0 };
}

export async function testTrexpayConnection(creds: TrexpayCredentials) {
  const raw = await call("/api/balance", { token: creds.token, secret: creds.secret });
  const ok = readText(raw["status"]).toLowerCase() === "success";
  return { ok, mensagem: ok
    ? "Conexão TrexPay aprovada. Token e secret válidos; nenhuma cobrança foi criada."
    : "A TrexPay não confirmou a conta. Confira o token e o secret." };
}

async function hmacHex(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(signature), n => n.toString(16).padStart(2, "0")).join("");
}
/** Confere `signature` = "sha256=" + HMAC-SHA256 do JSON do aviso (sem o próprio campo signature), em tempo constante. */
export async function verifyTrexpaySignature(secret: string, body: Record<string, unknown>) {
  const received = readText(body["signature"]).toLowerCase();
  if (!secret || !/^sha256=[a-f0-9]{64}$/.test(received)) return false;
  const { signature: _signature, ...rest } = body;
  for (const candidate of [JSON.stringify(rest), JSON.stringify(rest["data"])]) {
    const expected = `sha256=${await hmacHex(secret, candidate)}`;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
    if (diff === 0) return true;
  }
  return false;
}
