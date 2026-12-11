"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full h-11 rounded-xl bg-white/[0.04] border border-white/[0.1] px-4 text-sm text-[#f3f1ec] placeholder:text-[#6d6a64] outline-none transition-all duration-200",
        "focus:border-[#e8b44a]/45 focus:ring-2 focus:ring-[#e8b44a]/10 focus:bg-white/[0.06]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-4 py-3 text-sm text-[#f3f1ec] placeholder:text-[#6d6a64] outline-none transition-all duration-200 min-h-[100px] resize-y",
        "focus:border-[#e8b44a]/45 focus:ring-2 focus:ring-[#e8b44a]/10 focus:bg-white/[0.06]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("block text-[13px] font-medium text-[#d7d2c9] mb-1.5", className)} {...props} />;
}
