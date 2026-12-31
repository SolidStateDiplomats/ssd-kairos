export const DELAI_OUVERTURE_INFOBULLE_MS = 120;
export const DELAI_FERMETURE_INFOBULLE_MS = 80;
export const LARGEUR_INFOBULLE_MAX = 280;

export function placerInfobulle(opts: {
  ancre: { left: number; top: number; right: number; bottom: number; width: number; height: number };
  taille: { width: number; height: number };
  vue: { width: number; height: number };
  curseur?: { x: number; y: number };
}): { left: number; top: number } {
  const marge = 8;
  const decalage = 12;
  const largeur = Math.min(opts.taille.width, LARGEUR_INFOBULLE_MAX);
  const hauteur = opts.taille.height;
  let left = opts.ancre.left + opts.ancre.width / 2 - largeur / 2;
  let top = opts.ancre.top - hauteur - decalage;
  if (top < marge) top = opts.ancre.bottom + decalage;
  if (opts.curseur) {
    const sousCurseur =
      opts.curseur.x >= left - 4 &&
      opts.curseur.x <= left + largeur + 4 &&
      opts.curseur.y >= top - 4 &&
      opts.curseur.y <= top + hauteur + 4;
    if (sousCurseur) {
      top = opts.curseur.y + decalage;
      if (top + hauteur > opts.vue.height - marge) top = opts.curseur.y - hauteur - decalage;
    }
  }
  left = Math.min(opts.vue.width - largeur - marge, Math.max(marge, left));
  top = Math.min(opts.vue.height - hauteur - marge, Math.max(marge, top));
  return { left, top };
}
