import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import hi from "./locales/hi.json";
import mr from "./locales/mr.json";
import type { LanguageCode } from "./types/api";

const STORAGE_KEY = "kaamkibaat_language";

export function getSavedLanguage(): LanguageCode {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "hi-IN" || val === "mr-IN" || val === "en-IN") {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return "hi-IN";
}

export function persistLanguage(lang: LanguageCode) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang.split("-")[0];
  }
}

i18n.use(initReactI18next).init({
  resources: {
    "en-IN": { translation: en },
    "hi-IN": { translation: hi },
    "mr-IN": { translation: mr },
  },
  lng: getSavedLanguage(),
  fallbackLng: "en-IN",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
