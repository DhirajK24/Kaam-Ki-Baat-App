import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { JobCard } from "../../components/Jobs/JobCard";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";
import type { Job } from "../../types/api";

export function SavedJobs() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const savedQuery = useQuery({
    queryKey: ["saved-jobs"],
    queryFn: () => api.getSavedJobs(),
  });

  const unsaveMutation = useMutation({
    mutationFn: (job: Job) => api.unsaveJob(job.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const items = savedQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-brand-text">{t("nav.saved")}</h1>

      {savedQuery.isLoading ? (
        <div className="h-32 rounded-2xl bg-white border border-brand-border animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white border border-brand-border p-6 text-center space-y-3">
          <p className="text-sm text-brand-muted">{t("worker.noJobsFound")}</p>
          <Link
            to="/worker/jobs"
            className="inline-flex items-center justify-center min-h-[48px] rounded-2xl bg-brand-primary text-white font-bold px-5"
          >
            {t("nav.findJobs")}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((job) => (
            <JobCard key={job.id} job={job} onToggleSave={(j) => unsaveMutation.mutate(j)} />
          ))}
        </div>
      )}
    </div>
  );
}
