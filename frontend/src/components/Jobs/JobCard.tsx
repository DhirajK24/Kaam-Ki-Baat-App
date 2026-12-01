import { Bookmark, Clock, MapPin, Users, Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import type { Job } from "../../types/api";
import { CategoryIcon } from "../UI/CategoryIcon";
import { StatusBadge } from "../UI/StatusBadge";

interface JobCardProps {
  job: Job;
  onToggleSave?: (job: Job) => void;
  compact?: boolean;
}

export function JobCard({ job, onToggleSave, compact = false }: JobCardProps) {
  const { t } = useTranslation();
  const { language } = useApp();
  const { showToast } = useToast();
  const tts = useSpeechSynthesis();

  const wageText = `₹${job.wage_amount.toLocaleString("en-IN")}${t(`wageFreq.${job.wage_frequency}`)}`;

  const locationLabel =
    job.distance_type === "exact_coords" && job.distance_km !== null && job.distance_km !== undefined
      ? t("worker.exactDistance", { km: job.distance_km })
      : job.locality
      ? `${job.locality}, ${job.city}`
      : job.city;

  const handleListen = (e: React.MouseEvent) => {
    e.preventDefault();
    if (tts.isSpeaking) {
      tts.stop();
      return;
    }
    const speechText = `${job.title}. ${wageText}. ${job.city}. ${job.description}`;
    const res = tts.speak(speechText, language);
    if (!res.ok) {
      showToast(
        res.reason === "missing_voice"
          ? t("voice.ttsMissingVoice", { lang: language })
          : t("voice.ttsUnsupported"),
        "info"
      );
    }
  };

  return (
    <article className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-brand-primarySoft text-brand-primary flex items-center justify-center shrink-0">
            <CategoryIcon category={job.category} className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/worker/jobs/${job.id}`}
                className="text-lg font-bold text-brand-text hover:text-brand-primary leading-snug"
              >
                {job.title}
              </Link>
              {job.is_demo && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-brand-muted">
                  {t("app.demoBadge")}
                </span>
              )}
            </div>
            <p className="text-sm text-brand-muted truncate">{job.employer_name}</p>
          </div>
        </div>

        {job.match_score !== null && job.match_score !== undefined && (
          <span className="shrink-0 rounded-full bg-brand-amberSoft text-amber-900 border border-amber-300 px-2.5 py-1 text-xs font-bold">
            {t("worker.matchScore", { score: job.match_score })}
          </span>
        )}
      </div>

      {/* Wage & Location row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-lg font-extrabold text-brand-primary">{wageText}</span>
        <span className="inline-flex items-center gap-1 text-sm text-brand-muted">
          <MapPin className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
          {locationLabel}
        </span>
      </div>

      {!compact && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-brand-muted">
          {(job.work_start_time || job.work_end_time) && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {job.work_start_time || ""} {job.work_end_time ? `– ${job.work_end_time}` : ""}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            {t("worker.vacanciesLeft", { count: job.vacancies })}
          </span>
          <span className="rounded-md bg-brand-bg px-2 py-0.5 font-medium text-brand-text">
            {t(`empType.${job.employment_type}`, job.employment_type)}
          </span>
          {job.has_applied && job.application_status && (
            <StatusBadge status={job.application_status} />
          )}
        </div>
      )}

      {/* Actions */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={handleListen}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg px-3 py-2 text-sm font-semibold text-brand-text hover:bg-brand-primarySoft/50"
        >
          {tts.isSpeaking ? (
            <VolumeX className="w-4 h-4 text-brand-error" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-brand-primary" aria-hidden="true" />
          )}
          {tts.isSpeaking ? t("voice.stopListening") : t("voice.listen")}
        </button>

        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job)}
            aria-pressed={job.is_saved}
            className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
              job.is_saved
                ? "border-brand-amber bg-brand-amberSoft text-amber-900"
                : "border-brand-border bg-white text-brand-text hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`w-4 h-4 ${job.is_saved ? "fill-amber-600 text-amber-700" : ""}`}
              aria-hidden="true"
            />
            {job.is_saved ? t("worker.saved") : t("worker.save")}
          </button>
        )}

        <Link
          to={`/worker/jobs/${job.id}`}
          className="ml-auto min-h-[44px] inline-flex items-center justify-center rounded-xl bg-brand-primary hover:bg-brand-primaryDark px-4 py-2 text-sm font-bold text-white"
        >
          {job.has_applied ? t("worker.applied") : t("worker.applyNow")}
        </Link>
      </div>
    </article>
  );
}
