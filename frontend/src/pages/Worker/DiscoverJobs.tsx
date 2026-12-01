import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic, Search, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { JobCard } from "../../components/Jobs/JobCard";
import { VoiceCapturePanel } from "../../components/Voice/VoiceCapturePanel";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";
import type { Job } from "../../types/api";

export function DiscoverJobs() {
  const { t } = useTranslation();
  const { config, language } = useApp();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    searchParams.get("q") || searchParams.get("search") || ""
  );
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [minWage, setMinWage] = useState(searchParams.get("min_wage") || "");
  const [employmentType, setEmploymentType] = useState(searchParams.get("employment_type") || "");
  const [startDate, setStartDate] = useState(searchParams.get("start_date") || "");
  const [maxDistance, setMaxDistance] = useState(searchParams.get("max_distance_km") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort_by") || "relevance");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  // Sync URL params when navigating from WorkerHome
  useEffect(() => {
    setCategory(searchParams.get("category") || "");
    setCity(searchParams.get("city") || "");
    setMinWage(searchParams.get("min_wage") || "");
    setEmploymentType(searchParams.get("employment_type") || "");
    setStartDate(searchParams.get("start_date") || "");
    setDebouncedSearch(searchParams.get("search") || "");
    setSearchInput(searchParams.get("q") || searchParams.get("search") || "");
    setPage(1);
  }, [searchParams]);

  // Debounce manual typing in search bar when user edits directly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!searchParams.get("q")) {
        setDebouncedSearch(searchInput.trim());
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchParams]);

  const jobsQuery = useQuery({
    queryKey: [
      "jobs",
      { category, city, minWage, employmentType, startDate, maxDistance, debouncedSearch, sortBy, page },
    ],
    queryFn: () =>
      api.listJobs({
        category,
        city,
        min_wage: minWage ? Number(minWage) : undefined,
        employment_type: employmentType,
        start_date: startDate,
        max_distance_km: maxDistance ? Number(maxDistance) : undefined,
        search: debouncedSearch,
        sort_by: sortBy,
        page,
        page_size: 12,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: async (job: Job) => (job.is_saved ? api.unsaveJob(job.id) : api.saveJob(job.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const handleSmartSearch = async (text: string) => {
    setSearchInput(text);
    setShowVoiceModal(false);
    try {
      const parsed = await api.parseVoiceSearch(text, language);
      const next = new URLSearchParams();
      if (parsed.extracted.category) next.set("category", String(parsed.extracted.category));
      if (parsed.extracted.city) next.set("city", String(parsed.extracted.city));
      if (parsed.extracted.min_wage) next.set("min_wage", String(parsed.extracted.min_wage));
      if (parsed.extracted.employment_type) next.set("employment_type", String(parsed.extracted.employment_type));
      if (parsed.extracted.availability_date) next.set("start_date", String(parsed.extracted.availability_date));
      if (!parsed.extracted.category && !parsed.extracted.city && !parsed.extracted.min_wage) {
        next.set("search", text);
      }
      next.set("q", text);
      setSearchParams(next);
    } catch {
      setDebouncedSearch(text);
    }
  };

  const clearAllFilters = () => {
    setCategory("");
    setCity("");
    setMinWage("");
    setEmploymentType("");
    setStartDate("");
    setMaxDistance("");
    setSearchInput("");
    setDebouncedSearch("");
    setSortBy("relevance");
    setSearchParams({});
  };

  const items = jobsQuery.data?.items ?? [];
  const alternatives = jobsQuery.data?.alternatives ?? [];
  const total = jobsQuery.data?.total ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-brand-text">{t("nav.findJobs")}</h1>
        <span className="text-xs font-semibold text-brand-muted">
          {total} {total === 1 ? "job" : "jobs"}
        </span>
      </div>

      {/* Smart Search Bar + Mic + Filter Toggle */}
      <div className="flex items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchInput.trim()) {
              handleSmartSearch(searchInput.trim());
            } else {
              clearAllFilters();
            }
          }}
          className="flex-1 flex items-center rounded-2xl bg-white border border-brand-border px-3 min-h-[48px] shadow-sm"
        >
          <Search className="w-5 h-5 text-brand-muted shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (searchParams.get("q")) {
                const copy = new URLSearchParams(searchParams);
                copy.delete("q");
                setSearchParams(copy, { replace: true });
              }
            }}
            placeholder={t("worker.searchPlaceholder")}
            aria-label={t("nav.findJobs")}
            className="w-full px-2.5 py-2 text-sm bg-transparent focus:outline-none"
          />
        </form>

        <button
          type="button"
          onClick={() => setShowVoiceModal((v) => !v)}
          aria-label={t("voice.tapToSpeak")}
          className="min-w-[48px] min-h-[48px] rounded-2xl bg-brand-primary text-white flex items-center justify-center shadow-sm hover:bg-brand-primaryDark"
        >
          <Mic className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="min-w-[48px] min-h-[48px] rounded-2xl bg-white border border-brand-border px-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-text hover:bg-slate-50"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("worker.filters")}</span>
        </button>
      </div>

      {showVoiceModal && (
        <div className="rounded-3xl bg-white border border-brand-border p-4 shadow-md">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowVoiceModal(false)}
              aria-label="Close voice search"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-brand-muted hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <VoiceCapturePanel
            compact
            actionLabel={t("voice.searchJobsBtn")}
            placeholder={t("worker.searchPlaceholder")}
            onSubmitText={handleSmartSearch}
          />
        </div>
      )}

      {/* Expandable Filters Panel */}
      {showFilters && (
        <div className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="filter-cat" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.category")}
              </label>
              <select
                id="filter-cat"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              >
                <option value="">{t("worker.allCategories")}</option>
                {config?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(`categories.${c.id}`, c.label)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-city" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.locationLabel")}
              </label>
              <select
                id="filter-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              >
                <option value="">{t("worker.allCities")}</option>
                {config?.cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-wage" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.minWage")}
              </label>
              <input
                id="filter-wage"
                type="number"
                min={0}
                value={minWage}
                onChange={(e) => {
                  setMinWage(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 700"
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.employmentType")}
              </label>
              <select
                id="filter-type"
                value={employmentType}
                onChange={(e) => {
                  setEmploymentType(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              >
                <option value="">{t("worker.allTypes")}</option>
                <option value="daily">{t("empType.daily")}</option>
                <option value="temporary">{t("empType.temporary")}</option>
                <option value="permanent">{t("empType.permanent")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-dist" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.maxDistance")}
              </label>
              <select
                id="filter-dist"
                value={maxDistance}
                onChange={(e) => {
                  setMaxDistance(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              >
                <option value="">{t("worker.anyDistance")}</option>
                <option value="5">5 km</option>
                <option value="15">15 km</option>
                <option value="30">30 km</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-date" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.startDate")}
              </label>
              <input
                id="filter-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs font-semibold text-brand-muted mb-1">
                {t("worker.sortBy")}
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
              >
                <option value="relevance">{t("worker.sortRelevance")}</option>
                <option value="wage">{t("worker.sortWage")}</option>
                <option value="distance">{t("worker.sortDistance")}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-[44px] rounded-xl border border-brand-border px-4 text-sm font-semibold text-brand-text hover:bg-slate-50"
            >
              {t("worker.clearFilters")}
            </button>
          </div>
        </div>
      )}

      {/* Results List */}
      {jobsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-white border border-brand-border animate-pulse" />
          ))}
        </div>
      ) : jobsQuery.isError ? (
        <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-brand-error">
          {jobsQuery.error instanceof Error ? jobsQuery.error.message : "Failed to load jobs."}
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((job) => (
            <JobCard key={job.id} job={job} onToggleSave={(j) => saveMutation.mutate(j)} />
          ))}
          {total > 12 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] rounded-xl border border-brand-border bg-white px-4 text-sm font-semibold disabled:opacity-50"
              >
                {t("onboarding.back")}
              </button>
              <span className="text-sm font-medium text-brand-muted">
                Page {page} / {Math.ceil(total / 12)}
              </span>
              <button
                type="button"
                disabled={page >= Math.ceil(total / 12)}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[44px] rounded-xl border border-brand-border bg-white px-4 text-sm font-semibold disabled:opacity-50"
              >
                {t("onboarding.continue")}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-brand-border p-6 text-center">
            <p className="text-base font-bold text-brand-text">{t("worker.noJobsFound")}</p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-3 min-h-[44px] rounded-xl bg-brand-primary text-white px-4 py-2 text-sm font-semibold"
            >
              {t("worker.clearFilters")}
            </button>
          </div>

          {alternatives.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-brand-text">
                {t("worker.alternativesTitle")}
              </h2>
              {alternatives.map((job) => (
                <JobCard key={job.id} job={job} onToggleSave={(j) => saveMutation.mutate(j)} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
