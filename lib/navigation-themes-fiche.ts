import { sansInterp } from "./interp.ts";
import { trierThemesChrono } from "./navigation-themes.ts";

export type ThemeNav = {
  id: string;
  titre: string;
  debutAnnee: number | null;
  ordreTrame: number | null;
};

export type NavigationThemes = {
  index: number;
  total: number;
  precedent: ThemeNav | null;
  suivant: ThemeNav | null;
};

export function navigationThemes(themes: readonly ThemeNav[], id: string): NavigationThemes {
  const ordre = trierThemesChrono(themes.map((theme) => ({ ...theme, titre: sansInterp(theme.titre).trim() })));
  const index = ordre.findIndex((theme) => theme.id === id);
  if (index < 0) return { index: -1, total: ordre.length, precedent: null, suivant: null };
  return {
    index,
    total: ordre.length,
    precedent: ordre[index - 1] ?? null,
    suivant: ordre[index + 1] ?? null,
  };
}
