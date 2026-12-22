export type ThemeLieSource = {
  id: string;
  titre: string;
  debutAnnee: number | null;
  finAnnee: number | null;
  entites: readonly string[];
  lieux: readonly string[];
};

export type ThemeLie = {
  id: string;
  titre: string;
  score: number;
};

function chevauchement(a: ThemeLieSource, b: ThemeLieSource): number {
  if (a.debutAnnee == null || a.finAnnee == null || b.debutAnnee == null || b.finAnnee == null) return 0;
  const debut = Math.max(Math.min(a.debutAnnee, a.finAnnee), Math.min(b.debutAnnee, b.finAnnee));
  const fin = Math.min(Math.max(a.debutAnnee, a.finAnnee), Math.max(b.debutAnnee, b.finAnnee));
  return Math.max(0, fin - debut);
}

function communs(a: readonly string[], b: readonly string[]): number {
  const connus = new Set(a);
  let total = 0;
  for (const id of new Set(b)) if (connus.has(id)) total += 1;
  return total;
}

export function scoreThemesLies(courant: ThemeLieSource, autre: ThemeLieSource): number {
  if (courant.id === autre.id) return 0;
  const lieux = communs(courant.lieux, autre.lieux);
  const entites = communs(courant.entites, autre.entites);
  const annees = chevauchement(courant, autre);
  return lieux * 4 + entites * 2 + (annees > 0 ? 1 : 0) + Math.min(annees, 40) / 40;
}

export function sourcesThemesLies(
  themes: readonly { id: string; titre: string; debutAnnee: number | null; finAnnee: number | null }[],
  lignes: readonly { theme_id?: unknown; entite_id?: unknown; type?: unknown }[],
): ThemeLieSource[] {
  const entites = new Map<string, Set<string>>();
  const lieux = new Map<string, Set<string>>();
  for (const ligne of lignes) {
    const themeId = typeof ligne.theme_id === "string" ? ligne.theme_id : null;
    const entiteId = typeof ligne.entite_id === "string" ? ligne.entite_id : null;
    if (!themeId || !entiteId) continue;
    const sac = entites.get(themeId) ?? new Set<string>();
    sac.add(entiteId);
    entites.set(themeId, sac);
    if (ligne.type === "lieu") {
      const lieuxTheme = lieux.get(themeId) ?? new Set<string>();
      lieuxTheme.add(entiteId);
      lieux.set(themeId, lieuxTheme);
    }
  }
  return themes.map((theme) => ({
    id: theme.id,
    titre: theme.titre,
    debutAnnee: theme.debutAnnee,
    finAnnee: theme.finAnnee,
    entites: [...(entites.get(theme.id) ?? [])],
    lieux: [...(lieux.get(theme.id) ?? [])],
  }));
}

export function themesLies(courantId: string, themes: readonly ThemeLieSource[], limite = 4): ThemeLie[] {
  const courant = themes.find((theme) => theme.id === courantId);
  if (!courant) return [];
  return themes
    .map((theme) => ({ id: theme.id, titre: theme.titre, score: scoreThemesLies(courant, theme) }))
    .filter((theme) => theme.score > 0)
    .sort((a, b) => b.score - a.score || a.titre.localeCompare(b.titre, "fr"))
    .slice(0, Math.max(3, Math.min(4, limite)));
}
