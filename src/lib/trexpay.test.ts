import { readText } from "@/lib/payment-response";
import { testSupabaseClient } from "@/test/supabase-mock";
import { createHmac } from "node:crypto";
import { expect, it } from "vitest";
import { createTrexpayCharge, findTrexpayCharge, trexpayCredentialsFromRow, trexpayPayload, verifyTrexpaySignature } from "./trexpay.server";
import { handleTrexpayWebhook } from "./trexpay-webhook.server";
import { PixProviderRequestError } from "./freepay-hidefy.server";

const creds = { token: "fixture-token", secret: "fixture-secret", webhookUrl: null };
const input = { amount: 89.9, shippingFee: 0, items: [{ id: "ref-20455", title: "Esteira", price: 89.9, quantity: 1 }],
  customer: { nome: "Teste Local", email: "fixture@example.com", cpf: "52998224725", telefone: "11999998888" },
  externalRef: "fixture-order", postbackUrl: "https://store.example/api/public/webhooks/trexpay" };
async function withFetch(fn: typeof fetch, run: () => Promise<void>) {
  const original = globalThis.fetch; globalThis.fetch = fn;
  try { await run(); } finally { globalThis.fetch = original; }
}
function orders(order: { id: string; amount: number; provider_webhook_token: string | null } | null) {
  const chain = { select: () => chain, eq: () => chain, maybeSingle: () => Promise.resolve({ data: order, error: null }) };
  return testSupabaseClient({ from: () => chain });
}
const order = { id: "order-1", amount: 89.9, provider_webhook_token: "a".repeat(48) };
function effects(charge: { paid: boolean; status: string; amount: number }) {
  const calls: string[] = [];
  return { calls, secret: "fixture-secret", lookup: () => Promise.resolve(charge),
    observe: (_id: string, outcome: string) => { calls.push(`observe:${outcome}`); return Promise.resolve(); },
    confirm: () => { calls.push("confirm"); return Promise.resolve(); } };
}
const notice = (body: unknown, query = "") => new Request(`https://store.example/api/public/webhooks/trexpay${query}`, { method: "POST", body: JSON.stringify(body) });
const paidBody = { event: "pix.received", data: { idTransaction: "TX123", status: "PAID_OUT", amount: 89.9 } };

it("TrexPay cobra em reais, com token e secret no corpo e aviso com código por pedido", async () => {
  await withFetch(async (url, init) => {
    expect(readText(url)).toBe("https://app.trexpay.com.br/api/wallet/deposit/payment");
    expect(init?.method).toBe("POST");
    const payload = JSON.parse(readText(init?.body));
    expect(payload).toMatchObject({ token: "fixture-token", secret: "fixture-secret", amount: 89.9, method_pay: "pix",
      debtor_name: "Teste Local", email: "fixture@example.com", debtor_document_number: "529.982.247-25", phone: "+5511999998888" });
    expect(payload.postback).toMatch(/^https:\/\/store\.example\/api\/public\/webhooks\/trexpay\?t=[a-f0-9]{48}$/);
    return Response.json({ success: true, data: { idTransaction: "TX123", qrcode: "000201fixture", expires_in: 3600 } });
  }, async () => {
    const charge = await createTrexpayCharge(creds, input);
    expect(charge.chargeId).toBe("TX123"); expect(charge.qrcode).toBe("000201fixture");
    expect(charge.webhookToken).toMatch(/^[a-f0-9]{48}$/); expect(charge.expiresAt).not.toBeNull();
  });
});
it("TrexPay recusa pedido abaixo de R$ 1,00 e total divergente", () => {
  expect(() => trexpayPayload({ ...input, amount: 0.5, items: [{ ...input.items[0]!, price: 0.5 }] })).toThrow("Valor do pedido inválido.");
  expect(() => trexpayPayload({ ...input, amount: 100 })).toThrow("Valor do pedido inválido.");
  // A TrexPay recusa depósitos abaixo de R$ 2,00.
  expect(() => trexpayPayload({ ...input, amount: 1.5, items: [{ ...input.items[0]!, price: 1.5 }] })).toThrow("Valor do pedido inválido.");
});
it("TrexPay trata recusa como erro sem código Pix", async () => {
  await withFetch(async () => Response.json({ success: false, error: { code: "INVALID_AMOUNT", message: "O valor deve ser maior que zero" } }, { status: 400 }), async () => {
    await expect(createTrexpayCharge(creds, input)).rejects.toBeInstanceOf(PixProviderRequestError);
  });
});
it("TrexPay só considera pago o status PAID_OUT", async () => {
  await withFetch(async (_url, init) => {
    expect(JSON.parse(readText(init?.body))).toEqual({ token: "fixture-token", secret: "fixture-secret", idTransaction: "TX123" });
    return Response.json({ status: "PAID_OUT" });
  }, async () => {
    expect(await findTrexpayCharge(creds, "TX123")).toEqual({ status: "paid", paid: true });
  });
  await withFetch(async () => Response.json({ status: "WAITING_FOR_APPROVAL" }), async () => {
    expect(await findTrexpayCharge(creds, "TX123")).toEqual({ status: "waiting_payment", paid: false });
  });
});
it("TrexPay exige token e secret para ficar disponível", () => {
  expect(trexpayCredentialsFromRow({ provider: "trexpay", public_key: "", secret_key: "s", webhook_url: null })).toBeNull();
  expect(trexpayCredentialsFromRow({ provider: "trexpay", public_key: "t", secret_key: "s", webhook_url: null })).toEqual({ token: "t", secret: "s", webhookUrl: null });
});
it("aviso TrexPay sem código do pedido nem assinatura é recusado", async () => {
  const fx = effects({ paid: true, status: "paid", amount: 89.9 });
  expect((await handleTrexpayWebhook(notice(paidBody), orders(order), fx)).status).toBe(401);
  expect((await handleTrexpayWebhook(notice(paidBody, `?t=${"b".repeat(48)}`), orders(order), fx)).status).toBe(401);
  expect(fx.calls).toEqual([]);
});
it("aviso TrexPay com o código do pedido confirma só depois da consulta paga", async () => {
  const paid = effects({ paid: true, status: "paid", amount: 89.9 });
  expect((await handleTrexpayWebhook(notice(paidBody, `?t=${"a".repeat(48)}`), orders(order), paid)).status).toBe(200);
  expect(paid.calls).toEqual(["observe:paid_lookup", "confirm"]);
  const waiting = effects({ paid: false, status: "waiting_payment", amount: 89.9 });
  expect((await handleTrexpayWebhook(notice(paidBody, `?t=${"a".repeat(48)}`), orders(order), waiting)).status).toBe(200);
  expect(waiting.calls).toEqual(["observe:waiting_payment"]);
});
it("aviso TrexPay assinado com o secret é aceito e assinatura errada não", async () => {
  const signature = `sha256=${createHmac("sha256", "fixture-secret").update(JSON.stringify(paidBody)).digest("hex")}`;
  expect(await verifyTrexpaySignature("fixture-secret", { ...paidBody, signature })).toBe(true);
  expect(await verifyTrexpaySignature("other-secret", { ...paidBody, signature })).toBe(false);
  const fx = effects({ paid: true, status: "paid", amount: 89.9 });
  expect((await handleTrexpayWebhook(notice({ ...paidBody, signature }), orders(order), fx)).status).toBe(200);
  expect(fx.calls).toEqual(["observe:paid_lookup", "confirm"]);
});
it("aviso TrexPay de pedido desconhecido não faz nada", async () => {
  const fx = effects({ paid: true, status: "paid", amount: 89.9 });
  expect((await handleTrexpayWebhook(notice(paidBody), orders(null), fx)).status).toBe(200);
  expect(fx.calls).toEqual([]);
});

it("lê o Pix quando a TrexPay devolve os campos na raiz da resposta", async () => {
  await withFetch(async () => Response.json({ idTransaction: "trx-833867", qrcode: "000201fixture", qr_code_image_url: "https://example.com/qr.png" }), async () => {
    const charge = await createTrexpayCharge(creds, input);
    expect(charge).toMatchObject({ chargeId: "trx-833867", qrcode: "000201fixture", expiresAt: null });
  });
});
