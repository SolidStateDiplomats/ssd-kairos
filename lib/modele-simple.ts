import type { Geometry } from "geojson";
import { empriseSaison } from "../config/saison.ts";
import { formaterAnnee } from "./annees.ts";
import { lireCadreExplicite, normaliserEmprise, resoudreCadrage } from "./cadrage.ts";
import { lireDimensionPrincipale, lireDimensions } from "./dimensions.ts";
import type { CoucheLieux } from "./lieux.ts";

export type EvenementQuand = {
  id: string;
  ordre: number;
  titre: string;
  description: string | null;
  dateLibelle: string | null;
  dimensions: string[];
  dimensionPrincipale: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  lieuNom: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
};

export type EntiteQui = {
  id: string;
  ordre: number;
  nom: string;
  type: string | null;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  role: string | null;
  membreDe: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
};

export type LieuSimple = {
  ordre: number;
  nom: string;
  latitude: number | null;
  longitude: number | null;
  geometrie: Geometry | null;
  situeDans: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
};

export type CadrageSimple = {
  annee: number | null;
  bbox: [number, number, number, number];
  repriseSaison: boolean;
};

export type ModeleSimple = {
  actif: boolean;
  quand: EvenementQuand[];
  qui: EntiteQui[];
  ou: LieuSimple[];
  cadrage: CadrageSimple | null;
};

export type Citation = {
  cle: string;
  nom: string;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
};

export const MODELE_INACTIF: ModeleSimple = { actif: false, quand: [], qui: [], ou: [], cadrage: null };

type Ligne = Record<string, unknown>;
type Lecture = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLONNES_QUAND =
  "episode_id,evenement_id,titre,description,date_libelle,debut_annee,fin_annee,lieu_nom,source_libelle,source_url,fiabilite,ordre,dimensions,dimension_principale";
const COLONNES_QUI =
  "episode_id,entite_id,nom,type,date_libelle,debut_annee,fin_annee,role_ligne,membre_de_nom,source_libelle,source_url,fiabilite,ordre";
const COLONNES_OU = "episode_id,nom,latitude,longitude,geometrie,situe_dans_nom,source_libelle,source_url,fiabilite,ordre";
const COLONNES_CADRAGE = "episode_id,annee,ouest,sud,est,nord,cadre_explicite";

/** Le libellé publié d'abord. Les années ne servent que s'il est vide. */
export function libellePeriode(
  dateLibelle: string | null,
  debut: number | null,
  fin: number | null,
): string | null {
  if (dateLibelle) return dateLibelle;
  if (debut != null && fin != null && debut !== fin) return `${formaterAnnee(debut)}–${formaterAnnee(fin)}`;
  if (debut != null) return formaterAnnee(debut);
  if (fin != null) return formaterAnnee(fin);
  return null;
}

/** La fiabilité n'est écrite que lorsqu'elle est incertaine ou contestée. */
export function fiabiliteASignaler(valeur: string | null): string | null {
  const texte = valeur?.trim() ?? "";
  if (!texte || !/incert|contest/i.test(texte)) return null;
  return texte;
}

export function citationsDuModele(modele: ModeleSimple): Citation[] {
  return [
    ...modele.quand.map((evenement) => ({
      cle: `quand-${evenement.ordre}-${evenement.id}`,
      nom: evenement.titre,
      sourceLibelle: evenement.sourceLibelle,
      sourceUrl: evenement.sourceUrl,
      fiabilite: fiabiliteASignaler(evenement.fiabilite),
    })),
    ...modele.qui.map((entite) => ({
      cle: `qui-${entite.ordre}-${entite.nom}`,
      nom: entite.nom,
      sourceLibelle: entite.sourceLibelle,
      sourceUrl: entite.sourceUrl,
      fiabilite: fiabiliteASignaler(entite.fiabilite),
    })),
    ...modele.ou.map((lieu) => ({
      cle: `ou-${lieu.ordre}-${lieu.nom}`,
      nom: lieu.nom,
      sourceLibelle: lieu.sourceLibelle,
      sourceUrl: lieu.sourceUrl,
      fiabilite: fiabiliteASignaler(lieu.fiabilite),
    })),
  ];
}

export function lieuxDepuisOu(lieux: readonly LieuSimple[]): CoucheLieux {
  return {
    lieux: lieux.flatMap((lieu) => {
      const geometrie = lieu.geometrie ?? point(lieu.longitude, lieu.latitude);
      return [
        {
          id: `${lieu.ordre}-${lieu.nom}`,
          ordre: lieu.ordre,
          nom: lieu.nom,
          typeGeo: geometrie ? "point" : "non_localisable",
          geometrie,
          approximatif: false,
        },
      ];
    }),
    trajets: [],
    attributions: [],
  };
}

export function assemblerModele(
  quand: readonly Ligne[],
  qui: readonly Ligne[],
  ou: readonly Ligne[],
  cadrage: readonly Ligne[],
): ModeleSimple {
  const evenements = evenementsDepuis(quand);
  const entites = entitesDepuis(qui);
  const lieux = lieuxSimplesDepuis(ou);
  return {
    actif: evenements.length > 0 || entites.length > 0 || lieux.length > 0,
    quand: evenements,
    qui: entites,
    ou: lieux,
    cadrage: cadrageDepuis(cadrage),
  };
}

export async function lireModeleSimple(
  episodeId: string,
  lire: (chemin: string) => Promise<Lecture> = lireParDefaut,
): Promise<ModeleSimple> {
  if (!UUID.test(episodeId)) return MODELE_INACTIF;
  const filtre = `episode_id=eq.${encodeURIComponent(episodeId)}`;
  const [quand, qui, ou, cadrage] = await Promise.all([
    lire(`/rest/v1/v_episode_quand?select=${COLONNES_QUAND}&${filtre}&order=ordre.asc`),
    lire(`/rest/v1/v_episode_qui?select=${COLONNES_QUI}&${filtre}&order=ordre.asc`),
    lire(`/rest/v1/v_episode_ou?select=${COLONNES_OU}&${filtre}&order=ordre.asc`),
    lire(`/rest/v1/v_episode_cadrage?select=${COLONNES_CADRAGE}&${filtre}&limit=1`),
  ]);
  return assemblerModele(
    quand.etat === "ok" ? quand.lignes : [],
    qui.etat === "ok" ? qui.lignes : [],
    ou.etat === "ok" ? ou.lignes : [],
    cadrage.etat === "ok" ? cadrage.lignes : [],
  );
}

function evenementsDepuis(lignes: readonly Ligne[]): EvenementQuand[] {
  return lignes
    .flatMap((ligne) => {
      const titre = texte(ligne.titre);
      if (!titre) return [];
      return [
        {
          id: texte(ligne.evenement_id) ?? titre,
          ordre: entier(ligne.ordre) ?? 0,
          titre,
          description: texte(ligne.description),
          dateLibelle: texte(ligne.date_libelle),
          dimensions: lireDimensions(ligne.dimensions),
          dimensionPrincipale: lireDimensionPrincipale(ligne.dimension_principale),
          debutAnnee: entier(ligne.debut_annee),
          finAnnee: entier(ligne.fin_annee),
          lieuNom: texte(ligne.lieu_nom),
          sourceLibelle: texte(ligne.source_libelle),
          sourceUrl: texte(ligne.source_url),
          fiabilite: texte(ligne.fiabilite),
        },
      ];
    })
    .sort((a, b) => a.ordre - b.ordre);
}

function entitesDepuis(lignes: readonly Ligne[]): EntiteQui[] {
  return lignes
    .flatMap((ligne) => {
      const nom = texte(ligne.nom);
      if (!nom) return [];
      return [
        {
          id: texte(ligne.entite_id) ?? "",
          ordre: entier(ligne.ordre) ?? 0,
          nom,
          type: texte(ligne.type),
          dateLibelle: texte(ligne.date_libelle),
          debutAnnee: entier(ligne.debut_annee),
          finAnnee: entier(ligne.fin_annee),
          role: texte(ligne.role_ligne),
          membreDe: texte(ligne.membre_de_nom),
          sourceLibelle: texte(ligne.source_libelle),
          sourceUrl: texte(ligne.source_url),
          fiabilite: texte(ligne.fiabilite),
        },
      ];
    })
    .sort((a, b) => a.ordre - b.ordre);
}

function lieuxSimplesDepuis(lignes: readonly Ligne[]): LieuSimple[] {
  return lignes
    .flatMap((ligne) => {
      const nom = texte(ligne.nom);
      if (!nom) return [];
      const geometrie = geometriePoint(ligne.geometrie);
      return [
        {
          ordre: entier(ligne.ordre) ?? 0,
          nom,
          latitude: nombre(ligne.latitude),
          longitude: nombre(ligne.longitude),
          geometrie,
          situeDans: texte(ligne.situe_dans_nom),
          sourceLibelle: texte(ligne.source_libelle),
          sourceUrl: texte(ligne.source_url),
          fiabilite: texte(ligne.fiabilite),
        },
      ];
    })
    .sort((a, b) => a.ordre - b.ordre);
}

function cadrageDepuis(lignes: readonly Ligne[]): CadrageSimple | null {
  const ligne = lignes[0];
  if (!ligne) return null;
  const annee = entier(ligne.annee);
  const ouest = nombre(ligne.ouest);
  const sud = nombre(ligne.sud);
  const est = nombre(ligne.est);
  const nord = nombre(ligne.nord);
  const bbox =
    ouest != null && sud != null && est != null && nord != null ? normaliserEmprise(ouest, sud, est, nord) : null;
  if (annee == null && !bbox) return null;
  const resolu = resoudreCadrage({
    annee,
    bbox,
    cadreExplicite: lireCadreExplicite(ligne.cadre_explicite, "cadre_explicite" in ligne) && bbox != null,
    empriseSaison: empriseSaison(),
  });
  return resolu;
}

function geometriePoint(valeur: unknown): Geometry | null {
  const brut = typeof valeur === "string" ? json(valeur) : valeur;
  if (!brut || typeof brut !== "object" || !("type" in brut)) return null;
  const geometrie = brut as Geometry;
  if (geometrie.type !== "Point") return null;
  const [longitude, latitude] = geometrie.coordinates;
  return point(longitude, latitude);
}

function point(longitude: number | null, latitude: number | null): Geometry | null {
  if (longitude == null || latitude == null) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { type: "Point", coordinates: [longitude, latitude] };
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
    const jsonCorps: unknown = await reponse.json();
    if (!Array.isArray(jsonCorps)) return { etat: "vide" };
    return { etat: "ok", lignes: jsonCorps as Ligne[] };
  } catch {
    return { etat: "vide" };
  }
}

function json(valeur: string): unknown {
  try {
    return JSON.parse(valeur);
  } catch {
    return null;
  }
}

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

function entier(valeur: unknown): number | null {
  const lu = nombre(valeur);
  return lu == null ? null : Math.trunc(lu);
}
