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
  const anneeBrute = Number(params.get("annee"));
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
