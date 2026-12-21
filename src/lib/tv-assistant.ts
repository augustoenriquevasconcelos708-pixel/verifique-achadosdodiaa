import { z } from "zod";
import { tvTclProduct } from "@/data/tv-tcl";

export const tvChatMessageSchema = z.object({
  id: z.string(), role: z.enum(["user", "assistant"]),
  parts: z.array(z.object({ type: z.literal("text"), text: z.string() })),
});
export type TvChatMessage = z.infer<typeof tvChatMessageSchema>;
export const tvChatHistorySchema = z.array(tvChatMessageSchema).max(80);
export const tvAssistantInputSchema = z.object({ question: z.string().trim().min(1).max(1000), selected: z.number().int().min(0).max(2) });
export const tvAssistantAnswerSchema = z.object({
  answer: z.string().min(1).max(5000), supported: z.boolean(),
  sources: z.array(z.object({ model: z.string(), label: z.string() })).max(30),
});
export const TV_UNKNOWN_ANSWER = "Essa informação não está nas especificações cadastradas. Não consigo confirmar e a loja ainda não disponibilizou um contato de atendimento.";

export const TV_QUICK_QUESTIONS = ["Quais são as diferenças entre as três TVs?", "Qual é a resolução deste tamanho?", "Quantas entradas HDMI tem?"];

/** Respostas rápidas derivadas da ficha, sem depender de geração de texto. */
export function tvQuickAnswer(question: string, selected: number): string | null {
  const facts = tvAssistantFacts();
  const fact = facts[selected];
  if (!fact) return null;
  const specification = (specs: typeof fact.specs, labels: string[]) =>
    specs.find(spec => labels.includes(spec.label))?.value;
  if (question === TV_QUICK_QUESTIONS[0]) {
    return facts.map(option => {
      const screen = specification(option.specs, ["Tipo de tela", "Tipo de display", "Tipo de painel"]);
      const resolution = specification(option.specs, ["Resolução"]);
      const frequency = specification(option.specs, ["Taxa de atualização", "Frequência real"]);
      const hdmi = specification(option.specs, ["Conexões"])?.match(/\d+ HDMI/)?.[0];
      return `**${option.size}:** ${[screen, resolution, frequency, hdmi].filter(Boolean).join(" · ")}.`;
    }).join("\n\n");
  }
  if (question === TV_QUICK_QUESTIONS[1]) {
    const resolution = specification(fact.specs, ["Resolução"]);
    return resolution ? `A TV de **${fact.size}** tem resolução **${resolution}**.` : TV_UNKNOWN_ANSWER;
  }
  if (question === TV_QUICK_QUESTIONS[2]) {
    const hdmi = specification(fact.specs, ["Conexões"])?.match(/(\d+) HDMI/)?.[1];
    return hdmi ? `A TV de **${fact.size}** tem **${hdmi} entradas HDMI**.` : TV_UNKNOWN_ANSWER;
  }
  return null;
}

export function tvAssistantFacts() {
  return tvTclProduct.variations.map((variation, index) => ({
    index, size: variation.name,
    specs: index === 0 ? tvTclProduct.specs : variation.details?.specs ?? [],
  }));
}
export function verifiedTvAnswer(value: unknown) {
  const parsed = tvAssistantAnswerSchema.safeParse(value);
  if (!parsed.success) return { answer: TV_UNKNOWN_ANSWER, needsContact: true };
  const facts = tvAssistantFacts();
  const validSources = parsed.data.sources.length > 0 && parsed.data.sources.every(source =>
    facts.some(fact => fact.specs.some(spec => /modelo/i.test(spec.label) && spec.value.includes(source.model)) &&
      fact.specs.some(spec => spec.label === source.label)));
  if (!parsed.data.supported || !validSources) return { answer: TV_UNKNOWN_ANSWER, needsContact: true };
  return { answer: parsed.data.answer, needsContact: false };
}
