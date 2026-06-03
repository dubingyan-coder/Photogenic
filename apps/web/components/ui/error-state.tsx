import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function ErrorState({
  action,
  message,
  title,
}: {
  action?: ReactNode;
  message: string;
  title?: string;
}) {
  return (
    <div className="flex min-h-24 flex-col gap-3 rounded-md border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#991b1b] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-2">
        <AlertCircle className="mt-0.5 shrink-0" size={16} />
        <div className="min-w-0">
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className="break-words leading-6">{message}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
