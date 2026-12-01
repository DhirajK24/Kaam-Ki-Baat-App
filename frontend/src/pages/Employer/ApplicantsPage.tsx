import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { StatusBadge } from "../../components/UI/StatusBadge";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";

export function ApplicantsPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get("jobId") ? Number(searchParams.get("jobId")) : null;

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs"],
    queryFn: () => api.listJobs({ mine: true, page_size: 50 }),
  });

  const appsQuery = useQuery({
    queryKey: ["employer-applicants", selectedJobId],
    queryFn: async () => {
      if (selectedJobId) {
        return (await api.getJobApplicants(selectedJobId)).items;
      }
      const dash = await api.getEmployerDashboard();
      return dash.recent_applications;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ appId, status }: { appId: number; status: "under_review" | "accepted" | "rejected" }) =>
      api.updateApplicationStatus(appId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-applicants"] });
      queryClient.invalidateQueries({ queryKey: ["employer-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      showToast("Applicant status updated", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const jobs = jobsQuery.data?.items ?? [];
  const applicants = appsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-brand-text">{t("nav.applicants")}</h1>

        <select
          aria-label="Filter by job"
          value={selectedJobId ? String(selectedJobId) : ""}
          onChange={(e) => {
            if (e.target.value) setSearchParams({ jobId: e.target.value });
            else setSearchParams({});
          }}
          className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm font-medium"
        >
          <option value="">All Recent Applicants</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title} ({j.city})
            </option>
          ))}
        </select>
      </div>

      {appsQuery.isLoading ? (
        <div className="h-32 rounded-2xl bg-white border border-brand-border animate-pulse" />
      ) : applicants.length === 0 ? (
        <div className="rounded-2xl bg-white border border-brand-border p-6 text-center text-sm text-brand-muted">
          {t("employer.noApplicantsYet")}
        </div>
      ) : (
        <div className="space-y-3">
          {applicants.map((app) => (
            <article
              key={app.id}
              className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-brand-text">{app.worker_name}</h2>
                  <p className="text-xs text-brand-muted">
                    {app.job_title} • {app.worker_city || app.job_city}
                    {app.worker_experience_years > 0 ? ` • ${app.worker_experience_years} yrs exp` : ""}
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              {app.worker_skills && (
                <p className="text-xs text-brand-muted">
                  <strong>Skills:</strong> {app.worker_skills}
                </p>
              )}

              {app.message && (
                <p className="rounded-xl bg-brand-bg p-3 text-sm text-brand-text">
                  “{app.message}”
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-brand-muted">
                  Applied {new Date(app.applied_at).toLocaleDateString()}
                  {app.availability_date ? ` • Available ${app.availability_date}` : ""}
                </span>

                {(app.status === "applied" || app.status === "under_review") && (
                  <div className="flex flex-wrap gap-2">
                    {app.status === "applied" && (
                      <button
                        type="button"
                        onClick={() =>
                          statusMutation.mutate({ appId: app.id, status: "under_review" })
                        }
                        className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-brand-amberSoft px-3 text-xs font-bold text-amber-950"
                      >
                        <Clock className="w-4 h-4" /> {t("employer.markReview")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        statusMutation.mutate({ appId: app.id, status: "accepted" })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-brand-primary text-white px-3.5 text-xs font-bold"
                    >
                      <Check className="w-4 h-4" /> {t("employer.accept")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        statusMutation.mutate({ appId: app.id, status: "rejected" })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-red-200 text-brand-error px-3.5 text-xs font-bold"
                    >
                      <X className="w-4 h-4" /> {t("employer.reject")}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
