"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  profile: {
    preferredLanguage: "en" | "hi" | "hinglish";
    timezone: string;
    occupation: string;
    mainGoals: string[];
    workSchedule: string;
    importantProjects: string[];
    wakeTime: string;
    sleepTime: string;
    availableHoursPerDay: number;
    onboardingCompleted: boolean;
  };
  voicePreferences: {
    enabled: boolean;
    preferredVoiceLang: "en-IN" | "hi-IN" | "en-US";
    speechRate: number;
    autoSpeakResponses: boolean;
  };
}

interface AppContextValue {
  theme: "dark" | "light";
  toggleTheme: () => void;
  user: AuthUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  user: null,
  authLoading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem("anuvex_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("anuvex_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUser };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/auth";
  }, []);

  return (
    <AppContext.Provider
      value={{ theme, toggleTheme, user, authLoading, refreshUser, logout }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
