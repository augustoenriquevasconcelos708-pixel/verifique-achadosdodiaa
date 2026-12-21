import { describe, expect, it } from "vitest";
import { isStoreHost, mirrorMediaScript, officialMediaUrl } from "./mirror-media";

const OFFICIAL = "https://verifique-achadosdodiaa.lovable.app";

describe("recuperação de mídia no espelhamento", () => {
  it("troca só a origem de uma mídia relativa que falhou no espelho", () => {
    expect(officialMediaUrl("/media/tv-tcl-55c6k/tv-1.webp", "https://lord.nutrionlife.online/produto?id=x", OFFICIAL))
      .toBe(`${OFFICIAL}/media/tv-tcl-55c6k/tv-1.webp`);
    expect(officialMediaUrl("https://lord.nutrionlife.online/__l5e/assets-v1/abc/foto.webp?v=2", "https://lord.nutrionlife.online/loja", OFFICIAL))
      .toBe(`${OFFICIAL}/__l5e/assets-v1/abc/foto.webp?v=2`);
  });

  it("não mexe em nada no domínio oficial nem na prévia", () => {
    expect(officialMediaUrl("/media/loja/fundo-cabecalho.webp", `${OFFICIAL}/loja`, OFFICIAL)).toBeNull();
    expect(officialMediaUrl("/media/loja/fundo-cabecalho.webp", "http://localhost:8080/loja", OFFICIAL)).toBeNull();
    expect(isStoreHost("verifique-achadosdodiaa.lovable.app")).toBe(true);
    expect(isStoreHost("lord.nutrionlife.online")).toBe(false);
  });

  it("ignora mídias externas e embutidas", () => {
    const page = "https://lord.nutrionlife.online/produto";
    expect(officialMediaUrl("https://http2.mlstatic.com/foto.webp", page, OFFICIAL)).toBeNull();
    expect(officialMediaUrl("data:image/png;base64,AAAA", page, OFFICIAL)).toBeNull();
  });

  it("o script tenta uma vez por elemento e nunca redireciona o visitante", () => {
    expect(mirrorMediaScript).toContain("data-mirror-retry");
    expect(mirrorMediaScript).not.toMatch(/location\.(replace|assign)|location\.href\s*=|location\s*=/);
  });
});
