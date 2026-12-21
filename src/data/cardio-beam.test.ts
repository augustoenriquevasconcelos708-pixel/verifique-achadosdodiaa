import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { products, getCatalogItem, getProduct, getStoreSuggestions } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";

describe("projetor Cardio Beam retirado da loja", () => {
  it("não aparece no catálogo e nas recomendações nem permite comprar os kits antigos", () => {
    const id = "ref-grixay-cardio-beam";
    assert.equal(getProduct(id), undefined);
    assert.ok(products.every((item) => item.id !== id));
    assert.ok(getStoreSuggestions().recommendations.every((item) => item.id !== id));
    for (const index of [0, 6, 15]) {
      assert.equal(getCatalogItem(`${id}-${index}`), undefined);
      assert.throws(() => validatePaymentItems([{ id: `${id}-${index}`, quantity: 1 }]), /Produto inválido no pedido/);
    }
  });
});
