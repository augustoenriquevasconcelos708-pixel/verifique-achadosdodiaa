"use client";
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
export function Shimmer({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} className={cn("animate-pulse text-muted-foreground motion-reduce:animate-none", className)} />;
}
