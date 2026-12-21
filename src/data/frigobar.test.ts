import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "vitest";
import { getCatalogItem, getProduct } from "./products";
import { validatePaymentItems } from "@/lib/payment-validation";

const id = "ref-frigobar-mondial-73l";

describe("frigobar Mondial 73L", () => {
  it("mantém o preço de R$ 99,90, o riscado de R$ 1.399,00 e o desconto de 93%", () => {
    const product = getProduct(id);
    assert.equal(product?.price, 99.9);
    assert.equal(product?.originalPrice, 1399);
    assert.equal(product?.discountPercent, 93);
  });

  it("cobra R$ 99,90 nas combinações de preto/branco e 110V/220V", () => {
    const items = validatePaymentItems([
      { id: `${id}-0`, quantity: 1 },
      { id: `${id}-1`, quantity: 1 },
      { id: `${id}-100`, quantity: 1 },
      { id: `${id}-101`, quantity: 1 },
    ]);
    assert.deepEqual(items.map((item) => item.price), [99.9, 99.9, 99.9, 99.9]);
    assert.ok(items[0]?.title.includes("Preto") && items[0].title.includes("110V"));
    assert.ok(items[1]?.title.includes("Preto") && items[1].title.includes("220V"));
    assert.ok(items[2]?.title.includes("Branco") && items[2].title.includes("110V"));
    assert.ok(items[3]?.title.includes("Branco") && items[3].title.includes("220V"));
    assert.equal(getCatalogItem(`${id}-2`), undefined);
  });

  it("mantém os 19 comentários do projeto FRIGOBAR e suas 20 fotos, salvas em public/media/frigobar", () => {
    const product = getProduct(id);
    const reviews = product?.reviews ?? [];
    assert.equal(reviews.length, 19);
    assert.equal(product?.ratingCount, 19);
    assert.equal(product?.reviewsTotal, 14900);
    assert.equal(product?.reviewsWithMedia, "19");
    assert.ok(reviews.every((review) => review.avatar.startsWith("/media/frigobar/")));
    assert.equal(reviews.filter((review) => review.stars === 5).length, 18);
    assert.equal(reviews.reduce((total, review) => total + review.photos.length, 0), 20);
    const photos = reviews.flatMap((review) => review.photos);
    assert.equal(new Set(photos).size, 20);
    assert.ok(photos.every((photo) => existsSync(`public${photo}`)));
  });

  it("mantém as sete fotos principais e os três banners da descrição", () => {
    const product = getProduct(id);
    assert.deepEqual(product?.images, [1, 2, 3, 4, 5, 6, 7].map((n) => `/media/frigobar/frigobar-${n}.webp`));
    assert.ok(product?.images.every((image) => existsSync(`public${image}`)));
    assert.equal(product?.descriptionImages?.length, 3);
    assert.equal(product?.variations[0]?.images.length, 7);
    assert.equal(product?.variations[1]?.image.includes("cor-branco.webp"), true);
  });
});
