import { Injectable, signal } from "@angular/core";

const STORAGE_KEY = "theme";
const THEME_COLORS = { light: "#f2f2f7", dark: "#000000" } as const;

export type Theme = keyof typeof THEME_COLORS;

@Injectable({ providedIn: "root" })
export class ThemeService {
  // O script do index.html já definiu data-theme antes do Angular iniciar.
  readonly theme = signal<Theme>(document.documentElement.dataset["theme"] === "dark" ? "dark" : "light");

  constructor() {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        this.apply(event.matches ? "dark" : "light");
      }
    });
  }

  toggle(): void {
    const next: Theme = this.theme() === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    this.apply(next);
  }

  private apply(theme: Theme): void {
    document.documentElement.dataset["theme"] = theme;
    document.querySelector("meta[name='theme-color']")?.setAttribute("content", THEME_COLORS[theme]);
    this.theme.set(theme);
  }
}
