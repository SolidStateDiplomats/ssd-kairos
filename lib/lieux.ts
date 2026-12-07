import type { Geometry, Position } from "geojson";

export type TypeGeo = "point" | "ligne" | "zone" | "non_localisable";

export type LieuEpisode = {
  id: string;
  ordre: number;
  nom: string;
  typeGeo: TypeGeo;
  geometrie: Geometry | null;
  approximatif: boolean;
};

export type EtapeTrajet = {
  ordre: number;
  nom: string;
  point: { latitude: number; longitude: number } | null;
};

export type TrajetEpisode = {
  nom: string;
  ordre: number;
  etapes: EtapeTrajet[];
};

export type AttributionReferentiel = {
  attribution: string;
  licence: string | null;
  url: string | null;
};

export type CoucheLieux = {
  lieux: LieuEpisode[];
  trajets: TrajetEpisode[];
  attributions: AttributionReferentiel[];
};

export const LIEUX_VIDES: CoucheLieux = { lieux: [], trajets: [], attributions: [] };

export const ATTRIBUTION_GEONAMES: AttributionReferentiel = {
  attribution: "GeoNames, CC BY 4.0",
  licence: null,
  url: null,
};

type Ligne = Record<string, unknown>;
type Lecture = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLONNES_LIEUX =
  "episode_id,lieu_id,ordre,nom_source,type_geo,geometrie_geojson,approximatif,referentiel,licence";
const COLONNES_TRAJET = "episode_id,trajet,ordre,lieu_id,type_geo,geometrie_geojson";

/** Nom ancien publié. Un titre anglais ou une notice de source ne s'affiche pas. */
export function nomAncien(valeur: string | null | undefined): string | null {
  const nom = valeur?.trim() ?? "";
  if (!nom || noticeAnglaise(nom)) return null;
  return nom;
}

function noticeAnglaise(nom: string): boolean {
  return /\b(the|river|types\s*:|pleiades|natural earth|period of|kingdom of|empire of)\b/i.test(nom);
}

export function aDeLaGeometrie(couche: CoucheLieux): boolean {
  if (couche.lieux.some((lieu) => lieu.typeGeo !== "non_localisable" && lieu.geometrie)) return true;
  return couche.trajets.some((trajet) => trajet.etapes.filter((etape) => etape.point).length >= 2);
}

export function libelleEtapes(trajet: TrajetEpisode): string {
  return trajet.etapes.map((etape) => `${etape.ordre}. ${etape.nom}`).join(" → ");
}

export function empriseLieux(couche: CoucheLieux): [number, number, number, number] | null {
  const points: Array<[number, number]> = [];
  for (const lieu of couche.lieux) {
    if (lieu.typeGeo !== "non_localisable") collecter(lieu.geometrie, points);
  }
  for (const trajet of couche.trajets) {
    for (const etape of trajet.etapes) {
      if (etape.point) points.push([etape.point.longitude, etape.point.latitude]);
    }
  }
  if (points.length === 0) return null;
  let ouest = 180;
  let est = -180;
  let sud = 90;
  let nord = -90;
  for (const [longitude, latitude] of points) {
    if (longitude < ouest) ouest = longitude;
    if (longitude > est) est = longitude;
    if (latitude < sud) sud = latitude;
    if (latitude > nord) nord = latitude;
  }
  const minimum = 0.8;
  if (est - ouest < minimum) {
    const centre = (est + ouest) / 2;
    ouest = centre - minimum / 2;
    est = centre + minimum / 2;
  }
  if (nord - sud < minimum) {
    const centre = (nord + sud) / 2;
    sud = centre - minimum / 2;
    nord = centre + minimum / 2;
  }
  return [ouest, sud, est, nord];
}

export async function lireLieuxEpisode(
  episodeId: string,
  lire: (chemin: string) => Promise<Lecture> = lireParDefaut,
): Promise<CoucheLieux> {
  if (!UUID.test(episodeId)) return LIEUX_VIDES;
  const filtre = `episode_id=eq.${encodeURIComponent(episodeId)}`;
  const [lieux, trajets] = await Promise.all([
    lire(`/rest/v1/v_element_lieux?select=${COLONNES_LIEUX}&${filtre}&order=ordre.asc`),
    lire(`/rest/v1/v_element_trajet?select=${COLONNES_TRAJET}&${filtre}&order=ordre.asc`),
  ]);
  const lignesLieux = lieux.etat === "ok" ? lieux.lignes : [];
  const lignesTrajets = trajets.etat === "ok" ? trajets.lignes : [];
  return assembler(lignesLieux, lignesTrajets);
}

function assembler(lignesLieux: Ligne[], lignesTrajets: Ligne[]): CoucheLieux {
  const noms = new Map<string, string>();
  const points = new Map<string, { latitude: number; longitude: number }>();
  const lieux = lignesLieux.flatMap((ligne) => {
    const id = texte(ligne.lieu_id);
    const nom = nomAncien(texte(ligne.nom_source));
    const typeGeo = typeDe(ligne.type_geo);
    if (!id || !nom || !typeGeo) return [];
    const geometrie = typeGeo === "non_localisable" ? null : geometrieDe(ligne.geometrie_geojson);
    noms.set(id, nom);
    const point = pointRepresentatif(geometrie);
    if (point) points.set(id, point);
    return [
      {
        id,
        ordre: entier(ligne.ordre) ?? 0,
        nom,
        typeGeo,
        geometrie,
        approximatif: booleen(ligne.approximatif),
      } satisfies LieuEpisode,
    ];
  });
  const groupes = new Map<string, TrajetEpisode>();
  for (const ligne of lignesTrajets) {
    const lieuId = texte(ligne.lieu_id);
    const nom = (lieuId ? noms.get(lieuId) : null) ?? null;
    if (!nom) continue;
    const cle = texte(ligne.trajet) ?? "trajet";
    const trajet = groupes.get(cle) ?? { nom: cle, ordre: entier(ligne.ordre) ?? 0, etapes: [] };
    const propre = pointRepresentatif(geometrieDe(ligne.geometrie_geojson)) ?? (lieuId ? (points.get(lieuId) ?? null) : null);
    trajet.etapes.push({
      ordre: entier(ligne.ordre) ?? trajet.etapes.length + 1,
      nom,
      point: typeDe(ligne.type_geo) === "non_localisable" ? null : propre,
    });
    groupes.set(cle, trajet);
  }
  const trajets = [...groupes.values()].flatMap((trajet) => {
    const etapes = [...trajet.etapes].sort((a, b) => a.ordre - b.ordre);
    return etapes.length > 0 ? [{ ...trajet, etapes }] : [];
  });
  const geonames = lignesLieux.some((ligne) => {
    const ref = (texte(ligne.referentiel) ?? "").toLowerCase();
    const licence = texte(ligne.licence) ?? "";
    return ref === "geonames" || /cc by 4\.0/i.test(licence);
  });
  return { lieux, trajets, attributions: geonames ? [ATTRIBUTION_GEONAMES] : [] };
}

export function pointRepresentatif(geometrie: Geometry | null): { latitude: number; longitude: number } | null {
  if (!geometrie) return null;
  if (geometrie.type === "Point") return depuis(geometrie.coordinates);
  if (geometrie.type === "LineString") return depuis(geometrie.coordinates[Math.floor(geometrie.coordinates.length / 2)] ?? []);
  if (geometrie.type === "Polygon") return depuis(geometrie.coordinates[0]?.[0] ?? []);
  if (geometrie.type === "MultiPolygon") return depuis(geometrie.coordinates[0]?.[0]?.[0] ?? []);
  return null;
}

function collecter(geometrie: Geometry | null, points: Array<[number, number]>) {
  if (!geometrie) return;
  if (geometrie.type === "GeometryCollection") {
    for (const enfant of geometrie.geometries) collecter(enfant, points);
    return;
  }
  visiter(geometrie.coordinates, points);
}

function visiter(valeur: unknown, points: Array<[number, number]>) {
  if (!Array.isArray(valeur)) return;
  if (valeur.length >= 2 && typeof valeur[0] === "number" && typeof valeur[1] === "number") {
    const longitude = valeur[0];
    const latitude = valeur[1];
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) points.push([longitude, latitude]);
    return;
  }
  for (const enfant of valeur) visiter(enfant, points);
}

async function lireParDefaut(chemin: string): Promise<Lecture> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return { etat: "vide" };
  try {
    const reponse = await fetch(`${url}${chemin}`, {
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 },
    } as RequestInit);
    if (!reponse.ok) return { etat: "vide" };
    const json: unknown = await reponse.json();
    if (!Array.isArray(json)) return { etat: "vide" };
    return { etat: "ok", lignes: json as Ligne[] };
  } catch {
    return { etat: "vide" };
  }
}

function geometrieDe(valeur: unknown): Geometry | null {
  const brut = typeof valeur === "string" ? json(valeur) : valeur;
  if (!brut || typeof brut !== "object" || !("type" in brut)) return null;
  return brut as Geometry;
}

function json(valeur: string): unknown {
  try {
    return JSON.parse(valeur);
  } catch {
    return null;
  }
}

function typeDe(valeur: unknown): TypeGeo | null {
  const type = texte(valeur);
  if (type === "point" || type === "ligne" || type === "zone" || type === "non_localisable") return type;
  return null;
}

function depuis(position: Position): { latitude: number; longitude: number } | null {
  const longitude = position[0];
  const latitude = position[1];
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function booleen(valeur: unknown): boolean {
  return valeur === true || valeur === "true" || valeur === "t";
}
