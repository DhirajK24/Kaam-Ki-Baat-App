import { Globe } from "lucide-react";
import { useApp } from "../../context/AppContext";
import type { LanguageCode } from "../../types/api";

const OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: "hi-IN", label: "हिन्दी" },
  { code: "mr-IN", label: "मराठी" },
  { code: "en-IN", label: "English" },
];

export function LanguageSwitcher() {
  const { language, setLanguage } = useApp();

  return (
    <label className="inline-flex items-center gap-1 rounded-full bg-white border border-brand-border px-2.5 sm:px-3 py-2 min-h-[44px] shadow-sm cursor-pointer shrink-0">
      <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-primary shrink-0" aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select
        aria-label="Select language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className="bg-transparent text-xs sm:text-sm font-semibold text-brand-primary focus:outline-none cursor-pointer w-[64px] sm:w-auto"
      >
        {OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
