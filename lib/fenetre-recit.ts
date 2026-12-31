import { dateAffichee } from "./annees.ts";
import { tagsDepuis } from "./carte-couches.ts";
import { nomVisible } from "./affichage.ts";

export type EmpriseFenetre = { sud: number; ouest: number; nord: number; est: number };

export type ActeurRecit = {
  id: string;
  sujetIds: string[];
  type: string;
  titre: string;
  date: string | null;
  debut: number | null;
  fin: number | null;
  role: string | null;
  latitude: number | null;
  longitude: number | null;
  approximatif: boolean;
};

export type EvenementFenetre = {
  id: string;
  sujetIds: string[];
  titre: string;
  date: string | null;
  debut: number | null;
  fin: number | null;
  description: string | null;
  tags: string[];
  latitude: number | null;
  longitude: number | null;
  approximatif: boolean;
};

export type LienFenetre = {
  sujetId: string;
  sourceId: string;
  sourceTitre: string;
  cibleId: string;
  cibleTitre: string;
  relation: string;
};

export type GroupeActeurs = { type: string; libelle: string; acteurs: ActeurRecit[] };

const GROUPES_ACTEURS = [
  ["personne", "Personnes"],
  ["peuple", "Peuples"],
  ["organisation", "Organisations"],
  ["lieu", "Lieux"],
] as const;

type Ligne = Record<string, unknown>;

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

function typeActeur(valeur: unknown): string {
  const type = texte(valeur);
  if (type === "institution" || type === "etat" || type === "état") return "organisation";
  return type ?? "organisation";
}

export function roleCourt(valeur: unknown): string | null {
  const brut = texte(valeur);
  if (!brut) return null;
  const phrase = brut.split(/(?<=[.!?])\s+/)[0] ?? brut;
  if (phrase.length <= 110) return phrase;
  return `${phrase.slice(0, 107).trimEnd()}…`;
}

export function couvreAnnee(debut: number | null, fin: number | null, annee: number | null): boolean {
  if (annee == null) return true;
  if (debut == null && fin == null) return false;
  const bas = Math.min(debut ?? fin!, fin ?? debut!);
  const haut = Math.max(debut ?? fin!, fin ?? debut!);
  return annee >= bas && annee <= haut;
}

export function positionPrecise(
  latitude: number | null,
  longitude: number | null,
  approximatif = false,
): { latitude: number; longitude: number } | null {
  if (approximatif) return null;
  if (latitude == null || longitude == null) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export function dansEmprise(latitude: number | null, longitude: number | null, emprise: EmpriseFenetre | null): boolean {
  if (!emprise || latitude == null || longitude == null) return true;
  if (latitude < emprise.sud || latitude > emprise.nord) return false;
  if (emprise.ouest <= emprise.est) return longitude >= emprise.ouest && longitude <= emprise.est;
  return longitude >= emprise.ouest || longitude <= emprise.est;
}

export function acteursDepuis(lignes: readonly Ligne[]): ActeurRecit[] {
  const parId = new Map<string, ActeurRecit>();
  for (const ligne of lignes) {
    const id = texte(ligne.entite_id);
    const titre = nomVisible(ligne.titre);
    const sujetId = texte(ligne.sujet_id);
    if (!id || !titre || !sujetId) continue;
    const existant = parId.get(id);
    if (existant) {
      if (!existant.sujetIds.includes(sujetId)) existant.sujetIds.push(sujetId);
      continue;
    }
    parId.set(id, {
      id,
      sujetIds: [sujetId],
      type: typeActeur(ligne.type),
      titre,
      date: dateAffichee(texte(ligne.date_libelle), ligne.approximatif === true),
      debut: nombre(ligne.debut_annee),
      fin: nombre(ligne.fin_annee),
      role: roleCourt(ligne.description_courte),
      latitude: nombre(ligne.latitude),
      longitude: nombre(ligne.longitude),
      approximatif: ligne.approximatif === true,
    });
  }
  return [...parId.values()];
}

export function evenementsDepuis(lignes: readonly Ligne[], tagsParId: ReadonlyMap<string, string[]>): EvenementFenetre[] {
  const parId = new Map<string, EvenementFenetre>();
  for (const ligne of lignes) {
    const id = texte(ligne.evenement_id);
    const titre = nomVisible(ligne.titre);
    const sujetId = texte(ligne.sujet_id);
    if (!id || !titre || !sujetId) continue;
    const existant = parId.get(id);
    if (existant) {
      if (!existant.sujetIds.includes(sujetId)) existant.sujetIds.push(sujetId);
      continue;
    }
    parId.set(id, {
      id,
      sujetIds: [sujetId],
      titre,
      date: dateAffichee(texte(ligne.date_libelle), ligne.approximatif === true),
      debut: nombre(ligne.debut_annee),
      fin: nombre(ligne.fin_annee),
      description: texte(ligne.description_courte),
      tags: tagsParId.get(id) ?? tagsDepuis(ligne.tags),
      latitude: nombre(ligne.latitude),
      longitude: nombre(ligne.longitude),
      approximatif: ligne.approximatif === true,
    });
  }
  return [...parId.values()];
}

export function liensDepuis(lignes: readonly Ligne[]): LienFenetre[] {
  const vus = new Set<string>();
  const liens: LienFenetre[] = [];
  for (const ligne of lignes) {
    const sujetId = texte(ligne.sujet_id);
    const sourceId = texte(ligne.source_id);
    const cibleId = texte(ligne.cible_id);
    const sourceTitre = nomVisible(ligne.source_titre);
    const cibleTitre = nomVisible(ligne.cible_titre);
    const relation = nomVisible(ligne.relation, nomVisible(ligne.type, "lié à"));
    if (!sujetId || !sourceId || !cibleId || !sourceTitre || !cibleTitre) continue;
    const cle = `${sourceId}|${cibleId}|${relation}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    liens.push({ sujetId, sourceId, sourceTitre, cibleId, cibleTitre, relation });
  }
  return liens;
}

export function tagsDepuisFiches(lignes: readonly Ligne[]): Map<string, string[]> {
  const tags = new Map<string, string[]>();
  for (const ligne of lignes) {
    const id = texte(ligne.evenement_id);
    if (!id) continue;
    tags.set(id, tagsDepuis(ligne.tags));
  }
  return tags;
}

function dansTemps(debut: number | null, fin: number | null, annee: number | null, duSujet: boolean): boolean {
  if (debut == null && fin == null) return duSujet || annee == null;
  return couvreAnnee(debut, fin, annee);
}

export function acteursFenetre(
  acteurs: readonly ActeurRecit[],
  sujetId: string,
  annee: number | null,
  emprise: EmpriseFenetre | null,
): ActeurRecit[] {
  return acteurs.filter((acteur) => {
    const duSujet = acteur.sujetIds.includes(sujetId);
    if (!dansTemps(acteur.debut, acteur.fin, annee, duSujet)) return false;
    return dansEmprise(acteur.latitude, acteur.longitude, emprise);
  });
}

export function grouperActeurs(acteurs: readonly ActeurRecit[], sujetId: string): GroupeActeurs[] {
  return GROUPES_ACTEURS.flatMap(([type, libelle]) => {
    const duType = acteurs
      .filter((acteur) => acteur.type === type)
      .sort((a, b) => Number(b.sujetIds.includes(sujetId)) - Number(a.sujetIds.includes(sujetId)) || a.titre.localeCompare(b.titre, "fr"));
    return duType.length > 0 ? [{ type, libelle, acteurs: duType }] : [];
  });
}

export function evenementsFenetre(
  evenements: readonly EvenementFenetre[],
  sujetId: string,
  annee: number | null,
  emprise: EmpriseFenetre | null,
  tags: readonly string[],
): EvenementFenetre[] {
  return evenements
    .filter((evenement) => {
      const duSujet = evenement.sujetIds.includes(sujetId);
      if (!dansTemps(evenement.debut, evenement.fin, annee, duSujet)) return false;
      if (!dansEmprise(evenement.latitude, evenement.longitude, emprise)) return false;
      if (tags.length === 0) return true;
      return evenement.tags.some((tag) => tags.includes(tag));
    })
    .sort((a, b) => (a.debut ?? a.fin ?? 0) - (b.debut ?? b.fin ?? 0) || a.titre.localeCompare(b.titre, "fr"));
}

export function evenementAttenue(tagsEvenement: readonly string[], tagsFiltre: readonly string[]): boolean {
  if (tagsFiltre.length === 0) return false;
  return !tagsEvenement.some((tag) => tagsFiltre.includes(tag));
}

export type NoeudConstellation = { id: string; titre: string; x: number; y: number };
export type AreteConstellation = { sourceId: string; cibleId: string; relation: string };

export function constellation(
  acteurs: readonly ActeurRecit[],
  liens: readonly LienFenetre[],
  sujetId: string,
): { noeuds: NoeudConstellation[]; aretes: AreteConstellation[] } | null {
  const ids = new Set(acteurs.map((acteur) => acteur.id));
  const aretes = liens
    .filter((lien) => lien.sujetId === sujetId && ids.has(lien.sourceId) && ids.has(lien.cibleId))
    .map((lien) => ({ sourceId: lien.sourceId, cibleId: lien.cibleId, relation: lien.relation }));
  if (aretes.length < 2) return null;
  const relies = new Set(aretes.flatMap((arete) => [arete.sourceId, arete.cibleId]));
  const noeudsSource = acteurs.filter((acteur) => relies.has(acteur.id)).slice(0, 12);
  if (noeudsSource.length < 2 || noeudsSource.length > 12) return null;
  const gardes = new Set(noeudsSource.map((noeud) => noeud.id));
  const aretesGardees = aretes.filter((arete) => gardes.has(arete.sourceId) && gardes.has(arete.cibleId));
  if (aretesGardees.length < 2) return null;
  const noeuds = noeudsSource.map((acteur, index) => {
    const angle = (Math.PI * 2 * index) / noeudsSource.length - Math.PI / 2;
    return {
      id: acteur.id,
      titre: acteur.titre,
      x: 50 + Math.cos(angle) * 36,
      y: 50 + Math.sin(angle) * 36,
    };
  });
  return { noeuds, aretes: aretesGardees };
}
