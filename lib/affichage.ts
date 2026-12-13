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

export function pasGraduation(etendue: number): number {
  const abs = Math.abs(etendue);
  if (abs <= 40) return 5;
  if (abs <= 80) return 10;
  if (abs <= 160) return 25;
  if (abs <= 400) return 50;
  if (abs <= 900) return 100;
  return 200;
}

export function graduations(debut: number, fin: number): number[] {
  if (!Number.isFinite(debut) || !Number.isFinite(fin) || fin < debut) return [];
  const pas = pasGraduation(fin - debut);
  const premier = Math.ceil(debut / pas) * pas;
  const ticks: number[] = [];
  for (let annee = premier; annee < fin; annee += pas) ticks.push(annee);
  if (ticks.length === 0 || ticks[0] !== debut) ticks.unshift(debut);
  if (ticks[ticks.length - 1] !== fin) ticks.push(fin);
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
