"use client";

import { createContext, useContext, useEffect, useState, startTransition } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  
  // Initialize theme - always "system" on server to avoid hydration mismatch
  const [theme, setThemeState] = useState<Theme>("system");

  // After mount, load the saved theme from localStorage
  useEffect(() => {
    // This effect runs once on mount to sync with localStorage
    // We batch these updates together to minimize re-renders
    startTransition(() => {
      setMounted(true);
      const savedTheme = localStorage.getItem("theme") as Theme | null;
      if (savedTheme) {
        setThemeState(savedTheme);
      }
    });
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      let isDark = false;
      
      if (theme === "system") {
        isDark = window.matchMedia("(prefers-color-scheme: dark)").matches; 
      } else {
        isDark = theme === "dark";
      }
      
      document.documentElement.classList.toggle("dark", isDark);
    };

    applyTheme();

    // Listen for system theme changes when in system mode
    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleChange = () => applyTheme();
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, mounted }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
