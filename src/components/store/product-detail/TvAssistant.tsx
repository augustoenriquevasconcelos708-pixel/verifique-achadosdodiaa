import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Conversation, ConversationContent } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { StoreLogo } from "../StoreLogo";
import { askTvAssistant, loadTvAssistant } from "@/lib/tv-assistant.functions";
import { TV_QUICK_QUESTIONS, type TvChatMessage } from "@/lib/tv-assistant";

export function TvAssistant({ selected }: { selected: number }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<TvChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const load = useServerFn(loadTvAssistant);
  const ask = useServerFn(askTvAssistant);
  const loading = useMutation({ mutationFn: () => load(), onSuccess: result => { setMessages(result.messages); setLoaded(true); setError(""); },
    onError: () => { setLoaded(false); setError("Não consegui abrir seu histórico. Feche e abra o assistente para tentar novamente."); } });
  const sending = useMutation({ mutationFn: (question: string) => ask({ data: { question, selected } }),
    onSuccess: result => { setMessages(result.messages); setError(""); },
    onError: () => { setError("Não consegui concluir sua pergunta. Feche e abra o assistente para atualizar seu histórico."); } });
  const busy = loading.isPending || sending.isPending;
  useEffect(() => { if (open && loaded && !busy) input.current?.focus(); }, [open, loaded, busy]);
  function changeOpen(value: boolean) {
    setOpen(value);
    if (value && !sending.isPending) { setLoaded(false); loading.mutate(); }
  }
  function send(question: string) {
    const trimmed = question.trim();
    if (!trimmed || busy || !loaded || trimmed.length > 1000) return;
    setError("");
    setText("");
    setMessages(previous => [...previous, { id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text: trimmed }] }]);
    sending.mutate(trimmed);
  }
  return <section className="border-b border-border px-4 py-4">
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild><Button variant="outline" className="w-full gap-2"><MessageCircle className="size-4" />Tire dúvidas sobre as TVs</Button></DialogTrigger>
      <p className="mt-2 text-center text-xs text-muted-foreground">Compare as fichas técnicas de 55, 43 e 32 polegadas.</p>
      <DialogContent className="flex h-[min(720px,90dvh)] w-[calc(100%-24px)] max-w-md flex-col gap-0 rounded-xl p-0" onOpenAutoFocus={event => { event.preventDefault(); input.current?.focus(); }}>
        <div className="border-b border-border p-4 pr-12">
          <div className="flex items-center gap-2"><StoreLogo className="size-9" /><DialogTitle className="text-base">Assistente das TVs</DialogTitle></div>
          <DialogDescription className="mt-2 text-xs">Modelo selecionado: {(["55", "43", "32"][selected] ?? "55")} polegadas. Respostas por IA, baseadas na ficha técnica.</DialogDescription>
        </div>
        <Conversation className="min-h-0" aria-label="Conversa sobre as TVs"><ConversationContent className="gap-4 p-4">
          <p className="text-sm text-muted-foreground">Oi! Posso explicar e comparar as especificações das três TVs. Quando faltar informação, vou avisar.</p>
          {messages.map(message => <Message key={message.id} from={message.role}><MessageContent className={message.role === "user" ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground" : "bg-transparent"}>
            {message.parts.map((part, index) => <MessageResponse key={`${message.id}-${index}`}>{part.text}</MessageResponse>)}
          </MessageContent></Message>)}
          {busy && <div role="status"><Shimmer>{loading.isPending ? "Carregando histórico…" : "Consultando as fichas técnicas…"}</Shimmer></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {loaded && <div className="flex flex-wrap gap-2">
            {TV_QUICK_QUESTIONS.map(question => <Button key={question} size="sm" variant="outline" className="h-auto whitespace-normal text-left" disabled={busy} onClick={() => send(question)}>{question}</Button>)}
          </div>}
        </ConversationContent></Conversation>
        <div className="border-t border-border p-3">
          <PromptInput onSubmit={message => send(message.text)}>
            <PromptInputTextarea ref={input} aria-label="Sua dúvida sobre as TVs" placeholder="Pergunte sobre tela, conexões ou medidas…" value={text} maxLength={1000} disabled={!loaded || busy} onChange={event => setText(event.target.value)} />
            <PromptInputFooter><PromptInputSubmit aria-label="Enviar pergunta" disabled={!loaded || busy || !text.trim()} status={sending.isPending ? "submitted" : "ready"} /></PromptInputFooter>
          </PromptInput>
          <p className="mt-2 text-[11px] text-muted-foreground">Histórico privado, disponível neste navegador. Não envie dados pessoais. Não há contato de atendimento cadastrado.</p>
        </div>
      </DialogContent>
    </Dialog>
  </section>;
}
