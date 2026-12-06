import { SAISON_EN_COURS } from "../config/saison.ts";

export type Bbox = [number, number, number, number];

export type Zone = {
  ouest: number;
  sud: number;
  est: number;
  nord: number;
};

export type ModeCarte = "nil" | "emprise" | "absente";

/** La saison affichée par défaut, sans identifiant d'épisode. */
export function saisonDuNil(code: string | null | undefined, nom: string | null | undefined): boolean {
  const cible = normaliser(SAISON_EN_COURS.nom);
  if (!cible) return false;
  return normaliser(code) === cible || normaliser(nom) === cible;
}

/**
 * Nil : la saison du fleuve a déjà un cadrage.
 * Emprise : une autre saison a une zone publiée, qui n'est pas le repli égyptien.
 * Absente : rien à dessiner, Leaflet ne doit pas démarrer.
 */
export function modeCarte(entree: {
  saisonNil: boolean;
  cadrage: { repriseSaison: boolean } | null;
  aDesLieux: boolean;
}): ModeCarte {
  if (entree.saisonNil && entree.cadrage) return "nil";
  const zone = entree.cadrage != null && !entree.cadrage.repriseSaison;
  if (zone || entree.aDesLieux) return "emprise";
  return "absente";
}

/** Union des zones qui croisent le cadre et qui ne couvrent pas un continent entier. */
export function empriseUtile(zones: readonly Zone[], cadre: readonly [number, number, number, number]): Bbox | null {
  const [ouest, sud, est, nord] = cadre;
  const utiles = zones.filter((zone) => {
    const largeur = zone.est - zone.ouest;
    const hauteur = zone.nord - zone.sud;
    if (!(largeur > 0 && hauteur > 0 && largeur <= 80 && hauteur <= 50)) return false;
    return zone.est > ouest && zone.ouest < est && zone.nord > sud && zone.sud < nord;
  });
  if (utiles.length === 0) return null;
  return [
    Math.min(...utiles.map((zone) => zone.ouest)),
    Math.min(...utiles.map((zone) => zone.sud)),
    Math.max(...utiles.map((zone) => zone.est)),
    Math.max(...utiles.map((zone) => zone.nord)),
  ];
}

/** Vrai s'il existe au moins un lieu publié pour l'épisode. Une vue absente compte comme aucun. */
export async function episodeADesLieux(episodeId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(episodeId)) {
    return false;
  }
  try {
    const reponse = await fetch(
      `${url}/rest/v1/v_element_lieux?select=lieu_id&episode_id=eq.${encodeURIComponent(episodeId)}&limit=1`,
      {
        headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 3600 },
      } as RequestInit,
    );
    if (!reponse.ok) return false;
    const json: unknown = await reponse.json();
    return Array.isArray(json) && json.length > 0;
  } catch {
    return false;
  }
}

function normaliser(valeur: string | null | undefined): string {
  return (valeur ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}
