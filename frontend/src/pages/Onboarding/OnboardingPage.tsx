import { useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Check, HardHat, Mic, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Logo } from "../../components/UI/Logo";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import type { LanguageCode, RoleType } from "../../types/api";

const LANG_CARDS: Array<{
  code: LanguageCode;
  native: string;
  sub: string;
  sample: string;
}> = [
  {
    code: "hi-IN",
    native: "हिन्दी",
    sub: "Hindi",
    sample: "नमस्ते, KaamKiBaat में आपका स्वागत है। बोलकर अपने पास का काम खोजें।",
  },
  {
    code: "mr-IN",
    native: "मराठी",
    sub: "Marathi",
    sample: "नमस्कार, KaamKiBaat मध्ये तुमचे स्वागत आहे. बोलून जवळचे काम शोधा.",
  },
  {
    code: "en-IN",
    native: "English",
    sub: "English (India)",
    sample: "Welcome to KaamKiBaat. Speak to find daily-wage and gig jobs near you.",
  },
];

export function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language, setLanguage, startDemoSession } = useApp();
  const { showToast } = useToast();
  const tts = useSpeechSynthesis();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedCity, setSelectedCity] = useState("Pune");
  const [submitting, setSubmitting] = useState(false);

  const handleSelectLanguage = async (lang: LanguageCode) => {
    await setLanguage(lang);
  };

  const handleAudioPreview = (e: React.MouseEvent, lang: LanguageCode, sample: string) => {
    e.stopPropagation();
    const res = tts.speak(sample, lang);
    if (!res.ok) {
      showToast(
        res.reason === "missing_voice"
          ? t("voice.ttsMissingVoice", { lang })
          : t("voice.ttsUnsupported"),
        "info"
      );
    }
  };

  const handleChooseRole = async (role: RoleType) => {
    setSubmitting(true);
    try {
      await startDemoSession({
        role,
        preferred_language: language,
        city: selectedCity,
      });
      navigate(role === "employer" ? "/employer" : "/worker", { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not start session", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-brand-border shadow-md p-6 sm:p-8">
        {/* Progress dots */}
        <div className="flex items-center justify-between mb-6">
          <Logo />
          <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`h-2.5 rounded-full transition-all ${
                  s === step ? "w-6 bg-brand-primary" : "w-2.5 bg-brand-primarySoft"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="text-center space-y-5">
            <div className="mx-auto w-24 h-24 rounded-full bg-brand-primarySoft flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-brand-primary text-white flex items-center justify-center shadow">
                <Mic className="w-8 h-8" aria-hidden="true" />
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-brand-text leading-tight">
                {t("onboarding.welcomeTitle")}
              </h1>
              <p className="mt-2 text-base font-semibold text-brand-primary">
                {t("app.tagline")}
              </p>
              <p className="mt-1 text-sm text-brand-muted">{t("app.subtagline")}</p>
            </div>

            <p className="text-sm text-brand-muted leading-relaxed">
              {t("onboarding.welcomeBody")}
            </p>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white text-base font-bold shadow-sm"
            >
              <span>{t("onboarding.startBtn")}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-brand-text">
                {t("onboarding.chooseLangTitle")}
              </h1>
              <p className="mt-1 text-sm text-brand-muted">
                {t("onboarding.chooseLangSubtitle")}
              </p>
            </div>

            <div className="space-y-3" role="radiogroup" aria-label={t("onboarding.chooseLangTitle")}>
              {LANG_CARDS.map((card) => {
                const selected = language === card.code;
                return (
                  <div
                    key={card.code}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    onClick={() => handleSelectLanguage(card.code)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectLanguage(card.code);
                      }
                    }}
                    className={`w-full rounded-2xl border-2 p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors min-h-[64px] ${
                      selected
                        ? "border-brand-primary bg-brand-primarySoft/50"
                        : "border-brand-border bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                          selected
                            ? "bg-brand-primary border-brand-primary text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {selected && <Check className="w-4 h-4" aria-hidden="true" />}
                      </span>
                      <div>
                        <p className="text-lg font-bold text-brand-text">{card.native}</p>
                        <p className="text-xs text-brand-muted">{card.sub}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleAudioPreview(e, card.code, card.sample)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-brand-bg border border-brand-border px-3 py-2 text-xs font-semibold text-brand-primary hover:bg-brand-primarySoft"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      {t("onboarding.audioPreview")}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] inline-flex items-center justify-center gap-1 rounded-2xl border border-brand-border px-4 font-semibold text-brand-text"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                {t("onboarding.back")}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold"
              >
                <span>{t("onboarding.continue")}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-brand-text">
                {t("onboarding.chooseRoleTitle")}
              </h1>
              <p className="mt-1 text-xs font-medium text-brand-primary">
                {t("onboarding.demoNote")}
              </p>
            </div>

            <div>
              <label htmlFor="onboard-city" className="block text-sm font-semibold text-brand-text mb-1">
                {t("worker.locationLabel")}
              </label>
              <select
                id="onboard-city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full min-h-[48px] rounded-2xl border border-brand-border bg-brand-bg px-4 py-2 text-base font-medium"
              >
                {["Pune", "Shirpur", "Mumbai", "Nashik", "Dhule", "Nagpur", "Bengaluru"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleChooseRole("worker")}
                className="w-full text-left rounded-2xl border-2 border-brand-primary bg-brand-primarySoft/40 hover:bg-brand-primarySoft p-4 flex items-start gap-3.5 transition-colors min-h-[84px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-brand-primary text-white flex items-center justify-center shrink-0">
                  <HardHat className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-brand-text">
                    {t("onboarding.workerCardTitle")}
                  </p>
                  <p className="text-sm text-brand-muted mt-0.5">
                    {t("onboarding.workerCardDesc")}
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleChooseRole("employer")}
                className="w-full text-left rounded-2xl border-2 border-brand-amber bg-brand-amberSoft/40 hover:bg-brand-amberSoft p-4 flex items-start gap-3.5 transition-colors min-h-[84px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-brand-amber text-amber-950 flex items-center justify-center shrink-0">
                  <Briefcase className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-brand-text">
                    {t("onboarding.employerCardTitle")}
                  </p>
                  <p className="text-sm text-brand-muted mt-0.5">
                    {t("onboarding.employerCardDesc")}
                  </p>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-brand-muted hover:text-brand-text"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              {t("onboarding.back")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
