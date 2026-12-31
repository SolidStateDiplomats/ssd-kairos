export const DELAI_OUVERTURE_INFOBULLE_MS = 120;
export const DELAI_FERMETURE_INFOBULLE_MS = 80;
export const LARGEUR_INFOBULLE_MIN = 260;
export const LARGEUR_INFOBULLE_MAX = 360;

export type ContenuInfobulle = {
  texte?: string;
  type?: string;
  mention?: string | null;
  phrase?: string | null;
  sens?: string | null;
  href?: string | null;
  lien?: string | null;
};

export type BornesInfobulle = {
  gauche: number;
  droite: number;
  haut: number;
  bas: number;
};

export type AncreInfobulle = {
  texte?: string;
  contenu?: ContenuInfobulle;
  rect: { left: number; top: number; right: number; bottom: number; width: number; height: number };
  curseur?: { x: number; y: number };
};

export function ancreDepuisCurseur(contenu: ContenuInfobulle, curseur: { x: number; y: number }): AncreInfobulle {
  return {
    contenu,
    rect: { left: curseur.x, top: curseur.y, right: curseur.x, bottom: curseur.y, width: 0, height: 0 },
    curseur,
  };
}

export function placerInfobulle(opts: {
  ancre: { left: number; top: number; right: number; bottom: number; width: number; height: number };
  taille: { width: number; height: number };
  vue: { width: number; height: number };
  curseur?: { x: number; y: number };
  bornes?: BornesInfobulle;
}): { left: number; top: number } {
  const marge = 8;
  const decalage = 12;
  const gauche = (opts.bornes?.gauche ?? 0) + marge;
  const droite = opts.vue.width - (opts.bornes?.droite ?? 0) - marge;
  const haut = (opts.bornes?.haut ?? 0) + marge;
  const bas = opts.vue.height - (opts.bornes?.bas ?? 0) - marge;
  const largeur = Math.min(opts.taille.width, LARGEUR_INFOBULLE_MAX, Math.max(0, droite - gauche));
  const hauteur = opts.taille.height;
  const ancre = opts.curseur
    ? { left: opts.curseur.x, top: opts.curseur.y, right: opts.curseur.x, bottom: opts.curseur.y, width: 0, height: 0 }
    : opts.ancre;
  let left = ancre.left + ancre.width / 2 - largeur / 2;
  let top = ancre.top - hauteur - decalage;
  if (top < haut) top = ancre.bottom + decalage;
  if (top + hauteur > bas) top = ancre.top - hauteur - decalage;
  if (opts.curseur) {
    const sousCurseur =
      opts.curseur.x >= left - 4 &&
      opts.curseur.x <= left + largeur + 4 &&
      opts.curseur.y >= top - 4 &&
      opts.curseur.y <= top + hauteur + 4;
    if (sousCurseur) {
      top = opts.curseur.y + decalage;
      if (top + hauteur > bas) top = opts.curseur.y - hauteur - decalage;
    }
  }
  left = Math.min(droite - largeur, Math.max(gauche, left));
  top = Math.min(bas - hauteur, Math.max(haut, top));
  if (top + hauteur > bas) top = Math.max(haut, bas - hauteur);
  return { left, top };
}
