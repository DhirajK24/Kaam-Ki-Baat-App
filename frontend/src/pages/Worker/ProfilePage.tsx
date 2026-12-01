import { useState } from "react";
import { ArrowLeftRight, Bookmark, ClipboardList, ShieldAlert, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api";

export function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    profile,
    config,
    language,
    autoSpeak,
    setAutoSpeak,
    switchRole,
    startDemoSession,
    refreshSession,
  } = useApp();
  const { showToast } = useToast();

  const user = profile?.user;
  const wp = profile?.worker_profile;
  const ep = profile?.employer_profile;

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [city, setCity] = useState(user?.city || "Pune");
  const [skills, setSkills] = useState(wp?.skills || "");
  const [experienceYears, setExperienceYears] = useState(String(wp?.experience_years ?? 0));
  const [expectedWage, setExpectedWage] = useState(
    wp?.expected_wage !== null && wp?.expected_wage !== undefined ? String(wp.expected_wage) : ""
  );
  const [availabilityDate, setAvailabilityDate] = useState(wp?.availability_date || "");
  const [businessName, setBusinessName] = useState(ep?.business_name || "");
  const [businessType, setBusinessType] = useState(ep?.business_type || "Local Business");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const isEmployer = user.role === "employer";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile({
        name,
        phone,
        city,
        preferred_language: language,
        ...(isEmployer
          ? {
              business_name: businessName || `${name} Business`,
              business_type: businessType,
            }
          : {
              skills,
              experience_years: Number(experienceYears) || 0,
              expected_wage: expectedWage ? Number(expectedWage) : null,
              availability_date: availabilityDate || null,
            }),
      });
      await refreshSession();
      showToast(t("profile.savedToast"), "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchRole = async () => {
    const nextRole = isEmployer ? "worker" : "employer";
    try {
      await switchRole(nextRole);
      navigate(nextRole === "employer" ? "/employer" : "/worker", { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to switch role", "error");
    }
  };

  const handlePersonaSelect = async (personaId: number) => {
    const persona = config?.demo_personas.find((p) => p.id === personaId);
    if (!persona) return;
    try {
      const next = await startDemoSession({
        role: persona.role,
        persona_user_id: persona.id,
        preferred_language: language,
      });
      navigate(next.user.role === "employer" ? "/employer" : "/worker", { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to switch demo account", "error");
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold text-brand-text">{t("profile.title")}</h1>

      {/* Role Switcher Card */}
      <section className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            {t("profile.roleSwitch")}
          </p>
          <p className="text-base font-bold text-brand-text mt-0.5">
            {isEmployer ? "Employer Mode" : "Worker Mode"} — {user.name}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSwitchRole}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-amberSoft border border-amber-300 px-4 py-2 text-sm font-bold text-amber-950 hover:bg-amber-200/70"
        >
          <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
          {isEmployer ? t("profile.switchToWorker") : t("profile.switchToEmployer")}
        </button>
      </section>

      {/* Worker Quick Links */}
      {!isEmployer && (
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/worker/saved"
            className="min-h-[52px] rounded-2xl bg-white border border-brand-border p-3.5 flex items-center gap-2.5 font-semibold text-sm hover:border-brand-primary"
          >
            <Bookmark className="w-5 h-5 text-brand-amber" aria-hidden="true" />
            {t("nav.saved")}
          </Link>
          <Link
            to="/worker/applications"
            className="min-h-[52px] rounded-2xl bg-white border border-brand-border p-3.5 flex items-center gap-2.5 font-semibold text-sm hover:border-brand-primary"
          >
            <ClipboardList className="w-5 h-5 text-brand-primary" aria-hidden="true" />
            {t("nav.applications")}
          </Link>
        </div>
      )}

      {/* Editable Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white border border-brand-border p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-semibold mb-1">
              {t("apply.yourName")}
            </label>
            <input
              id="prof-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-sm font-semibold mb-1">
              {t("apply.contactPhone")}
            </label>
            <input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
            />
          </div>

          <div>
            <label htmlFor="prof-city" className="block text-sm font-semibold mb-1">
              {t("worker.locationLabel")}
            </label>
            <select
              id="prof-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
            >
              {(config?.cities || []).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {!isEmployer ? (
            <>
              <div>
                <label htmlFor="prof-wage" className="block text-sm font-semibold mb-1">
                  {t("profile.expectedWage")}
                </label>
                <input
                  id="prof-wage"
                  type="number"
                  min={0}
                  value={expectedWage}
                  onChange={(e) => setExpectedWage(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
              <div>
                <label htmlFor="prof-exp" className="block text-sm font-semibold mb-1">
                  {t("profile.experience")}
                </label>
                <input
                  id="prof-exp"
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
              <div>
                <label htmlFor="prof-avail" className="block text-sm font-semibold mb-1">
                  {t("apply.availability")}
                </label>
                <input
                  id="prof-avail"
                  type="date"
                  value={availabilityDate}
                  onChange={(e) => setAvailabilityDate(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prof-skills" className="block text-sm font-semibold mb-1">
                  {t("profile.skills")}
                </label>
                <input
                  id="prof-skills"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="construction, electrician, loading"
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="prof-bname" className="block text-sm font-semibold mb-1">
                  {t("profile.businessName")}
                </label>
                <input
                  id="prof-bname"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
              <div>
                <label htmlFor="prof-btype" className="block text-sm font-semibold mb-1">
                  {t("profile.businessType")}
                </label>
                <input
                  id="prof-btype"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
                />
              </div>
            </>
          )}
        </div>

        {/* Voice assistance setting */}
        <label className="flex items-center justify-between gap-3 rounded-xl bg-brand-bg p-3 cursor-pointer min-h-[48px]">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-brand-text">
            <Volume2 className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
            {t("profile.autoSpeak")}
          </span>
          <input
            type="checkbox"
            checked={autoSpeak}
            onChange={(e) => setAutoSpeak(e.target.checked)}
            className="w-5 h-5 accent-brand-primary"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold"
        >
          {t("profile.saveProfile")}
        </button>
      </form>

      {/* Quick Seeded Demo Persona Switcher */}
      {config?.demo_personas && config.demo_personas.length > 0 && (
        <section className="rounded-2xl bg-white border border-brand-border p-4 shadow-sm space-y-2.5">
          <h2 className="text-sm font-bold text-brand-text">{t("profile.demoPersonaTitle")}</h2>
          <p className="text-xs text-brand-muted">{t("profile.demoPersonaDesc")}</p>
          <select
            aria-label={t("profile.demoPersonaTitle")}
            value=""
            onChange={(e) => {
              const id = Number(e.target.value);
              if (id) handlePersonaSelect(id);
            }}
            className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 text-sm bg-brand-bg"
          >
            <option value="">Select a seeded demo worker or employer...</option>
            {config.demo_personas.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.role.toUpperCase()}] {p.name} ({p.city || "India"})
              </option>
            ))}
          </select>
        </section>
      )}

      {/* Prototype & Safety Disclosure */}
      <aside className="rounded-2xl bg-brand-amberSoft/50 border border-amber-200 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-brand-amber shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t("profile.prototypeNotice")}</p>
      </aside>
    </div>
  );
}
