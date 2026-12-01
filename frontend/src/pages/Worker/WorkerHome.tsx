import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Bookmark } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { JobCard } from "../../components/Jobs/JobCard";
import { CategoryIcon } from "../../components/UI/CategoryIcon";
import { VoiceCapturePanel } from "../../components/Voice/VoiceCapturePanel";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";
import type { Job } from "../../types/api";

const POPULAR_CATEGORIES = [
  "construction",
  "electrician",
  "warehouse",
  "delivery",
  "domestic_help",
  "painter",
  "carpenter",
  "shop_assistant",
];

const SAMPLE_QUERIES_BY_LANG: Record<string, string[]> = {
  "hi-IN": [
    "मुझे पुणे में मजदूरी का काम चाहिए।",
    "मुझे 700 रुपये रोज का काम चाहिए।",
    "Find construction work near me.",
  ],
  "mr-IN": [
    "मला शिरपूरमध्ये इलेक्ट्रिशियनचे काम पाहिजे.",
    "मला उद्यापासून काम पाहिजे.",
    "मुझे पुणे में मजदूरी का काम चाहिए।",
  ],
  "en-IN": [
    "Find construction work near me.",
    "मुझे पुणे में मजदूरी का काम चाहिए।",
    "मला शिरपूरमध्ये इलेक्ट्रिशियनचे काम पाहिजे.",
  ],
};

export function WorkerHome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, language, recentlyViewed } = useApp();
  const { showToast } = useToast();
  const [parsing, setParsing] = useState(false);

  const dashboardQuery = useQuery({
    queryKey: ["worker-dashboard", profile?.user.id, profile?.user.city],
    queryFn: () => api.getWorkerDashboard(),
    enabled: Boolean(profile),
  });

  const saveMutation = useMutation({
    mutationFn: async (job: Job) =>
      job.is_saved ? api.unsaveJob(job.id) : api.saveJob(job.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const handleVoiceOrTextSearch = async (queryText: string) => {
    setParsing(true);
    try {
      const parsed = await api.parseVoiceSearch(queryText, language);
      api.logEvent("text_search_completed", { language });
      const params = new URLSearchParams();
      if (parsed.extracted.category) params.set("category", String(parsed.extracted.category));
      if (parsed.extracted.city) params.set("city", String(parsed.extracted.city));
      if (parsed.extracted.min_wage) params.set("min_wage", String(parsed.extracted.min_wage));
      if (parsed.extracted.employment_type) params.set("employment_type", String(parsed.extracted.employment_type));
      if (parsed.extracted.availability_date) params.set("start_date", String(parsed.extracted.availability_date));
      if (!parsed.extracted.category && !parsed.extracted.city && !parsed.extracted.min_wage) {
        params.set("search", queryText);
      }
      params.set("q", queryText);
      navigate(`/worker/jobs?${params.toString()}`);
    } catch {
      navigate(`/worker/jobs?search=${encodeURIComponent(queryText)}`);
    } finally {
      setParsing(false);
    }
  };

  const samples = SAMPLE_QUERIES_BY_LANG[language] || SAMPLE_QUERIES_BY_LANG["hi-IN"];
  const recommended = dashboardQuery.data?.recommended_jobs ?? [];

  return (
    <div className="space-y-6">
      {/* Greeting & Saved Shortcut */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-brand-muted">
          {t("worker.greeting", { name: profile?.user.name || "Friend" })}
        </p>
        <Link
          to="/worker/saved"
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-border px-3 py-1.5 min-h-[44px] text-xs font-semibold text-brand-text hover:bg-brand-primarySoft/40"
        >
          <Bookmark className="w-4 h-4 text-brand-amber" aria-hidden="true" />
          {t("nav.saved")} ({dashboardQuery.data?.stats.saved_count ?? 0})
        </Link>
      </div>

      {/* Hero Voice Search Section (matches uploaded mockup) */}
      <section className="rounded-3xl bg-white border border-brand-border p-5 sm:p-6 shadow-sm text-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text leading-tight">
          {t("worker.heroPrompt")}
        </h1>
        <p className="mt-1 text-base text-brand-muted">{t("worker.heroSubprompt")}</p>

        <div className="mt-3">
          <VoiceCapturePanel
            actionLabel={t("voice.searchJobsBtn")}
            placeholder={t("worker.searchPlaceholder")}
            sampleQueries={samples}
            onSubmitText={handleVoiceOrTextSearch}
            isSubmitting={parsing}
          />
        </div>
      </section>

      {/* Quick Categories */}
      <section aria-labelledby="quick-cat-heading">
        <h2 id="quick-cat-heading" className="text-base font-bold text-brand-text mb-3">
          {t("worker.quickCategories")}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {POPULAR_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/worker/jobs?category=${cat}`}
              className="min-h-[52px] min-w-0 rounded-2xl bg-white border border-brand-border px-2.5 sm:px-3 py-2.5 flex items-center gap-2 hover:border-brand-primary hover:bg-brand-primarySoft/30 transition-colors shadow-sm"
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-brand-primarySoft text-brand-primary flex items-center justify-center shrink-0">
                <CategoryIcon category={cat} className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-brand-text leading-tight break-words min-w-0">
                {t(`categories.${cat}`)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Nearby Recommended Jobs */}
      <section aria-labelledby="nearby-jobs-heading">
        <div className="flex items-center justify-between mb-3">
          <h2 id="nearby-jobs-heading" className="text-lg font-extrabold text-brand-text">
            {t("worker.nearbyJobs")}
          </h2>
          <Link
            to="/worker/jobs"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-primary hover:underline min-h-[44px]"
          >
            {t("worker.seeAll")} <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {dashboardQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-brand-border animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {recommended.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onToggleSave={(j) => saveMutation.mutate(j)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section aria-labelledby="recent-viewed-heading">
          <h2 id="recent-viewed-heading" className="text-base font-bold text-brand-text mb-3">
            {t("worker.recentlyViewed")}
          </h2>
          <div className="space-y-2.5">
            {recentlyViewed.slice(0, 3).map((job) => (
              <JobCard key={`recent-${job.id}`} job={job} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
