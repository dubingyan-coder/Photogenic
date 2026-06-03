import { Loader2 } from "lucide-react";

export function LoadingState({ label = "加载中" }: { label?: string }) {
  return (
    <div className="flex min-h-24 items-center justify-center gap-2 rounded-md border border-dashed border-[#d4d4d4] text-sm text-[#525252]">
      <Loader2 className="animate-spin" size={16} />
      <span>{label}</span>
    </div>
  );
}
