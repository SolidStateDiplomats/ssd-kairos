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
const MARGE_VOISINAGE = 0.45;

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

export function distancePerceptuelle(a: number, b: number): number {
  const gauche = teintePalette(a);
  const droite = teintePalette(b);
  const ecartTeinte = Math.abs(gauche.h - droite.h) % 360;
  const teinte = Math.min(ecartTeinte, 360 - ecartTeinte);
  return teinte + Math.abs(gauche.l - droite.l) * 2.2 + Math.abs(gauche.s - droite.s) * 0.2;
}

export function indicePrefere(nom: string): number {
  let h = 2166136261;
  for (let i = 0; i < nom.length; i += 1) {
    h ^= nom.charCodeAt(i);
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

function seTouchent(a: Boite, b: Boite): boolean {
  return !(
    a.maxLon + MARGE_VOISINAGE < b.minLon ||
    b.maxLon + MARGE_VOISINAGE < a.minLon ||
    a.maxLat + MARGE_VOISINAGE < b.minLat ||
    b.maxLat + MARGE_VOISINAGE < a.minLat
  );
}

function choisirSlot(
  cle: string,
  prefere: number,
  pris: ReadonlyMap<string, number>,
  voisins: ReadonlyMap<string, ReadonlySet<string>>,
): number {
  let meilleur = prefere;
  let meilleurScore: [number, number, number] | null = null;
  for (let decalage = 0; decalage < TAILLE; decalage += 1) {
    const slot = (prefere + decalage) % TAILLE;
    let collisions = 0;
    let dejaPris = 0;
    for (const [autre, autreSlot] of pris) {
      if (autreSlot !== slot) continue;
      dejaPris = 1;
      if (voisins.get(cle)?.has(autre)) collisions += 1;
    }
    const score: [number, number, number] = [collisions, dejaPris, decalage];
    if (
      meilleurScore == null ||
      score[0] < meilleurScore[0] ||
      (score[0] === meilleurScore[0] && score[1] < meilleurScore[1]) ||
      (score[0] === meilleurScore[0] && score[1] === meilleurScore[1] && score[2] < meilleurScore[2])
    ) {
      meilleurScore = score;
      meilleur = slot;
    }
  }
  return meilleur;
}

/** Indices stables par nom, distincts entre voisins lorsque la palette le permet. */
export function attribuerIndices(entrees: readonly EntreeCouleur[]): Map<string, number> {
  const boites = new Map<string, Boite | null>();
  for (const entree of entrees) {
    if (!boites.has(entree.cle)) boites.set(entree.cle, entree.boite);
  }
  const cles = [...boites.keys()].sort((a, b) => a.localeCompare(b, "fr"));
  const voisins = new Map<string, Set<string>>();
  for (const cle of cles) voisins.set(cle, new Set());
  for (let i = 0; i < cles.length; i += 1) {
    for (let j = i + 1; j < cles.length; j += 1) {
      const a = boites.get(cles[i]);
      const b = boites.get(cles[j]);
      if (!a || !b || !seTouchent(a, b)) continue;
      voisins.get(cles[i])?.add(cles[j]);
      voisins.get(cles[j])?.add(cles[i]);
    }
  }

  const pris = new Map<string, number>();
  for (const cle of cles) {
    pris.set(cle, choisirSlot(cle, indicePrefere(cle), pris, voisins));
  }
  return pris;
}

export function attribuerCouleurs(entrees: readonly EntreeCouleur[]): Map<string, Couleur> {
  const indices = attribuerIndices(entrees);
  const couleurs = new Map<string, Couleur>();
  for (const [cle, index] of indices) couleurs.set(cle, couleurDepuisIndex(index));
  return couleurs;
}
