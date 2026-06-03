import { Check } from "lucide-react";

export function ChecklistItem({ label, checked = false }: { label: string; checked?: boolean }) {
  return (
    <div className="flex min-h-10 items-center gap-3 rounded-md border border-[#e5e5e5] bg-white px-3 py-2 text-sm">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#d4d4d4]">
        {checked ? <Check size={14} aria-hidden="true" /> : null}
      </span>
      <span>{label}</span>
    </div>
  );
}
