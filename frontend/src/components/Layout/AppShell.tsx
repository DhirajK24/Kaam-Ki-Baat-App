import React from "react";
import {
  Briefcase,
  ClipboardList,
  Home,
  MapPin,
  Mic,
  PlusCircle,
  Search,
  User,
  Users,
  WifiOff,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";

import { useApp } from "../../context/AppContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { LanguageSwitcher } from "../UI/LanguageSwitcher";
import { Logo } from "../UI/Logo";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { profile, config, updateCity } = useApp();
  const isOnline = useOnlineStatus();

  const isEmployer = profile?.user.role === "employer";

  const workerNav = [
    { to: "/worker", label: t("nav.home"), icon: Home, end: true },
    { to: "/worker/jobs", label: t("nav.findJobs"), icon: Search, end: false },
    { to: "/worker/applications", label: t("nav.applications"), icon: ClipboardList, end: false },
    { to: "/worker/profile", label: t("nav.profile"), icon: User, end: false },
  ];

  const employerNav = [
    { to: "/employer", label: t("nav.home"), icon: Home, end: true },
    { to: "/employer/jobs", label: t("nav.myJobs"), icon: Briefcase, end: false },
    { to: "/employer/applicants", label: t("nav.applicants"), icon: Users, end: false },
    { to: "/employer/profile", label: t("nav.profile"), icon: User, end: false },
  ];

  const navItems = isEmployer ? employerNav : workerNav;

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-brand-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-xl"
      >
        {t("app.skipToContent")}
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-brand-border p-5 justify-between">
        <div>
          <Logo />
          <p className="mt-1 text-xs text-brand-muted">{t("app.tagline")}</p>

          <nav aria-label="Primary navigation" className="mt-8 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 min-h-[48px] text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-brand-primary text-white shadow-sm"
                        : "text-brand-text hover:bg-brand-primarySoft/50"
                    }`
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {isEmployer && (
              <NavLink
                to="/employer/post"
                className="flex items-center gap-3 rounded-2xl px-4 py-3 min-h-[48px] text-sm font-semibold bg-brand-amberSoft text-amber-950 border border-amber-300 hover:bg-amber-200/70"
              >
                <PlusCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t("nav.postJob")}</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-brand-muted">
            <Mic className="w-4 h-4 text-brand-primary shrink-0" aria-hidden="true" />
            <span>{isEmployer ? "Employer Mode" : "Worker Mode"}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-brand-bg/95 backdrop-blur border-b border-brand-border/70 px-3 sm:px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="md:hidden shrink-0">
              <Logo />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 ml-auto min-w-0">
              {profile && config?.cities && (
                <label className="inline-flex items-center gap-1 rounded-full bg-white border border-brand-border px-2 sm:px-3 py-2 min-h-[44px] shadow-sm text-xs sm:text-sm font-medium text-brand-text shrink-0">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-primary shrink-0" aria-hidden="true" />
                  <span className="sr-only">{t("worker.locationLabel")}</span>
                  <select
                    aria-label={t("worker.locationLabel")}
                    value={profile.user.city || "Pune"}
                    onChange={(e) => {
                      const chosen = config.cities.find((c) => c.name === e.target.value);
                      updateCity(e.target.value, chosen?.latitude, chosen?.longitude);
                    }}
                    className="bg-transparent focus:outline-none cursor-pointer w-[66px] sm:w-auto sm:max-w-[115px] truncate"
                  >
                    {config.cities.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <LanguageSwitcher />
            </div>
          </div>

          {!isOnline && (
            <div
              role="alert"
              className="max-w-3xl mx-auto mt-2 rounded-xl bg-brand-amberSoft border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-950 flex items-center gap-2"
            >
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("app.offlineBanner")}</span>
            </div>
          )}
        </header>

        <main id="main-content" className="flex-1 px-4 pt-4 pb-24 md:pb-10 max-w-3xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-brand-border px-1 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      >
        <div className="grid grid-cols-4 gap-1 max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center rounded-xl py-1.5 min-h-[52px] text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "text-brand-primary bg-brand-primarySoft/60"
                      : "text-brand-muted hover:text-brand-text"
                  }`
                }
              >
                <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
                <span className="truncate max-w-[76px]">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
