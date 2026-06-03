import { cn } from "@/lib/utils";

export function StepList({ steps, current = 0 }: { steps: string[]; current?: number }) {
  return (
    <ol className="space-y-3">
      {steps.map((step, index) => (
        <li
          key={step}
          className={cn(
            "flex items-center gap-3 rounded-md border border-[#e5e5e5] bg-[#fafafa] px-3 py-2",
            index === current && "border-[#111827] bg-white",
          )}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-medium text-[#525252]">
            {index + 1}
          </span>
          <span className="text-sm">{step}</span>
        </li>
      ))}
    </ol>
  );
}
