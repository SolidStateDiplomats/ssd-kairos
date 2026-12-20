export type Boite = {
  minLon: number;
  minLat: number;
  maxLon: number;
  maxLat: number;
};

export type EntreeCouleur = {
  cle: string;
  boite: Boite | null;
};

export type Couleur = {
  remplissage: string;
  contour: string;
};

const TAILLE = 21;
const PAR_ANNEAU = 7;

/** Terres cuites, ocres, olives, bleus et lavandes. Saturés, mais pas criards. */
const TEINTES = [
  12, 24, 36, 48, 82, 98, 198, 212, 228, 262, 278, 16, 40, 92, 188, 206, 220, 248, 8, 70, 236,
] as const;

const ANNEAUX = [
  { l: 50, s: 66 },
  { l: 58, s: 60 },
  { l: 42, s: 72 },
] as const;

export function teintePalette(index: number): { h: number; s: number; l: number } {
  const i = ((index % TAILLE) + TAILLE) % TAILLE;
  const anneau = Math.floor(i / PAR_ANNEAU);
  const { l, s } = ANNEAUX[anneau];
  return { h: TEINTES[i], s, l };
}

/** Minuscules, espaces réduits, accents retirés. */
export function normaliserNomCouleur(nom: string): string {
  return nom
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/** FNV-1a 32 bits sur le nom déjà normalisé. */
export function indicePrefere(nom: string): number {
  const cle = normaliserNomCouleur(nom);
  let h = 2166136261;
  for (let i = 0; i < cle.length; i += 1) {
    h ^= cle.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % TAILLE;
}

export function couleurDepuisIndex(index: number): Couleur {
  const { h, s, l } = teintePalette(index);
  const teinte = Math.round(h);
  return {
    remplissage: `hsl(${teinte} ${s}% ${l}%)`,
    contour: `hsl(${teinte} ${Math.min(s + 10, 82)}% ${Math.max(l - 24, 24)}%)`,
  };
}

/** Indice de palette fixé par la clé, indépendant de l'année, des voisins et de l'ordre. */
export function attribuerIndices(entrees: readonly EntreeCouleur[]): Map<string, number> {
  const indices = new Map<string, number>();
  for (const entree of entrees) {
    if (!indices.has(entree.cle)) indices.set(entree.cle, indicePrefere(entree.cle));
  }
  return indices;
}

export function attribuerCouleurs(entrees: readonly EntreeCouleur[]): Map<string, Couleur> {
  const indices = attribuerIndices(entrees);
  const couleurs = new Map<string, Couleur>();
  for (const [cle, index] of indices) couleurs.set(cle, couleurDepuisIndex(index));
  return couleurs;
}
