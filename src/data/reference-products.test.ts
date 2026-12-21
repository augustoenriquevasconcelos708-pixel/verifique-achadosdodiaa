import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { products, getProduct, getCatalogItem, getStoreSuggestions } from "./products";
import { referenceProducts } from "./reference-products";

describe("catálogo completo da referência", () => {
  const prices = [["ref-20449", 77.9], ["ref-20450", 77.9], ["ref-20453", 47.2], ["ref-20454", 77.9], ["ref-20455", 89.9]] as const;
  it("inclui os cinco produtos originais, o frigobar e a TV sem duplicar", () => {
    assert.equal(products.length, 7);
    assert.equal(new Set(products.map((item) => item.id)).size, 7);
    assert.equal(products.reduce((total, item) => total + item.reviews.length, 0), 51);
  });
  it("retira o escorredor do catálogo, das recomendações e das opções de compra", () => {
    const id = "ref-escorredor-2-andares";
    assert.equal(getProduct(id), undefined);
    assert.equal(getCatalogItem(`${id}-0`), undefined);
    assert.ok(products.every((item) => item.id !== id));
    assert.ok(getStoreSuggestions().recommendations.every((item) => item.id !== id));
  });
  for (const [id, price] of prices) {
    it(`mantém o preço da referência para ${id}`, () => {
      assert.equal(getProduct(id)?.price, price);
      assert.equal(getCatalogItem(`${id}-0`)?.price, price);
    });
  }
  it("mantém o preço original e o desconto da esteira", () => {
    assert.equal(getProduct("ref-20455")?.originalPrice, 625);
    assert.equal(getProduct("ref-20455")?.discountPercent, 86);
  });
  it("mostra as quatro avaliações do patinete da Achadinhos da May com suas fotos", () => {
    const product = getProduct("ref-20449");
    assert.equal(product?.soldCount, 456);
    assert.deepEqual(product?.reviews.map((review) => review.name), ["Lucas", "Adilson", "João Pedro", "Letícia Vieira"]);
    assert.equal(product?.reviews.filter((review) => review.photos.length === 1).length, 4);
    assert.equal(product?.ratingCount, 4);
    assert.equal(product?.reviewsWithMedia, "4");
    assert.equal(product?.reviews.flatMap((review) => review.photos).length, 4);
  });
  const metrics = [["ref-20450", 3790, 4], ["ref-20453", 327, 3], ["ref-20454", 68, 3], ["ref-20455", 4123, 5]] as const;
  for (const [id, sold, reviews] of metrics) {
    it(`mantém vendidos e avaliações da referência para ${id}`, () => {
      assert.equal(getProduct(id)?.soldCount, sold);
      assert.equal(getProduct(id)?.ratingCount, reviews);
      assert.equal(getProduct(id)?.reviews.length, reviews);
      assert.equal(getProduct(id)?.reviewsWithMedia, String(getProduct(id)?.reviews.filter((review) => review.photos.length > 0 || review.video).length));
    });
  }
  it("separa os totais variados de avaliações da amostra importada com fotos", () => {
    const totals = [["ref-20449", 214], ["ref-20450", 189], ["ref-20453", 198], ["ref-20454", 243], ["ref-20455", 231]] as const;
    for (const [id, total] of totals) {
      assert.equal(getProduct(id)?.reviewsTotal, total);
      assert.ok(total > (getProduct(id)?.reviews.length ?? 0));
    }
  });
  it("mantém a nota geral 4.7 exibida na seção de avaliações da referência", () => {
    for (const product of referenceProducts) assert.equal(product.reviewsAverage, 4.7);
  });
  it("resolve todas as opções com foto, título e preço oficiais", () => {
    for (const product of products) {
      for (const [index, variation] of product.variations.entries()) {
        const optionFactor = product.optionGroups?.length ? 100 ** product.optionGroups.length : 1;
        const item = getCatalogItem(`${product.id}-${index * optionFactor}`);
        assert.equal(item?.price, variation.price ?? product.price);
        assert.equal(item?.image, variation.image);
        assert.ok(item?.title.includes(variation.name));
      }
    }
  });
  it("mantém 8829 vendidos na loja de referência, separados das vendas por produto", () => {
    for (const product of referenceProducts) assert.equal(product.store.soldCount, "8829");
  });
  it("mantém 94% de respostas da loja de referência", () => {
    for (const product of referenceProducts) assert.equal(product.store.responseRate, "94%");
  });
  it("mantém 95% de envios pontuais da loja de referência", () => {
    for (const product of referenceProducts) assert.equal(product.store.onTimeRate, "95%");
  });
  it("mantém quatro cores da bicicleta e duas voltagens da esteira", () => {
    assert.deepEqual(getProduct("ref-20449")?.variations.map((v) => v.name), ["preta", "Rosa", "azul", "Branca"]);
    assert.deepEqual(getProduct("ref-20455")?.variations.map((v) => v.name), ["120V", "220V"]);
  });
  it("não permite preços de produtos ou opções inexistentes", () => {
    assert.equal(getCatalogItem("ref-20449-falso"), undefined);
    assert.equal(getCatalogItem("ref-20449-4"), undefined);
    assert.equal(getCatalogItem("produto-inexistente"), undefined);
  });
});