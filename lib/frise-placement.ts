import type { ElementPose } from "./affichage.ts";

export const PX_PAR_ANNEE = 46;
export const MAX_LIGNES_POINTS = 5;

export function largeurPiste(debut: number, fin: number): number {
  return Math.max(880, Math.max(1, fin - debut) * PX_PAR_ANNEE);
}

export function xDepuis(annee: number, debut: number, fin: number, largeur: number): number {
  const span = Math.max(fin - debut, 1);
  return Math.min(largeur, Math.max(0, ((annee - debut) / span) * largeur));
}

/** Puce : sans date propre ou couvrant toute la période. Marge : hors période. */
export function roleEntite(element: ElementPose, debut: number, fin: number): "barre" | "puce" | "marge" {
  if (element.hors) return "marge";
  if (element.dateOrigine === undefined) return "barre";
  if (!element.dateOrigine || element.dateOrigine === "periode_sujet" || element.dateOrigine === "aucune") return "puce";
  if (element.debut <= debut && element.fin >= fin) return "puce";
  return "barre";
}

export function libelleCourt(titre: string, max = 36): string {
  const propre = titre.trim();
  if (propre.length <= max) return propre;
  const coupe = propre.lastIndexOf(" ", max);
  const base = (coupe >= 10 ? propre.slice(0, coupe) : propre.slice(0, max)).trim().replace(/[\s,;:–—-]+$/u, "");
  return `${base}…`;
}

export function largeurLibelle(texte: string): number {
  return Math.ceil(texte.length * 6.6) + 18;
}

export function rangerIntervalles(intervalles: readonly { debut: number; fin: number }[]): number[] {
  const lignes = new Array<number>(intervalles.length).fill(0);
  const ordre = intervalles.map((intervalle, index) => ({ ...intervalle, index })).sort((a, b) => a.debut - b.debut || a.fin - b.fin);
  const fins: number[] = [];
  for (const item of ordre) {
    let ligne = fins.findIndex((fin) => item.debut >= fin);
    if (ligne < 0) {
      ligne = fins.length;
      fins.push(item.fin);
    } else {
      fins[ligne] = item.fin;
    }
    lignes[item.index] = ligne;
  }
  return lignes;
}

export type PoseBarre = { ligne: number; x: number; w: number; libelle: string; nomDedans: boolean };
export type PosePoint = { ligne: number; x: number; libelle: string; grappe: number[] | null };

export function poserBarres(
  barres: readonly { debut: number; fin: number; titre: string }[],
  debut: number,
  fin: number,
  largeur: number,
): PoseBarre[] {
  const span = Math.max(fin - debut, 1);
  const prepares = barres.map((barre) => {
    const libelle = libelleCourt(barre.titre, 42);
    const x = xDepuis(barre.debut, debut, fin, largeur);
    const w = Math.max(10, xDepuis(Math.max(barre.fin, barre.debut), debut, fin, largeur) - x);
    const nomDedans = w >= largeurLibelle(libelle);
    const labelAns = nomDedans ? 0 : (largeurLibelle(libelle) / largeur) * span;
    return { ...barre, libelle, x, w, nomDedans, occupeDebut: barre.debut - labelAns, occupeFin: barre.fin };
  });
  const lignes = rangerIntervalles(prepares.map((barre) => ({ debut: barre.occupeDebut, fin: barre.occupeFin })));
  return prepares.map((barre, index) => {
    const forceDedans = !barre.nomDedans && barre.x < largeurLibelle(barre.libelle);
    return {
      ligne: lignes[index] ?? 0,
      x: barre.nomDedans || forceDedans ? barre.x : barre.x - largeurLibelle(barre.libelle),
      w: barre.w,
      libelle: barre.libelle,
      nomDedans: barre.nomDedans || forceDedans,
    };
  });
}

export function poserPoints(
  points: readonly { annee: number; titre: string }[],
  debut: number,
  fin: number,
  largeur: number,
  maxLignes = MAX_LIGNES_POINTS,
): PosePoint[] {
  const span = Math.max(fin - debut, 1);
  const ordre = points.map((point, index) => ({ ...point, index })).sort((a, b) => a.annee - b.annee || a.index - b.index);
  const resultat: PosePoint[] = points.map(() => ({ ligne: 0, x: 0, libelle: "", grappe: null }));
  const bords: number[] = [];
  const enAttente: typeof ordre = [];
  for (const point of ordre) {
    const x = ((point.annee - debut) / span) * largeur;
    const libelle = libelleCourt(point.titre, 34);
    const large = largeurLibelle(libelle);
    const gauche = Math.max(4, Math.min(x + 10, largeur - 4 - large));
    let ligne = bords.findIndex((bord) => gauche >= bord + 8);
    if (ligne < 0) {
      if (bords.length >= maxLignes) {
        enAttente.push(point);
        continue;
      }
      ligne = bords.length;
      bords.push(gauche + large);
    } else {
      bords[ligne] = gauche + large;
    }
    resultat[point.index] = { ligne, x: gauche, libelle, grappe: null };
  }
  const ligneGrappe = Math.max(0, Math.min(bords.length, maxLignes) - 1);
  let courant: typeof ordre = [];
  const fermer = () => {
    if (courant.length === 0) return;
    const x = ((courant[0].annee - debut) / span) * largeur;
    resultat[courant[0].index] = {
      ligne: ligneGrappe,
      x: Math.min(x, largeur - 48),
      libelle: `+${courant.length}`,
      grappe: courant.map((item) => item.index),
    };
    for (const autre of courant.slice(1)) resultat[autre.index] = { ligne: -1, x, libelle: "", grappe: null };
    courant = [];
  };
  for (const point of enAttente) {
    const precedent = courant[courant.length - 1];
    if (precedent && point.annee - precedent.annee > Math.max(3, span / 30)) fermer();
    courant.push(point);
  }
  fermer();
  return resultat;
}
