import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusBadge } from "../../components/UI/StatusBadge";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";

export function MyApplications() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const appsQuery = useQuery({
    queryKey: ["applications"],
    queryFn: () => api.getMyApplications(),
  });

  const withdrawMutation = useMutation({
    mutationFn: (appId: number) => api.withdrawApplication(appId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      showToast(t("status.withdrawn"), "info");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const items = appsQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-brand-text">{t("nav.applications")}</h1>

      {appsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-white border border-brand-border animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-brand-border p-6 text-center space-y-3">
          <p className="text-sm text-brand-muted">{t("apply.noApplications")}</p>
          <Link
            to="/worker/jobs"
            className="inline-flex items-center justify-center min-h-[48px] rounded-2xl bg-brand-primary text-white font-bold px-5"
          >
            {t("nav.findJobs")}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((app) => (
            <article
              key={app.id}
              className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/worker/jobs/${app.job_id}`}
                    className="text-lg font-bold text-brand-text hover:text-brand-primary"
                  >
                    {app.job_title}
                  </Link>
                  <p className="text-sm text-brand-muted">{app.employer_name}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-extrabold text-brand-primary">
                  ₹{app.job_wage_amount.toLocaleString("en-IN")}
                  {t(`wageFreq.${app.job_wage_frequency}`)}
                </span>
                <span className="inline-flex items-center gap-1 text-brand-muted">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  {app.job_city}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-brand-muted">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {new Date(app.applied_at).toLocaleDateString()}
                </span>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/worker/jobs/${app.job_id}`}
                    className="min-h-[44px] inline-flex items-center px-3 rounded-xl border border-brand-border font-semibold text-brand-text"
                  >
                    Details
                  </Link>
                  {(app.status === "applied" || app.status === "under_review") && (
                    <button
                      type="button"
                      disabled={withdrawMutation.isPending}
                      onClick={() => withdrawMutation.mutate(app.id)}
                      className="min-h-[44px] px-3 rounded-xl border border-red-200 text-brand-error font-semibold hover:bg-red-50"
                    >
                      {t("apply.withdraw")}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
