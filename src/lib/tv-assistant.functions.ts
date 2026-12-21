import { createServerFn } from "@tanstack/react-start";
import { tvAssistantInputSchema } from "./tv-assistant";
export const loadTvAssistant = createServerFn({ method: "POST" }).handler(async () => {
  const { loadTvConversation } = await import("./tv-assistant.server");
  return loadTvConversation();
});
export const askTvAssistant = createServerFn({ method: "POST" })
  .inputValidator(input => tvAssistantInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { answerTvQuestion } = await import("./tv-assistant.server");
    return answerTvQuestion(data.question, data.selected);
  });
