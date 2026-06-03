import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md border border-[#e5e5e5] bg-white p-4 shadow-sm", className)}
      {...props}
    />
  );
}
