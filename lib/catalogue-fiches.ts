import { dateAffichee } from "./annees.ts";
import { libelleEpoque } from "./fiches.ts";
import { EPOQUES, epoquesDuTheme, normaliserRecherche } from "./navigation-themes.ts";

export const TAILLE_CATALOGUE = 24;

export type EntiteCatalogue = {
  id: string;
  titre: string;
  type: string;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  approximatif: boolean;
  description: string | null;
  nomsAnciens: string[];
  themeIds: string[];
  themeTitre: string | null;
  nbSujets: number;
};

export type EvenementCatalogue = {
  id: string;
  titre: string;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  approximatif: boolean;
  description: string | null;
  lieu: string | null;
  themeIds: string[];
  themeTitre: string | null;
};

export type TriEntites = "alpha" | "chrono" | "sujets";
export type TriEvenements = "chrono" | "chrono-inverse" | "alpha";

export type FiltreEntites = {
  q: string;
  type: string | null;
  epoque: string | null;
  theme: string | null;
  tri: TriEntites;
  page: number;
};

export type FiltreEvenements = {
  q: string;
  epoque: string | null;
  theme: string | null;
  de: number | null;
  a: number | null;
  tri: TriEvenements;
  page: number;
};

export const TYPES_ENTITE = [
  { id: "personne", libelle: "Personne" },
  { id: "lieu", libelle: "Lieu" },
  { id: "peuple", libelle: "Peuple" },
  { id: "organisation", libelle: "Organisation" },
] as const;

export function libelleTypeEntite(type: string): string {
  if (type === "institution") return "Organisation";
  return TYPES_ENTITE.find((item) => item.id === type)?.libelle ?? "Entité";
}

function typeNormalise(type: string): string {
  return type === "institution" ? "organisation" : type;
}

export function dateCatalogue(
  dateLibelle: string | null,
  debut: number | null,
  fin: number | null,
  approximatif: boolean,
): string | null {
  if (dateLibelle && /^(vers|env\.|depuis)\b/i.test(dateLibelle)) return dateLibelle;
  return dateAffichee(dateLibelle ?? libelleEpoque(null, debut, fin), approximatif);
}

function correspond(q: string, champs: readonly (string | null | undefined)[]): boolean {
  const terme = normaliserRecherche(q);
  if (!terme) return true;
  return champs.some((champ) => champ && normaliserRecherche(champ).includes(terme));
}

function dansEpoque(debut: number | null, fin: number | null, epoque: string | null): boolean {
  if (!epoque) return true;
  return epoquesDuTheme({ debutAnnee: debut, finAnnee: fin }).includes(epoque);
}

function chevaucheAnnees(debut: number | null, fin: number | null, de: number | null, a: number | null): boolean {
  if (de == null && a == null) return true;
  const bas = debut ?? fin;
  const haut = fin ?? debut;
  if (bas == null || haut == null) return false;
  if (a != null && Math.min(bas, haut) > a) return false;
  if (de != null && Math.max(bas, haut) < de) return false;
  return true;
}

export function filtrerEntites(entites: readonly EntiteCatalogue[], filtre: FiltreEntites): EntiteCatalogue[] {
  const retenues = entites.filter((entite) => {
    if (!correspond(filtre.q, [entite.titre, entite.description, ...entite.nomsAnciens])) return false;
    if (filtre.type && typeNormalise(entite.type) !== filtre.type) return false;
    if (!dansEpoque(entite.debutAnnee, entite.finAnnee, filtre.epoque)) return false;
    if (filtre.theme && !entite.themeIds.includes(filtre.theme)) return false;
    return true;
  });
  const liste = [...retenues];
  if (filtre.tri === "chrono") {
    liste.sort((a, b) => (a.debutAnnee ?? 99999) - (b.debutAnnee ?? 99999) || a.titre.localeCompare(b.titre, "fr"));
  } else if (filtre.tri === "sujets") {
    liste.sort((a, b) => b.nbSujets - a.nbSujets || a.titre.localeCompare(b.titre, "fr"));
  } else {
    liste.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
  }
  return liste;
}

export function filtrerEvenements(evenements: readonly EvenementCatalogue[], filtre: FiltreEvenements): EvenementCatalogue[] {
  const retenus = evenements.filter((evenement) => {
    if (!correspond(filtre.q, [evenement.titre, evenement.description, evenement.lieu])) return false;
    if (!dansEpoque(evenement.debutAnnee, evenement.finAnnee, filtre.epoque)) return false;
    if (filtre.theme && !evenement.themeIds.includes(filtre.theme)) return false;
    if (!chevaucheAnnees(evenement.debutAnnee, evenement.finAnnee, filtre.de, filtre.a)) return false;
    return true;
  });
  const liste = [...retenus];
  if (filtre.tri === "alpha") {
    liste.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
  } else if (filtre.tri === "chrono-inverse") {
    liste.sort((a, b) => (b.debutAnnee ?? -99999) - (a.debutAnnee ?? -99999) || a.titre.localeCompare(b.titre, "fr"));
  } else {
    liste.sort((a, b) => (a.debutAnnee ?? 99999) - (b.debutAnnee ?? 99999) || a.titre.localeCompare(b.titre, "fr"));
  }
  return liste;
}

export function pageDe<T>(liste: readonly T[], page: number): T[] {
  const debut = Math.max(0, page - 1) * TAILLE_CATALOGUE;
  return liste.slice(debut, debut + TAILLE_CATALOGUE);
}

export function facettesTypes(entites: readonly EntiteCatalogue[]): { id: string; libelle: string; compte: number }[] {
  return TYPES_ENTITE.map((type) => ({
    id: type.id,
    libelle: type.libelle,
    compte: entites.filter((entite) => typeNormalise(entite.type) === type.id).length,
  })).filter((type) => type.compte > 0);
}

export function facettesEpoques(
  lignes: readonly { debutAnnee: number | null; finAnnee: number | null }[],
): { id: string; libelle: string; compte: number }[] {
  return EPOQUES.map((epoque) => ({
    id: epoque.id,
    libelle: epoque.libelle,
    compte: lignes.filter((ligne) => epoquesDuTheme({ debutAnnee: ligne.debutAnnee, finAnnee: ligne.finAnnee }).includes(epoque.id)).length,
  })).filter((epoque) => epoque.compte > 0);
}

export function requeteCatalogue(params: Record<string, string | null | undefined>): string {
  const recherche = new URLSearchParams();
  for (const [cle, valeur] of Object.entries(params)) {
    if (valeur) recherche.set(cle, valeur);
  }
  const texte = recherche.toString();
  return texte ? `?${texte}` : "";
}
