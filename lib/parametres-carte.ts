import type { LieuMisEnAvant } from "@/lib/mises-en-avant";

export type ParametresCarte = {
  annee: number | null;
  bbox: [number, number, number, number] | null;
  centre: { lat: number; lng: number } | null;
  zoom: number | null;
  entites: string[];
  lieux: LieuMisEnAvant[];
};

function nombre(valeur: string | null): number | null {
  if (valeur == null || valeur.trim() === "") return null;
  const n = Number(valeur);
  return Number.isFinite(n) ? n : null;
}

function analyserLieu(morceau: string): LieuMisEnAvant | null {
  const correspondance = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),([^,]+)$/.exec(morceau.trim());
  if (!correspondance) return null;
  const latitude = Number(correspondance[1]);
  const longitude = Number(correspondance[2]);
  const nom = correspondance[3].trim();
  if (!nom || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { nom, latitude, longitude };
}

export function analyserMiseEnAvant(valeur: string | null): { entites: string[]; lieux: LieuMisEnAvant[] } {
  if (!valeur) return { entites: [], lieux: [] };
  const entites: string[] = [];
  const lieux: LieuMisEnAvant[] = [];
  for (const morceau of valeur.split("|")) {
    const texte = morceau.trim();
    if (!texte) continue;
    const lieu = analyserLieu(texte);
    if (lieu) lieux.push(lieu);
    else entites.push(texte);
  }
  return { entites, lieux };
}

export function lireParametresCarte(params: { get(nom: string): string | null }): ParametresCarte {
  const annee = nombre(params.get("annee"));
  const bboxBrut = params.get("bbox");
  let bbox: [number, number, number, number] | null = null;
  if (bboxBrut) {
    const morceaux = bboxBrut.split(",").map((partie) => Number(partie.trim()));
    if (morceaux.length === 4 && morceaux.every((n) => Number.isFinite(n))) {
      const [ouest, sud, est, nord] = morceaux;
      if (sud >= -90 && nord <= 90 && sud < nord && ouest < est) {
        bbox = [ouest, sud, est, nord];
      }
    }
  }
  const lat = nombre(params.get("lat"));
  const lng = nombre(params.get("lng"));
  const zoom = nombre(params.get("zoom"));
  const centre = lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  const miseEnAvant = analyserMiseEnAvant(params.get("miseEnAvant"));
  return {
    annee,
    bbox,
    centre,
    zoom: zoom != null ? Math.min(13, Math.max(2, zoom)) : null,
    entites: miseEnAvant.entites,
    lieux: miseEnAvant.lieux,
  };
}

export function ecrireParametresCarte(entree: {
  annee: number;
  lat: number;
  lng: number;
  zoom: number;
  miseEnAvant?: string | null;
}): string {
  const params = new URLSearchParams();
  params.set("annee", String(Math.trunc(entree.annee)));
  params.set("lat", entree.lat.toFixed(4));
  params.set("lng", entree.lng.toFixed(4));
  params.set("zoom", String(Math.round(entree.zoom)));
  if (entree.miseEnAvant) params.set("miseEnAvant", entree.miseEnAvant);
  return params.toString();
}
