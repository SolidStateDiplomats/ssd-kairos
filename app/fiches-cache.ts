import { cacheLife, cacheTag } from "next/cache";
import { VERSION_LECTURE } from "@/lib/donnees";
import type { Ligne, PageListe, ThemeFiche } from "@/lib/fiches";
import {
  lireCauses,
  lireConsequences,
  lireCarteSujet,
  lireCausesSujet,
  lireConnexionsSujet,
  lireEntite,
  lireEvenement,
  lireFriseSujet,
  lireListe,
  lireSujet,
  lireSujetEntites,
  lireSujetEvenements,
  lireTheme,
  lireThemes,
} from "@/lib/lecture-fiches";

const FRAICHEUR = { stale: 60, revalidate: 60, expire: 300 };

function marquer() {
  cacheLife(FRAICHEUR);
  cacheTag(`lecture-${VERSION_LECTURE}`);
}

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

export async function sujetEnCache(id: string): Promise<{
  sujet: Ligne | null;
  entites: Ligne[];
  evenements: Ligne[];
  carte: Ligne[];
  frise: Ligne[];
  causes: Ligne[];
  connexions: Ligne[];
}> {
  "use cache";
  marquer();
  const [sujet, entites, evenements, carte, frise, causes, connexions] = await Promise.all([
    lireSujet(id),
    lireSujetEntites(id),
    lireSujetEvenements(id),
    lireCarteSujet(id),
    lireFriseSujet(id),
    lireCausesSujet(id),
    lireConnexionsSujet(id),
  ]);
  return { sujet, entites, evenements, carte, frise, causes, connexions };
}

export async function entiteEnCache(id: string): Promise<Ligne | null> {
  "use cache";
  marquer();
  return lireEntite(id);
}

export async function evenementEnCache(id: string): Promise<{ fiche: Ligne | null; causes: Ligne[]; consequences: Ligne[] }> {
  "use cache";
  marquer();
  const [fiche, causes, consequences] = await Promise.all([lireEvenement(id), lireCauses(id), lireConsequences(id)]);
  return { fiche, causes, consequences };
}

export async function listeEnCache(chemin: string): Promise<PageListe<Ligne>> {
  "use cache";
  marquer();
  return lireListe(chemin);
}
