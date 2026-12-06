/** Au-delà, l'emprise publiée est celle de toutes les entités, quasi mondiale. */
export const LIMITE_LONGITUDE = 60;
export const LIMITE_LATITUDE = 40;

export type Bbox = [number, number, number, number];

export function empriseTropLarge(bbox: readonly [number, number, number, number]): boolean {
  const [ouest, sud, est, nord] = bbox;
  return est - ouest > LIMITE_LONGITUDE || nord - sud > LIMITE_LATITUDE;
}

/**
 * L'année vient toujours de la vue. L'emprise de la vue n'est gardée que si
 * `cadre_explicite` est vrai et qu'elle reste dans les limites. Sinon, saison.
 */
export function resoudreCadrage(entree: {
  annee: number | null;
  bbox: readonly [number, number, number, number] | null;
  cadreExplicite: boolean;
  empriseSaison: readonly [number, number, number, number];
}): { annee: number | null; bbox: Bbox; repriseSaison: boolean } {
  const saison: Bbox = [entree.empriseSaison[0], entree.empriseSaison[1], entree.empriseSaison[2], entree.empriseSaison[3]];
  if (entree.bbox && entree.cadreExplicite && !empriseTropLarge(entree.bbox)) {
    return {
      annee: entree.annee,
      bbox: [entree.bbox[0], entree.bbox[1], entree.bbox[2], entree.bbox[3]],
      repriseSaison: false,
    };
  }
  return { annee: entree.annee, bbox: saison, repriseSaison: true };
}

export function lireCadreExplicite(valeur: unknown, present: boolean): boolean {
  if (!present) return false;
  return valeur === true || valeur === "true" || valeur === "t" || valeur === 1;
}
