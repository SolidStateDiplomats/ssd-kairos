const NOM_COUNTRY = "Le Country Study";
const FORMULE = " écrit qu";
const LIBELLE_CONGRES = "L'étude de la Bibliothèque du Congrès";

/**
 * Prépare un énoncé pour l'écran. `libelleSource` sera le libellé d'affichage
 * d'une source, s'il est un jour publié ; il ne remplace pas le titre bibliographique.
 */
export function enonceAffiche(enonce: string, libelleSource?: string | null): string {
  if (!enonce.startsWith(NOM_COUNTRY)) return enonce;
  const suite = enonce.slice(NOM_COUNTRY.length);
  if (!suite.startsWith(FORMULE)) return enonce;
  const libelle = libelleSource?.trim();
  return `${libelle ? libelle : LIBELLE_CONGRES}${suite}`;
}
