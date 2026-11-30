import { useEffect, useState } from "react";

type Theme = "dark" | "light";
export const COLOR_THEMES = [
  { value: "aurora", label: "Aurora", color: "#22D3EE" },
  { value: "electric-blue", label: "Electric Blue", color: "#38BDF8" },
  { value: "emerald", label: "Emerald", color: "#34D399" },
  { value: "royal-blue", label: "Royal Blue", color: "#818CF8" },
  { value: "crimson", label: "Crimson", color: "#FB7185" },
  { value: "neon-teal", label: "Neon Teal", color: "linear-gradient(135deg, #34D399, #22D3EE)" },
] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number]["value"];

const STORAGE_KEY = "sso-portfolio-theme";
const COLOR_STORAGE_KEY = "sso-portfolio-color-theme";

function readPreference(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function getInitialTheme(): Theme {
  return readPreference(STORAGE_KEY) === "light" ? "light" : "dark";
}

function getInitialColorTheme(): ColorTheme {
  const stored = readPreference(COLOR_STORAGE_KEY);
  return COLOR_THEMES.find(preset => preset.value === stored)?.value ?? "aurora";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [colorTheme, setColorTheme] = useState<ColorTheme>(getInitialColorTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.dataset.colorTheme = colorTheme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
      window.localStorage.setItem(COLOR_STORAGE_KEY, colorTheme);
    } catch {
      // Theme switching remains available when storage is restricted.
    }
  }, [theme, colorTheme]);

  const toggleTheme = () => setTheme(value => value === "dark" ? "light" : "dark");

  return { theme, toggleTheme, colorTheme, setColorTheme };
}
