import { sansInterp } from "./interp.ts";

export type SujetNav = {
  id: string;
  titre: string;
  rang: number | null;
};

export type NavigationSujets = {
  index: number;
  total: number;
  courant: SujetNav | null;
  precedent: SujetNav | null;
  suivant: SujetNav | null;
};

function titrePropre(titre: string): string {
  return sansInterp(titre).trim();
}

/** Ordre officiel : le rang publié, puis le titre. */
export function ordonnerSujets(sujets: readonly SujetNav[]): SujetNav[] {
  return [...sujets]
    .map((sujet) => ({ ...sujet, titre: titrePropre(sujet.titre) }))
    .sort((a, b) => (a.rang ?? 9999) - (b.rang ?? 9999) || a.titre.localeCompare(b.titre, "fr"));
}

export function navigationSujets(sujets: readonly SujetNav[], id: string): NavigationSujets {
  const ordre = ordonnerSujets(sujets);
  const index = ordre.findIndex((sujet) => sujet.id === id);
  if (index < 0) {
    return { index: -1, total: ordre.length, courant: null, precedent: null, suivant: null };
  }
  return {
    index,
    total: ordre.length,
    courant: ordre[index] ?? null,
    precedent: ordre[index - 1] ?? null,
    suivant: ordre[index + 1] ?? null,
  };
}
