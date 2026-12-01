import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { getSavedLanguage, persistLanguage } from "../i18n";
import { api } from "../services/api";
import type { AppConfigResponse, Job, LanguageCode, ProfileResponse, RoleType } from "../types/api";

interface AppContextValue {
  loading: boolean;
  config: AppConfigResponse | null;
  profile: ProfileResponse | null;
  language: LanguageCode;
  autoSpeak: boolean;
  recentlyViewed: Job[];
  setLanguage: (lang: LanguageCode) => Promise<void>;
  setAutoSpeak: (enabled: boolean) => void;
  startDemoSession: (opts: {
    role: RoleType;
    preferred_language?: LanguageCode;
    city?: string;
    name?: string;
    persona_user_id?: number;
  }) => Promise<ProfileResponse>;
  switchRole: (role: RoleType) => Promise<ProfileResponse>;
  refreshSession: () => Promise<void>;
  updateCity: (city: string, lat?: number, lon?: number) => Promise<void>;
  recordViewedJob: (job: Job) => void;
  logout: () => Promise<void>;
}

const RECENT_KEY = "kaamkibaat_recent_jobs";
const AUTOSPEAK_KEY = "kaamkibaat_autospeak";

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AppConfigResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [language, setLangState] = useState<LanguageCode>(getSavedLanguage());
  const [autoSpeak, setAutoSpeakState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTOSPEAK_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [recentlyViewed, setRecentlyViewed] = useState<Job[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? (JSON.parse(raw) as Job[]) : [];
    } catch {
      return [];
    }
  });

  const applyLanguage = useCallback(
    (lang: LanguageCode) => {
      setLangState(lang);
      persistLanguage(lang);
      i18n.changeLanguage(lang);
    },
    [i18n]
  );

  const refreshSession = useCallback(async () => {
    try {
      const [cfg, sess] = await Promise.all([
        api.getConfig().catch(() => null),
        api.getSession().catch(() => ({ authenticated: false, profile: null })),
      ]);
      if (cfg) setConfig(cfg);
      if (sess.authenticated && sess.profile) {
        setProfile(sess.profile);
        const userLang = sess.profile.user.preferred_language;
        if (userLang === "hi-IN" || userLang === "mr-IN" || userLang === "en-IN") {
          applyLanguage(userLang);
        }
      } else {
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, [applyLanguage]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      applyLanguage(lang);
      if (profile) {
        try {
          const updated = await api.updateProfile({ preferred_language: lang });
          setProfile(updated);
        } catch {
          // keep local selection if offline
        }
      }
    },
    [applyLanguage, profile]
  );

  const setAutoSpeak = useCallback((enabled: boolean) => {
    setAutoSpeakState(enabled);
    try {
      localStorage.setItem(AUTOSPEAK_KEY, String(enabled));
    } catch {
      // ignore
    }
  }, []);

  const startDemoSession = useCallback(
    async (opts: {
      role: RoleType;
      preferred_language?: LanguageCode;
      city?: string;
      name?: string;
      persona_user_id?: number;
    }) => {
      const lang = opts.preferred_language || language;
      const res = await api.createDemoSession({
        role: opts.role,
        preferred_language: lang,
        city: opts.city,
        name: opts.name,
        persona_user_id: opts.persona_user_id,
      });
      setProfile(res.profile);
      const userLang = res.profile.user.preferred_language;
      if (userLang === "hi-IN" || userLang === "mr-IN" || userLang === "en-IN") {
        applyLanguage(userLang);
      }
      return res.profile;
    },
    [applyLanguage, language]
  );

  const switchRole = useCallback(async (role: RoleType) => {
    const updated = await api.switchRole(role);
    setProfile(updated);
    return updated;
  }, []);

  const updateCity = useCallback(
    async (city: string, lat?: number, lon?: number) => {
      if (!profile) return;
      const updated = await api.updateProfile({
        city,
        ...(lat !== undefined && lon !== undefined ? { latitude: lat, longitude: lon } : {}),
      });
      setProfile(updated);
    },
    [profile]
  );

  const recordViewedJob = useCallback((job: Job) => {
    setRecentlyViewed((prev) => {
      const next = [job, ...prev.filter((j) => j.id !== job.id)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setProfile(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        loading,
        config,
        profile,
        language,
        autoSpeak,
        recentlyViewed,
        setLanguage,
        setAutoSpeak,
        startDemoSession,
        switchRole,
        refreshSession,
        updateCity,
        recordViewedJob,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
