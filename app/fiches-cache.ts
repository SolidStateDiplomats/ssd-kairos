import { cacheLife, cacheTag } from "next/cache";
import { VERSION_LECTURE } from "@/lib/donnees";
import { FRAICHEUR_FICHES } from "@/lib/fraicheur-fiches";
import type { Ligne, PageListe, ThemeFiche } from "@/lib/fiches";
import {
  lireCarteDesSujets,
  lireCarteSujet,
  lireCatalogueEntites,
  lireConnexionsDuTheme,
  lireEntitesDesThemes,
  lireEntitesDuTheme,
  lireEvenementsDuTheme,
  lireLiensCauseDuTheme,
  lireCatalogueEvenements,
  lireConnexionsSujet,
  lireEntite,
  lireEvenement,
  lireNomsEntite,
  lireNomsEntites,
  lirePointEntite,
  lireFriseSujet,
  lireListe,
  lireSujet,
  lireSujetsDuTheme,
  lireSujetEntites,
  lireSujetEvenements,
  lireTagsDuTheme,
  lireTheme,
  lireThemes,
} from "@/lib/lecture-fiches";
import {
  acteursDepuis,
  evenementsDepuis,
  liensDepuis,
  tagsDepuisFiches,
  type ActeurRecit,
  type EvenementFenetre,
  type LienFenetre,
} from "@/lib/fenetre-recit";
import { liensCauseDepuis, type LienCause } from "@/lib/liens-cause";

function marquer() {
  cacheLife(FRAICHEUR_FICHES);
  cacheTag(`lecture-${VERSION_LECTURE}`);
}

/** Une lecture en échec lève : le cache précédent reste servi, aucune page d'erreur n'est mémorisée. */

export async function themesEnCache(): Promise<ThemeFiche[]> {
  "use cache";
  marquer();
  return lireThemes();
}

export async function themeEnCache(id: string): Promise<ThemeFiche | null> {
  "use cache";
  marquer();
  return lireTheme(id);
}

export async function sujetsThemeEnCache(themeId: string): Promise<Ligne[]> {
  "use cache";
  marquer();
  return lireSujetsDuTheme(themeId);
}

export async function sujetEnCache(id: string): Promise<{
  sujet: Ligne | null;
  entites: Ligne[];
  evenements: Ligne[];
  carte: Ligne[];
  frise: Ligne[];
  connexions: Ligne[];
}> {
  "use cache";
  marquer();
  const [sujet, entites, evenements, carte, frise, connexions] = await Promise.all([
    lireSujet(id),
    lireSujetEntites(id),
    lireSujetEvenements(id),
    lireCarteSujet(id),
    lireFriseSujet(id),
    lireConnexionsSujet(id),
  ]);
  return { sujet, entites, evenements, carte, frise, connexions };
}

export async function entiteEnCache(id: string): Promise<Ligne | null> {
  "use cache";
  marquer();
  return lireEntite(id);
}

export async function nomsEntiteEnCache(id: string): Promise<Ligne[]> {
  "use cache";
  marquer();
  return lireNomsEntite(id);
}

export async function pointEntiteEnCache(id: string): Promise<Ligne | null> {
  "use cache";
  marquer();
  return lirePointEntite(id);
}

export async function evenementEnCache(id: string): Promise<Ligne | null> {
  "use cache";
  marquer();
  return lireEvenement(id);
}

export async function catalogueEntitesEnCache(): Promise<Ligne[]> {
  "use cache";
  marquer();
  const [entites, noms] = await Promise.all([lireCatalogueEntites(), lireNomsEntites()]);
  const parEntite = new Map<string, string[]>();
  for (const ligne of noms) {
    const id = typeof ligne.entite_id === "string" ? ligne.entite_id : null;
    const nom = typeof ligne.nom === "string" ? ligne.nom.trim() : "";
    if (!id || !nom) continue;
    const liste = parEntite.get(id) ?? [];
    liste.push(nom);
    parEntite.set(id, liste);
  }
  return entites.map((ligne) => ({
    ...ligne,
    noms_anciens: parEntite.get(String(ligne.entite_id ?? "")) ?? [],
  }));
}

export async function catalogueEvenementsEnCache(): Promise<Ligne[]> {
  "use cache";
  marquer();
  return lireCatalogueEvenements();
}

const entitesThemesEnCours = new Map<string, Promise<Ligne[]>>();

export async function entitesThemesEnCache(themeIds: readonly string[]): Promise<Ligne[]> {
  "use cache";
  marquer();
  const cle = [...new Set(themeIds)].sort().join(",");
  const encours = entitesThemesEnCours.get(cle);
  if (encours) return encours;
  const promesse = lireEntitesDesThemes(themeIds).finally(() => {
    entitesThemesEnCours.delete(cle);
  });
  entitesThemesEnCours.set(cle, promesse);
  return promesse;
}

export async function carteSujetsEnCache(sujetIds: readonly string[]): Promise<Ligne[]> {
  "use cache";
  marquer();
  return lireCarteDesSujets(sujetIds);
}

export async function fenetreThemeEnCache(themeId: string): Promise<{
  acteurs: ActeurRecit[];
  evenements: EvenementFenetre[];
  liens: LienFenetre[];
  liensCause: LienCause[];
}> {
  "use cache";
  marquer();
  const [entites, evenements, connexions, tags, causes] = await Promise.all([
    lireEntitesDuTheme(themeId),
    lireEvenementsDuTheme(themeId),
    lireConnexionsDuTheme(themeId),
    lireTagsDuTheme(themeId),
    lireLiensCauseDuTheme(themeId),
  ]);
  return {
    acteurs: acteursDepuis(entites),
    evenements: evenementsDepuis(evenements, tagsDepuisFiches(tags)),
    liens: liensDepuis(connexions),
    liensCause: liensCauseDepuis(causes),
  };
}

export async function listeEnCache(chemin: string): Promise<PageListe<Ligne>> {
  "use cache";
  marquer();
  return lireListe(chemin);
}
