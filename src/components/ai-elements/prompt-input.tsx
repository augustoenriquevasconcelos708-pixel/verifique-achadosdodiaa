"use client";
// Text-only composition of the installed AI Elements PromptInput primitives.
// Attachments, external tools and model selection are intentionally not offered by this assistant.
import type { ComponentProps, FormEvent } from "react";
import { useState } from "react";
import type { ChatStatus } from "ai";
import { CornerDownLeftIcon } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
export interface PromptInputMessage { text: string }
export type PromptInputProps = Omit<ComponentProps<"form">, "onSubmit"> & {
  onSubmit: (message: PromptInputMessage, event: FormEvent<HTMLFormElement>) => void | Promise<void>;
};
export function PromptInput({ onSubmit, children, className, ...props }: PromptInputProps) {
  return <form {...props} className={className} onSubmit={async event => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("message");
    if (typeof value === "string" && value.trim()) await onSubmit({ text: value }, event);
  }}><InputGroup>{children}</InputGroup></form>;
}
export function PromptInputTextarea({ className, onKeyDown, ...props }: ComponentProps<typeof InputGroupTextarea>) {
  const [composing, setComposing] = useState(false);
  return <InputGroupTextarea {...props} name="message" className={cn("min-h-20 resize-none", className)}
    onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} onKeyDown={event => {
      onKeyDown?.(event);
      if (!event.defaultPrevented && event.key === "Enter" && !event.shiftKey && !composing && !event.nativeEvent.isComposing) {
        event.preventDefault();
        const submit = event.currentTarget.form?.querySelector('button[type="submit"]');
        if (submit instanceof HTMLButtonElement && !submit.disabled) event.currentTarget.form?.requestSubmit();
      }
    }} />;
}
export function PromptInputFooter({ className, ...props }: ComponentProps<typeof InputGroupAddon>) {
  return <InputGroupAddon {...props} align="block-end" className={cn("justify-end", className)} />;
}
export function PromptInputSubmit({ status, children, ...props }: ComponentProps<typeof InputGroupButton> & { status?: ChatStatus }) {
  return <InputGroupButton {...props} type="submit" variant="default" size="icon-sm">
    {children ?? (status === "submitted" || status === "streaming" ? <Spinner /> : <CornerDownLeftIcon className="size-4" />)}
  </InputGroupButton>;
}
