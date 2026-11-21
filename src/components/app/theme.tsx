import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export const THEME_KEY = "agency-os-theme";

// The class is applied by an inline script in __root before first paint; this
// button only flips it and remembers the choice, so there is no React state.
export function toggleTheme() {
  const root = document.documentElement;
  const dark = !root.classList.contains("dark");
  root.classList.toggle("dark", dark);
  try {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    /* storage unavailable — the theme still applies for this visit */
  }
}

export function ThemeToggle() {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8"
      aria-label="Switch between light and dark theme"
      title="Switch between light and dark theme"
      onClick={toggleTheme}
    >
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Button>
  );
}
