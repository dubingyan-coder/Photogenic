import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Tag({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-md bg-[#eef2ff] px-2.5 py-1 text-xs font-medium text-[#312e81]",
        className,
      )}
      {...props}
    />
  );
}
