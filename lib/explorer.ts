import type { ElementAnnee } from "./carte-couches.ts";

export const TAGS_EVENEMENT = [
  { id: "politique", libelle: "Politique & Empires" },
  { id: "militaire", libelle: "Militaire" },
  { id: "economie", libelle: "Économie & Commerce" },
  { id: "sciences", libelle: "Sciences & Techniques" },
  { id: "culture", libelle: "Culture & Idées" },
  { id: "societe", libelle: "Société & Droit" },
  { id: "nature", libelle: "Nature & Climat" },
] as const;

export const TYPES_ENTITE = [
  { id: "personne", libelle: "Personne" },
  { id: "lieu", libelle: "Lieu" },
  { id: "peuple", libelle: "Peuple" },
  { id: "organisation", libelle: "Organisation" },
] as const;

export const PERIODES_RAPIDES = [
  { id: "antiquite", libelle: "Antiquité", annee: -800 },
  { id: "classique", libelle: "Classique", annee: -200 },
  { id: "moyen-age", libelle: "Moyen Âge", annee: 1000 },
  { id: "renaissance", libelle: "Renaissance / Moderne", annee: 1550 },
  { id: "xixe", libelle: "XIXe", annee: 1850 },
  { id: "xxe", libelle: "XXe", annee: 1950 },
] as const;

export type CouchesExplorer = {
  frontieres: boolean;
  villes: boolean;
  tags: string[];
  types: string[];
};

export type EtatExplorer = {
  annee: number;
  couches: CouchesExplorer;
  lat: number | null;
  lng: number | null;
  zoom: number | null;
};

export const COUCHES_DEFAUT: CouchesExplorer = {
  frontieres: true,
  villes: true,
  tags: [],
  types: [],
};

export function pasTemporel(annee: number): { petit: number; grand: number } {
  if (annee < 0) return { petit: 50, grand: 200 };
  if (annee < 1500) return { petit: 25, grand: 100 };
  return { petit: 10, grand: 50 };
}

export function snapshotVoisin(annees: readonly number[], annee: number, sens: -1 | 1): number {
  if (annees.length === 0) return annee;
  const triees = [...annees].sort((a, b) => a - b);
  if (sens < 0) {
    const precedents = triees.filter((item) => item < annee);
    return precedents[precedents.length - 1] ?? triees[0]!;
  }
  return triees.find((item) => item > annee) ?? triees[triees.length - 1]!;
}

export function decalerAnnee(annees: readonly number[], annee: number, delta: number): number {
  const cible = annee + delta;
  if (annees.length === 0) return cible;
  return annees.reduce((meilleure, item) => (Math.abs(item - cible) < Math.abs(meilleure - cible) ? item : meilleure));
}

export type VueLectureExplorer = { genre: "parcours" } | { genre: "sujet"; id: string };

export type ElementGroupeExplorer = {
  id: string;
  genre: "entite" | "evenement";
  nom: string;
  typeOuTags: string;
  date: string | null;
};

export type VueElementExplorer =
  | { genre: "entite"; id: string }
  | { genre: "evenement"; id: string }
  | { genre: "zone"; id: string; nom: string; annee: number }
  | { genre: "groupe"; elements: ElementGroupeExplorer[] };

export type VueExplorer = VueLectureExplorer | VueElementExplorer;

export const Z_INDEX_PANNEAU_EXPLORER = 1200;
export const Z_INDEX_MENU_COUCHES_EXPLORER = 2000;
export const POSITION_ATTRIBUTION_EXPLORER = "bottomleft" as const;
export const COTE_PANNEAU_LECTURE_EXPLORER = "gauche" as const;
export const COTE_PANNEAU_ELEMENT_EXPLORER = "droite" as const;
export const ONGLET_POINT_MOBILE = "Point";
export const HAUTEUR_FRISE_MOBILE_MAX = 80;

export function nombreCouchesActives(couches: CouchesExplorer): number {
  return Number(couches.frontieres) + Number(couches.villes) + couches.tags.length + couches.types.length;
}

export function estVueLecture(genre: string): boolean {
  return genre === "parcours" || genre === "sujet";
}

export function ciblePanneauExplorer(genre: string): "lecture" | "element" {
  return estVueLecture(genre) ? "lecture" : "element";
}

export function ongletsMobileExplorer(lectureOuverte: boolean, elementOuvert: boolean): boolean {
  return lectureOuverte && elementOuvert;
}

export function fenetreTemporelle(annee: number): number {
  if (annee < 0) return 150;
  if (annee < 500) return 100;
  if (annee < 1500) return 50;
  if (annee < 1800) return 25;
  return 15;
}

export function typeEntiteExplorer(type: string | null): string {
  if (type === "institution") return "organisation";
  return type ?? "";
}

export function libelleRetourGroupe(nombre: number): string {
  return `← Retour aux ${nombre} éléments`;
}

export function typeOuTagsElement(element: ElementAnnee): string {
  if (element.elementType === "evenement") {
    const tags = element.tags.map((tag) => TAGS_EVENEMENT.find((item) => item.id === tag)?.libelle ?? tag);
    return tags.length > 0 ? tags.join(" · ") : "Événement";
  }
  const type = typeEntiteExplorer(element.entiteType);
  return TYPES_ENTITE.find((item) => item.id === type)?.libelle ?? "Entité";
}

export function elementGroupeDepuis(element: ElementAnnee): ElementGroupeExplorer {
  return {
    id: element.id,
    genre: element.elementType,
    nom: element.titre,
    typeOuTags: typeOuTagsElement(element),
    date: element.dateLibelle,
  };
}

export function compteursExplorer(elements: readonly ElementAnnee[]): {
  tags: Record<string, number>;
  types: Record<string, number>;
  evenementsSansTag: number;
} {
  const tags: Record<string, number> = Object.fromEntries(TAGS_EVENEMENT.map((tag) => [tag.id, 0]));
  const types: Record<string, number> = Object.fromEntries(TYPES_ENTITE.map((type) => [type.id, 0]));
  let evenementsSansTag = 0;
  for (const element of elements) {
    if (element.elementType === "evenement") {
      if (element.tags.length === 0) evenementsSansTag += 1;
      for (const tag of element.tags) if (tag in tags) tags[tag] += 1;
    } else {
      const type = typeEntiteExplorer(element.entiteType);
      if (type in types) types[type] += 1;
    }
  }
  return { tags, types, evenementsSansTag };
}

export function elementsVisibles(elements: readonly ElementAnnee[], couches: CouchesExplorer): ElementAnnee[] {
  return elements.filter((element) => {
    if (element.elementType === "evenement") return element.tags.some((tag) => couches.tags.includes(tag));
    return couches.types.includes(typeEntiteExplorer(element.entiteType));
  });
}

export function serialiserEtatExplorer(etat: EtatExplorer): string {
  const params = new URLSearchParams();
  params.set("annee", String(etat.annee));
  const couches = [
    etat.couches.frontieres ? "frontieres" : null,
    etat.couches.villes ? "villes" : null,
    ...etat.couches.tags,
    ...etat.couches.types,
  ].filter((item): item is string => Boolean(item));
  params.set("couches", couches.join(","));
  if (etat.lat != null && etat.lng != null && etat.zoom != null) {
    params.set("lat", etat.lat.toFixed(3));
    params.set("lng", etat.lng.toFixed(3));
    params.set("zoom", String(etat.zoom));
  }
  return params.toString();
}

export function lireEtatExplorer(params: URLSearchParams, anneeDefaut: number): EtatExplorer {
  const brutAnnee = params.get("annee");
  const anneeBrute = brutAnnee == null || brutAnnee === "" ? Number.NaN : Number(brutAnnee);
  const annee = Number.isFinite(anneeBrute) ? Math.trunc(anneeBrute) : anneeDefaut;
  const brut = params.get("couches");
  const couches = brut == null ? { ...COUCHES_DEFAUT, tags: [], types: [] } : couchesDepuis(brut);
  const lat = nombre(params.get("lat"));
  const lng = nombre(params.get("lng"));
  const zoom = nombre(params.get("zoom"));
  return { annee, couches, lat, lng, zoom };
}

function couchesDepuis(brut: string): CouchesExplorer {
  const items = brut.split(",").map((item) => item.trim()).filter(Boolean);
  return {
    frontieres: items.includes("frontieres"),
    villes: items.includes("villes"),
    tags: items.filter((item) => TAGS_EVENEMENT.some((tag) => tag.id === item)),
    types: items.filter((item) => TYPES_ENTITE.some((type) => type.id === item)),
  };
}

function nombre(valeur: string | null): number | null {
  if (!valeur) return null;
  const n = Number(valeur);
  return Number.isFinite(n) ? n : null;
}

export function cleGroupe(latitude: number, longitude: number, zoom: number): string {
  const pas = zoom >= 6 ? 0.4 : zoom >= 4 ? 1.2 : 3;
  return `${Math.round(latitude / pas)}:${Math.round(longitude / pas)}`;
}
