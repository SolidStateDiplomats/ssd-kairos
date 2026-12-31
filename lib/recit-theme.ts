import { sansInterp } from "./interp.ts";

export const ZOOM_POINT_RECIT = 6;
export const ZOOM_MAX_RECIT = 6;
export const ZOOM_NATIF_RELIEF = 13;
export const PADDING_RECIT = 48;

export function zoomRecentrageEvenement(): number {
  return Math.min(ZOOM_POINT_RECIT, ZOOM_NATIF_RELIEF);
}

export type PointRecit = {
  latitude: number;
  longitude: number;
};

export type EmpriseRecit =
  | { genre: "vide" }
  | { genre: "point"; latitude: number; longitude: number; zoom: number }
  | { genre: "bornes"; sud: number; ouest: number; nord: number; est: number };

export function phrasesRecit(texte: string | null): string[] {
  const propre = sansInterp(texte ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!propre) return [];
  const phrases = propre.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [];
  return phrases.map((phrase) => phrase.trim()).filter(Boolean).slice(0, 2);
}

export function medianeAnnees(annees: readonly number[]): number | null {
  if (annees.length === 0) return null;
  const triees = [...annees].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  if (triees.length % 2 === 1) return triees[milieu]!;
  return Math.round((triees[milieu - 1]! + triees[milieu]!) / 2);
}

/** Année pivot si la base la donne ; sinon médiane des événements datés ; sinon début du thème. */
export function anneePivotRecit(opts: {
  pivot: number | null;
  anneesEvenements: readonly number[];
  debutTheme: number | null;
}): number | null {
  if (opts.pivot != null) return opts.pivot;
  const mediane = medianeAnnees(opts.anneesEvenements);
  if (mediane != null) return mediane;
  return opts.debutTheme;
}

export function empriseRecit(points: readonly PointRecit[]): EmpriseRecit {
  const valides = points.filter(
    (point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180,
  );
  if (valides.length === 0) return { genre: "vide" };
  if (valides.length === 1) {
    return { genre: "point", latitude: valides[0]!.latitude, longitude: valides[0]!.longitude, zoom: ZOOM_POINT_RECIT };
  }
  return {
    genre: "bornes",
    sud: Math.min(...valides.map((point) => point.latitude)),
    nord: Math.max(...valides.map((point) => point.latitude)),
    ouest: Math.min(...valides.map((point) => point.longitude)),
    est: Math.max(...valides.map((point) => point.longitude)),
  };
}

export function etapeDepuisUrl(valeur: string | null, total: number): number {
  if (total <= 0) return 1;
  const n = Number(valeur);
  if (!Number.isInteger(n) || n < 1) return 1;
  return Math.min(n, total);
}

export function etapeSuivante(etape: number, total: number): number {
  if (total <= 0) return 1;
  return Math.min(total, Math.max(1, etape) + 1);
}

export function etapePrecedente(etape: number, total: number): number {
  if (total <= 0) return 1;
  return Math.max(1, Math.min(total, etape) - 1);
}

export function delaiLectureRecit(texte: string): number {
  return Math.min(12000, Math.max(10000, 9000 + Math.round(texte.length * 8)));
}

export function libelleEtape(etape: number, total: number): string {
  return `Étape ${etape}/${total}`;
}

export const DUREE_VOL_RECIT_S = 1.8;

export function dureeVolRecit(reduit: boolean, vitesse = 1): number {
  if (reduit) return 0;
  return DUREE_VOL_RECIT_S / vitesse;
}

export function delaiApparitionRecit(index: number, reduit: boolean, vitesse = 1): number {
  if (reduit) return 0;
  return Math.min(900, index * 80) / vitesse;
}
