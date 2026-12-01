import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Pause, Play, PlusCircle, Users, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusBadge } from "../../components/UI/StatusBadge";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";

export function ManageJobs() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs"],
    queryFn: () => api.listJobs({ mine: true, page_size: 50 }),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "pause" | "reopen" | "close" }) => {
      if (action === "pause") return api.pauseJob(id);
      if (action === "reopen") return api.reopenJob(id);
      return api.closeJob(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["employer-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const items = jobsQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-brand-text">{t("nav.myJobs")}</h1>
        <Link
          to="/employer/post"
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl bg-brand-primary text-white px-4 text-sm font-bold"
        >
          <PlusCircle className="w-4 h-4" /> {t("nav.postJob")}
        </Link>
      </div>

      {jobsQuery.isLoading ? (
        <div className="h-32 rounded-2xl bg-white border border-brand-border animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-brand-border p-6 text-center space-y-3">
          <p className="text-sm text-brand-muted">{t("employer.noJobsYet")}</p>
          <Link
            to="/employer/post"
            className="inline-flex items-center justify-center min-h-[48px] rounded-2xl bg-brand-primary text-white font-bold px-5"
          >
            {t("employer.voicePostBtn")}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((job) => (
            <article
              key={job.id}
              className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-brand-text">{job.title}</h2>
                  <p className="text-xs text-brand-muted">
                    {job.city} • ₹{job.wage_amount}{t(`wageFreq.${job.wage_frequency}`)} •{" "}
                    {t("worker.vacanciesLeft", { count: job.vacancies })}
                  </p>
                </div>
                <StatusBadge status={job.status} />
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <Link
                  to={`/employer/applicants?jobId=${job.id}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-brand-primarySoft text-brand-primary px-3 text-xs font-bold"
                >
                  <Users className="w-4 h-4" />
                  {t("employer.viewApplicants")} ({job.applicant_count ?? 0})
                </Link>

                <Link
                  to={`/employer/jobs/${job.id}/edit`}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-brand-border px-3 text-xs font-semibold"
                >
                  <Edit3 className="w-4 h-4" /> {t("employer.edit")}
                </Link>

                {job.status === "open" && (
                  <button
                    type="button"
                    onClick={() => actionMutation.mutate({ id: job.id, action: "pause" })}
                    className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-brand-amberSoft px-3 text-xs font-semibold text-amber-950"
                  >
                    <Pause className="w-4 h-4" /> {t("employer.pause")}
                  </button>
                )}

                {job.status !== "open" && (
                  <button
                    type="button"
                    onClick={() => actionMutation.mutate({ id: job.id, action: "reopen" })}
                    className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-brand-primarySoft px-3 text-xs font-semibold text-brand-primary"
                  >
                    <Play className="w-4 h-4" /> {t("employer.reopen")}
                  </button>
                )}

                {job.status !== "closed" && (
                  <button
                    type="button"
                    onClick={() => actionMutation.mutate({ id: job.id, action: "close" })}
                    className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-brand-muted"
                  >
                    <XCircle className="w-4 h-4" /> {t("employer.close")}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
