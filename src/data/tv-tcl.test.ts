import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "vitest";
import { getProduct, productForVariation } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";

const id = "ref-tv-tcl-55c6k";

describe("Smart TV TCL 55C6K", () => {
  it("é vendida por R$ 136,90, com preço original e desconto", () => {
    const product = getProduct(id);
    assert.equal(product?.price, 136.9);
    assert.equal(product?.originalPrice, 3672.5);
    assert.equal(product?.discountPercent, 96);
    assert.equal(validatePaymentItems([{ id: `${id}-0`, quantity: 1 }])[0]?.price, 136.9);
  });

  it.each([
    { index: 1, size: 43, price: 89.9, originalPrice: 2599 },
    { index: 2, size: 32, price: 71.9, originalPrice: 1249 },
  ])("vende a TV $size polegadas pelo preço com desconto de R$ $price", ({ index, price, originalPrice }) => {
    const product = getProduct(id);
    assert.equal(product?.variations[index]?.price, price);
    assert.equal(product?.variations[index]?.originalPrice, originalPrice);
    assert.equal(validatePaymentItems([{ id: `${id}-${index}`, quantity: 1 }])[0]?.price, price);
  });

  it("mantém as 10 fotos do carrossel e as mídias das 13 avaliações em public/media/tv-tcl-55c6k", () => {
    const product = getProduct(id);
    const reviews = product?.reviews ?? [];
    assert.equal(product?.images.length, 10);
    assert.equal(reviews.length, 13);
    const files = [
      ...(product?.images ?? []),
      ...reviews.flatMap((review) => [...review.photos, ...(review.video ? [review.video] : []), ...(review.videoPoster ? [review.videoPoster] : [])]),
    ];
    assert.ok(files.length > 10);
    assert.ok(files.every((file) => file.startsWith("/media/tv-tcl-55c6k/") && existsSync(`public${file}`)));
  });

  it("oferece 55, 43 e 32 polegadas, cada uma com o próprio preço e nome no pagamento", () => {
    const product = getProduct(id);
    assert.deepEqual(product?.variations.map((option) => option.name), ["55 polegadas", "43 polegadas", "32 polegadas"]);
    const [tv55, tv43, tv32] = validatePaymentItems([0, 1, 2].map((option) => ({ id: `${id}-${option}`, quantity: 1 })));
    assert.equal(tv55?.price, 136.9);
    assert.match(tv55?.title ?? "", /55C6K — 55 polegadas/);
    assert.equal(tv43?.price, 89.9);
    assert.equal(tv43?.title, 'Smart TV 43" TCL Full HD QLED 43S5K Google TV 2 HDMI — 43 polegadas');
    assert.equal(tv32?.price, 71.9);
    assert.match(tv32?.title ?? "", /32S5K — 32 polegadas/);
    assert.doesNotMatch(`${tv43?.title} ${tv32?.title}`, /55|C6K/);
  });

  it("não mistura fotos, ficha técnica, descrição ou avaliações entre os três modelos", () => {
    const product = getProduct(id);
    assert.ok(product);
    const folders = ["tv-tcl-55c6k", "tv-tcl-43s5k", "tv-tcl-32s5k"];
    const models = ["55C6K", "43S5K", "32S5K"];
    const sizes = ["55 polegadas", "43 polegadas", "32 polegadas"];
    for (const [index, folder] of folders.entries()) {
      const view = productForVariation(product, index);
      const option = product.variations[index];
      const files = [
        option?.image ?? "",
        ...(option?.images ?? []),
        ...view.reviews.flatMap((review) => [...review.photos, ...(review.video ? [review.video] : []), ...(review.videoPoster ? [review.videoPoster] : [])]),
      ];
      assert.ok((option?.images.length ?? 0) >= 8);
      assert.ok(files.every((file) => file.startsWith(`/media/${folder}/`) && existsSync(`public${file}`)), folder);
      const text = JSON.stringify([view.title, view.shortName, view.description, view.specs, view.differentials, view.bonusText]);
      assert.ok(view.title.includes(models[index] ?? ""));
      assert.equal(view.specs.find((spec) => spec.label === "Tamanho da tela")?.value, sizes[index]);
      for (const other of models.filter((model) => model !== models[index])) assert.equal(text.includes(other), false, `${folder} cita ${other}`);
    }
    assert.equal(productForVariation(product, 1).reviews.length, 0);
    assert.equal(productForVariation(product, 2).reviews.length, 14);
    assert.equal(productForVariation(product, 0).reviews.length, 13);
  });
});
