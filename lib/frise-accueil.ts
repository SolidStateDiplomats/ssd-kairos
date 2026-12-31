import { formaterAnnee } from "./annees.ts";
import { rangerIntervalles } from "./frise-placement.ts";
import { sansInterp } from "./interp.ts";

/** Un siècle occupe 100 px : dans la fourchette 80–120, assez large pour un libellé court. */
export const PX_PAR_SIECLE = 100;
export const NIVEAUX_ZOOM = [80, 100, 120] as const;
export const PADDING_FRISE_PX = 8;
export const LARGEUR_MIN_BARRE = 96;
export const ECART_BARRES_PX = 6;

/** Bornes et années cibles reprises de `/explorer`, plus la Préhistoire. */
export const RACCOURCIS_FRISE = [
  { id: "prehistoire", libelle: "Préhistoire", annee: -8000 },
  { id: "antiquite", libelle: "Antiquité", annee: -800 },
  { id: "moyen-age", libelle: "Moyen Âge", annee: 1000 },
  { id: "moderne", libelle: "Moderne", annee: 1550 },
  { id: "xixe", libelle: "XIXe", annee: 1850 },
  { id: "xxe", libelle: "XXe", annee: 1950 },
] as const;

export type PeriodeFrise = { debut: number; fin: number };

export function anneeFinEchelle(anneeCourante: number): number {
  return Number.isFinite(anneeCourante) ? Math.trunc(anneeCourante) : 2026;
}

export function echelleFriseAccueil(
  periodes: readonly PeriodeFrise[],
  anneeCourante: number,
): { debut: number; fin: number } {
  const fin = anneeFinEchelle(anneeCourante);
  const debuts = periodes.map((periode) => periode.debut).filter((annee) => Number.isFinite(annee));
  const debut = debuts.length > 0 ? Math.min(...debuts) : fin;
  return { debut: Math.min(debut, fin), fin };
}

export function largeurEchelle(debut: number, fin: number, pxParSiecle: number): number {
  const etendue = Math.max(0, fin - debut);
  return PADDING_FRISE_PX * 2 + (etendue / 100) * pxParSiecle;
}

export function xDepuisAnnee(annee: number, debut: number, pxParSiecle: number): number {
  return PADDING_FRISE_PX + ((annee - debut) / 100) * pxParSiecle;
}

export function anneeDepuisX(x: number, debut: number, pxParSiecle: number): number {
  return debut + ((x - PADDING_FRISE_PX) / pxParSiecle) * 100;
}

export function graduationsFrise(debut: number, fin: number, pxParSiecle: number): number[] {
  if (!Number.isFinite(debut) || !Number.isFinite(fin) || fin < debut) return [];
  const largeurLibelle = Math.max(formaterAnnee(debut).length, formaterAnnee(fin).length) * 6.5 + 12;
  const pasBrut = Math.max(100, Math.ceil((largeurLibelle / pxParSiecle) * 100));
  const pas = [100, 200, 500, 1000, 2000, 5000].find((candidat) => candidat >= pasBrut) ?? 5000;
  const ticks = [debut];
  const premier = Math.ceil((debut + 1) / pas) * pas;
  for (let annee = premier; annee < fin; annee += pas) {
    if (annee > debut && annee <= fin) ticks.push(annee);
  }
  if (ticks[ticks.length - 1] !== fin) ticks.push(fin);
  const propres = ticks.filter((annee) => annee <= fin);
  const minEcart = Math.max(40, Math.ceil((largeurLibelle / pxParSiecle) * 100));
  while (propres.length > 2 && fin - propres[propres.length - 2]! < minEcart) {
    propres.splice(propres.length - 2, 1);
  }
  return propres;
}

export type PoseBarreAccueil = {
  ligne: number;
  x: number;
  w: number;
};

export function poserBarresAccueil(
  barres: readonly { debut: number; fin: number; titre: string }[],
  debutEchelle: number,
  finEchelle: number,
  pxParSiecle: number,
): PoseBarreAccueil[] {
  const prepares = barres.map((barre) => {
    const debut = Math.max(debutEchelle, Math.min(barre.debut, finEchelle));
    const fin = Math.max(debut, Math.min(Math.max(barre.fin, barre.debut), finEchelle));
    const x = xDepuisAnnee(debut, debutEchelle, pxParSiecle);
    const naturelle = xDepuisAnnee(fin, debutEchelle, pxParSiecle) - x;
    const titre = sansInterp(barre.titre);
    const lisible = Math.min(LARGEUR_MIN_BARRE, Math.ceil(titre.length * 6.4) + 18);
    const w = Math.max(naturelle, lisible, 28);
    return { x, w, occupeDebut: x, occupeFin: x + w + ECART_BARRES_PX };
  });
  const lignes = rangerIntervalles(prepares.map((barre) => ({ debut: barre.occupeDebut, fin: barre.occupeFin })));
  return prepares.map((barre, index) => ({
    ligne: lignes[index] ?? 0,
    x: barre.x,
    w: barre.w,
  }));
}

export function scrollPourAnnee(
  annee: number,
  debut: number,
  pxParSiecle: number,
  largeurVue: number,
  largeurTotale: number,
): number {
  const cible = xDepuisAnnee(annee, debut, pxParSiecle) - Math.max(24, largeurVue * 0.18);
  return Math.max(0, Math.min(cible, Math.max(0, largeurTotale - largeurVue)));
}

export function scrollRaccourci(
  id: (typeof RACCOURCIS_FRISE)[number]["id"],
  debut: number,
  fin: number,
  pxParSiecle: number,
  largeurVue: number,
): number {
  const raccourci = RACCOURCIS_FRISE.find((item) => item.id === id) ?? RACCOURCIS_FRISE[0];
  const annee = Math.min(fin, Math.max(debut, raccourci.annee));
  return scrollPourAnnee(annee, debut, pxParSiecle, largeurVue, largeurEchelle(debut, fin, pxParSiecle));
}

/** Centre la vue sur l'année où le plus de thèmes se croisent. */
export function scrollOuverture(
  periodes: readonly PeriodeFrise[],
  debut: number,
  fin: number,
  pxParSiecle: number,
  largeurVue: number,
): number {
  const largeurTotale = largeurEchelle(debut, fin, pxParSiecle);
  if (largeurVue <= 0 || largeurTotale <= largeurVue || periodes.length === 0) return 0;
  let meilleure = debut;
  let score = -1;
  for (let annee = debut; annee <= fin; annee += 10) {
    const densite = periodes.filter((periode) => periode.debut <= annee && periode.fin >= annee).length;
    if (densite > score) {
      score = densite;
      meilleure = annee;
    }
  }
  const cible = xDepuisAnnee(meilleure, debut, pxParSiecle) - largeurVue / 2;
  return Math.max(0, Math.min(cible, Math.max(0, largeurTotale - largeurVue)));
}

export function zoomSuivant(pxParSiecle: number, sens: 1 | -1): number {
  const index = NIVEAUX_ZOOM.indexOf(pxParSiecle as (typeof NIVEAUX_ZOOM)[number]);
  const courant = index < 0 ? 1 : index;
  return NIVEAUX_ZOOM[Math.max(0, Math.min(NIVEAUX_ZOOM.length - 1, courant + sens))]!;
}

export function scrollApresZoom(
  scroll: number,
  largeurVue: number,
  ancienPx: number,
  nouveauPx: number,
  debut: number,
  fin: number,
): number {
  const centre = anneeDepuisX(scroll + largeurVue / 2, debut, ancienPx);
  const largeurTotale = largeurEchelle(debut, fin, nouveauPx);
  const cible = xDepuisAnnee(centre, debut, nouveauPx) - largeurVue / 2;
  return Math.max(0, Math.min(cible, Math.max(0, largeurTotale - largeurVue)));
}
