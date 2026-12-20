import { formaterAnnee } from "./annees.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const COULEUR_ENTITE = "#2F5D8A";
export const FOND_ENTITE = "#EAF1F8";
export const COULEUR_EVENEMENT = "#B5523B";
export const FOND_EVENEMENT = "#FBEDE8";
export const COULEUR_CAUSE = "#3F7D58";
export const FOND_CAUSE = "#EAF4EE";

export const TEINTES_TYPE: Record<string, string> = {
  personne: "#2F5D8A",
  peuple: "#3E6F9E",
  organisation: "#1E4568",
  institution: "#1E4568",
  lieu: "#4C7EAA",
};

/** Un uuid ne s'affiche jamais : on rend le repli. */
export function nomVisible(valeur: unknown, repli = ""): string {
  if (typeof valeur !== "string") return repli;
  const propre = valeur.trim();
  if (!propre || UUID.test(propre)) return repli;
  return propre;
}

export function phraseConnexion(ligne: {
  phrase?: unknown;
  source?: unknown;
  relation?: unknown;
  cible?: unknown;
}): string {
  const phrase = nomVisible(ligne.phrase);
  if (phrase) return phrase;
  const source = nomVisible(ligne.source);
  const relation = nomVisible(ligne.relation, "lié à");
  const cible = nomVisible(ligne.cible);
  return [source, relation, cible].filter(Boolean).join(" ");
}

export function pointDepuis(latitude: number, longitude: number): { type: "Point"; coordinates: [number, number] } {
  if (Math.abs(latitude) > 90 && Math.abs(longitude) <= 90) {
    return { type: "Point", coordinates: [latitude, longitude] };
  }
  return { type: "Point", coordinates: [longitude, latitude] };
}

export type MarqueurCarte = {
  geojson: unknown;
  titre: string;
  href: string | null;
  cle: boolean;
  genre: "entite" | "evenement";
  latitude?: number | null;
  longitude?: number | null;
  localisation?: string | null;
  sousType?: string | null;
  date?: string | null;
  resume?: string | null;
  nomComplement?: string | null;
};

export type ElementPose = {
  id: string;
  titre: string;
  href: string;
  debut: number;
  fin: number;
  hors: boolean;
  date: string;
  description: string | null;
  cle: boolean;
  /** `undefined` : bande de thème. `null` ou vide : pas de date propre. */
  dateOrigine?: string | null;
};

const PAS_GRADUATION = [1, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;
const ECART_MIN_PCT = 8;
const ECART_MIN_PX = 8;
const LARGEUR_AXE_DEFAUT = 720;

/** Pas assez large pour viser au plus sept intervalles, donc environ six à huit repères. */
export function pasGraduation(etendue: number): number {
  const abs = Math.abs(etendue);
  for (const pas of PAS_GRADUATION) {
    if (abs / pas <= 7) return pas;
  }
  return PAS_GRADUATION[PAS_GRADUATION.length - 1];
}

function largeurLibelle(annee: number): number {
  return formaterAnnee(annee).length * 6.5 + 6;
}

function boiteLibelle(
  annee: number,
  debut: number,
  fin: number,
  largeur: number,
  role: "debut" | "milieu" | "fin",
): { gauche: number; droite: number } {
  const x = ((annee - debut) / Math.max(fin - debut, 1)) * largeur;
  const texte = largeurLibelle(annee);
  if (role === "debut") return { gauche: 0, droite: texte };
  if (role === "fin") return { gauche: largeur - texte, droite: largeur };
  return { gauche: x - texte / 2, droite: x + texte / 2 };
}

function assezEspace(
  precedent: number,
  suivant: number,
  debut: number,
  fin: number,
  largeur: number,
  rolePrecedent: "debut" | "milieu",
  roleSuivant: "milieu" | "fin",
): boolean {
  const etendue = Math.max(fin - debut, 1);
  if (((suivant - precedent) / etendue) * 100 < ECART_MIN_PCT) return false;
  const avant = boiteLibelle(precedent, debut, fin, largeur, rolePrecedent);
  const apres = boiteLibelle(suivant, debut, fin, largeur, roleSuivant);
  return apres.gauche >= avant.droite + ECART_MIN_PX && apres.gauche >= 0 && avant.droite <= largeur;
}

export function graduations(debut: number, fin: number, largeur = LARGEUR_AXE_DEFAUT): number[] {
  if (!Number.isFinite(debut) || !Number.isFinite(fin) || fin < debut) return [];
  if (fin === debut) return [debut];
  const axe = largeur > 0 ? largeur : LARGEUR_AXE_DEFAUT;
  const pas = pasGraduation(fin - debut);
  const premier = Math.ceil(debut / pas) * pas;
  const candidats: number[] = [];
  for (let annee = premier; annee < fin; annee += pas) {
    if (annee > debut) candidats.push(annee);
  }
  const ticks = [debut];
  for (const annee of candidats) {
    const rolePrecedent = ticks.length === 1 ? "debut" : "milieu";
    if (!assezEspace(ticks[ticks.length - 1], annee, debut, fin, axe, rolePrecedent, "milieu")) continue;
    if (!assezEspace(annee, fin, debut, fin, axe, "milieu", "fin")) continue;
    ticks.push(annee);
  }
  while (ticks.length > 1 && !assezEspace(ticks[ticks.length - 1], fin, debut, fin, axe, "milieu", "fin")) {
    ticks.pop();
  }
  if (ticks[ticks.length - 1] !== fin) {
    const rolePrecedent = ticks.length === 1 ? "debut" : "milieu";
    if (assezEspace(ticks[ticks.length - 1], fin, debut, fin, axe, rolePrecedent, "fin") || ticks.length === 1) {
      ticks.push(fin);
    }
  }
  return ticks;
}

/** Chaque libellé prend une ligne libre pour ne pas recouvrir le précédent. */
export function rangerLibelles(gauches: readonly number[], largeur = 14): number[] {
  const occupees: number[] = [];
  return gauches.map((gauche) => {
    const fin = gauche + largeur;
    let ligne = occupees.findIndex((jusqua) => gauche >= jusqua);
    if (ligne < 0) {
      ligne = occupees.length;
      occupees.push(fin);
    } else {
      occupees[ligne] = fin;
    }
    return ligne;
  });
}

export function placer(annee: number, debut: number, fin: number, hors: boolean): { gauche: number; bord: "avant" | "apres" | null } {
  if (hors) return annee < debut ? { gauche: 0, bord: "avant" } : { gauche: 100, bord: "apres" };
  const largeur = Math.max(fin - debut, 1);
  const ratio = ((annee - debut) / largeur) * 100;
  return { gauche: Math.min(98, Math.max(0, ratio)), bord: null };
}
