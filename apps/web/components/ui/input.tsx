import { type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-10 w-full rounded-md border border-[#d4d4d4] bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-[#737373] focus:border-[#111827]",
        className,
      )}
      {...props}
    />
  );
}
