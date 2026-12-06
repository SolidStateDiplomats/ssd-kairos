import type { Feature, FeatureCollection, Geometry } from "geojson";

export type ProprietesEntite = {
  id?: string | null;
  nom_source?: string | null;
  nom_normalise?: string | null;
  type_entite?: string | null;
  subjecto?: string | null;
  partof?: string | null;
  precision_frontiere?: string | null;
  derive?: boolean | null;
  note_methode?: string | null;
  non_distinguee_dans_source?: boolean | null;
  annee?: number | null;
  from_year?: number | null;
  to_year?: number | null;
  wikipedia?: string | null;
  toponymes_historiques?: unknown;
};

const MOTIF_EGYPTE =
  /egypt|égypte|egypte|ptolema|lagide|ankhwennefer|ânkhouenn|ankhouenn|united arab republic|république arabe unie|republique arabe unie/i;

const LIBELLES_TYPE: Record<string, string> = {
  empire: "Empire",
  etat: "État",
  zone_culturelle: "Zone culturelle",
  sous_zone_derivee: "Sous-zone dérivée",
};

export function proprietes(feature: Feature): ProprietesEntite {
  return (feature.properties ?? {}) as ProprietesEntite;
}

export function estSousZoneDerivee(props: ProprietesEntite): boolean {
  return props.type_entite === "sous_zone_derivee";
}

/** Un nom français n'existe que si `nom_normalise` n'est pas NULL. L'égalité avec la source ne compte pas. */
function nomsEntite(props: Pick<ProprietesEntite, "nom_normalise" | "nom_source">): {
  francais: string | null;
  source: string;
} {
  const normalise = props.nom_normalise == null ? "" : String(props.nom_normalise).trim();
  const source = (props.nom_source ?? "").trim();
  return { francais: normalise || null, source };
}

function nomsDistincts(francais: string | null, source: string): boolean {
  return Boolean(francais && source && francais.localeCompare(source, "fr", { sensitivity: "accent" }) !== 0);
}

/** Nom français s'il existe, sinon le nom de la source. */
export function nomAffiche(props: Pick<ProprietesEntite, "nom_normalise" | "nom_source">): string {
  const { francais, source } = nomsEntite(props);
  return francais || source || "Entité sans nom";
}

/** Titre de la fiche. Le nom de source n'apparaît que s'il existe un nom français différent. */
export function titreFiche(props: Pick<ProprietesEntite, "nom_normalise" | "nom_source">): {
  titre: string;
  nomSource: string | null;
} {
  const { francais, source } = nomsEntite(props);
  return {
    titre: francais || source || "Entité sans nom",
    nomSource: nomsDistincts(francais, source) ? source : null,
  };
}

/** Fragment du bandeau : nom français avec la source, ou le nom de source seul. */
export function libelleDansLaSource(props: Pick<ProprietesEntite, "nom_normalise" | "nom_source">): string {
  const { francais, source } = nomsEntite(props);
  if (nomsDistincts(francais, source)) return `${francais} (dans la source : ${source})`;
  return francais || source || "entité sans nom";
}

export function cleCouleur(props: ProprietesEntite): string {
  return (props.nom_source || props.nom_normalise || "entité").trim();
}

export function estEntiteEgyptienne(props: ProprietesEntite): boolean {
  const texte = [props.nom_source, props.nom_normalise, props.subjecto].filter(Boolean).join(" ");
  return MOTIF_EGYPTE.test(texte);
}

export function aMettreEnAvant(props: ProprietesEntite, entitesDemandees: readonly string[] = []): boolean {
  if (props.non_distinguee_dans_source) return true;
  if (estEntiteEgyptienne(props)) return true;
  if (entitesDemandees.length === 0) return false;
  const noms = [props.nom_source, props.nom_normalise].map((nom) => (nom ?? "").trim().toLowerCase());
  return entitesDemandees.some((demande) => noms.includes(demande.trim().toLowerCase()));
}

export function libelleType(type: string | null | undefined): string {
  if (!type) return "non renseigné";
  return LIBELLES_TYPE[type] ?? type.replaceAll("_", " ");
}

export function libellePrecision(precision: string | null | undefined): string {
  if (!precision || precision.trim() === "" || precision.trim().toUpperCase() === "NULL") {
    return "non renseignée";
  }
  return precision.trim();
}

function listerNoms(noms: string[]): string {
  if (noms.length === 0) return "l'ensemble indiqué par la source";
  if (noms.length === 1) return noms[0];
  if (noms.length === 2) return `${noms[0]} et ${noms[1]}`;
  return `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
}

/** Le Caire, dans la vallée : un État ou un empire qui le contient couvre l'Égypte. */
const POINT_EGYPTE = { lng: 31.23, lat: 30.04 };

function anneauContient(anneau: readonly (readonly number[])[], lng: number, lat: number): boolean {
  let dedans = false;
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
    const xi = anneau[i][0];
    const yi = anneau[i][1];
    const xj = anneau[j][0];
    const yj = anneau[j][1];
    const coupe = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (coupe) dedans = !dedans;
  }
  return dedans;
}

function polygoneContient(anneaux: readonly (readonly (readonly number[])[])[], lng: number, lat: number): boolean {
  if (!anneaux[0] || !anneauContient(anneaux[0], lng, lat)) return false;
  for (let trou = 1; trou < anneaux.length; trou++) {
    if (anneauContient(anneaux[trou], lng, lat)) return false;
  }
  return true;
}

function geometrieContientEgypte(geometrie: Feature["geometry"]): boolean {
  if (!geometrie) return false;
  if (geometrie.type === "Polygon") return polygoneContient(geometrie.coordinates, POINT_EGYPTE.lng, POINT_EGYPTE.lat);
  if (geometrie.type === "MultiPolygon") {
    return geometrie.coordinates.some((polygone) => polygoneContient(polygone, POINT_EGYPTE.lng, POINT_EGYPTE.lat));
  }
  return false;
}

function couvreEgypte(feature: Feature): boolean {
  const props = proprietes(feature);
  if (props.non_distinguee_dans_source) return true;
  const type = props.type_entite;
  return (type === "etat" || type === "empire") && geometrieContientEgypte(feature.geometry);
}

/** Bandeau calculé uniquement sur la couche de l'année affichée. */
export function noteEgypte(features: readonly Feature[]): string | null {
  const traduits = new Set<string>();
  const sources = new Set<string>();
  for (const feature of features) {
    const props = proprietes(feature);
    if (!couvreEgypte(feature)) continue;
    const { francais, source } = nomsEntite(props);
    if (nomsDistincts(francais, source)) traduits.add(`${francais} (dans la source : ${source})`);
    else if (francais) traduits.add(francais);
    else if (source) sources.add(source);
  }
  if (traduits.size === 0 && sources.size === 1) {
    return `Ici, l'Égypte fait partie de l'entité nommée ${[...sources][0]} dans la source.`;
  }
  if (traduits.size === 0 && sources.size > 1) {
    return `Ici, l'Égypte fait partie des entités nommées ${listerNoms([...sources])} dans la source.`;
  }
  const mentions = [...traduits, ...[...sources].map((nom) => `l'entité nommée ${nom} dans la source`)];
  if (mentions.length === 0) return null;
  return `Ici, l'Égypte fait partie de : ${listerNoms(mentions)}.`;
}

export function preparerCouche(collection: FeatureCollection): FeatureCollection {
  const features = (collection.features ?? []).filter((feature) => {
    if (!feature.geometry) return false;
    return !estSousZoneDerivee(proprietes(feature));
  });
  return { type: "FeatureCollection", features };
}

export function estCollection(valeur: unknown): valeur is FeatureCollection {
  if (!valeur || typeof valeur !== "object") return false;
  const candidat = valeur as FeatureCollection;
  return candidat.type === "FeatureCollection" && Array.isArray(candidat.features);
}

/** La RPC peut renvoyer la collection telle quelle, en texte, ou imbriquée. */
export function extraireCollection(valeur: unknown): FeatureCollection | null {
  if (typeof valeur === "string") {
    try {
      return extraireCollection(JSON.parse(valeur) as unknown);
    } catch {
      return null;
    }
  }
  if (estCollection(valeur)) return valeur;
  if (Array.isArray(valeur)) return valeur.length === 1 ? extraireCollection(valeur[0]) : null;
  if (!valeur || typeof valeur !== "object") return null;
  const objet = valeur as Record<string, unknown>;
  for (const cle of ["carte_couche", "data", "geojson", "result"]) {
    if (cle in objet) {
      const interne = extraireCollection(objet[cle]);
      if (interne) return interne;
    }
  }
  return null;
}

export type ToponymeHistorique = {
  nom: string;
  latitude: number;
  longitude: number;
};

function lireToponyme(valeur: unknown): ToponymeHistorique | null {
  if (!valeur || typeof valeur !== "object") return null;
  const candidat = valeur as { nom?: unknown; latitude?: unknown; longitude?: unknown };
  if (typeof candidat.nom !== "string" || !candidat.nom.trim()) return null;
  if (typeof candidat.latitude !== "number" || typeof candidat.longitude !== "number") return null;
  if (Math.abs(candidat.latitude) > 90 || Math.abs(candidat.longitude) > 180) return null;
  return { nom: candidat.nom.trim(), latitude: candidat.latitude, longitude: candidat.longitude };
}

/**
 * Emplacement réservé aux futurs toponymes historiques en français.
 * On n'affiche que ce que les données fournissent dans `toponymes_historiques`.
 * Rien n'est inventé ici.
 */
export function toponymesHistoriques(features: readonly Feature[]): ToponymeHistorique[] {
  const vus = new Set<string>();
  const toponymes: ToponymeHistorique[] = [];
  for (const feature of features) {
    const brut = proprietes(feature).toponymes_historiques;
    if (!Array.isArray(brut)) continue;
    for (const entree of brut) {
      const toponyme = lireToponyme(entree);
      if (!toponyme) continue;
      const cle = `${toponyme.nom}|${toponyme.latitude}|${toponyme.longitude}`;
      if (vus.has(cle)) continue;
      vus.add(cle);
      toponymes.push(toponyme);
    }
  }
  return toponymes;
}

export function geometrieUtile(geometrie: Geometry | null | undefined): geometrie is Geometry {
  return Boolean(geometrie);
}
