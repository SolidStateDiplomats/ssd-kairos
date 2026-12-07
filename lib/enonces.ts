const NOM_COUNTRY = "Le Country Study";
const FORMULE = " écrit qu";
const LIBELLE_CONGRES = "L'étude de la Bibliothèque du Congrès";

/**
 * Prépare un énoncé pour l'écran. `libelleSource` sera le libellé d'affichage
 * d'une source, s'il est un jour publié ; il ne remplace pas le titre bibliographique.
 */
/** Retire une notice de catalogue anglaise (Pleiades, « types : river »). */
export function sansNoticeAnglaise(texte: string): string {
  return texte
    .replace(/\s*\(place\s+\d+,\s*types\s*:[^)]*\)/gi, "")
    .replace(/\s*\((?:river|urban|settlement)(?:\s*,\s*(?:river|urban|settlement))*\)/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function titreSourceVisible(titre: string | null, libelle: string | null): string | null {
  if (titre && !titreAnglais(titre)) return titre;
  return libelle?.trim() || null;
}

function titreAnglais(titre: string | null): boolean {
  if (!titre) return false;
  return /^(?:The|A|An)\s/.test(titre) || /Pleiades|Gazetteer/i.test(titre);
}

/** Un crédit de catalogue anglais ne s'affiche pas. Un auteur nommé reste. */
export function auteurSourceVisible(auteur: string | null): string | null {
  const texte = auteur?.trim() ?? "";
  if (!texte || /Pleiades contributors|Institute for the Study|Gazetteer|types\s*:/i.test(texte)) return null;
  return texte;
}

export function enonceAffiche(enonce: string, libelleSource?: string | null): string {
  const propre = sansNoticeAnglaise(enonce);
  if (!propre.startsWith(NOM_COUNTRY)) return propre;
  const suite = enonce.slice(NOM_COUNTRY.length);
  if (!suite.startsWith(FORMULE)) return enonce;
  const libelle = libelleSource?.trim();
  return `${libelle ? libelle : LIBELLE_CONGRES}${suite}`;
}
