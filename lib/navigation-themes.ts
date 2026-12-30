import { sansInterp } from "./interp.ts";

export type ThemeListe = {
  id: string;
  titre: string;
  accroche: string | null;
  visuelUrl: string | null;
  visuelAlt: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  epoqueLibelle: string | null;
  regionLibelle: string | null;
  ordreTrame: number | null;
  nbSujets: number | null;
  approximatif: boolean;
  sujetIds: string[];
};

export type TriThemes = "trame" | "chrono" | "chrono-inverse";

export type FiltreThemes = {
  q: string;
  epoque: string | null;
  region: string | null;
  tri: TriThemes;
};

export const EPOQUES = [
  { id: "antiquite", libelle: "Antiquité", debut: null, fin: 475 },
  { id: "moyen-age", libelle: "Moyen Âge", debut: 476, fin: 1492 },
  { id: "temps-modernes", libelle: "Temps modernes", debut: 1492, fin: 1789 },
  { id: "contemporaine", libelle: "Époque contemporaine", debut: 1789, fin: null },
] as const;

export const GRANDES_REGIONS = [
  {
    id: "europe",
    libelle: "Europe",
    motifs: ["europe", "hongrie", "grece", "italie", "adriatique", "scandinavie", "angleterre", "france", "allemagne"],
  },
  {
    id: "mediterranee",
    libelle: "Méditerranée",
    motifs: ["mediterranee", "mer noire", "adriatique", "chypre", "levant", "maghreb"],
  },
  { id: "asie", libelle: "Asie", motifs: ["asie", "chine", "mongolie", "iran", "japon", "inde", "steppe"] },
  {
    id: "afrique",
    libelle: "Afrique",
    motifs: ["afrique", "mali", "sahara", "maghreb", "egypte", "caire", "tombouctou", "niger"],
  },
  {
    id: "moyen-orient",
    libelle: "Moyen-Orient",
    motifs: ["moyen orient", "moyen-orient", "levant", "mesopotamie", "anatolie", "iran", "egypte", "syrie", "bagdad"],
  },
  { id: "ameriques", libelle: "Amériques", motifs: ["amerique", "ameriques", "andes", "mexique", "caraibe", "inca", "maya"] },
  {
    id: "russie-eurasie",
    libelle: "Russie / Eurasie",
    motifs: ["russie", "rus", "moscovie", "eurasie", "novgorod", "kiev", "volga", "mongolie"],
  },
] as const;

export function normaliserRecherche(valeur: string): string {
  return sansInterp(valeur)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function contientMotif(texte: string, motif: string): boolean {
  if (motif.includes(" ") || motif.includes("-") || motif.length >= 5) return texte.includes(motif);
  const echappe = motif.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${echappe}(?:$|[^a-z0-9])`).test(texte);
}

function bornes(theme: Pick<ThemeListe, "debutAnnee" | "finAnnee">): { debut: number; fin: number } | null {
  const debut = theme.debutAnnee ?? theme.finAnnee;
  const fin = theme.finAnnee ?? theme.debutAnnee;
  if (debut == null || fin == null) return null;
  return { debut: Math.min(debut, fin), fin: Math.max(debut, fin) };
}

export function epoquesDuTheme(theme: Pick<ThemeListe, "debutAnnee" | "finAnnee">): string[] {
  const periode = bornes(theme);
  if (!periode) return [];
  return EPOQUES.filter((epoque) => {
    if (epoque.debut != null && periode.fin < epoque.debut) return false;
    if (epoque.fin != null && periode.debut > epoque.fin) return false;
    return true;
  }).map((epoque) => epoque.id);
}

export function regionsDuTheme(theme: Pick<ThemeListe, "regionLibelle">): string[] {
  const texte = normaliserRecherche(theme.regionLibelle ?? "");
  if (!texte) return [];
  return GRANDES_REGIONS.filter((region) => region.motifs.some((motif) => contientMotif(texte, normaliserRecherche(motif)))).map(
    (region) => region.id,
  );
}

export function facettesThemes(themes: readonly ThemeListe[]): {
  epoques: { id: string; libelle: string; compte: number }[];
  regions: { id: string; libelle: string; compte: number }[];
} {
  const epoques = EPOQUES.map((epoque) => ({
    id: epoque.id,
    libelle: epoque.libelle,
    compte: themes.filter((theme) => epoquesDuTheme(theme).includes(epoque.id)).length,
  })).filter((epoque) => epoque.compte > 0);
  const regions: { id: string; libelle: string; compte: number }[] = GRANDES_REGIONS.map((region) => ({
    id: region.id,
    libelle: region.libelle,
    compte: themes.filter((theme) => regionsDuTheme(theme).includes(region.id)).length,
  })).filter((region) => region.compte > 0);
  const sansRegion = themes.filter((theme) => regionsDuTheme(theme).length === 0 && Boolean(theme.regionLibelle)).length;
  if (sansRegion > 0) regions.push({ id: "autres", libelle: "Autres", compte: sansRegion });
  return { epoques, regions };
}

function correspondRecherche(theme: ThemeListe, q: string): boolean {
  const terme = normaliserRecherche(q);
  if (!terme) return true;
  const champs = [theme.titre, theme.accroche, theme.regionLibelle, theme.epoqueLibelle]
    .filter((champ): champ is string => Boolean(champ))
    .map((champ) => normaliserRecherche(champ))
    .join(" ");
  return champs.includes(terme);
}

export type ThemeChrono = {
  debutAnnee: number | null;
  ordreTrame: number | null;
};

/** Plus ancien d'abord. À dates égales ou sans date de début, départage par ordre_trame. */
export function comparerThemesChrono(a: ThemeChrono, b: ThemeChrono, sens: 1 | -1 = 1): number {
  if (a.debutAnnee != null && b.debutAnnee != null && a.debutAnnee !== b.debutAnnee) {
    return (a.debutAnnee - b.debutAnnee) * sens;
  }
  if (a.debutAnnee == null && b.debutAnnee != null) return 1;
  if (a.debutAnnee != null && b.debutAnnee == null) return -1;
  return (a.ordreTrame ?? 9999) - (b.ordreTrame ?? 9999);
}

export function trierThemesChrono<T extends ThemeChrono>(themes: readonly T[]): T[] {
  return [...themes].sort((a, b) => comparerThemesChrono(a, b));
}

export function trierThemes(themes: readonly ThemeListe[], tri: TriThemes): ThemeListe[] {
  const liste = [...themes];
  if (tri === "chrono" || tri === "chrono-inverse") {
    const sens = tri === "chrono" ? 1 : -1;
    liste.sort((a, b) => comparerThemesChrono(a, b, sens));
    return liste;
  }
  liste.sort((a, b) => (a.ordreTrame ?? 9999) - (b.ordreTrame ?? 9999) || a.titre.localeCompare(b.titre, "fr"));
  return liste;
}

export function filtrerThemes(themes: readonly ThemeListe[], filtre: FiltreThemes): ThemeListe[] {
  const retenus = themes.filter((theme) => {
    if (!correspondRecherche(theme, filtre.q)) return false;
    if (filtre.epoque && !epoquesDuTheme(theme).includes(filtre.epoque)) return false;
    if (filtre.region === "autres") return regionsDuTheme(theme).length === 0 && Boolean(theme.regionLibelle);
    if (filtre.region && !regionsDuTheme(theme).includes(filtre.region)) return false;
    return true;
  });
  return trierThemes(retenus, filtre.tri);
}

export function filtreActif(filtre: FiltreThemes): boolean {
  return Boolean(filtre.q.trim() || filtre.epoque || filtre.region || filtre.tri !== "chrono");
}
