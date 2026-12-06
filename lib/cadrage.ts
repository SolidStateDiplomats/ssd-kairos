/** Au-delà, l'emprise publiée est celle de toutes les entités, quasi mondiale. */
export const LIMITE_LONGITUDE = 60;
export const LIMITE_LATITUDE = 40;

export type Bbox = [number, number, number, number];

export function empriseTropLarge(bbox: readonly [number, number, number, number]): boolean {
  const [ouest, sud, est, nord] = bbox;
  return est - ouest > LIMITE_LONGITUDE || nord - sud > LIMITE_LATITUDE;
}

/**
 * Si ouest > est, le cadre franchit l'antiméridien.
 * Leaflet reçoit alors est + 360, pour mesurer la largeur réelle.
 */
export function normaliserEmprise(ouest: number, sud: number, est: number, nord: number): Bbox | null {
  if (![ouest, sud, est, nord].every((valeur) => Number.isFinite(valeur))) return null;
  if (sud >= nord) return null;
  const estCorrige = ouest > est ? est + 360 : est;
  if (ouest >= estCorrige) return null;
  return [ouest, sud, estCorrige, nord];
}

/** 401 ou 403 sur v_episode_position : pas de position, repli saison, sans échec. */
export function positionIndisponible(statut: number): boolean {
  return statut === 401 || statut === 403;
}

/**
 * L'année vient toujours de la vue.
 * Un cadre explicite est utilisé tel quel.
 * Sans ce drapeau, on garde l'emprise calculée, sauf si elle dépasse
 * 60° de longitude ou 40° de latitude : l'Égypte de la saison est alors le dernier recours.
 */
export function resoudreCadrage(entree: {
  annee: number | null;
  bbox: readonly [number, number, number, number] | null;
  cadreExplicite: boolean;
  empriseSaison: readonly [number, number, number, number];
}): { annee: number | null; bbox: Bbox; repriseSaison: boolean } {
  const saison: Bbox = [entree.empriseSaison[0], entree.empriseSaison[1], entree.empriseSaison[2], entree.empriseSaison[3]];
  if (!entree.bbox) return { annee: entree.annee, bbox: saison, repriseSaison: true };
  const bbox: Bbox = [entree.bbox[0], entree.bbox[1], entree.bbox[2], entree.bbox[3]];
  if (entree.cadreExplicite || !empriseTropLarge(bbox)) {
    return { annee: entree.annee, bbox, repriseSaison: false };
  }
  return { annee: entree.annee, bbox: saison, repriseSaison: true };
}

export function lireCadreExplicite(valeur: unknown, present: boolean): boolean {
  if (!present) return false;
  return valeur === true || valeur === "true" || valeur === "t" || valeur === 1;
}
