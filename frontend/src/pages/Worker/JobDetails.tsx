import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Mic,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

import { CategoryIcon } from "../../components/UI/CategoryIcon";
import { StatusBadge } from "../../components/UI/StatusBadge";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import { useVoiceRecognition } from "../../hooks/useVoiceRecognition";
import { api } from "../../services/api";

export function JobDetails() {
  const { id } = useParams();
  const jobId = Number(id);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, language, autoSpeak, recordViewedJob } = useApp();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();
  const tts = useSpeechSynthesis();
  const noteVoice = useVoiceRecognition(language);

  const [showApplyForm, setShowApplyForm] = useState(false);
  const [applicantName, setApplicantName] = useState(profile?.user.name || "");
  const [contactPhone, setContactPhone] = useState(profile?.user.phone || "");
  const [availabilityDate, setAvailabilityDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [message, setMessage] = useState("");
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  const jobQuery = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => api.getJob(jobId),
    enabled: Number.isFinite(jobId) && jobId > 0,
  });

  useEffect(() => {
    if (jobQuery.data) {
      recordViewedJob(jobQuery.data);
    }
  }, [jobQuery.data, recordViewedJob]);

  useEffect(() => {
    if (noteVoice.transcript) {
      setMessage(noteVoice.transcript);
    }
  }, [noteVoice.transcript]);

  const saveMutation = useMutation({
    mutationFn: async () =>
      jobQuery.data?.is_saved ? api.unsaveJob(jobId) : api.saveJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", jobId] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      api.applyForJob(jobId, {
        applicant_name: applicantName,
        contact_phone: contactPhone,
        availability_date: availabilityDate,
        message,
      }),
    onSuccess: () => {
      setAppliedSuccess(true);
      setShowApplyForm(false);
      queryClient.invalidateQueries({ queryKey: ["job", jobId] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
      showToast(t("apply.successTitle"), "success");
      if (autoSpeak) {
        tts.speak(t("apply.successBody"), language);
      }
    },
    onError: (err: Error) => {
      showToast(err.message, "error");
    },
  });

  if (jobQuery.isLoading) {
    return <div className="h-64 rounded-3xl bg-white border border-brand-border animate-pulse" />;
  }

  if (jobQuery.isError || !jobQuery.data) {
    return (
      <div className="rounded-2xl bg-white border border-brand-border p-6 text-center">
        <p className="text-brand-error font-semibold">Job could not be loaded.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 min-h-[44px] rounded-xl bg-brand-primary text-white px-4 py-2 text-sm font-semibold"
        >
          {t("onboarding.back")}
        </button>
      </div>
    );
  }

  const job = jobQuery.data;
  const wageText = `₹${job.wage_amount.toLocaleString("en-IN")}${t(`wageFreq.${job.wage_frequency}`)}`;

  const handleListen = () => {
    if (tts.isSpeaking) {
      tts.stop();
      return;
    }
    const text = `${job.title}. ${job.employer_name}. ${wageText}. ${job.city}. ${job.description}`;
    const res = tts.speak(text, language);
    if (!res.ok) {
      showToast(
        res.reason === "missing_voice"
          ? t("voice.ttsMissingVoice", { lang: language })
          : t("voice.ttsUnsupported"),
        "info"
      );
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${job.title} — ${wageText}`,
          text: `${job.title} in ${job.city} (${wageText}) on KaamKiBaat`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t("worker.linkCopied"), "success");
    } catch {
      showToast(shareUrl, "info");
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-brand-muted hover:text-brand-text"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        {t("onboarding.back")}
      </button>

      <article className="rounded-3xl bg-white border border-brand-border p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-primarySoft text-brand-primary flex items-center justify-center shrink-0">
              <CategoryIcon category={job.category} className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-brand-text leading-snug">{job.title}</h1>
              <p className="text-sm font-medium text-brand-muted">{job.employer_name}</p>
            </div>
          </div>
          <StatusBadge status={job.status} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-bg p-4">
          <div>
            <p className="text-2xl font-extrabold text-brand-primary">{wageText}</p>
            <p className="text-xs font-medium text-brand-muted mt-0.5">
              {t(`empType.${job.employment_type}`, job.employment_type)}
            </p>
          </div>
          <div className="text-right">
            <p className="inline-flex items-center gap-1 text-sm font-semibold text-brand-text">
              <MapPin className="w-4 h-4 text-brand-primary" aria-hidden="true" />
              {job.locality ? `${job.locality}, ${job.city}` : job.city}
            </p>
            {job.distance_type === "exact_coords" && job.distance_km !== null && (
              <p className="text-xs text-brand-muted">
                {t("worker.exactDistance", { km: job.distance_km })}
              </p>
            )}
          </div>
        </div>

        {/* Prominent Listen & Share actions */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleListen}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-primarySoft text-brand-primary font-bold px-4 py-2.5 hover:bg-emerald-200/70"
          >
            {tts.isSpeaking ? (
              <VolumeX className="w-5 h-5 text-brand-error" aria-hidden="true" />
            ) : (
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            )}
            {tts.isSpeaking ? t("voice.stopListening") : t("voice.listenJobDetails")}
          </button>

          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            aria-pressed={job.is_saved}
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-brand-border bg-white px-4 font-semibold text-brand-text"
          >
            <Bookmark
              className={`w-5 h-5 ${job.is_saved ? "fill-amber-500 text-amber-600" : ""}`}
              aria-hidden="true"
            />
            {job.is_saved ? t("worker.saved") : t("worker.save")}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={t("worker.share")}
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-2xl border border-brand-border bg-white px-3 text-brand-text"
          >
            <Share2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Match score explanation */}
        {job.match_score !== null && job.match_score !== undefined && (
          <div className="rounded-2xl border border-amber-200 bg-brand-amberSoft/50 p-4">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <Sparkles className="w-4 h-4 text-brand-amber" aria-hidden="true" />
              <span>{t("worker.matchScore", { score: job.match_score })} — {t("worker.whyMatched")}</span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-amber-950/90 list-disc list-inside">
              {job.match_reasons.map((r) => (
                <li key={r}>{t(`reasons.${r}`, r)}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-base text-brand-text leading-relaxed whitespace-pre-line">
          {job.description}
        </p>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-primary" aria-hidden="true" />
            <dt className="text-brand-muted">Vacancies:</dt>
            <dd className="font-semibold">{job.vacancies}</dd>
          </div>
          {(job.work_start_time || job.work_end_time) && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-primary" aria-hidden="true" />
              <dt className="text-brand-muted">Timing:</dt>
              <dd className="font-semibold">
                {job.work_start_time} – {job.work_end_time}
              </dd>
            </div>
          )}
          {job.start_date && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-primary" aria-hidden="true" />
              <dt className="text-brand-muted">Start:</dt>
              <dd className="font-semibold">{job.start_date}</dd>
            </div>
          )}
          {job.experience_required && (
            <div>
              <dt className="inline text-brand-muted">Experience: </dt>
              <dd className="inline font-semibold">{job.experience_required}</dd>
            </div>
          )}
          {job.skills_required && (
            <div className="sm:col-span-2">
              <dt className="inline text-brand-muted">Skills: </dt>
              <dd className="inline font-semibold">{job.skills_required}</dd>
            </div>
          )}
        </dl>

        {/* Application Section */}
        {appliedSuccess || job.has_applied ? (
          <div className="rounded-2xl bg-brand-primarySoft border border-emerald-300 p-4 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-brand-primary shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold text-brand-primary">{t("apply.successTitle")}</p>
              <p className="text-sm text-brand-text">
                {job.application_status
                  ? `${t(`status.${job.application_status}`)} — ${t("apply.successBody")}`
                  : t("apply.successBody")}
              </p>
            </div>
          </div>
        ) : showApplyForm ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyMutation.mutate();
            }}
            className="rounded-2xl border-2 border-brand-primary bg-brand-bg p-4 space-y-3"
          >
            <h2 className="text-lg font-extrabold text-brand-text">{t("apply.title")}</h2>

            <div>
              <label htmlFor="apply-name" className="block text-sm font-semibold mb-1">
                {t("apply.yourName")}
              </label>
              <input
                id="apply-name"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-brand-border bg-white px-3 text-base"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="apply-phone" className="block text-sm font-semibold mb-1">
                  {t("apply.contactPhone")}
                </label>
                <input
                  id="apply-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border bg-white px-3 text-base"
                />
              </div>
              <div>
                <label htmlFor="apply-date" className="block text-sm font-semibold mb-1">
                  {t("apply.availability")}
                </label>
                <input
                  id="apply-date"
                  type="date"
                  value={availabilityDate}
                  onChange={(e) => setAvailabilityDate(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border bg-white px-3 text-base"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="apply-msg" className="block text-sm font-semibold">
                  {t("apply.voiceNote")}
                </label>
                {noteVoice.isSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      noteVoice.state === "listening" ? noteVoice.stop() : noteVoice.start()
                    }
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-brand-primarySoft px-2.5 text-xs font-bold text-brand-primary"
                  >
                    {noteVoice.state === "listening" ? (
                      <>
                        <Square className="w-3.5 h-3.5" /> {t("voice.stop")}
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" /> {t("voice.tapToSpeak")}
                      </>
                    )}
                  </button>
                )}
              </div>
              <textarea
                id="apply-msg"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-base"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowApplyForm(false)}
                className="min-h-[48px] rounded-xl border border-brand-border bg-white px-4 font-semibold"
              >
                {t("onboarding.back")}
              </button>
              <button
                type="submit"
                disabled={!isOnline || applyMutation.isPending}
                className="flex-1 min-h-[48px] rounded-xl bg-brand-primary hover:bg-brand-primaryDark disabled:opacity-50 text-white font-bold"
              >
                {applyMutation.isPending ? t("apply.submitting") : t("apply.submit")}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            disabled={!isOnline || job.status !== "open" || job.vacancies <= 0}
            onClick={() => setShowApplyForm(true)}
            className="w-full min-h-[52px] rounded-2xl bg-brand-primary hover:bg-brand-primaryDark disabled:opacity-50 text-white text-lg font-bold shadow-sm"
          >
            {t("worker.applyNow")}
          </button>
        )}
      </article>

      {/* Safety Notice */}
      <aside className="rounded-2xl bg-white border border-brand-border p-4 space-y-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-brand-text">
          <ShieldAlert className="w-4 h-4 text-brand-amber" aria-hidden="true" />
          {t("worker.safetyTitle")}
        </h2>
        <ul className="text-xs text-brand-muted space-y-1 list-disc list-inside">
          <li>{t("worker.safety1")}</li>
          <li>{t("worker.safety2")}</li>
          <li>{t("worker.safety3")}</li>
        </ul>
      </aside>
    </div>
  );
}
