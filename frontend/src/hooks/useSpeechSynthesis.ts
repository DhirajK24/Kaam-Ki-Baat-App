import { useCallback, useEffect, useState } from "react";
import type { LanguageCode } from "../types/api";

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [missingVoiceLang, setMissingVoiceLang] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const isSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, language: LanguageCode): { ok: boolean; reason?: string } => {
      setMissingVoiceLang(null);
      if (!isSupported) {
        return { ok: false, reason: "unsupported" };
      }
      if (!text.trim()) {
        return { ok: false, reason: "empty" };
      }

      const available = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const langPrefix = language.split("-")[0].toLowerCase();
      const exactVoice = available.find((v) => v.lang.toLowerCase() === language.toLowerCase());
      const prefixVoice = available.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const matchedVoice = exactVoice || prefixVoice;

      // Do not silently substitute an unrelated language voice when a regional voice is missing
      if (available.length > 0 && !matchedVoice) {
        setMissingVoiceLang(language);
        return { ok: false, reason: "missing_voice" };
      }

      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = language;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.95;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
      return { ok: true };
    },
    [isSupported, voices]
  );

  return {
    isSupported,
    isSpeaking,
    missingVoiceLang,
    clearMissingVoice: () => setMissingVoiceLang(null),
    speak,
    stop,
  };
}
