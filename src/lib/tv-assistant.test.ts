import { describe, expect, it } from "vitest";
import { tvAssistantFacts, tvQuickAnswer, TV_QUICK_QUESTIONS, verifiedTvAnswer, TV_UNKNOWN_ANSWER, tvAssistantInputSchema } from "./tv-assistant";
describe("assistente técnico das três TVs", () => {
  it("compara as três TVs com as fichas cadastradas", () => {
    const answer = tvQuickAnswer(TV_QUICK_QUESTIONS[0] ?? "", 0);
    expect(answer).toContain("55 polegadas");
    expect(answer).toContain("43 polegadas");
    expect(answer).toContain("32 polegadas");
    expect(answer).toContain("144Hz VRR");
    expect(answer).toContain("QLED HVA");
  });
  it.each([[0, "4K (3840x2160)", "4"], [1, "Full HD", "2"], [2, "Full HD (1920 x 1080)", "2"]])("responde resolução e HDMI da opção %s", (selected, resolution, hdmi) => {
    if (typeof selected !== "number") throw new Error("Índice inválido no teste");
    expect(tvQuickAnswer(TV_QUICK_QUESTIONS[1] ?? "", selected)).toContain(resolution);
    expect(tvQuickAnswer(TV_QUICK_QUESTIONS[2] ?? "", selected)).toContain(`${hdmi} entradas HDMI`);
  });
  it("mantém perguntas livres no assistente por IA", () => {
    expect(tvQuickAnswer("A TV é bivolt?", 0)).toBeNull();
  });
  it("usa as fichas próprias dos três tamanhos sem preços ou avaliações", () => {
    const facts = tvAssistantFacts();
    expect(facts.map(fact => fact.size)).toEqual(["55 polegadas", "43 polegadas", "32 polegadas"]);
    expect(facts[0]?.specs.some(spec => spec.value.includes("55C6K"))).toBe(true);
    expect(facts[1]?.specs.some(spec => spec.value === "43S5K")).toBe(true);
    expect(facts[2]?.specs.some(spec => spec.value.includes("32S5K"))).toBe(true);
    expect(Object.keys(facts[0] ?? {})).toEqual(["index", "size", "specs"]);
  });
  it("não confirma perguntas sem resposta e não inventa contato", () => {
    expect(verifiedTvAnswer({ answer: "Vou enviar ao WhatsApp", supported: false, sources: [] })).toEqual({ answer: TV_UNKNOWN_ANSWER, needsContact: true });
  });
  it("recusa atribuir à 43 uma especificação que não existe em sua ficha", () => {
    expect(verifiedTvAnswer({ answer: "Teste", supported: true, sources: [{ model: "43S5K", label: "Especificação inventada" }] }).needsContact).toBe(true);
  });
  it("aceita resposta que referencia a ficha do modelo certo", () => {
    expect(verifiedTvAnswer({ answer: "O modelo de 43 polegadas é 43S5K.", supported: true, sources: [{ model: "43S5K", label: "Modelo" }] }).needsContact).toBe(false);
  });
  it("não permite selecionar um modelo fora das três opções", () => {
    expect(tvAssistantInputSchema.safeParse({ question: "Qual a resolução?", selected: 3 }).success).toBe(false);
  });
});
