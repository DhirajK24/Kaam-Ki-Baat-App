import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Check, Clock, Mic, PlusCircle, Users, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusBadge } from "../../components/UI/StatusBadge";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";

export function EmployerHome() {
  const { t } = useTranslation();
  const { profile } = useApp();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const dashQuery = useQuery({
    queryKey: ["employer-dashboard", profile?.user.id],
    queryFn: () => api.getEmployerDashboard(),
    enabled: Boolean(profile),
  });

  const statusMutation = useMutation({
    mutationFn: ({ appId, status }: { appId: number; status: "accepted" | "rejected" }) =>
      api.updateApplicationStatus(appId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      showToast("Application updated", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const stats = dashQuery.data?.stats;
  const recentJobs = dashQuery.data?.recent_jobs ?? [];
  const recentApps = dashQuery.data?.recent_applications ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-brand-text">
          {t("employer.welcome", {
            name: profile?.employer_profile?.business_name || profile?.user.name || "Employer",
          })}
        </h1>
      </div>

      {/* Primary Voice & Manual Job Posting CTAs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          to="/employer/post?mode=voice"
          className="min-h-[64px] rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white p-4 flex items-center gap-3 shadow-sm"
        >
          <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Mic className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-extrabold text-base">{t("employer.voicePostBtn")}</p>
            <p className="text-xs text-emerald-100">हिन्दी / मराठी / English</p>
          </div>
        </Link>

        <Link
          to="/employer/post?mode=manual"
          className="min-h-[64px] rounded-2xl bg-white hover:bg-brand-amberSoft/40 border-2 border-brand-amber text-brand-text p-4 flex items-center gap-3 shadow-sm"
        >
          <span className="w-11 h-11 rounded-xl bg-brand-amberSoft text-amber-900 flex items-center justify-center shrink-0">
            <PlusCircle className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-extrabold text-base">{t("employer.manualPostBtn")}</p>
            <p className="text-xs text-brand-muted">{t("nav.postJob")}</p>
          </div>
        </Link>
      </div>

      {/* Real DB-backed KPIs */}
      <section aria-label="Employer statistics" className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-white border border-brand-border p-3.5 text-center shadow-sm">
          <Briefcase className="w-5 h-5 text-brand-primary mx-auto mb-1" aria-hidden="true" />
          <p className="text-2xl font-extrabold text-brand-text">{stats?.active_jobs ?? 0}</p>
          <p className="text-xs text-brand-muted">{t("employer.activeJobs")}</p>
        </div>

        <div className="rounded-2xl bg-white border border-brand-border p-3.5 text-center shadow-sm">
          <Users className="w-5 h-5 text-brand-primary mx-auto mb-1" aria-hidden="true" />
          <p className="text-2xl font-extrabold text-brand-text">{stats?.total_applications ?? 0}</p>
          <p className="text-xs text-brand-muted">{t("employer.totalApps")}</p>
        </div>

        <div className="rounded-2xl bg-white border border-brand-border p-3.5 text-center shadow-sm">
          <Clock className="w-5 h-5 text-brand-amber mx-auto mb-1" aria-hidden="true" />
          <p className="text-2xl font-extrabold text-brand-text">{stats?.pending_applications ?? 0}</p>
          <p className="text-xs text-brand-muted">{t("employer.pendingApps")}</p>
        </div>
      </section>

      {/* Recent Jobs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-brand-text">{t("employer.recentJobs")}</h2>
          <Link to="/employer/jobs" className="text-sm font-bold text-brand-primary">
            {t("worker.seeAll")}
          </Link>
        </div>

        {recentJobs.length === 0 ? (
          <div className="rounded-2xl bg-white border border-brand-border p-5 text-sm text-brand-muted">
            {t("employer.noJobsYet")}
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl bg-white border border-brand-border p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-brand-text truncate">{job.title}</p>
                  <p className="text-xs text-brand-muted">
                    {job.city} • ₹{job.wage_amount}{t(`wageFreq.${job.wage_frequency}`)} •{" "}
                    {t("worker.vacanciesLeft", { count: job.vacancies })}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={job.status} />
                  <Link
                    to={`/employer/applicants?jobId=${job.id}`}
                    className="min-h-[44px] inline-flex items-center rounded-xl border border-brand-border px-3 text-xs font-bold text-brand-primary"
                  >
                    {t("employer.viewApplicants")} ({job.applicant_count ?? 0})
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Applicants */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-brand-text">{t("employer.recentApplicants")}</h2>
          <Link to="/employer/applicants" className="text-sm font-bold text-brand-primary">
            {t("worker.seeAll")}
          </Link>
        </div>

        {recentApps.length === 0 ? (
          <div className="rounded-2xl bg-white border border-brand-border p-5 text-sm text-brand-muted">
            {t("employer.noApplicantsYet")}
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentApps.slice(0, 5).map((app) => (
              <div
                key={app.id}
                className="rounded-2xl bg-white border border-brand-border p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-brand-text">{app.worker_name}</p>
                    <p className="text-xs text-brand-muted">{app.job_title}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
                {app.message && <p className="text-sm text-brand-text">“{app.message}”</p>}
                {(app.status === "applied" || app.status === "under_review") && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ appId: app.id, status: "accepted" })}
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-brand-primary text-white px-3.5 text-xs font-bold"
                    >
                      <Check className="w-4 h-4" /> {t("employer.accept")}
                    </button>
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ appId: app.id, status: "rejected" })}
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-red-200 text-brand-error px-3.5 text-xs font-bold"
                    >
                      <X className="w-4 h-4" /> {t("employer.reject")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
