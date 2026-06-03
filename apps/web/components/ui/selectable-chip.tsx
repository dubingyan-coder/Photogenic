import { type ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type SelectableChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function SelectableChip({
  className,
  selected = false,
  type = "button",
  ...props
}: SelectableChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-9 items-center rounded-md border px-3 py-1.5 text-sm transition-colors",
        selected
          ? "border-[#111827] bg-[#111827] text-white"
          : "border-[#d4d4d4] bg-white text-[#171717] hover:bg-[#f5f5f5]",
        className,
      )}
      {...props}
    />
  );
}
