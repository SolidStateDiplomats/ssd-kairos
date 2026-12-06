/**
 * Lieux de la semaine mis en avant sur la carte.
 * La couche est vide tant que les données ne les fournissent pas.
 */

export type LieuMisEnAvant = {
  nom: string;
  latitude?: number;
  longitude?: number;
  /** Anneau GeoJSON [longitude, latitude]. */
  anneau?: [number, number][];
  lien?: string;
};

/**
 * Exemple fictif, réservé aux tests. Ne jamais le passer à `<Carte>` dans l'application.
 */
export const LIEU_FICTIF_TEST: LieuMisEnAvant = {
  nom: "Lieu fictif (exemple de test uniquement)",
  latitude: 0,
  longitude: 0,
  lien: "https://example.invalid/fictif",
};

export function lieuxParDefaut(): readonly LieuMisEnAvant[] {
  return [];
}

export function lieuValide(lieu: LieuMisEnAvant): boolean {
  if (!lieu.nom.trim()) return false;
  const point =
    typeof lieu.latitude === "number" &&
    typeof lieu.longitude === "number" &&
    Math.abs(lieu.latitude) <= 90 &&
    Math.abs(lieu.longitude) <= 180;
  const polygone = Array.isArray(lieu.anneau) && lieu.anneau.length >= 3;
  return point || polygone;
}

export function normaliserLieux(lieux: readonly LieuMisEnAvant[] | null | undefined): LieuMisEnAvant[] {
  if (!lieux) return [];
  return lieux.filter(lieuValide).map((lieu) => ({
    ...lieu,
    nom: lieu.nom.trim(),
    lien: lieu.lien?.trim() || undefined,
  }));
}
