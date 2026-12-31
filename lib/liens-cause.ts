import { formaterAnnee } from "./annees.ts";
import { nomVisible } from "./affichage.ts";

export const TYPES_LIEN = ["declencheur", "cause_directe", "contexte_favorable", "consequence_long_terme"] as const;
export type TypeLien = (typeof TYPES_LIEN)[number];

export type LienCause = {
  id: string;
  type: TypeLien;
  phrase: string | null;
  sourceId: string;
  sourceTitre: string;
  sourceAnnee: number | null;
  sourceLat: number | null;
  sourceLon: number | null;
  sourceThemeIds: string[];
  sourceSujetIds: string[];
  cibleId: string;
  cibleTitre: string;
  cibleAnnee: number | null;
  cibleLat: number | null;
  cibleLon: number | null;
  cibleThemeIds: string[];
  cibleSujetIds: string[];
};

export type StyleLien = {
  couleur: string;
  epaisseur: number;
  pointille: string | null;
  libelle: string;
};

export type PointCarte = { x: number; y: number };

export type NoeudCause = {
  id: string;
  titre: string;
  annee: number | null;
  latitude: number | null;
  longitude: number | null;
  x: number;
  y: number;
};

type Ligne = Record<string, unknown>;

const STYLES: Record<TypeLien, StyleLien> = {
  declencheur: { couleur: "#f0c14a", epaisseur: 3.4, pointille: null, libelle: "Déclencheur" },
  cause_directe: { couleur: "#f4f1ea", epaisseur: 2.2, pointille: null, libelle: "Cause directe" },
  contexte_favorable: { couleur: "#9ec5e8", epaisseur: 1.7, pointille: "7 6", libelle: "Contexte favorable" },
  consequence_long_terme: { couleur: "#e0b48a", epaisseur: 1.8, pointille: "2 6", libelle: "Conséquence à long terme" },
};

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function ids(valeur: unknown): string[] {
  if (!Array.isArray(valeur)) return [];
  return valeur.flatMap((item) => (typeof item === "string" && item ? [item] : []));
}

function typeLien(valeur: unknown): TypeLien | null {
  return typeof valeur === "string" && (TYPES_LIEN as readonly string[]).includes(valeur) ? (valeur as TypeLien) : null;
}

export function styleLien(type: TypeLien): StyleLien {
  return STYLES[type];
}

export function liensCauseDepuis(lignes: readonly Ligne[]): LienCause[] {
  const vus = new Set<string>();
  const liens: LienCause[] = [];
  for (const ligne of lignes) {
    const id = texte(ligne.lien_id);
    const type = typeLien(ligne.type);
    const sourceId = texte(ligne.source_id);
    const cibleId = texte(ligne.cible_id);
    const sourceTitre = nomVisible(ligne.source_titre);
    const cibleTitre = nomVisible(ligne.cible_titre);
    if (!id || !type || !sourceId || !cibleId || !sourceTitre || !cibleTitre || vus.has(id)) continue;
    vus.add(id);
    liens.push({
      id,
      type,
      phrase: texte(ligne.phrase),
      sourceId,
      sourceTitre,
      sourceAnnee: nombre(ligne.source_annee),
      sourceLat: nombre(ligne.source_lat),
      sourceLon: nombre(ligne.source_lon),
      sourceThemeIds: ids(ligne.source_theme_ids),
      sourceSujetIds: ids(ligne.source_sujet_ids),
      cibleId,
      cibleTitre,
      cibleAnnee: nombre(ligne.cible_annee),
      cibleLat: nombre(ligne.cible_lat),
      cibleLon: nombre(ligne.cible_lon),
      cibleThemeIds: ids(ligne.cible_theme_ids),
      cibleSujetIds: ids(ligne.cible_sujet_ids),
    });
  }
  return liens;
}

export function liensDuSujet(liens: readonly LienCause[], sujetId: string): LienCause[] {
  return liens.filter((lien) => lien.sourceSujetIds.includes(sujetId) || lien.cibleSujetIds.includes(sujetId));
}

export function lienHorsTheme(lien: LienCause, themeId: string): boolean {
  return !lien.sourceThemeIds.includes(themeId) || !lien.cibleThemeIds.includes(themeId);
}

export function completerCoordonnees(
  liens: readonly LienCause[],
  points: ReadonlyMap<string, { latitude: number; longitude: number }>,
): LienCause[] {
  return liens.map((lien) => {
    const source = points.get(lien.sourceId);
    const cible = points.get(lien.cibleId);
    return {
      ...lien,
      sourceLat: lien.sourceLat ?? source?.latitude ?? null,
      sourceLon: lien.sourceLon ?? source?.longitude ?? null,
      cibleLat: lien.cibleLat ?? cible?.latitude ?? null,
      cibleLon: lien.cibleLon ?? cible?.longitude ?? null,
    };
  });
}

export function lienDessinable(lien: LienCause): boolean {
  return lien.sourceLat != null && lien.sourceLon != null && lien.cibleLat != null && lien.cibleLon != null;
}

export function libelleAnnee(annee: number | null): string {
  return annee == null ? "date inconnue" : formaterAnnee(annee);
}

export function premierThemeAutre(ids: readonly string[], themeId: string): string | null {
  return ids.find((id) => id !== themeId) ?? null;
}

export function mentionThemeLien(
  lien: LienCause,
  themeId: string,
  titresThemes: Readonly<Record<string, string>> = {},
): string | null {
  const sourceDedans = lien.sourceThemeIds.includes(themeId);
  const cibleDedans = lien.cibleThemeIds.includes(themeId);
  if (sourceDedans && cibleDedans) return null;
  if (!sourceDedans) {
    const autre = premierThemeAutre(lien.sourceThemeIds, themeId);
    const titre = autre ? titresThemes[autre]?.trim() : "";
    return titre ? `Lien venant du thème ${titre}` : null;
  }
  if (!cibleDedans) {
    const autre = premierThemeAutre(lien.cibleThemeIds, themeId);
    const titre = autre ? titresThemes[autre]?.trim() : "";
    return titre ? `Lien vers le thème ${titre}` : null;
  }
  return null;
}

export function contenuInfobulle(
  lien: LienCause,
  themeId: string,
  titresThemes: Readonly<Record<string, string>> = {},
): { type: string; mention: string | null; phrase: string | null; sens: string } {
  return {
    type: styleLien(lien.type).libelle,
    mention: mentionThemeLien(lien, themeId, titresThemes),
    phrase: lien.phrase,
    sens: `${lien.sourceTitre} (${libelleAnnee(lien.sourceAnnee)}) → ${lien.cibleTitre} (${libelleAnnee(lien.cibleAnnee)})`,
  };
}

export function texteInfobulle(
  lien: LienCause,
  themeId: string,
  titresThemes: Readonly<Record<string, string>> = {},
): string {
  const contenu = contenuInfobulle(lien, themeId, titresThemes);
  return [contenu.type, contenu.mention, contenu.phrase, contenu.sens].filter(Boolean).join("\n");
}

export function courbeBezier(depart: PointCarte, arrivee: PointCarte, decalage: number, segments = 18): PointCarte[] {
  const dx = arrivee.x - depart.x;
  const dy = arrivee.y - depart.y;
  const longueur = Math.hypot(dx, dy) || 1;
  const controle = {
    x: (depart.x + arrivee.x) / 2 - (dy / longueur) * decalage,
    y: (depart.y + arrivee.y) / 2 + (dx / longueur) * decalage,
  };
  const points: PointCarte[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const u = 1 - t;
    points.push({
      x: u * u * depart.x + 2 * u * t * controle.x + t * t * arrivee.x,
      y: u * u * depart.y + 2 * u * t * controle.y + t * t * arrivee.y,
    });
  }
  return points;
}

export function pointeFleche(courbe: readonly PointCarte[], taille: number): PointCarte[] {
  if (courbe.length < 2) return [];
  const fin = courbe[courbe.length - 1]!;
  const avant = courbe[courbe.length - 2]!;
  const angle = Math.atan2(fin.y - avant.y, fin.x - avant.x);
  const gauche = angle + Math.PI * 0.82;
  const droite = angle - Math.PI * 0.82;
  return [
    fin,
    { x: fin.x + Math.cos(gauche) * taille, y: fin.y + Math.sin(gauche) * taille },
    { x: fin.x + Math.cos(droite) * taille, y: fin.y + Math.sin(droite) * taille },
  ];
}

export const LONGUEUR_TITRE_NOEUD = 22;

export function titreNoeudCourt(titre: string): string {
  const propre = titre.trim();
  if (propre.length <= LONGUEUR_TITRE_NOEUD) return propre;
  return `${propre.slice(0, LONGUEUR_TITRE_NOEUD - 1)}…`;
}

export type NoeudReseauLibelle = NoeudCause & { libelleDessus: boolean };

export function placerReseauLibelle(
  noeuds: readonly NoeudCause[],
  largeurMax?: number,
): {
  noeuds: NoeudReseauLibelle[];
  largeur: number;
  hauteur: number;
} {
  const margeX = largeurMax != null ? 52 : 80;
  const margeHaut = 28;
  const margeBas = 56;
  const rangHauteur = 78;
  const bandeEcart = 18;
  const annees = [...new Set(noeuds.map((noeud) => noeud.annee ?? 0))].sort((a, b) => a - b);
  const piles = new Map<number, number>();
  for (const noeud of noeuds) {
    const annee = noeud.annee ?? 0;
    piles.set(annee, (piles.get(annee) ?? 0) + 1);
  }
  const maxPile = Math.max(1, ...piles.values(), 1);
  const minColonne = 92;
  const colonnePreferee = 148;
  const dispo = largeurMax != null && Number.isFinite(largeurMax) ? Math.max(160, largeurMax) : null;
  const colonnesMax = dispo == null ? Math.max(1, annees.length) : Math.max(1, Math.floor((dispo - 8) / minColonne));
  const colonnesParBande = Math.max(1, Math.min(Math.max(1, annees.length), colonnesMax));
  const colonne =
    dispo == null
      ? colonnePreferee
      : Math.max(minColonne, Math.min(colonnePreferee, (dispo - 8) / colonnesParBande));
  const bandes = Math.max(1, Math.ceil(Math.max(1, annees.length) / colonnesParBande));
  const hauteurBande = margeHaut + Math.max(0, maxPile - 1) * rangHauteur + margeBas;
  const places = noeuds.map((noeud) => {
    const annee = noeud.annee ?? 0;
    const index = Math.max(0, annees.indexOf(annee));
    const bande = Math.floor(index / colonnesParBande);
    const colonneIndex = index % colonnesParBande;
    const rangDansAnnee = noeuds
      .filter((autre) => (autre.annee ?? 0) === annee)
      .sort((a, b) => a.titre.localeCompare(b.titre, "fr") || a.id.localeCompare(b.id))
      .findIndex((autre) => autre.id === noeud.id);
    return {
      ...noeud,
      x: colonne / 2 + colonneIndex * colonne,
      y: bande * (hauteurBande + bandeEcart) + margeHaut + Math.max(0, rangDansAnnee) * rangHauteur,
      libelleDessus: false,
    };
  });
  const largeur = Math.max(168, colonnesParBande * colonne);
  return {
    noeuds: places,
    largeur: dispo == null ? Math.max(168, margeX * 2 + Math.max(0, annees.length - 1) * colonnePreferee) : Math.min(dispo, Math.max(largeur, dispo)),
    hauteur: bandes * hauteurBande + Math.max(0, bandes - 1) * bandeEcart,
  };
}

export function placerReseauVertical(noeuds: readonly NoeudCause[]): {
  noeuds: NoeudReseauLibelle[];
  largeur: number;
  hauteur: number;
} {
  const tries = [...noeuds].sort(
    (a, b) => (a.annee ?? 0) - (b.annee ?? 0) || a.titre.localeCompare(b.titre, "fr") || a.id.localeCompare(b.id),
  );
  const ligne = 54;
  const places = tries.map((noeud, index) => ({
    ...noeud,
    x: 18,
    y: 22 + index * ligne,
    libelleDessus: false,
  }));
  return {
    noeuds: places,
    largeur: 280,
    hauteur: Math.max(72, 16 + tries.length * ligne),
  };
}

export function disposerReseau(liens: readonly LienCause[]): { noeuds: NoeudCause[]; liens: LienCause[] } {
  const parId = new Map<string, NoeudCause>();
  for (const lien of liens) {
    if (!parId.has(lien.sourceId)) {
      parId.set(lien.sourceId, {
        id: lien.sourceId,
        titre: lien.sourceTitre,
        annee: lien.sourceAnnee,
        latitude: lien.sourceLat,
        longitude: lien.sourceLon,
        x: 0,
        y: 0,
      });
    }
    if (!parId.has(lien.cibleId)) {
      parId.set(lien.cibleId, {
        id: lien.cibleId,
        titre: lien.cibleTitre,
        annee: lien.cibleAnnee,
        latitude: lien.cibleLat,
        longitude: lien.cibleLon,
        x: 0,
        y: 0,
      });
    }
  }
  const noeuds = [...parId.values()].sort(
    (a, b) => (a.annee ?? 0) - (b.annee ?? 0) || a.titre.localeCompare(b.titre, "fr") || a.id.localeCompare(b.id),
  );
  const annees = [...new Set(noeuds.map((noeud) => noeud.annee ?? 0))].sort((a, b) => a - b);
  const piles = new Map<number, number>();
  for (const noeud of noeuds) {
    const annee = noeud.annee ?? 0;
    const rang = piles.get(annee) ?? 0;
    piles.set(annee, rang + 1);
    const index = Math.max(0, annees.indexOf(annee));
    const t = annees.length <= 1 ? 0.5 : index / (annees.length - 1);
    noeud.x = 14 + t * 72;
    noeud.y = 16 + rang * 18;
  }
  return { noeuds, liens: [...liens] };
}

export function causesEtConsequences(liens: readonly LienCause[], sujetId: string): { causes: LienCause[]; consequences: LienCause[] } {
  return {
    causes: liens.filter((lien) => lien.cibleSujetIds.includes(sujetId)),
    consequences: liens.filter((lien) => lien.sourceSujetIds.includes(sujetId)),
  };
}
