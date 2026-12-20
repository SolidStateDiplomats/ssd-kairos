import { sansInterp } from "./interp.ts";

export type ThemeNav = {
  id: string;
  titre: string;
  ordreTrame: number | null;
};

export type NavigationThemes = {
  index: number;
  total: number;
  precedent: ThemeNav | null;
  suivant: ThemeNav | null;
};

export function navigationThemes(themes: readonly ThemeNav[], id: string): NavigationThemes {
  const ordre = [...themes]
    .map((theme) => ({ ...theme, titre: sansInterp(theme.titre).trim() }))
    .sort((a, b) => (a.ordreTrame ?? 9999) - (b.ordreTrame ?? 9999) || a.titre.localeCompare(b.titre, "fr"));
  const index = ordre.findIndex((theme) => theme.id === id);
  if (index < 0) return { index: -1, total: ordre.length, precedent: null, suivant: null };
  return {
    index,
    total: ordre.length,
    precedent: ordre[index - 1] ?? null,
    suivant: ordre[index + 1] ?? null,
  };
}
