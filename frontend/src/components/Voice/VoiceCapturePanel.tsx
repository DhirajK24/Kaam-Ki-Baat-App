import { AlertCircle, CheckCircle2, Mic, RotateCcw, Search, Square } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useApp } from "../../context/AppContext";
import { useVoiceRecognition, type VoiceErrorCode } from "../../hooks/useVoiceRecognition";
import { api } from "../../services/api";

interface VoiceCapturePanelProps {
  actionLabel: string;
  placeholder: string;
  sampleQueries?: string[];
  onSubmitText: (text: string) => void;
  isSubmitting?: boolean;
  compact?: boolean;
}

function getErrorKey(code: VoiceErrorCode | null): string {
  switch (code) {
    case "unsupported":
      return "voice.unsupported";
    case "permission-denied":
      return "voice.permissionDenied";
    case "network":
      return "voice.networkError";
    default:
      return "voice.noSpeech";
  }
}

export function VoiceCapturePanel({
  actionLabel,
  placeholder,
  sampleQueries = [],
  onSubmitText,
  isSubmitting = false,
  compact = false,
}: VoiceCapturePanelProps) {
  const { t } = useTranslation();
  const { language } = useApp();
  const voice = useVoiceRecognition(language);

  const displayText = voice.interimTranscript
    ? `${voice.transcript} ${voice.interimTranscript}`.trim()
    : voice.transcript;

  const handleMicToggle = () => {
    if (voice.state === "listening") {
      voice.stop();
      if (voice.transcript.trim()) {
        api.logEvent("voice_search_completed", { language });
      }
    } else {
      api.logEvent("voice_search_started", { language });
      voice.start();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = voice.transcript.trim();
    if (!cleaned) return;
    onSubmitText(cleaned);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Large central microphone CTA */}
      <div className="relative flex flex-col items-center my-2">
        {voice.state === "listening" && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-brand-primarySoft mic-pulse-ring"
          />
        )}
        <button
          type="button"
          onClick={handleMicToggle}
          aria-label={
            voice.state === "listening" ? t("voice.stop") : t("voice.tapToSpeak")
          }
          className={`relative z-10 flex items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-brand-amber ${
            compact ? "w-20 h-20" : "w-32 h-32"
          } ${
            voice.state === "listening"
              ? "bg-brand-error text-white ring-8 ring-red-100"
              : "bg-brand-primary hover:bg-brand-primaryDark text-white ring-8 ring-brand-primarySoft"
          }`}
        >
          {voice.state === "listening" ? (
            <Square className={compact ? "w-7 h-7 fill-current" : "w-10 h-10 fill-current"} />
          ) : (
            <Mic className={compact ? "w-8 h-8" : "w-12 h-12"} />
          )}
        </button>
      </div>

      {/* Live status feedback */}
      <p
        aria-live="polite"
        className={`mt-2 text-base font-semibold text-center ${
          voice.state === "error"
            ? "text-brand-error"
            : voice.state === "listening"
            ? "text-brand-primary"
            : "text-brand-primary"
        }`}
      >
        {voice.state === "idle" && t("voice.tapToSpeak")}
        {voice.state === "listening" && t("voice.listening")}
        {voice.state === "processing" && t("voice.processing")}
        {voice.state === "success" && (
          <span className="inline-flex items-center gap-1.5 text-brand-primary">
            <CheckCircle2 className="w-4 h-4" /> {t("voice.success")}
          </span>
        )}
        {voice.state === "error" && (
          <span className="inline-flex items-center gap-1.5 text-brand-error">
            <AlertCircle className="w-4 h-4 shrink-0" /> {t(getErrorKey(voice.errorCode))}
          </span>
        )}
      </p>

      {/* Editable transcript + manual text fallback */}
      <form onSubmit={handleManualSubmit} className="w-full mt-4 space-y-3">
        <div>
          <label htmlFor="voice-transcript-input" className="block text-sm font-medium text-brand-muted mb-1">
            {t("voice.editHint")}
          </label>
          <textarea
            id="voice-transcript-input"
            rows={2}
            value={displayText}
            onChange={(e) => voice.setTranscript(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-2xl border border-brand-border bg-white px-4 py-3 text-base text-brand-text shadow-sm focus:border-brand-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!displayText.trim() || isSubmitting}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark disabled:opacity-50 px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors"
          >
            <Search className="w-5 h-5" aria-hidden="true" />
            {isSubmitting ? t("voice.processing") : actionLabel}
          </button>

          {(voice.transcript || voice.state === "error") && (
            <button
              type="button"
              onClick={voice.reset}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-brand-border bg-white px-4 py-3 text-sm font-semibold text-brand-text hover:bg-slate-50"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {t("voice.retry")}
            </button>
          )}
        </div>
      </form>

      {/* Sample clickable queries */}
      {sampleQueries.length > 0 && (
        <div className="w-full mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-2">
            {t("worker.trySaying")}
          </p>
          <div className="flex flex-wrap gap-2">
            {sampleQueries.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  voice.setTranscript(sample);
                  onSubmitText(sample);
                }}
                className="min-h-[44px] max-w-full rounded-2xl border border-brand-border bg-white px-3.5 py-2 text-left text-sm font-medium text-brand-text hover:border-brand-primary hover:bg-brand-primarySoft/40 transition-colors break-words"
              >
                “{sample}”
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-brand-muted text-center leading-relaxed">
        {t("voice.privacyNote")}
      </p>
    </div>
  );
}
