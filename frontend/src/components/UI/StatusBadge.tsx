import { CheckCircle2, Clock, PauseCircle, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();

  const styles: Record<string, string> = {
    open: "bg-brand-primarySoft text-brand-primary border-emerald-200",
    accepted: "bg-brand-primarySoft text-brand-primary border-emerald-200",
    applied: "bg-blue-50 text-blue-800 border-blue-200",
    under_review: "bg-brand-amberSoft text-amber-900 border-amber-300",
    paused: "bg-brand-amberSoft text-amber-900 border-amber-300",
    rejected: "bg-red-50 text-brand-error border-red-200",
    closed: "bg-slate-100 text-slate-700 border-slate-300",
    withdrawn: "bg-slate-100 text-slate-700 border-slate-300",
  };

  const Icon =
    status === "accepted" || status === "open"
      ? CheckCircle2
      : status === "rejected" || status === "closed"
      ? XCircle
      : status === "paused"
      ? PauseCircle
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`status.${status}`, status)}</span>
    </span>
  );
}
