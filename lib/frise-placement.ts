import type { ElementPose } from "./affichage.ts";
import { sansInterp } from "./interp.ts";

export const MAX_LIGNES_POINTS = 5;

/** Bureau : la piste a exactement la largeur du conteneur. Mobile : au plus deux écrans. */
export function largeurAffichee(conteneur: number, mobile: boolean): number {
  if (conteneur <= 0) return 0;
  const utile = Math.floor(conteneur);
  return mobile ? utile * 2 : utile;
}

/** Petite marge autour de la période réelle, pour que les barres ne collent pas au bord. */
export function periodeAvecMarge(debut: number, fin: number): { debut: number; fin: number } {
  const span = Math.max(1, fin - debut);
  const marge = Math.max(2, Math.round(span * 0.03));
  return { debut: debut - marge, fin: fin + marge };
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
  const prepares = barres.map((barre) => {
    const libelle = libelleCourt(sansInterp(barre.titre), 42);
    const x = xDepuis(barre.debut, debut, fin, largeur);
    const w = Math.max(8, xDepuis(Math.max(barre.fin, barre.debut), debut, fin, largeur) - x);
    return { ...barre, libelle, x, w, nomDedans: true, occupeDebut: barre.debut, occupeFin: Math.max(barre.fin, barre.debut) };
  });
  const lignes = rangerIntervalles(prepares.map((barre) => ({ debut: barre.occupeDebut, fin: barre.occupeFin })));
  return prepares.map((barre, index) => ({
    ligne: lignes[index] ?? 0,
    x: barre.x,
    w: Math.min(barre.w, Math.max(8, largeur - barre.x)),
    libelle: barre.libelle,
    nomDedans: true,
  }));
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
    const libelle = libelleCourt(sansInterp(point.titre), 34);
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
