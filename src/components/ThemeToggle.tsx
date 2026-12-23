"use client";

import { MoonIcon, SunIcon } from "./Icons";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextLabel =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {theme === "dark" ? (
        <SunIcon className="theme-toggle-icon" width={16} height={16} />
      ) : (
        <MoonIcon className="theme-toggle-icon" width={16} height={16} />
      )}
    </button>
  );
}
