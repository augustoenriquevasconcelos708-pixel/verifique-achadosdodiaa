import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { kitCalcasJeansDraft } from "./kit-calcas-jeans";

describe("kit de calças informado pelo lojista", () => {
  it("custa R$ 59,90 pelo kit completo com três calças", () => {
    expect(kitCalcasJeansDraft.price).toBe(59.9);
    expect(kitCalcasJeansDraft.quantityInKit).toBe(3);
  });

  it("preserva todas as medidas da tabela enviada", () => {
    expect(kitCalcasJeansDraft.sizeChart.map(({ size, waist, hips }) => [size, waist, hips])).toEqual([
      ["36", "64–68", "88–92"], ["38", "68–72", "92–96"],
      ["40", "72–76", "96–100"], ["42", "76–80", "100–104"],
      ["44", "80–84", "104–108"], ["46", "84–88", "108–112"],
      ["48", "88–94", "112–118"], ["50", "94–100", "118–124"],
      ["52", "100–106", "124–130"], ["54", "106–112", "130–136"],
    ]);
    expect(existsSync(`public${kitCalcasJeansDraft.sizeChartImage}`)).toBe(true);
  });
});