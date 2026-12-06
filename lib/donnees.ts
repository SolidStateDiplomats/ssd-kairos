import type { FeatureCollection } from "geojson";
import { cache } from "react";
import { empriseSaison } from "../config/saison.ts";
import { anneeChronologiqueLaPlusProche } from "./annees.ts";
import { lireCadreExplicite, normaliserEmprise, positionIndisponible, resoudreCadrage } from "./cadrage.ts";
import { extraireCollection, preparerCouche, type ProprietesEntite } from "./egypte.ts";
import {
  estParu,
  projeterJours,
  semaineEstOuverte,
  type CleSemaine,
  type JourAffiche,
  type JourSource,
} from "./parution.ts";

/**
 * Seul endroit où les noms des vues Supabase sont écrits.
 * Héphaïstos peut encore les renommer : on ne change que ce bloc.
 */
export const VUES = {
  accueilSemaine: "v_accueil_semaine",
  semaineJours: "v_semaine_jours",
  episodePublie: "v_episode_publie",
  episodeReferences: "v_episode_references",
  episodePosition: "v_episode_position",
  carteDates: "v_carte_dates",
} as const;

export const RPC = {
  carteCouche: "carte_couche",
  carteZoneDetail: "carte_zone_detail",
} as const;

/** Nouvelle clé quand les noms français changent. Les anciens caches ne sont plus lus. */
export const VERSION_NOMS = "4";

/** Tag de cache d'une année. `revalidateTag` avec `{ expire: 0 }` le purge. */
export function etiquetteCouche(annee: number): string {
  return `couche-${annee}`;
}

export const ETIQUETTE_COUCHES = "couches";

/** La signature allégée n'est pas encore là : on réessaie sans `p_leger`. */
export function refusSignatureLegere(statut: number, code: string | null): boolean {
  return code === "PGRST202" || statut === 400;
}

const COLONNES = {
  accueil:
    "question_id,saison_code,saison_nom,semaine,intitule,description,debut_annee,fin_annee,sommet_id,sommet_titre,sommet_resume,sommet_corps,sommet_date_publication,sommet_publie_le",
  jours: "id,rang,titre,resume,date_publication,region,type,question_id,semaine",
  episode: "id,type,rang,region,titre,resume,corps,date_publication,publie_le,version",
  references:
    "episode_id,ordre,passage,fait_id,fait_enonce,source_id,source_titre,source_auteur,source_url,source_licence,source_attribution",
  position: "episode_id,annee,snapshot_id,ouest,sud,est,nord",
  positionAvecCadre: "episode_id,annee,snapshot_id,ouest,sud,est,nord,cadre_explicite",
  dates: "annee,saison_id,nb_zones,source_titre,source_libelle,source_url",
} as const;

export const MESSAGE_COUCHE_INDISPONIBLE = "Couche indisponible pour cette date.";

/** Accueil et jours : assez court pour suivre une republication. */
export const FRAICHEUR_PAGES_S = 30;

/** À incrémenter quand le contrat de lecture change : l'ancien cache de page n'est plus servi. */
export const VERSION_LECTURE = "2";

/**
 * Trois relances au plus, après 1 s, puis 2 s, puis 4 s.
 * L'appel initial ne compte pas dans ces trois essais.
 */
export const DELAIS_REESSAI_COUCHE_MS = [1000, 2000, 4000] as const;
export const RELANCES_COUCHE_MAX = 3;
export const ESSAIS_COUCHE_MAX = RELANCES_COUCHE_MAX + 1;

/** Délai avant cet essai (0 pour le premier). La série s'arrête à ESSAIS_COUCHE_MAX. */
export function delaiAvantEssai(essai: number): number {
  if (essai <= 0) return 0;
  const indice = essai - 1;
  if (indice >= DELAIS_REESSAI_COUCHE_MS.length) return DELAIS_REESSAI_COUCHE_MS[DELAIS_REESSAI_COUCHE_MS.length - 1];
  return DELAIS_REESSAI_COUCHE_MS[indice];
}

/** Un 500 ou un délai dépassé peut encore être relancé, dans la limite de trois essais. */
export function doitRelancerCouche(statut: number, essaisDejaFaits: number): boolean {
  if (essaisDejaFaits >= ESSAIS_COUCHE_MAX) return false;
  return statut === 0 || statut >= 500;
}

export type RaisonVide = "configuration" | "indisponible" | "reseau";

export type Resultat<T> = { ok: true; donnees: T } | { ok: false; raison: RaisonVide };

export type Sommet = {
  id: string | null;
  titre: string | null;
  resume: string | null;
  corps: string | null;
};

export type Accueil = {
  intitule: string;
  description: string | null;
  saison: string | null;
  semaine: number | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  sommet: Sommet;
  jours: JourAffiche[];
};

export type ReferenceEpisode = {
  ordre: number;
  passage: string | null;
  faitId: string | null;
  faitEnonce: string | null;
  sourceId: string | null;
  sourceTitre: string | null;
  sourceAuteur: string | null;
  sourceUrl: string | null;
  sourceLicence: string | null;
  sourceAttribution: string | null;
};

export type PositionEpisode = {
  annee: number;
  bbox: [number, number, number, number];
};

export type CadrageJour = {
  annee: number | null;
  bbox: [number, number, number, number];
  repriseSaison: boolean;
};

export type DetailZone = {
  noteMethode: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  sourceLicence: string | null;
  fromYear: number | null;
  toYear: number | null;
  wikipedia: string | null;
};

export type VoisinJour =
  | { etat: "ouvert"; id: string; rang: number; titre: string }
  | { etat: "verrouille"; id: string; rang: number };

export type EpisodeOuvert = {
  etat: "ouvert";
  id: string;
  rang: number;
  titre: string;
  resume: string;
  corps: string;
  references: ReferenceEpisode[];
  cadrage: CadrageJour;
  precedent: VoisinJour | null;
  suivant: VoisinJour | null;
};

export type EpisodeVerrouille = {
  etat: "verrouille";
  rang: number;
  datePublication: string;
};

export type EpisodeLu =
  | EpisodeOuvert
  | EpisodeVerrouille
  | { etat: "vide" }
  | { etat: "erreur" };

export type DateCarte = {
  annee: number;
  saisonId: string | null;
  nbZones: number | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
};

type Ligne = Record<string, unknown>;

const cacheCouches = new Map<string, FeatureCollection<GeometryLike, ProprietesEntite>>();

type VolCouche = {
  promesse: Promise<FeatureCollection<GeometryLike, ProprietesEntite>>;
  controleur: AbortController;
  attente: number;
};

const volsCouches = new Map<string, VolCouche>();

type SuiviServeur = { controleur: AbortController; attente: number };
const suivisServeur = new Map<number, SuiviServeur>();
const volsServeur = new Map<
  number,
  { promesse: Promise<FeatureCollection<GeometryLike, ProprietesEntite>>; signal?: AbortSignal }
>();

type GeometryLike = FeatureCollection["features"][number]["geometry"];

export function configurationSupabase(): { url: string; cle: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return null;
  return { url: url.replace(/\/$/, ""), cle };
}

function entetes(cle: string, json = false): HeadersInit {
  return {
    apikey: cle,
    Authorization: `Bearer ${cle}`,
    Accept: "application/json",
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

function identifiantSur(id: string): boolean {
  return /^[\w-]{1,80}$/.test(id);
}

type ReponseApi =
  | { ok: true; json: unknown }
  | { ok: false; raison: RaisonVide; statut: number; code: string | null };

const DELAI_MS = 8000;
const LECTURE_FRAICHE: OptionsAppel = { fraicheur: FRAICHEUR_PAGES_S };

type OptionsAppel = {
  essai?: number;
  delai?: number;
  /** Un 500 de couche n'est pas relancé ici : le délai croissant est dehors. */
  relancer?: boolean;
  /** Une erreur de couche ne doit pas entrer dans le cache de fetch. */
  memoriser?: boolean;
  /** Durée de fraîcheur du cache de fetch, en secondes. */
  fraicheur?: number;
  signal?: AbortSignal;
};

function signalBorne(externe: AbortSignal | undefined, delai: number): AbortSignal {
  const echeance = AbortSignal.timeout(delai);
  if (!externe) return echeance;
  return AbortSignal.any([externe, echeance]);
}

async function appeler(chemin: string, init?: RequestInit, options: OptionsAppel = {}): Promise<ReponseApi> {
  const essai = options.essai ?? 0;
  const delai = options.delai ?? DELAI_MS;
  const relancer = options.relancer ?? true;
  const memoriser = options.memoriser ?? true;
  const fraicheur = options.fraicheur ?? 300;
  const config = configurationSupabase();
  if (!config) return { ok: false, raison: "configuration", statut: 0, code: null };
  const suivant: OptionsAppel = { ...options, essai: essai + 1 };
  try {
    const reponse = await fetch(`${config.url}${chemin}`, {
      ...init,
      headers: { ...entetes(config.cle, Boolean(init?.body)), ...init?.headers },
      signal: signalBorne(options.signal, delai),
      ...(typeof window === "undefined"
        ? memoriser
          ? { next: { revalidate: fraicheur } }
          : { cache: "no-store" as const }
        : {}),
    });
    if (!reponse.ok) {
      if (relancer && essai < 1 && reponse.status >= 500) return appeler(chemin, init, suivant);
      let code: string | null = null;
      try {
        const corps = (await reponse.json()) as { code?: string };
        code = corps.code ?? null;
      } catch {
        code = null;
      }
      const absente = code === "PGRST205" || code === "PGRST202" || reponse.status === 404 || reponse.status === 406;
      return {
        ok: false,
        raison: absente ? "indisponible" : "reseau",
        statut: reponse.status,
        code,
      };
    }
    return { ok: true, json: await reponse.json() };
  } catch {
    if (relancer && essai < 1) return appeler(chemin, init, suivant);
    return { ok: false, raison: "reseau", statut: 0, code: null };
  }
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) {
    return Number(valeur);
  }
  return null;
}

function cleSemaine(ligne: Ligne | null, intitule: string | null): CleSemaine {
  return {
    saison: texte(ligne?.saison_code),
    semaine: entier(ligne?.semaine),
    intitule,
    questionId: texte(ligne?.question_id),
  };
}

function mapperJour(ligne: Ligne): JourSource | null {
  const id = texte(ligne.episode_id) ?? texte(ligne.id);
  const rang = entier(ligne.rang);
  const datePublication = texte(ligne.date_publication);
  if (!id || rang == null || !datePublication) return null;
  return {
    id,
    rang,
    titre: texte(ligne.titre) ?? "",
    resume: texte(ligne.resume) ?? "",
    datePublication,
  };
}

export async function lireAccueil(maintenant = new Date()): Promise<Resultat<Accueil>> {
  const [accueil, jours] = await Promise.all([
    appeler(`/rest/v1/${VUES.accueilSemaine}?select=${COLONNES.accueil}&limit=1`, undefined, LECTURE_FRAICHE),
    appeler(`/rest/v1/${VUES.semaineJours}?select=${COLONNES.jours}&order=rang`, undefined, LECTURE_FRAICHE),
  ]);

  if (!accueil.ok && !jours.ok) return accueil;
  if (!accueil.ok) return { ok: false, raison: accueil.raison };

  const ligne = Array.isArray(accueil.json) ? (accueil.json[0] as Ligne | undefined) : null;
  if (!ligne) return { ok: false, raison: "indisponible" };

  const intitule = texte(ligne.intitule);
  if (!intitule) return { ok: false, raison: "indisponible" };

  const bruts = jours.ok && Array.isArray(jours.json) ? (jours.json as Ligne[]) : [];
  const sources = lignesDeLaQuestion(bruts, texte(ligne.question_id));
  const joursSources = sources.flatMap((entree) => {
    const jour = mapperJour(entree);
    return jour ? [jour] : [];
  });

  return {
    ok: true,
    donnees: {
      intitule,
      description: texte(ligne.description),
      saison: texte(ligne.saison_code),
      semaine: entier(ligne.semaine),
      debutAnnee: entier(ligne.debut_annee),
      finAnnee: entier(ligne.fin_annee),
      sommet: {
        id: texte(ligne.sommet_id),
        titre: texte(ligne.sommet_titre),
        resume: texte(ligne.sommet_resume),
        corps: sommetVisible(ligne, maintenant) ? texte(ligne.sommet_corps) : null,
      },
      jours: projeterJours(joursSources, cleSemaine(ligne, intitule), maintenant),
    },
  };
}

function lignesDeLaQuestion(lignes: Ligne[], questionId: string | null): Ligne[] {
  if (!questionId) return lignes;
  const filtre = lignes.filter((ligne) => texte(ligne.question_id) === questionId);
  return filtre.length > 0 ? filtre : lignes;
}

function sommetVisible(ligne: Ligne, maintenant: Date): boolean {
  const ouverte = semaineEstOuverte(cleSemaine(ligne, texte(ligne.intitule)));
  const date = texte(ligne.sommet_date_publication);
  return ouverte || !date || estParu(date, maintenant);
}

function mapperReference(ligne: Ligne): ReferenceEpisode | null {
  const ordre = entier(ligne.ordre);
  if (ordre == null) return null;
  return {
    ordre,
    passage: texte(ligne.passage),
    faitId: texte(ligne.fait_id),
    faitEnonce: texte(ligne.fait_enonce),
    sourceId: texte(ligne.source_id),
    sourceTitre: texte(ligne.source_titre),
    sourceAuteur: texte(ligne.source_auteur),
    sourceUrl: texte(ligne.source_url),
    sourceLicence: texte(ligne.source_licence),
    sourceAttribution: texte(ligne.source_attribution),
  };
}

function nombreCoordonnee(valeur: unknown): number | null {
  return typeof valeur === "number" && Number.isFinite(valeur) ? valeur : entier(valeur);
}

function mapperPosition(ligne: Ligne | undefined): { annee: number; bbox: [number, number, number, number]; cadreExplicite: boolean } | null {
  if (!ligne) return null;
  const annee = entier(ligne.annee);
  const ouest = nombreCoordonnee(ligne.ouest);
  const sud = nombreCoordonnee(ligne.sud);
  const est = nombreCoordonnee(ligne.est);
  const nord = nombreCoordonnee(ligne.nord);
  if (annee == null) return null;
  const bbox =
    ouest != null && sud != null && est != null && nord != null
      ? normaliserEmprise(ouest, sud, est, nord)
      : null;
  return {
    annee,
    bbox: bbox ?? empriseSaison(),
    cadreExplicite: lireCadreExplicite(ligne.cadre_explicite, "cadre_explicite" in ligne) && bbox != null,
  };
}

const POSITION_VIDE = { ok: true as const, json: [] as unknown[] };

async function lirePositionEpisode(id: string) {
  const filtre = `episode_id=eq.${encodeURIComponent(id)}&limit=1`;
  const avecCadre = await appeler(
    `/rest/v1/${VUES.episodePosition}?${filtre}&select=${COLONNES.positionAvecCadre}`,
    undefined,
    LECTURE_FRAICHE,
  );
  if (!avecCadre.ok && positionIndisponible(avecCadre.statut)) return POSITION_VIDE;
  if (!avecCadre.ok && (avecCadre.statut === 400 || avecCadre.code === "42703" || avecCadre.code === "PGRST204")) {
    const sansCadre = await appeler(
      `/rest/v1/${VUES.episodePosition}?${filtre}&select=${COLONNES.position}`,
      undefined,
      LECTURE_FRAICHE,
    );
    if (!sansCadre.ok && positionIndisponible(sansCadre.statut)) return POSITION_VIDE;
    return sansCadre;
  }
  return avecCadre;
}

function voisinDepuis(jour: JourAffiche, idSiVerrouille: string | null): VoisinJour | null {
  if (!idSiVerrouille && jour.etat === "verrouille") return null;
  if (jour.etat === "ouvert") {
    return { etat: "ouvert", id: jour.id, rang: jour.rang, titre: jour.titre };
  }
  if (!idSiVerrouille) return null;
  return { etat: "verrouille", id: idSiVerrouille, rang: jour.rang };
}

async function lireJourInterne(id: string, maintenant = new Date()): Promise<EpisodeLu> {
  if (!identifiantSur(id)) return { etat: "vide" };

  const [accueil, jours] = await Promise.all([
    appeler(`/rest/v1/${VUES.accueilSemaine}?select=${COLONNES.accueil}&limit=1`, undefined, LECTURE_FRAICHE),
    appeler(`/rest/v1/${VUES.semaineJours}?select=${COLONNES.jours}&order=rang`, undefined, LECTURE_FRAICHE),
  ]);

  if (!jours.ok) return jours.raison === "reseau" || jours.raison === "configuration" ? { etat: "erreur" } : { etat: "vide" };
  if (!Array.isArray(jours.json)) return { etat: "erreur" };

  const ligneAccueil = accueil.ok && Array.isArray(accueil.json) ? (accueil.json[0] as Ligne | undefined) : undefined;
  const sources = lignesDeLaQuestion(jours.json as Ligne[], texte(ligneAccueil?.question_id)).flatMap((ligne) => {
    const jour = mapperJour(ligne);
    return jour ? [jour] : [];
  });
  const intitule = texte(ligneAccueil?.intitule);
  const affiches = projeterJours(sources, cleSemaine(ligneAccueil ?? null, intitule), maintenant);
  const index = sources.findIndex((jour) => jour.id === id);
  if (index < 0) return accueil.ok ? { etat: "vide" } : { etat: "erreur" };

  const affiche = affiches[index];
  if (affiche.etat === "verrouille") {
    return { etat: "verrouille", rang: affiche.rang, datePublication: affiche.datePublication };
  }

  const [episode, references, position] = await Promise.all([
    appeler(
      `/rest/v1/${VUES.episodePublie}?id=eq.${encodeURIComponent(id)}&select=${COLONNES.episode}&limit=1`,
      undefined,
      LECTURE_FRAICHE,
    ),
    appeler(
      `/rest/v1/${VUES.episodeReferences}?episode_id=eq.${encodeURIComponent(id)}&select=${COLONNES.references}&order=ordre`,
      undefined,
      LECTURE_FRAICHE,
    ),
    lirePositionEpisode(id),
  ]);

  if (!episode.ok) return episode.raison === "indisponible" ? { etat: "vide" } : { etat: "erreur" };
  if (!Array.isArray(episode.json)) return { etat: "erreur" };
  const ligneEpisode = episode.json[0] as Ligne | undefined;
  if (!ligneEpisode) return { etat: "vide" };
  if (!references.ok || !Array.isArray(references.json)) return { etat: "erreur" };

  const titre = texte(ligneEpisode.titre) ?? affiche.titre;
  const corps = texte(ligneEpisode.corps) ?? "";
  const refs = (references.json as Ligne[]).flatMap((ligne) => {
    const ref = mapperReference(ligne);
    return ref ? [ref] : [];
  });
  const positionLigne =
    position.ok && Array.isArray(position.json) ? (position.json[0] as Ligne | undefined) : undefined;
  const placee = mapperPosition(positionLigne);
  const cadrage = placee
    ? resoudreCadrage({ ...placee, empriseSaison: empriseSaison() })
    : await cadrageSaison(entier(ligneAccueil?.debut_annee));

  const precedentSource = index > 0 ? sources[index - 1] : null;
  const suivantSource = index < sources.length - 1 ? sources[index + 1] : null;

  return {
    etat: "ouvert",
    id,
    rang: affiche.rang,
    titre,
    resume: texte(ligneEpisode.resume) ?? affiche.resume,
    corps,
    references: refs,
    cadrage,
    precedent: precedentSource ? voisinDepuis(affiches[index - 1], precedentSource.id) : null,
    suivant: suivantSource ? voisinDepuis(affiches[index + 1], suivantSource.id) : null,
  };
}

async function cadrageSaison(debutAnnee: number | null): Promise<CadrageJour> {
  const dates = await lireDatesCarte();
  const annees = dates.ok ? dates.donnees.map((date) => date.annee) : [];
  const cible = debutAnnee ?? annees[0] ?? null;
  const annee = cible == null ? null : (anneeChronologiqueLaPlusProche(cible, annees) ?? cible);
  return { annee, bbox: empriseSaison(), repriseSaison: true };
}

/** Une lecture par requête : le corps d'un jour verrouillé n'est pas relu ni renvoyé. */
export const lireJour = cache(lireJourInterne);

export async function lireDatesCarte(): Promise<Resultat<DateCarte[]>> {
  const reponse = await appeler(`/rest/v1/${VUES.carteDates}?select=${COLONNES.dates}&order=annee`);
  if (!reponse.ok) return reponse;
  if (!Array.isArray(reponse.json)) return { ok: false, raison: "reseau" };
  const dates = (reponse.json as Ligne[]).flatMap((ligne) => {
    const annee = entier(ligne.annee);
    if (annee == null) return [];
    const date: DateCarte = {
      annee,
      saisonId: texte(ligne.saison_id),
      nbZones: entier(ligne.nb_zones),
      sourceLibelle: texte(ligne.source_libelle) ?? texte(ligne.source_titre),
      sourceUrl: texte(ligne.source_url),
    };
    return [date];
  });
  if (dates.length === 0) return { ok: false, raison: "indisponible" };
  return { ok: true, donnees: dates };
}

function corpsCouche(annee: number, saisonId: string | null, leger: boolean): string {
  const corps: { p_annee: number; p_saison_id?: string; p_leger?: boolean } = { p_annee: annee };
  if (saisonId) corps.p_saison_id = saisonId;
  if (leger) corps.p_leger = true;
  return JSON.stringify(corps);
}

async function posterCouche(corps: string, signal?: AbortSignal) {
  return appeler(`/rest/v1/rpc/${RPC.carteCouche}`, { method: "POST", body: corps }, {
    delai: DELAI_MS,
    relancer: false,
    memoriser: false,
    signal,
  });
}

function estAnnulation(erreur: unknown): boolean {
  return erreur instanceof Error && erreur.name === "AbortError";
}

function attendre(delai: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(new DOMException("annulé", "AbortError"));
  return new Promise((resoudre, rejeter) => {
    const minuterie = setTimeout(() => {
      signal?.removeEventListener("abort", surAnnulation);
      resoudre();
    }, delai);
    const surAnnulation = () => {
      clearTimeout(minuterie);
      rejeter(new DOMException("annulé", "AbortError"));
    };
    signal?.addEventListener("abort", surAnnulation, { once: true });
  });
}

/** Appel initial puis trois relances au plus. Une annulation interrompt la série. */
async function avecEssais<T>(lire: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  let derniere: unknown;
  for (let essai = 0; essai < ESSAIS_COUCHE_MAX; essai += 1) {
    if (signal?.aborted) throw new DOMException("annulé", "AbortError");
    const delai = delaiAvantEssai(essai);
    if (delai > 0) await attendre(delai, signal);
    try {
      return await lire();
    } catch (erreur) {
      if (estAnnulation(erreur) || signal?.aborted) {
        throw erreur instanceof Error ? erreur : new DOMException("annulé", "AbortError");
      }
      derniere = erreur;
    }
  }
  throw derniere instanceof Error ? derniere : new Error(MESSAGE_COUCHE_INDISPONIBLE);
}

/**
 * Une requête serveur en cours pour cette année est partagée.
 * Quand plus personne ne l'attend, elle est annulée.
 */
export function retenirCouche(annee: number): () => void {
  let suivi = suivisServeur.get(annee);
  if (!suivi) {
    suivi = { controleur: new AbortController(), attente: 0 };
    suivisServeur.set(annee, suivi);
  }
  suivi.attente += 1;
  let relache = false;
  return () => {
    if (relache) return;
    relache = true;
    const courant = suivisServeur.get(annee);
    if (!courant) return;
    courant.attente -= 1;
    if (courant.attente <= 0) {
      suivisServeur.delete(annee);
      courant.controleur.abort();
    }
  };
}

/** Lecture Supabase dédupliquée. Le succès seul est conservé par le cache de la route. */
export function lireCouchePourAnnee(annee: number): Promise<FeatureCollection<GeometryLike, ProprietesEntite>> {
  const signal = suivisServeur.get(annee)?.controleur.signal;
  const enCours = volsServeur.get(annee);
  if (enCours && !enCours.signal?.aborted) return enCours.promesse;
  const promesse = avecEssais(() => lireCoucheDistante(annee, null, signal), signal).finally(() => {
    if (volsServeur.get(annee)?.promesse === promesse) volsServeur.delete(annee);
  });
  volsServeur.set(annee, { promesse, signal });
  return promesse;
}

async function lireCoucheViaRoute(
  annee: number,
  signal: AbortSignal,
): Promise<FeatureCollection<GeometryLike, ProprietesEntite>> {
  return avecEssais(async () => {
    const reponse = await fetch(`/api/couche/${encodeURIComponent(String(annee))}?v=${VERSION_NOMS}`, { signal });
    if (!reponse.ok) throw new Error(MESSAGE_COUCHE_INDISPONIBLE);
    const json: unknown = await reponse.json();
    const collection = extraireCollection(json);
    if (!collection) throw new Error(MESSAGE_COUCHE_INDISPONIBLE);
    return preparerCouche(collection) as FeatureCollection<GeometryLike, ProprietesEntite>;
  }, signal);
}

async function lireCoucheDistante(
  annee: number,
  saisonId: string | null,
  signal?: AbortSignal,
): Promise<FeatureCollection<GeometryLike, ProprietesEntite>> {
  let corps = corpsCouche(annee, saisonId, true);
  let reponse = await posterCouche(corps, signal);
  if (!reponse.ok && refusSignatureLegere(reponse.statut, reponse.code)) {
    corps = corpsCouche(annee, saisonId, false);
    reponse = await posterCouche(corps, signal);
  }
  const collection = reponse.ok ? extraireCollection(reponse.json) : null;
  if (!collection) throw new Error(MESSAGE_COUCHE_INDISPONIBLE);
  return preparerCouche(collection) as FeatureCollection<GeometryLike, ProprietesEntite>;
}

export async function lireIdsJours(): Promise<string[]> {
  const reponse = await appeler(`/rest/v1/${VUES.semaineJours}?select=id&order=rang`, undefined, LECTURE_FRAICHE);
  if (!reponse.ok || !Array.isArray(reponse.json)) return [];
  return (reponse.json as Ligne[]).flatMap((ligne) => {
    const id = texte(ligne.id);
    return id ? [id] : [];
  });
}

const cacheDetails = new Map<string, DetailZone | null>();
const volsDetails = new Map<string, Promise<DetailZone | null>>();

function detailDepuisJson(valeur: unknown): DetailZone | null {
  if (valeur == null) return null;
  const ligne = (Array.isArray(valeur) ? valeur[0] : valeur) as Ligne | undefined;
  if (!ligne || typeof ligne !== "object") return null;
  return {
    noteMethode: texte(ligne.note_methode),
    sourceLibelle: texte(ligne.source_libelle),
    sourceUrl: texte(ligne.source_url),
    sourceLicence: texte(ligne.source_licence),
    fromYear: entier(ligne.from_year),
    toYear: entier(ligne.to_year),
    wikipedia: texte(ligne.wikipedia),
  };
}

/** Détail d'une zone au clic, mis en cache par identifiant. */
export function chargerDetailZone(id: string): Promise<DetailZone | null> {
  const cle = `${id}:v${VERSION_NOMS}`;
  if (cacheDetails.has(cle)) return Promise.resolve(cacheDetails.get(cle) ?? null);
  let vol = volsDetails.get(cle);
  if (!vol) {
    vol = appeler(`/rest/v1/rpc/${RPC.carteZoneDetail}`, {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ p_id: id }),
    })
      .then((reponse) => {
        const detail = reponse.ok ? detailDepuisJson(reponse.json) : null;
        if (detail) cacheDetails.set(cle, detail);
        volsDetails.delete(cle);
        return detail;
      })
      .catch(() => {
        volsDetails.delete(cle);
        return null;
      });
    volsDetails.set(cle, vol);
  }
  return vol;
}

/**
 * Une seule requête en vol par année. Le signal annule l'année abandonnée
 * dès que plus aucun appelant ne l'attend. Une erreur n'est jamais conservée.
 */
export function chargerCouche(
  annee: number,
  signal?: AbortSignal,
): Promise<FeatureCollection<GeometryLike, ProprietesEntite>> {
  const cle = `${annee}:v${VERSION_NOMS}`;
  const deja = cacheCouches.get(cle);
  if (deja) return Promise.resolve(deja);
  if (signal?.aborted) return Promise.reject(new DOMException("annulé", "AbortError"));

  let vol = volsCouches.get(cle);
  if (vol?.controleur.signal.aborted) {
    volsCouches.delete(cle);
    vol = undefined;
  }
  if (!vol) {
    const controleur = new AbortController();
    const promesse = lireCoucheViaRoute(annee, controleur.signal)
      .then((couche) => {
        if (couche.features.length > 0) cacheCouches.set(cle, couche);
        return couche;
      })
      .finally(() => {
        if (volsCouches.get(cle)?.promesse === promesse) volsCouches.delete(cle);
      });
    vol = { promesse, controleur, attente: 0 };
    volsCouches.set(cle, vol);
  }
  vol.attente += 1;
  let relache = false;
  const relacher = () => {
    if (relache) return;
    relache = true;
    const courant = volsCouches.get(cle);
    if (!courant || courant.promesse !== vol?.promesse) return;
    courant.attente -= 1;
    if (courant.attente <= 0) {
      if (volsCouches.get(cle)?.promesse === courant.promesse) volsCouches.delete(cle);
      courant.controleur.abort();
    }
  };
  signal?.addEventListener("abort", relacher, { once: true });
  return vol.promesse.then(
    (couche) => {
      signal?.removeEventListener("abort", relacher);
      relacher();
      if (signal?.aborted) throw new DOMException("annulé", "AbortError");
      return couche;
    },
    (erreur: unknown) => {
      signal?.removeEventListener("abort", relacher);
      relacher();
      throw erreur;
    },
  );
}

export const MESSAGE_CHARGEMENT =
  "Impossible de charger le contenu pour le moment, réessayez dans un instant.";
export const MESSAGE_NON_PUBLIE = "Ce contenu n'est pas encore publié.";

export function messageRaison(raison: RaisonVide): string {
  if (raison === "configuration" || raison === "reseau") {
    return "Impossible de charger les frontières pour le moment. Le fond de carte reste affiché.";
  }
  return "Aucune frontière n'est publiée pour le moment. Le fond de carte reste affiché.";
}
