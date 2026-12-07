import type { Geometry, Position } from "geojson";
import { enonceAffiche } from "./enonces.ts";
import { exemplesActifs } from "./exemples.ts";
import { limiterLecture } from "./kairos-data.ts";
import { libelleLicence } from "./licences.ts";
import { nomDeFiche } from "./toponymes.ts";

export type TypeGeo = "point" | "ligne" | "zone" | "non_localisable";

export type FaitCite = {
  enonce: string;
  sourceLibelle: string | null;
};

export type LieuEpisode = {
  id: string;
  ordre: number;
  nom: string;
  typeGeo: TypeGeo;
  geometrie: Geometry | null;
  approximatif: boolean;
  methodeApprox: string | null;
  faits: FaitCite[];
};

export type EtapeTrajet = {
  ordre: number;
  lieuId: string | null;
  nom: string;
  typeGeo: TypeGeo;
  point: { latitude: number; longitude: number } | null;
  mode: string | null;
  fait: FaitCite | null;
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

type Ligne = Record<string, unknown>;

export type LectureLieux = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLONNES_LIEUX =
  "episode_id,lieu_id,ordre,nom_source,nom_normalise,nom_affiche,type_geo,geometrie_geojson,approximatif,methode_approx,referentiel,referentiel_id,referentiel_url,licence,attribution,fait_ids";
const COLONNES_TRAJET =
  "episode_id,trajet,ordre,nb_etapes,lieu_id,lieu_nom,type_geo,geometrie_geojson,mode,fait_id";

/** nom_affiche, sinon nom_normalise, sinon nom_source. */
export function nomLieu(affiche: string | null, normalise: string | null, source: string | null): string | null {
  return texte(affiche) ?? texte(normalise) ?? texte(source);
}

export function libelleEtapes(trajet: TrajetEpisode): string {
  return trajet.etapes
    .map((etape) => `${etape.ordre}. ${etape.nom}${etape.mode ? ` (${etape.mode})` : ""}`)
    .join(" → ");
}

export function pointRepresentatif(geometrie: Geometry | null): { latitude: number; longitude: number } | null {
  if (!geometrie) return null;
  if (geometrie.type === "Point") return depuisPosition(geometrie.coordinates);
  if (geometrie.type === "MultiPoint") return moyenne(geometrie.coordinates);
  if (geometrie.type === "LineString") return milieuLigne(geometrie.coordinates);
  if (geometrie.type === "MultiLineString") return milieuLigne(geometrie.coordinates.flat());
  if (geometrie.type === "Polygon") return moyenne(anneauOuvert(geometrie.coordinates[0] ?? []));
  if (geometrie.type === "MultiPolygon") return moyenne(anneauOuvert(geometrie.coordinates[0]?.[0] ?? []));
  if (geometrie.type === "GeometryCollection") {
    for (const enfant of geometrie.geometries) {
      const point = pointRepresentatif(enfant);
      if (point) return point;
    }
  }
  return null;
}

export function aDeLaGeometrie(couche: CoucheLieux): boolean {
  if (couche.lieux.some((lieu) => lieu.typeGeo !== "non_localisable" && lieu.geometrie)) return true;
  return couche.trajets.some((trajet) => trajet.etapes.some((etape) => etape.point));
}

/** [ouest, sud, est, nord]. Un point isolé garde une emprise minimale. */
export function empriseLieux(couche: CoucheLieux): [number, number, number, number] | null {
  const points: Array<[number, number]> = [];
  for (const lieu of couche.lieux) {
    if (lieu.typeGeo !== "non_localisable") collecterPositions(lieu.geometrie, points);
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
  lire: (chemin: string) => Promise<LectureLieux> = lireParDefaut,
  exemples: boolean = exemplesActifs(),
): Promise<CoucheLieux> {
  if (!UUID.test(episodeId)) return exemples ? lieuxFictifs() : LIEUX_VIDES;
  const filtre = `episode_id=eq.${encodeURIComponent(episodeId)}`;
  const [lieux, trajets] = await Promise.all([
    lire(`/rest/v1/v_element_lieux?select=${COLONNES_LIEUX}&${filtre}&order=ordre.asc`),
    lire(`/rest/v1/v_element_trajet?select=${COLONNES_TRAJET}&${filtre}&order=ordre.asc`),
  ]);
  const lignesLieux = lieux.etat === "ok" ? lieux.lignes : [];
  const lignesTrajets = trajets.etat === "ok" ? trajets.lignes : [];
  if (lignesLieux.length === 0 && lignesTrajets.length === 0) return exemples ? lieuxFictifs() : LIEUX_VIDES;
  const faits = await lireFaits(
    [...identifiantsDe(lignesLieux, "fait_ids"), ...lignesTrajets.flatMap((ligne) => identifiants(ligne.fait_id))],
    lire,
  );
  return assembler(lignesLieux, lignesTrajets, faits);
}

/** Coordonnées fictives, réservées aux tests. Jamais servies sans le drapeau d'exemples. */
export function lieuxFictifs(): CoucheLieux {
  const point: Geometry = { type: "Point", coordinates: [31.15, 26.4] };
  const ligne: Geometry = {
    type: "LineString",
    coordinates: [
      [31.05, 26.7],
      [31.35, 26.7],
    ],
  };
  const zone: Geometry = {
    type: "Polygon",
    coordinates: [
      [
        [31.8, 27.2],
        [32.2, 27.2],
        [32.2, 27.6],
        [31.8, 27.6],
        [31.8, 27.2],
      ],
    ],
  };
  const fait = { enonce: "Énoncé fictif, réservé aux tests.", sourceLibelle: "Source fictive" };
  const lieux: LieuEpisode[] = [
    {
      id: "fictif-carrieres",
      ordre: 1,
      nom: "Carrières fictif",
      typeGeo: "point",
      geometrie: point,
      approximatif: true,
      methodeApprox: "repère fictif de test",
      faits: [fait],
    },
    {
      id: "fictif-traversee",
      ordre: 2,
      nom: "Traversée fictif",
      typeGeo: "ligne",
      geometrie: ligne,
      approximatif: false,
      methodeApprox: null,
      faits: [],
    },
    {
      id: "fictif-plateau",
      ordre: 3,
      nom: "Plateau fictif",
      typeGeo: "zone",
      geometrie: zone,
      approximatif: true,
      methodeApprox: "repère fictif de test",
      faits: [],
    },
    {
      id: "fictif-sans-position",
      ordre: 4,
      nom: "Lieu fictif sans position",
      typeGeo: "non_localisable",
      geometrie: null,
      approximatif: false,
      methodeApprox: null,
      faits: [],
    },
  ];
  return {
    lieux,
    trajets: [
      {
        nom: "Trajet fictif",
        ordre: 1,
        etapes: [
          { ordre: 1, lieuId: "fictif-carrieres", nom: "Carrières fictif", typeGeo: "point", point: pointRepresentatif(point), mode: null, fait },
          { ordre: 2, lieuId: "fictif-traversee", nom: "Traversée fictif", typeGeo: "ligne", point: pointRepresentatif(ligne), mode: "fictif", fait: null },
          { ordre: 3, lieuId: "fictif-plateau", nom: "Plateau fictif", typeGeo: "zone", point: pointRepresentatif(zone), mode: null, fait: null },
        ],
      },
    ],
    attributions: [
      {
        attribution: "Référentiel fictif, réservé aux tests",
        licence: "CC0",
        url: "https://example.invalid/referentiel-fictif",
      },
    ],
  };
}

function assembler(lignesLieux: Ligne[], lignesTrajets: Ligne[], faits: Map<string, FaitCite>): CoucheLieux {
  const sources = new Map<string, string | null>();
  for (const ligne of lignesLieux) {
    const id = texte(ligne.lieu_id);
    if (id) sources.set(id, texte(ligne.nom_source));
  }
  const lieux = lignesLieux.flatMap((ligne) => {
    const id = texte(ligne.lieu_id);
    const nom = nomDeFiche({
      ficheId: id,
      nomCourant: nomLieu(texte(ligne.nom_affiche), texte(ligne.nom_normalise), texte(ligne.nom_source)),
      nomSource: texte(ligne.nom_source),
    });
    const typeGeo = typeDe(ligne.type_geo);
    if (!id || !nom || !typeGeo) return [];
    return [
      {
        id,
        ordre: entier(ligne.ordre) ?? 0,
        nom,
        typeGeo,
        geometrie: typeGeo === "non_localisable" ? null : geometrieDe(ligne.geometrie_geojson),
        approximatif: booleen(ligne.approximatif),
        methodeApprox: texte(ligne.methode_approx),
        faits: identifiants(ligne.fait_ids).flatMap((faitId) => {
          const fait = faits.get(faitId);
          return fait ? [fait] : [];
        }),
      } satisfies LieuEpisode,
    ];
  });
  const groupes = new Map<string, TrajetEpisode>();
  for (const ligne of lignesTrajets) {
    const lieuId = texte(ligne.lieu_id);
    const nomEtape = nomDeFiche({
      ficheId: lieuId,
      nomCourant: texte(ligne.lieu_nom),
      nomSource: lieuId ? (sources.get(lieuId) ?? null) : null,
    });
    const typeGeo = typeDe(ligne.type_geo) ?? "point";
    if (!nomEtape) continue;
    const cle = texte(ligne.trajet) ?? "trajet";
    const trajet = groupes.get(cle) ?? { nom: cle, ordre: entier(ligne.ordre) ?? 0, etapes: [] };
    const geometrie = geometrieDe(ligne.geometrie_geojson);
    const faitId = texte(ligne.fait_id);
    trajet.etapes.push({
      ordre: entier(ligne.ordre) ?? trajet.etapes.length + 1,
      lieuId,
      nom: nomEtape,
      typeGeo,
      point: typeGeo === "non_localisable" ? null : pointRepresentatif(geometrie),
      mode: texte(ligne.mode),
      fait: faitId ? (faits.get(faitId) ?? null) : null,
    });
    groupes.set(cle, trajet);
  }
  const trajets = [...groupes.values()].flatMap((trajet) => {
    const etapes = [...trajet.etapes].sort((a, b) => a.ordre - b.ordre);
    return etapes.length > 0 ? [{ ...trajet, etapes }] : [];
  });
  return { lieux, trajets, attributions: attributionsDe(lignesLieux) };
}

function attributionsDe(lignes: Ligne[]): AttributionReferentiel[] {
  const vues = new Map<string, AttributionReferentiel>();
  for (const ligne of lignes) {
    const attribution = texte(ligne.attribution);
    if (!attribution) continue;
    const url = urlHttps(ligne.referentiel_url);
    const licence = libelleLicence(texte(ligne.licence));
    const cle = `${attribution}|${url ?? ""}|${licence ?? ""}`;
    if (!vues.has(cle)) vues.set(cle, { attribution, licence, url });
  }
  return [...vues.values()];
}

async function lireFaits(ids: string[], lire: (chemin: string) => Promise<LectureLieux>): Promise<Map<string, FaitCite>> {
  const uniques = [...new Set(ids)].filter((id) => UUID.test(id));
  const faits = new Map<string, FaitCite>();
  if (uniques.length === 0) return faits;
  const lecture = await lire(
    `/rest/v1/fait_brut?select=id,enonce,source:source_id(libelle_affichage)&id=in.(${uniques.join(",")})`,
  );
  if (lecture.etat !== "ok") return faits;
  for (const ligne of lecture.lignes) {
    const id = texte(ligne.id);
    const enonce = texte(ligne.enonce);
    if (!id || !enonce) continue;
    const source = ligne.source;
    const sourceLibelle =
      source && typeof source === "object" && !Array.isArray(source)
        ? texte((source as Ligne).libelle_affichage)
        : null;
    faits.set(id, { enonce: enonceAffiche(enonce, sourceLibelle), sourceLibelle });
  }
  return faits;
}

async function lireParDefaut(chemin: string): Promise<LectureLieux> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return { etat: "vide" };
  try {
    const reponse = await limiterLecture(() =>
      fetch(`${url}${chemin}`, {
        headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 60 },
      } as RequestInit),
    );
    if (!reponse.ok) return { etat: "vide" };
    const json: unknown = await reponse.json();
    if (!Array.isArray(json)) return { etat: "vide" };
    return { etat: "ok", lignes: json as Ligne[] };
  } catch {
    return { etat: "vide" };
  }
}

function collecterPositions(geometrie: Geometry | null, points: Array<[number, number]>) {
  if (!geometrie) return;
  if (geometrie.type === "GeometryCollection") {
    for (const enfant of geometrie.geometries) collecterPositions(enfant, points);
    return;
  }
  visiterCoordonnees(geometrie.coordinates, points);
}

function visiterCoordonnees(valeur: unknown, points: Array<[number, number]>) {
  if (!Array.isArray(valeur)) return;
  if (valeur.length >= 2 && typeof valeur[0] === "number" && typeof valeur[1] === "number") {
    const longitude = valeur[0];
    const latitude = valeur[1];
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) points.push([longitude, latitude]);
    return;
  }
  for (const enfant of valeur) visiterCoordonnees(enfant, points);
}

function identifiantsDe(lignes: Ligne[], cle: string): string[] {
  return lignes.flatMap((ligne) => identifiants(ligne[cle]));
}

function identifiants(valeur: unknown): string[] {
  if (Array.isArray(valeur)) return valeur.flatMap((id) => (typeof id === "string" && UUID.test(id) ? [id] : []));
  if (typeof valeur === "string" && UUID.test(valeur)) return [valeur];
  return [];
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

function depuisPosition(position: Position): { latitude: number; longitude: number } | null {
  const longitude = position[0];
  const latitude = position[1];
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

function moyenne(positions: Position[]): { latitude: number; longitude: number } | null {
  const points = positions.flatMap((position) => {
    const point = depuisPosition(position);
    return point ? [point] : [];
  });
  if (points.length === 0) return null;
  const somme = points.reduce(
    (acc, point) => ({ latitude: acc.latitude + point.latitude, longitude: acc.longitude + point.longitude }),
    { latitude: 0, longitude: 0 },
  );
  return { latitude: somme.latitude / points.length, longitude: somme.longitude / points.length };
}

function milieuLigne(coords: Position[]): { latitude: number; longitude: number } | null {
  if (coords.length === 0) return null;
  if (coords.length === 1) return depuisPosition(coords[0]);
  let total = 0;
  const segments: { longueur: number; a: Position; b: Position }[] = [];
  for (let i = 1; i < coords.length; i += 1) {
    const a = coords[i - 1];
    const b = coords[i];
    const longueur = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segments.push({ longueur, a, b });
    total += longueur;
  }
  if (total === 0) return depuisPosition(coords[0]);
  let reste = total / 2;
  for (const segment of segments) {
    if (reste <= segment.longueur || segment === segments[segments.length - 1]) {
      const t = segment.longueur === 0 ? 0 : reste / segment.longueur;
      return depuisPosition([
        segment.a[0] + (segment.b[0] - segment.a[0]) * t,
        segment.a[1] + (segment.b[1] - segment.a[1]) * t,
      ]);
    }
    reste -= segment.longueur;
  }
  return depuisPosition(coords[coords.length - 1]);
}

function anneauOuvert(coords: Position[]): Position[] {
  if (coords.length > 1 && memePoint(coords[0], coords[coords.length - 1])) return coords.slice(0, -1);
  return coords;
}

function memePoint(a: Position, b: Position): boolean {
  return a[0] === b[0] && a[1] === b[1];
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

function urlHttps(valeur: unknown): string | null {
  const url = texte(valeur);
  if (!url || !/^https:\/\//i.test(url)) return null;
  return url;
}
