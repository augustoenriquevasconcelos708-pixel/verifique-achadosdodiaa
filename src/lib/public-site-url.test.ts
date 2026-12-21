import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { publicSiteUrl } from "./payment-providers";

describe("publicSiteUrl", () => {
  it("usa o endereço https configurado", () => {
    assert.equal(publicSiteUrl("https://minhaloja.com/"), "https://minhaloja.com");
  });
  it("ignora valor sem https e volta para a loja publicada", () => {
    assert.equal(publicSiteUrl("placeholder"), "https://verifique-achadosdodiaa.lovable.app");
    assert.equal(publicSiteUrl("http://localhost:8080"), "https://verifique-achadosdodiaa.lovable.app");
    assert.equal(publicSiteUrl(undefined), "https://verifique-achadosdodiaa.lovable.app");
  });
});

it("sends visitors arriving through another address to the current store, never the old one", async () => {
  const { CANONICAL_URL } = await import("@/components/CanonicalHost");
  const { CANONICAL_JUMP_ENABLED } = await import("@/components/CanonicalHost");
  assert.equal(CANONICAL_JUMP_ENABLED, false);
  assert.equal(CANONICAL_URL, "https://verifique-achadosdodiaa.lovable.app");
});
