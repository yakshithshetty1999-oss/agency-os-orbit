import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export const THEME_KEY = "agency-os-theme";
export type ThemeMode = "light" | "dark";

const themeChangeEvent = "agency-os-theme-change";

function readThemeMode(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setThemeMode(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* storage unavailable — the theme still applies for this visit */
  }
  window.dispatchEvent(new Event(themeChangeEvent));
}

// The class is applied by an inline script in __root before first paint; this
// button only flips it and remembers the choice, so there is no React state.
export function toggleTheme() {
  setThemeMode(readThemeMode() === "dark" ? "light" : "dark");
}

export function useThemeMode(): ThemeMode {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    const sync = () => setMode(readThemeMode());
    sync();
    window.addEventListener(themeChangeEvent, sync);
    return () => window.removeEventListener(themeChangeEvent, sync);
  }, []);

  return mode;
}

export function ThemeToggle() {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-9"
      aria-label="Switch between light and dark theme"
      title="Switch between light and dark theme"
      onClick={toggleTheme}
    >
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Button>
  );
}
