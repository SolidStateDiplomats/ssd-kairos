import type { FeatureCollection } from "geojson";
import { extraireCollection, preparerCouche, type ProprietesEntite } from "./egypte.ts";
import { elementsDepuis, villesDepuis, type ElementAnnee, type VilleCarte } from "./carte-couches.ts";

/**
 * Seul endroit où les noms des vues Supabase sont écrits.
 * Héphaïstos peut encore les renommer : on ne change que ce bloc.
 */
export const VUES = {
  carteDates: "v_carte_dates",
} as const;

export const RPC = {
  carteCouche: "carte_couche",
  carteZoneDetail: "carte_zone_detail",
  carteVilles: "carte_villes",
  carteElementsAnnee: "carte_elements_annee",
} as const;

/** Nouvelle clé quand les noms français changent. Les anciens caches ne sont plus lus. */
export const VERSION_NOMS = "4";

/** Tag de cache d'une année. `revalidateTag` avec `{ expire: 0 }` le purge. */
export function etiquetteCouche(annee: number): string {
  return `couche-${annee}`;
}

export const ETIQUETTE_COUCHES = "couches";

export function etiquetteVilles(annee: number): string {
  return `villes-${annee}`;
}

export function etiquetteElements(annee: number): string {
  return `elements-${annee}`;
}

/** La signature allégée n'est pas encore là : on réessaie sans `p_leger`. */
export function refusSignatureLegere(statut: number, code: string | null): boolean {
  return code === "PGRST202" || statut === 400;
}

const COLONNES = {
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

export type DetailZone = {
  noteMethode: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  sourceLicence: string | null;
  fromYear: number | null;
  toYear: number | null;
  wikipedia: string | null;
};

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

let datesCarteMemoire: Resultat<DateCarte[]> | null = null;
let datesCarteEnCours: Promise<Resultat<DateCarte[]>> | null = null;

export async function lireDatesCarte(): Promise<Resultat<DateCarte[]>> {
  if (datesCarteMemoire?.ok) return datesCarteMemoire;
  if (datesCarteEnCours) return datesCarteEnCours;
  datesCarteEnCours = lireDatesCarteSansDedup()
    .then((resultat) => {
      if (resultat.ok) datesCarteMemoire = resultat;
      datesCarteEnCours = null;
      return resultat;
    })
    .catch((erreur: unknown) => {
      datesCarteEnCours = null;
      throw erreur;
    });
  return datesCarteEnCours;
}

async function lireDatesCarteSansDedup(): Promise<Resultat<DateCarte[]>> {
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

async function lireRpcListe(rpc: string, corps: object): Promise<unknown> {
  const reponse = await appeler(
    `/rest/v1/rpc/${rpc}`,
    { method: "POST", body: JSON.stringify(corps) },
    { memoriser: false, relancer: true },
  );
  if (!reponse.ok || !Array.isArray(reponse.json)) throw new Error(MESSAGE_COUCHE_INDISPONIBLE);
  return reponse.json;
}

export async function lireVillesPourAnnee(annee: number): Promise<VilleCarte[]> {
  return villesDepuis(await lireRpcListe(RPC.carteVilles, { p_annee: annee }));
}

export async function lireElementsPourAnnee(annee: number): Promise<ElementAnnee[]> {
  return elementsDepuis(await lireRpcListe(RPC.carteElementsAnnee, { p_annee: annee, p_marge: 50 }));
}

const cacheVilles = new Map<number, VilleCarte[]>();
const cacheElements = new Map<number, ElementAnnee[]>();

async function chargerListe<T>(
  annee: number,
  cache: Map<number, T>,
  chemin: string,
  signal?: AbortSignal,
): Promise<T> {
  const deja = cache.get(annee);
  if (deja) return deja;
  const reponse = await fetch(chemin, { signal });
  if (!reponse.ok) throw new Error(MESSAGE_COUCHE_INDISPONIBLE);
  const json = (await reponse.json()) as T;
  cache.set(annee, json);
  return json;
}

export function chargerVilles(annee: number, signal?: AbortSignal): Promise<VilleCarte[]> {
  return chargerListe(annee, cacheVilles, `/api/villes/${encodeURIComponent(String(annee))}`, signal);
}

export function chargerElements(annee: number, signal?: AbortSignal): Promise<ElementAnnee[]> {
  return chargerListe(annee, cacheElements, `/api/elements/${encodeURIComponent(String(annee))}`, signal);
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
