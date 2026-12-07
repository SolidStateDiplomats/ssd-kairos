import { empriseSaison } from "../config/saison.ts";
import { lireCadreExplicite, normaliserEmprise, positionIndisponible, resoudreCadrage } from "./cadrage.ts";
import { exemplesActifs } from "./exemples.ts";
import { civilisationsFictives, friseFictive, noeudsFictifs } from "./mock-kairos.ts";
import { reponseFixture } from "./fixture-publication.ts";
import { jourEstVisible, texteJourSuivant } from "./parution.ts";

/**
 * Lectures de la hiérarchie questions → éléments.
 * Les noms de vues ne sont écrits qu'ici.
 * Une erreur n'est jamais conservée : seul un succès entre dans le cache de page.
 */

export const VUES_KAIROS = {
  questions: "v_questions",
  elements: "v_question_elements",
  frise: "v_element_frise",
  noeuds: "v_element_noeuds",
  liens: "v_noeud_liens",
  liensCausaux: "v_element_liens_causaux",
  couches: "v_element_couches",
  civilisation: "v_element_civilisation",
  accueil: "v_accueil_semaine",
  jours: "v_semaine_jours",
  episode: "v_episode_publie",
  references: "v_episode_references",
  position: "v_episode_position",
} as const;

/**
 * Un seul nouvel essai, court, après un 57014, un 500 ou un 503.
 * Trois relances longues dépassaient le précalcul et figeaient l'erreur.
 */
export const DELAI_RELANCE_COURTE_MS = 200;
export const RELANCES_MAX = 1;
export const ESSAIS_MAX = RELANCES_MAX + 1;

/** Lectures Supabase simultanées, y compris pendant le précalcul des pages. */
export const CONCURRENCE_LECTURES = 3;

const DELAI_REQUETE_MS = 8000;

export function creerLimiteur(max: number): <T>(tache: () => Promise<T>) => Promise<T> {
  let enCours = 0;
  const file: Array<() => void> = [];
  return async function limiter<T>(tache: () => Promise<T>): Promise<T> {
    if (enCours >= max) {
      await new Promise<void>((resoudre) => {
        file.push(resoudre);
      });
    }
    enCours += 1;
    try {
      return await tache();
    } finally {
      enCours -= 1;
      const suivant = file.shift();
      if (suivant) suivant();
    }
  };
}

const limiterLectures = creerLimiteur(CONCURRENCE_LECTURES);

/** Même plafond pour les lieux et pour generateStaticParams : une seule file. */
export function limiterLecture<T>(tache: () => Promise<T>): Promise<T> {
  return limiterLectures(tache);
}

const COLONNES = {
  questions:
    "question_id,saison_code,saison_nom,semaine,intitule,accroche,presentation,illustration_url,illustration_generee,debut_annee,fin_annee,date_debut,est_courante,ouverture_complete,visible_depuis,prochaine_publication",
  elements: "question_id,episode_id,rang,titre,resume,annee,date_publication,annee_sourcee,libelle_date,libelle_date_nature",
  frise: "episode_id,jalon_type,libelle,annee,cible_episode_id,ordre,libelle_date",
  noeuds: "episode_id,noeud_id,libelle,role,description_courte,ordre,couche,role_brut",
  liens: "noeud_id,cible_type,cible_id,cible_titre,cible_question_id,cible_rang",
  liensCausaux:
    "episode_id,noeud_id,relation,ordre,source_fait_id,source_enonce,cible_fait_id,cible_enonce,source_libelle",
  couches: "episode_id,couche,phrase,ordre",
  civilisation: "episode_id,civilisation_id,nom,description_courte,entite_ids",
  accueil:
    "question_id,saison_code,saison_nom,semaine,intitule,description,debut_annee,fin_annee,prochaine_publication",
  jours: "id,rang,titre,resume,date_publication,question_id",
  episode: "id,titre,resume,corps,date_publication",
  references:
    "episode_id,ordre,passage,fait_enonce,source_id,source_titre,source_auteur,source_url,source_licence,source_attribution,source_libelle",
  position: "episode_id,annee,ouest,sud,est,nord",
  positionCadre: "episode_id,annee,ouest,sud,est,nord,cadre_explicite",
} as const;

type Ligne = Record<string, unknown>;

type Lecture =
  | { etat: "ok"; lignes: Ligne[] }
  | { etat: "absente" }
  | { etat: "erreur"; statut: number };

export type ReponseTransport = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

export type Transport = {
  env: { url: string; cle: string } | null;
  fetch: (url: string, init: RequestInit) => Promise<ReponseTransport>;
  attendre: (ms: number) => Promise<void>;
  mock: boolean;
  vols: Map<string, Promise<Lecture>>;
};

const volsPartages = new Map<string, Promise<Lecture>>();

export function configurationKairos(): { url: string; cle: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return null;
  return { url: url.replace(/\/$/, ""), cle };
}

function mockActif(): boolean {
  return process.env.NEXT_PUBLIC_KAIROS_MOCK === "1";
}

export function transportParDefaut(): Transport {
  return {
    env: configurationKairos(),
    fetch: (url, init) => {
      if (mockActif()) {
        const fixe = reponseFixture(url);
        if (fixe) return Promise.resolve(fixe);
      }
      return fetch(url, init);
    },
    attendre: (ms) => new Promise((resoudre) => setTimeout(resoudre, ms)),
    mock: mockActif(),
    vols: volsPartages,
  };
}

export type QuestionCarte = {
  id: string;
  saisonNom: string | null;
  semaine: number | null;
  intitule: string;
  accroche: string | null;
  illustrationUrl: string | null;
  illustrationGeneree: boolean;
  debutAnnee: number | null;
  finAnnee: number | null;
};

export type AccueilLu =
  | { etat: "ok"; courante: QuestionCarte; precedentes: QuestionCarte[] }
  | { etat: "vide" }
  | { etat: "erreur" };

export type ElementCarte =
  | {
      etat: "ouvert";
      id: string;
      rang: number;
      titre: string;
      resume: string;
      annee: number | null;
      libelleDate: string | null;
      repereUsuel: boolean;
      datePublication: string;
    }
  | { etat: "verrouille"; rang: number; datePublication: string };

export type QuestionLue =
  | (QuestionCarte & {
      etat: "ok";
      presentation: string | null;
      elements: ElementCarte[];
      /** Présente lorsqu'un jour de la série n'est pas encore visible. */
      mentionSuite: string | null;
      /** Synthèse affichée seulement une fois le jour 7 visible. Sinon tableau vide, sans lecture. */
      noeuds: NoeudAffiche[];
    })
  | { etat: "vide" }
  | { etat: "erreur" };

export type JalonAffiche = {
  cle: string;
  type: "element_question" | "repere_long";
  libelle: string | null;
  annee: number | null;
  libelleDate: string | null;
  repereUsuel: boolean;
  /** Numéro de jour de la question. L'ordre de la frise n'est pas un jour. */
  jour: number | null;
  ordre: number;
  href: string | null;
  courant: boolean;
  verrouille: boolean;
  fictif: boolean;
};

export type LienAffiche = { href: string; titre: string };

export type GroupeNoeud = "cause" | "consequence" | "lie";

export type Couche = "quand" | "ou" | "pourquoi" | "qui";

export type NoeudAffiche = {
  id: string;
  libelle: string;
  description: string | null;
  groupe: GroupeNoeud;
  couche: Couche | null;
  /** Bloc de la synthèse, lorsque `v_question_noeuds` expose une colonne de groupe. */
  bloc?: "qui" | "quand" | "fait" | null;
  liens: LienAffiche[];
  ordre: number;
  fictif: boolean;
};

export type PhraseCouche = {
  couche: Couche;
  phrase: string;
  ordre: number;
};

export type LienCausal = {
  noeudId: string | null;
  sourceFaitId: string | null;
  cibleFaitId: string | null;
  relation: string | null;
  source: string;
  cible: string;
  /** Libellé d'affichage de la source du fait cause, s'il est publié. */
  sourceLibelle: string | null;
  /** Libellé d'affichage de la source du fait conséquence, s'il est publié. */
  cibleLibelle: string | null;
  ordre: number;
  fictif: boolean;
};

export type CivilisationAffiche = {
  id: string;
  nom: string;
  description: string | null;
  lienCarte: string | null;
  fictif: boolean;
};

export type ReferenceAffiche = {
  ordre: number;
  passage: string | null;
  faitEnonce: string | null;
  sourceId: string | null;
  sourceTitre: string | null;
  sourceAuteur: string | null;
  sourceUrl: string | null;
  sourceLicence: string | null;
  sourceAttribution: string | null;
  /** Libellé d'affichage de la source du fait. Le titre bibliographique reste `sourceTitre`. */
  sourceLibelle: string | null;
};

export type CadrageElement = {
  annee: number | null;
  bbox: [number, number, number, number];
  repriseSaison: boolean;
};

export type VoisinElement =
  | { etat: "ouvert"; id: string; rang: number; titre: string }
  | { etat: "verrouille"; id: string; rang: number };

export type ElementLu =
  | {
      etat: "ouvert";
      id: string;
      rang: number;
      titre: string;
      resume: string;
      annee: number | null;
      libelleDate: string | null;
      repereUsuel: boolean;
      corps: string;
      questionId: string;
      questionTitre: string;
      saisonCode: string | null;
      saisonNom: string | null;
      jalons: JalonAffiche[];
      cadrage: CadrageElement | null;
      phrases: PhraseCouche[];
      noeuds: NoeudAffiche[];
      liensCausaux: LienCausal[];
      civilisations: CivilisationAffiche[];
      references: ReferenceAffiche[];
      precedent: VoisinElement | null;
      suivant: VoisinElement | null;
      mentionSuite: string | null;
      /** Jours de la question pas encore visibles. Sert au filtre des fils, sans nouvelle lecture. */
      joursFermes: readonly { id: string; rang: number }[];
      /** Rangs déjà visibles. Un numéro cité en dehors de cet ensemble masque le nœud. */
      rangsOuverts: readonly number[];
    }
  | {
      etat: "verrouille";
      rang: number;
      datePublication: string;
      questionId: string;
      questionTitre: string;
    }
  | { etat: "vide" }
  | { etat: "erreur" };

type QuestionBrute = QuestionCarte & {
  saisonCode: string | null;
  presentation: string | null;
  dateDebut: string | null;
  estCourante: boolean;
  ouvertureComplete: boolean | null;
  visibleDepuis: string | null;
  prochainePublication: string | null;
};

type ElementSource = {
  id: string;
  questionId: string | null;
  rang: number;
  titre: string;
  resume: string;
  annee: number | null;
  libelleDate: string | null;
  repereUsuel: boolean;
  datePublication: string;
  publieLe: string | null;
};

function dateEpisode(ligne: Ligne): { libelleDate: string | null; repereUsuel: boolean } {
  const libelleDate = texte(ligne.libelle_date);
  return { libelleDate, repereUsuel: libelleDate != null && texte(ligne.libelle_date_nature) === "repere_usuel" };
}

type AccueilBrut = {
  questionId: string | null;
  description: string | null;
  question: QuestionBrute | null;
};

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

/** `source_libelle` des liens causaux : [source du fait cause, source du fait conséquence]. */
function paireLibelles(valeur: unknown): [string | null, string | null] {
  if (!Array.isArray(valeur)) return [null, null];
  return [texte(valeur[0]), texte(valeur[1])];
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function booleen(valeur: unknown): boolean | null {
  if (typeof valeur === "boolean") return valeur;
  if (valeur === "true" || valeur === "t") return true;
  if (valeur === "false" || valeur === "f") return false;
  return null;
}

function identifiantSur(id: string): boolean {
  return /^[\w-]{1,80}$/.test(id);
}

function urlHttp(valeur: unknown): string | null {
  const url = texte(valeur);
  if (!url || !/^https:\/\//i.test(url)) return null;
  return url;
}

function vueAbsente(statut: number, code: string | null): boolean {
  return statut === 404 || code === "42P01" || code === "PGRST205";
}

function entetes(cle: string): HeadersInit {
  return { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" };
}

/** Une ressource n'a qu'une requête en vol. Le résultat d'erreur n'est pas gardé. */
async function lireChemin(transport: Transport, chemin: string): Promise<Lecture> {
  const enCours = transport.vols.get(chemin);
  if (enCours) return enCours;
  const vol = executer(transport, chemin).finally(() => {
    if (transport.vols.get(chemin) === vol) transport.vols.delete(chemin);
  });
  transport.vols.set(chemin, vol);
  return vol;
}

function relanceCourte(statut: number, code: string | null): boolean {
  return code === "57014" || statut === 500 || statut === 503 || statut === 0 || statut === 408 || statut === 429 || statut >= 500;
}

async function executer(transport: Transport, chemin: string): Promise<Lecture> {
  const env = transport.env;
  if (!env) return { etat: "erreur", statut: 0 };
  const url = `${env.url}${chemin}`;
  let statut = 0;
  let relance = false;
  for (;;) {
    try {
      const reponse = await limiterLectures(() =>
        transport.fetch(url, {
          headers: entetes(env.cle),
          signal: AbortSignal.timeout(DELAI_REQUETE_MS),
          cache: "no-store",
        }),
      );
      statut = reponse.status;
      if (reponse.ok) {
        const json: unknown = await reponse.json();
        if (!Array.isArray(json)) return { etat: "erreur", statut };
        return { etat: "ok", lignes: json as Ligne[] };
      }
      const code = await lireCode(reponse);
      if (vueAbsente(reponse.status, code)) return { etat: "absente" };
      if (!relanceCourte(reponse.status, code) || relance) return { etat: "erreur", statut: reponse.status };
    } catch {
      statut = 0;
      if (relance) return { etat: "erreur", statut };
    }
    relance = true;
    await transport.attendre(DELAI_RELANCE_COURTE_MS);
  }
}

async function lireCode(reponse: ReponseTransport): Promise<string | null> {
  try {
    const corps = (await reponse.json()) as { code?: string };
    return corps.code ?? null;
  } catch {
    return null;
  }
}

function lireVue(transport: Transport, vue: string, requete: string): Promise<Lecture> {
  return lireChemin(transport, `/rest/v1/${vue}?${requete}`);
}

function mapperQuestion(ligne: Ligne): QuestionBrute | null {
  const id = texte(ligne.question_id);
  const intitule = texte(ligne.intitule);
  if (!id || !intitule) return null;
  return {
    id,
    saisonCode: texte(ligne.saison_code),
    saisonNom: texte(ligne.saison_nom),
    semaine: nombre(ligne.semaine),
    intitule,
    accroche: texte(ligne.accroche),
    presentation: texte(ligne.presentation),
    illustrationUrl: urlHttp(ligne.illustration_url),
    illustrationGeneree: booleen(ligne.illustration_generee) === true,
    debutAnnee: nombre(ligne.debut_annee),
    finAnnee: nombre(ligne.fin_annee),
    dateDebut: texte(ligne.date_debut),
    estCourante: booleen(ligne.est_courante) === true,
    ouvertureComplete: booleen(ligne.ouverture_complete),
    visibleDepuis: texte(ligne.visible_depuis),
    prochainePublication: texte(ligne.prochaine_publication),
  };
}

function mapperQuestionAccueil(ligne: Ligne): QuestionBrute | null {
  const question = mapperQuestion({ ...ligne, accroche: ligne.description, est_courante: true });
  if (!question) return null;
  return { ...question, presentation: null, illustrationUrl: null, illustrationGeneree: false, ouvertureComplete: null };
}

function mapperElement(ligne: Ligne): ElementSource | null {
  const id = texte(ligne.episode_id) ?? texte(ligne.id);
  const rang = nombre(ligne.rang);
  const datePublication = texte(ligne.date_publication);
  if (!id || rang == null || !datePublication) return null;
  return {
    id,
    questionId: texte(ligne.question_id),
    rang,
    titre: texte(ligne.titre) ?? "",
    resume: texte(ligne.resume) ?? "",
    annee: nombre(ligne.annee),
    ...dateEpisode(ligne),
    datePublication,
    publieLe: null,
  };
}

export function projeterElements(elements: readonly ElementSource[], maintenant: Date): ElementCarte[] {
  return [...elements]
    .sort((a, b) => a.rang - b.rang)
    .map((element) => {
      if (jourEstVisible(element.datePublication, element.publieLe, maintenant)) {
        return {
          etat: "ouvert" as const,
          id: element.id,
          rang: element.rang,
          titre: element.titre,
          resume: element.resume,
          annee: element.annee,
          libelleDate: element.libelleDate,
          repereUsuel: element.repereUsuel,
          datePublication: element.datePublication,
        };
      }
      return { etat: "verrouille" as const, rang: element.rang, datePublication: element.datePublication };
    });
}

export function choisirCourante(questions: readonly QuestionBrute[]): {
  courante: QuestionBrute;
  precedentes: QuestionBrute[];
} | null {
  if (questions.length === 0) return null;
  const triees = [...questions].sort((a, b) => {
    if (a.estCourante !== b.estCourante) return a.estCourante ? -1 : 1;
    return (b.dateDebut ?? "").localeCompare(a.dateDebut ?? "");
  });
  return { courante: triees[0], precedentes: triees.slice(1) };
}

function versCarte(question: QuestionBrute): QuestionCarte {
  return {
    id: question.id,
    saisonNom: question.saisonNom,
    semaine: question.semaine,
    intitule: question.intitule,
    accroche: question.accroche,
    illustrationUrl: question.illustrationUrl,
    illustrationGeneree: question.illustrationGeneree,
    debutAnnee: question.debutAnnee,
    finAnnee: question.finAnnee,
  };
}

async function lireAccueilBrut(transport: Transport): Promise<{ etat: "ok"; accueil: AccueilBrut } | { etat: "erreur" } | { etat: "vide" }> {
  const vue = await lireVue(transport, VUES_KAIROS.accueil, `select=${COLONNES.accueil}&limit=1`);
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat !== "ok" || vue.lignes.length === 0) return { etat: "vide" };
  const ligne = vue.lignes[0];
  return {
    etat: "ok",
    accueil: {
      questionId: texte(ligne.question_id),
      description: texte(ligne.description),
      question: mapperQuestionAccueil(ligne),
    },
  };
}

async function completerAccroche(
  question: QuestionBrute,
  transport: Transport,
): Promise<{ etat: "ok"; question: QuestionBrute } | { etat: "erreur" }> {
  if (question.accroche) return { etat: "ok", question };
  const accueil = await lireAccueilBrut(transport);
  if (accueil.etat === "erreur") return { etat: "erreur" };
  if (accueil.etat !== "ok" || accueil.accueil.questionId !== question.id || !accueil.accueil.description) {
    return { etat: "ok", question };
  }
  return { etat: "ok", question: { ...question, accroche: accueil.accueil.description } };
}

async function questionsBrutes(
  transport: Transport,
): Promise<{ etat: "ok"; questions: QuestionBrute[] } | { etat: "vide" } | { etat: "erreur" }> {
  const vue = await lireVue(transport, VUES_KAIROS.questions, `select=${COLONNES.questions}&order=date_debut.desc`);
  if (vue.etat === "erreur") return { etat: "erreur" };
  const lignes = vue.etat === "ok" ? vue.lignes.flatMap((ligne) => {
    const question = mapperQuestion(ligne);
    return question ? [question] : [];
  }) : [];
  if (lignes.length > 0) {
    const aCompleter = lignes.some((question) => !question.accroche);
    const accueil = aCompleter ? await lireAccueilBrut(transport) : null;
    if (accueil?.etat === "erreur") return { etat: "erreur" };
    const description = accueil?.etat === "ok" ? accueil.accueil.description : null;
    const questionAccueil = accueil?.etat === "ok" ? accueil.accueil.questionId : null;
    return {
      etat: "ok",
      questions: lignes.map((question) =>
        question.accroche || !description || question.id !== questionAccueil
          ? question
          : { ...question, accroche: description },
      ),
    };
  }
  const accueil = await lireAccueilBrut(transport);
  if (accueil.etat === "erreur") return { etat: "erreur" };
  if (accueil.etat !== "ok" || !accueil.accueil.question) return { etat: "vide" };
  return { etat: "ok", questions: [accueil.accueil.question] };
}

export async function lireAccueilQuestions(
  transport: Transport = transportParDefaut(),
): Promise<AccueilLu> {
  const questions = await questionsBrutes(transport);
  if (questions.etat !== "ok") return questions;
  const choix = choisirCourante(questions.questions);
  if (!choix) return { etat: "vide" };
  return {
    etat: "ok",
    courante: versCarte(choix.courante),
    precedentes: choix.precedentes.map(versCarte),
  };
}

async function chargerQuestion(
  id: string,
  transport: Transport,
  avecAccroche = true,
): Promise<{ etat: "ok"; question: QuestionBrute } | { etat: "vide" } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.questions,
    `select=${COLONNES.questions}&question_id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  const ligne = vue.etat === "ok" ? vue.lignes[0] : undefined;
  const question = ligne ? mapperQuestion(ligne) : null;
  if (question) return avecAccroche ? completerAccroche(question, transport) : { etat: "ok", question };
  const accueil = await lireAccueilBrut(transport);
  if (accueil.etat === "erreur") return { etat: "erreur" };
  if (accueil.etat === "ok" && accueil.accueil.question?.id === id) {
    return { etat: "ok", question: accueil.accueil.question };
  }
  return { etat: "vide" };
}

async function chargerElements(
  questionId: string,
  transport: Transport,
): Promise<{ etat: "ok"; elements: ElementSource[] } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.elements,
    `select=${COLONNES.elements}&question_id=eq.${encodeURIComponent(questionId)}&order=rang.asc`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat === "ok" && vue.lignes.length > 0) {
    return { etat: "ok", elements: vue.lignes.flatMap((ligne) => {
      const element = mapperElement(ligne);
      return element ? [element] : [];
    }) };
  }
  const jours = await lireVue(
    transport,
    VUES_KAIROS.jours,
    `select=${COLONNES.jours}&question_id=eq.${encodeURIComponent(questionId)}&order=rang.asc`,
  );
  if (jours.etat === "erreur") return { etat: "erreur" };
  if (jours.etat !== "ok") return { etat: "ok", elements: [] };
  return {
    etat: "ok",
    elements: jours.lignes.flatMap((ligne) => {
      const element = mapperElement(ligne);
      return element ? [element] : [];
    }),
  };
}

export async function lireQuestion(
  id: string,
  transport: Transport = transportParDefaut(),
  maintenant: Date = new Date(),
): Promise<QuestionLue> {
  if (!identifiantSur(id)) return { etat: "vide" };
  const question = await chargerQuestion(id, transport);
  if (question.etat !== "ok") return question;
  const elements = await chargerElements(id, transport);
  if (elements.etat === "erreur") return { etat: "erreur" };
  const projetes = projeterElements(elements.elements, maintenant);
  const visibles = elements.elements.filter((element) => jourEstVisible(element.datePublication, element.publieLe, maintenant));
  let noeuds: NoeudAffiche[] = [];
  if (visibles.length >= 7) {
    noeuds = await lireSyntheseNoeuds(
      id,
      transport,
      new Set(visibles.map((element) => element.rang)),
    );
  }
  return {
    etat: "ok",
    ...versCarte(question.question),
    presentation: question.question.presentation,
    elements: projetes,
    mentionSuite: texteJourSuivant(question.question.prochainePublication, maintenant),
    noeuds,
  };
}

async function situerElement(
  id: string,
  transport: Transport,
): Promise<{ etat: "ok"; question: QuestionBrute; sources: ElementSource[] } | { etat: "vide" } | { etat: "erreur" }> {
  const direct = await lireVue(
    transport,
    VUES_KAIROS.elements,
    `select=${COLONNES.elements}&episode_id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  if (direct.etat === "erreur") return { etat: "erreur" };
  let questionId = direct.etat === "ok" ? texte(direct.lignes[0]?.question_id) : null;
  if (!questionId) {
    const jour = await lireVue(
      transport,
      VUES_KAIROS.jours,
      `select=${COLONNES.jours}&id=eq.${encodeURIComponent(id)}&limit=1`,
    );
    if (jour.etat === "erreur") return { etat: "erreur" };
    questionId = jour.etat === "ok" ? texte(jour.lignes[0]?.question_id) : null;
  }
  if (!questionId) return { etat: "vide" };
  const question = await chargerQuestion(questionId, transport, false);
  if (question.etat !== "ok") return question;
  const elements = await chargerElements(questionId, transport);
  if (elements.etat === "erreur") return { etat: "erreur" };
  if (!elements.elements.some((element) => element.id === id)) return { etat: "vide" };
  return { etat: "ok", question: question.question, sources: elements.elements };
}

export function classerRole(role: string | null): GroupeNoeud {
  const brut = (role ?? "").trim().toLowerCase();
  if (brut === "cause") return "cause";
  if (brut === "consequence") return "consequence";
  return "lie";
}

export function coucheDe(valeur: string | null): Couche | null {
  const brut = (valeur ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  if (brut === "quand" || brut === "ou" || brut === "pourquoi" || brut === "qui") return brut;
  return null;
}

function identifiantsVerrouilles(sources: readonly ElementSource[], maintenant: Date): Set<string> {
  return new Set(
    sources.filter((element) => !jourEstVisible(element.datePublication, element.publieLe, maintenant)).map((element) => element.id),
  );
}

export function preparerJalons(
  lignes: readonly Ligne[],
  episodeId: string,
  verrouilles: ReadonlySet<string>,
  fictif = false,
  jours: ReadonlyMap<string, number> = new Map(),
  dates: ReadonlyMap<string, { repereUsuel: boolean }> = new Map(),
): JalonAffiche[] {
  return lignes.flatMap((ligne, index) => {
    const ordre = nombre(ligne.ordre) ?? index + 1;
    const type = texte(ligne.jalon_type) === "element_question" ? "element_question" : "repere_long";
    const cible = texte(ligne.cible_episode_id) ?? texte(ligne.element_id);
    const verrouille = type === "element_question" && cible != null && verrouilles.has(cible);
    const courant = cible === episodeId;
    const href = type === "element_question" && cible && !courant && !verrouille ? `/jour/${cible}` : null;
    const jourConnu = type === "element_question" && cible != null ? jours.get(cible) : undefined;
    const date = dateEpisode(ligne);
    const repereUsuel =
      date.libelleDate != null &&
      (date.repereUsuel || (type === "element_question" && cible != null && (dates.get(cible)?.repereUsuel ?? false)));
    const jalon: JalonAffiche = {
      cle: `${type}-${ordre}-${index}`,
      type,
      libelle: verrouille ? null : texte(ligne.libelle),
      annee: nombre(ligne.annee),
      libelleDate: date.libelleDate,
      repereUsuel,
      jour: jourConnu ?? null,
      ordre,
      href,
      courant,
      verrouille,
      fictif,
    };
    return [jalon];
  }).sort((a, b) => a.ordre - b.ordre || (a.annee ?? 0) - (b.annee ?? 0));
}

function mapperReference(ligne: Ligne): ReferenceAffiche | null {
  const ordre = nombre(ligne.ordre);
  if (ordre == null) return null;
  return {
    ordre,
    passage: texte(ligne.passage),
    faitEnonce: texte(ligne.fait_enonce),
    sourceId: texte(ligne.source_id),
    sourceTitre: texte(ligne.source_titre),
    sourceAuteur: texte(ligne.source_auteur),
    sourceUrl: texte(ligne.source_url),
    sourceLicence: texte(ligne.source_licence),
    sourceAttribution: texte(ligne.source_attribution),
    sourceLibelle: texte(ligne.source_libelle),
  };
}

async function lireCadrage(
  id: string,
  transport: Transport,
  repliAnnee: number | null,
): Promise<{ etat: "ok"; cadrage: CadrageElement | null } | { etat: "erreur" }> {
  const filtre = `episode_id=eq.${encodeURIComponent(id)}&limit=1`;
  let vue = await lireVue(transport, VUES_KAIROS.position, `select=${COLONNES.positionCadre}&${filtre}`);
  if (vue.etat === "erreur" && (vue.statut === 400 || vue.statut === 404)) {
    const sansCadre = await lireVue(transport, VUES_KAIROS.position, `select=${COLONNES.position}&${filtre}`);
    if (sansCadre.etat === "erreur" && positionIndisponible(sansCadre.statut)) return { etat: "ok", cadrage: null };
    vue = sansCadre;
  }
  if (vue.etat === "erreur" && positionIndisponible(vue.statut)) return { etat: "ok", cadrage: null };
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat === "absente" || vue.lignes.length === 0) return { etat: "ok", cadrage: null };
  const ligne = vue.lignes[0];
  const annee = nombre(ligne.annee);
  const ouest = nombre(ligne.ouest);
  const sud = nombre(ligne.sud);
  const est = nombre(ligne.est);
  const nord = nombre(ligne.nord);
  const bbox =
    ouest != null && sud != null && est != null && nord != null ? normaliserEmprise(ouest, sud, est, nord) : null;
  if (annee == null && !bbox) return { etat: "ok", cadrage: null };
  return {
    etat: "ok",
    cadrage: resoudreCadrage({
      annee: annee ?? repliAnnee,
      bbox,
      cadreExplicite: lireCadreExplicite(ligne.cadre_explicite, "cadre_explicite" in ligne) && bbox != null,
      empriseSaison: empriseSaison(),
    }),
  };
}

function lienNoeud(ligne: Ligne, episodeId: string, verrouilles: ReadonlySet<string>): LienAffiche | null {
  const cible = texte(ligne.cible_id);
  const titre = texte(ligne.cible_titre);
  const type = texte(ligne.cible_type);
  if (!cible || !titre || cible === episodeId) return null;
  if (type === "element") {
    if (verrouilles.has(cible)) return null;
    const rang = nombre(ligne.cible_rang);
    return { href: `/jour/${cible}`, titre: rang != null ? `Jour ${rang} — ${titre}` : titre };
  }
  if (type === "question") return { href: `/question/${cible}`, titre };
  return null;
}

function lienCarte(nom: string, annee: number | null): string {
  const params = new URLSearchParams();
  if (annee != null) params.set("annee", String(Math.trunc(annee)));
  params.set("miseEnAvant", nom);
  return `/carte?${params.toString()}`;
}

async function lireJalons(
  id: string,
  transport: Transport,
  verrouilles: ReadonlySet<string>,
  jours: ReadonlyMap<string, number>,
  dates: ReadonlyMap<string, { repereUsuel: boolean }> = new Map(),
): Promise<{ etat: "ok"; jalons: JalonAffiche[] } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.frise,
    `select=${COLONNES.frise}&episode_id=eq.${encodeURIComponent(id)}&order=ordre.asc`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat === "ok" && vue.lignes.length > 0) {
    return { etat: "ok", jalons: preparerJalons(vue.lignes, id, verrouilles, false, jours, dates) };
  }
  if (vue.etat === "absente" && transport.mock) {
    const lignes = friseFictive(id).map((jalon) => ({
      jalon_type: jalon.jalonType,
      libelle: jalon.libelle,
      annee: jalon.annee,
      cible_episode_id: jalon.cibleEpisodeId,
      ordre: jalon.ordre,
    }));
    return { etat: "ok", jalons: preparerJalons(lignes, id, verrouilles, true, jours, dates) };
  }
  return { etat: "ok", jalons: [] };
}

export async function lireNoeuds(
  id: string,
  transport: Transport = transportParDefaut(),
  verrouilles: ReadonlySet<string> = new Set(),
  rangsOuverts: ReadonlySet<number> = new Set(),
): Promise<{ etat: "ok"; noeuds: NoeudAffiche[] } | { etat: "erreur" }> {
  return lireNoeudsDesEpisodes([id], transport, verrouilles, rangsOuverts);
}

function blocSynthese(valeur: unknown): "qui" | "quand" | "fait" | null {
  const brut = texte(valeur);
  if (brut === "qui" || brut === "quand" || brut === "fait") return brut;
  return null;
}

/**
 * Synthèse du dimanche. Uniquement `v_question_noeuds`, triée par `affichage_rang`.
 * Vue absente (404, 42P01, PGRST205) : aucun nœud, sans repli vers `v_element_noeuds`.
 * Le texte de carte vient d'une seule lecture groupée de `description_courte`.
 */
async function lireSyntheseNoeuds(
  questionId: string,
  transport: Transport,
  rangsOuverts: ReadonlySet<number>,
): Promise<NoeudAffiche[]> {
  const vue = await lireVue(
    transport,
    "v_question_noeuds",
    `select=question_id,noeud_id,libelle,couche,affichage_groupe,affichage_rang&question_id=eq.${encodeURIComponent(questionId)}&affichage_rang=not.is.null&order=affichage_rang.asc`,
  );
  if (vue.etat !== "ok") return [];
  const brouillon = vue.lignes.flatMap((ligne) => {
    const libelle = texte(ligne.libelle);
    const id = texte(ligne.noeud_id);
    const rang = nombre(ligne.affichage_rang);
    if (!libelle || !id || rang == null) return [];
    if (noeudToucheJourFerme(libelle, null, [], rangsOuverts, new Set())) return [];
    return [{ id, libelle, rang, bloc: blocSynthese(ligne.affichage_groupe) }];
  });
  if (brouillon.length === 0) return [];
  const descriptions = await lireDescriptionsNoeuds(brouillon.map((noeud) => noeud.id), transport);
  return brouillon
    .flatMap((noeud) => {
      const description = descriptions.get(noeud.id) ?? null;
      if (noeudToucheJourFerme(noeud.libelle, description, [], rangsOuverts, new Set())) return [];
      return [
        {
          id: noeud.id,
          libelle: noeud.libelle,
          description,
          groupe: "lie" as const,
          couche: null,
          bloc: noeud.bloc,
          liens: [] as LienAffiche[],
          ordre: noeud.rang,
          fictif: false,
        },
      ];
    })
    .sort((a, b) => a.ordre - b.ordre || a.id.localeCompare(b.id));
}

async function lireDescriptionsNoeuds(ids: readonly string[], transport: Transport): Promise<Map<string, string>> {
  const descriptions = new Map<string, string>();
  const uniques = [...new Set(ids)].filter((id) => id.length > 0);
  if (uniques.length === 0) return descriptions;
  const vue = await lireVue(
    transport,
    VUES_KAIROS.noeuds,
    `select=noeud_id,description_courte&noeud_id=in.(${uniques.map(encodeURIComponent).join(",")})`,
  );
  if (vue.etat !== "ok") return descriptions;
  for (const ligne of vue.lignes) {
    const id = texte(ligne.noeud_id);
    const description = texte(ligne.description_courte);
    if (id && description && !descriptions.has(id)) descriptions.set(id, description);
  }
  return descriptions;
}

/** Une lecture des nœuds de plusieurs épisodes, puis une lecture de leurs liens. */
export async function lireNoeudsDesEpisodes(
  episodeIds: readonly string[],
  transport: Transport,
  verrouilles: ReadonlySet<string>,
  rangsOuverts: ReadonlySet<number> = new Set(),
  rangsEpisodes: ReadonlyMap<string, number> = new Map(),
): Promise<{ etat: "ok"; noeuds: NoeudAffiche[] } | { etat: "erreur" }> {
  const idsEpisodes = episodeIds.filter((id) => id.length > 0);
  if (idsEpisodes.length === 0) return { etat: "ok", noeuds: [] };
  const vue = await lireVue(
    transport,
    VUES_KAIROS.noeuds,
    `select=${COLONNES.noeuds}&episode_id=in.(${idsEpisodes.map(encodeURIComponent).join(",")})&order=ordre.asc`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat === "absente" && transport.mock) {
    const episode = idsEpisodes[0] ?? "";
    const lignes = noeudsFictifs(episode).map((noeud) => ({
      noeud_id: noeud.noeudId,
      libelle: noeud.libelle,
      role: noeud.role,
      description_courte: noeud.descriptionCourte,
      ordre: noeud.ordre,
    }));
    return { etat: "ok", noeuds: noeudsDepuis(lignes, [], episode, verrouilles, true, rangsOuverts) };
  }
  if (vue.etat !== "ok" || vue.lignes.length === 0) return { etat: "ok", noeuds: [] };
  const lignes = [...vue.lignes].sort((a, b) => {
    const rangA = rangsEpisodes.get(texte(a.episode_id) ?? "") ?? 0;
    const rangB = rangsEpisodes.get(texte(b.episode_id) ?? "") ?? 0;
    if (rangA !== rangB) return rangA - rangB;
    return (nombre(a.ordre) ?? 0) - (nombre(b.ordre) ?? 0);
  });
  const ids = lignes.flatMap((ligne) => {
    const noeud = texte(ligne.noeud_id);
    return noeud ? [noeud] : [];
  });
  let liens: Ligne[] = [];
  if (ids.length > 0) {
    const lus = await lireVue(
      transport,
      VUES_KAIROS.liens,
      `select=${COLONNES.liens}&noeud_id=in.(${ids.map(encodeURIComponent).join(",")})`,
    );
    if (lus.etat === "erreur") return { etat: "erreur" };
    if (lus.etat === "ok") liens = lus.lignes;
  }
  return { etat: "ok", noeuds: noeudsDepuis(lignes, liens, idsEpisodes[0] ?? "", verrouilles, false, rangsOuverts) };
}

/** Numéros de jour cités : « au jour 4 », « des jours 1 à 4 », « J6 ». Pas « trois jours ». */
export function rangsCites(texte: string): number[] {
  const rangs = new Set<number>();
  for (const correspondance of texte.matchAll(/\bJ(\d+)\b/gi)) rangs.add(Number(correspondance[1]));
  for (const correspondance of texte.matchAll(/\bjours?\s+(\d+(?:\s*(?:,|et|à)\s*\d+)*)/gi)) {
    const morceau = correspondance[1];
    const nombres = [...morceau.matchAll(/\d+/g)].map((piece) => Number(piece[0]));
    if (morceau.includes("à") && nombres.length >= 2) {
      const bas = Math.min(nombres[0], nombres[nombres.length - 1]);
      const haut = Math.max(nombres[0], nombres[nombres.length - 1]);
      for (let rang = bas; rang <= haut; rang += 1) rangs.add(rang);
    } else {
      for (const rang of nombres) rangs.add(rang);
    }
  }
  return [...rangs];
}

function noeudToucheJourFerme(
  libelle: string,
  description: string | null,
  liens: readonly Ligne[],
  ouverts: ReadonlySet<number>,
  verrouilles: ReadonlySet<string>,
): boolean {
  const citeFerme = (valeur: string) => rangsCites(valeur).some((rang) => !ouverts.has(rang));
  if (citeFerme(libelle) || (description != null && citeFerme(description))) return true;
  return liens.some((lien) => {
    const cible = texte(lien.cible_id);
    const type = texte(lien.cible_type);
    if (type === "element" && cible && verrouilles.has(cible)) return true;
    const rang = nombre(lien.cible_rang);
    if (rang != null && !ouverts.has(rang)) return true;
    const titre = texte(lien.cible_titre);
    return titre != null && citeFerme(titre);
  });
}

function noeudsDepuis(
  lignes: readonly Ligne[],
  liens: readonly Ligne[],
  episodeId: string,
  verrouilles: ReadonlySet<string>,
  fictif: boolean,
  rangsOuverts: ReadonlySet<number>,
): NoeudAffiche[] {
  return lignes.flatMap((ligne) => {
    const libelle = texte(ligne.libelle);
    const id = texte(ligne.noeud_id);
    if (!libelle || !id) return [];
    const description = texte(ligne.description_courte);
    const duNoeud = liens.filter((lien) => texte(lien.noeud_id) === id);
    if (noeudToucheJourFerme(libelle, description, duNoeud, rangsOuverts, verrouilles)) return [];
    const noeud: NoeudAffiche = {
      id,
      libelle,
      description,
      groupe: classerRole(texte(ligne.role)),
      couche: coucheDe(texte(ligne.couche)),
      liens: duNoeud.flatMap((lien) => {
        const affiche = lienNoeud(lien, episodeId, verrouilles);
        return affiche ? [affiche] : [];
      }),
      ordre: nombre(ligne.ordre) ?? 0,
      fictif,
    };
    return [noeud];
  });
}

async function lireCivilisations(
  id: string,
  transport: Transport,
  annee: number | null,
): Promise<{ etat: "ok"; civilisations: CivilisationAffiche[] } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.civilisation,
    `select=${COLONNES.civilisation}&episode_id=eq.${encodeURIComponent(id)}`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat === "ok" && vue.lignes.length > 0) {
    return { etat: "ok", civilisations: civilisationsDepuis(vue.lignes, annee, false) };
  }
  if (vue.etat === "absente" && transport.mock) {
    const lignes = civilisationsFictives().map((civilisation) => ({
      civilisation_id: civilisation.civilisationId,
      nom: civilisation.nom,
      description_courte: civilisation.descriptionCourte,
    }));
    return { etat: "ok", civilisations: civilisationsDepuis(lignes, annee, true) };
  }
  return { etat: "ok", civilisations: [] };
}

function civilisationsDepuis(lignes: readonly Ligne[], annee: number | null, fictif: boolean): CivilisationAffiche[] {
  return lignes.flatMap((ligne) => {
    const nom = texte(ligne.nom);
    const description = texte(ligne.description_courte);
    const id = texte(ligne.civilisation_id) ?? nom;
    if (!id || (!nom && !description)) return [];
    const entites = Array.isArray(ligne.entite_ids) ? ligne.entite_ids.filter((id) => typeof id === "string" && id) : [];
    const civilisation: CivilisationAffiche = {
      id,
      nom: nom ?? "",
      description,
      lienCarte: nom && entites.length > 0 ? lienCarte(nom, annee) : null,
      fictif,
    };
    return [civilisation];
  });
}

async function lirePhrases(id: string, transport: Transport): Promise<{ etat: "ok"; phrases: PhraseCouche[] } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.couches,
    `select=${COLONNES.couches}&episode_id=eq.${encodeURIComponent(id)}&order=ordre.asc`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat !== "ok") return { etat: "ok", phrases: [] };
  const phrases = vue.lignes.flatMap((ligne) => {
    const couche = coucheDe(texte(ligne.couche));
    const phrase = texte(ligne.phrase);
    if (!couche || !phrase) return [];
    return [{ couche, phrase, ordre: nombre(ligne.ordre) ?? 0 }];
  });
  return { etat: "ok", phrases };
}

async function lireLiensCausaux(
  id: string,
  transport: Transport,
): Promise<{ etat: "ok"; liens: LienCausal[] } | { etat: "erreur" }> {
  const vue = await lireVue(
    transport,
    VUES_KAIROS.liensCausaux,
    `select=${COLONNES.liensCausaux}&episode_id=eq.${encodeURIComponent(id)}&order=ordre.asc`,
  );
  if (vue.etat === "erreur") return { etat: "erreur" };
  if (vue.etat !== "ok") return { etat: "ok", liens: [] };
  const liens = vue.lignes.flatMap((ligne) => {
    const source = texte(ligne.source_enonce);
    const cible = texte(ligne.cible_enonce);
    // Filtre permanent : une conséquence ou une source vide n'est pas un lien affichable.
    if (!source || !cible) return [];
    const [sourceLibelle, cibleLibelle] = paireLibelles(ligne.source_libelle);
    const lien: LienCausal = {
      noeudId: texte(ligne.noeud_id),
      sourceFaitId: texte(ligne.source_fait_id),
      cibleFaitId: texte(ligne.cible_fait_id),
      relation: texte(ligne.relation)?.replaceAll("_", " ") ?? null,
      source,
      cible,
      sourceLibelle,
      cibleLibelle,
      ordre: nombre(ligne.ordre) ?? 0,
      fictif: false,
    };
    return [lien];
  });
  return { etat: "ok", liens };
}

function voisinDepuis(source: ElementSource | undefined, maintenant: Date): VoisinElement | null {
  if (!source) return null;
  if (jourEstVisible(source.datePublication, source.publieLe, maintenant)) {
    return { etat: "ouvert", id: source.id, rang: source.rang, titre: source.titre };
  }
  return { etat: "verrouille", id: source.id, rang: source.rang };
}

/** FICTIF. Un identifiant inconnu, seulement quand les exemples de test sont demandés. */
export function elementFictifSansCarte(id: string): Extract<ElementLu, { etat: "ouvert" }> {
  return {
    etat: "ouvert",
    id,
    rang: 1,
    titre: "Jour fictif sans carte",
    resume: "Exemple fictif, réservé aux tests.",
    annee: null,
    libelleDate: null,
    repereUsuel: false,
    corps: "Récit fictif, réservé aux tests.",
    questionId: "question-fictive",
    questionTitre: "Question fictive",
    saisonCode: "autre",
    saisonNom: "Saison fictive",
    jalons: [],
    cadrage: null,
    phrases: [],
    noeuds: [],
    liensCausaux: [],
    civilisations: [],
    references: [],
    precedent: null,
    suivant: null,
    mentionSuite: null,
    joursFermes: [],
    rangsOuverts: [],
  };
}

async function chargerSections(
  id: string,
  transport: Transport,
  verrouilles: ReadonlySet<string>,
  jours: ReadonlyMap<string, number>,
  dates: ReadonlyMap<string, { repereUsuel: boolean }>,
  annee: number | null,
  avecNoeuds: boolean,
) {
  const [references, cadrage, jalons, noeuds, civilisations, phrases, liensCausaux] = await Promise.all([
    lireVue(
      transport,
      VUES_KAIROS.references,
      `select=${COLONNES.references}&episode_id=eq.${encodeURIComponent(id)}&order=ordre.asc`,
    ),
    lireCadrage(id, transport, annee),
    lireJalons(id, transport, verrouilles, jours, dates),
    avecNoeuds
      ? lireNoeuds(
          id,
          transport,
          verrouilles,
          new Set([...jours.entries()].filter(([idJour]) => !verrouilles.has(idJour)).map(([, rang]) => rang)),
        )
      : Promise.resolve({ etat: "ok" as const, noeuds: [] as NoeudAffiche[] }),
    lireCivilisations(id, transport, annee),
    lirePhrases(id, transport),
    lireLiensCausaux(id, transport),
  ]);
  return {
    jalons: jalons.etat === "ok" ? jalons.jalons : [],
    cadrage: cadrage.etat === "ok" ? cadrage.cadrage : null,
    phrases: phrases.etat === "ok" ? phrases.phrases : [],
    noeuds: noeuds.etat === "ok" ? noeuds.noeuds : [],
    liensCausaux: liensCausaux.etat === "ok" ? liensCausaux.liens : [],
    civilisations: civilisations.etat === "ok" ? civilisations.civilisations : [],
    references:
      references.etat === "ok"
        ? references.lignes.flatMap((entree) => {
            const reference = mapperReference(entree);
            return reference ? [reference] : [];
          })
        : [],
  };
}

function lireEpisode(id: string, transport: Transport): Promise<Lecture> {
  return lireVue(transport, VUES_KAIROS.episode, `select=${COLONNES.episode}&id=eq.${encodeURIComponent(id)}&limit=1`);
}

export async function lireElement(
  id: string,
  transport: Transport = transportParDefaut(),
  maintenant: Date = new Date(),
  exemples: boolean = exemplesActifs(),
  avecNoeuds = true,
): Promise<ElementLu> {
  if (!identifiantSur(id)) return { etat: "vide" };
  const place = await situerElement(id, transport);
  if (place.etat === "vide" && exemples) return elementFictifSansCarte(id);
  if (place.etat === "vide") return place;
  if (place.etat !== "ok") {
    const episode = await lireEpisode(id, transport);
    if (episode.etat !== "ok" || episode.lignes.length === 0) return { etat: "erreur" };
    const ligne = episode.lignes[0];
    const sections = await chargerSections(id, transport, new Set(), new Map(), new Map(), null, avecNoeuds);
    return {
      etat: "ouvert",
      id,
      rang: 0,
      titre: texte(ligne.titre) ?? "",
      resume: texte(ligne.resume) ?? "",
      annee: null,
      libelleDate: null,
      repereUsuel: false,
      corps: texte(ligne.corps) ?? "",
      questionId: "",
      questionTitre: "",
      saisonCode: null,
      saisonNom: null,
      ...sections,
      precedent: null,
      suivant: null,
      mentionSuite: null,
      joursFermes: [],
      rangsOuverts: [],
    };
  }
  const sources = [...place.sources].sort((a, b) => a.rang - b.rang);
  const index = sources.findIndex((element) => element.id === id);
  const source = sources[index];
  if (!source) return { etat: "vide" };
  if (!jourEstVisible(source.datePublication, source.publieLe, maintenant)) {
    return {
      etat: "verrouille",
      rang: source.rang,
      datePublication: source.datePublication,
      questionId: place.question.id,
      questionTitre: place.question.intitule,
    };
  }

  const verrouilles = identifiantsVerrouilles(sources, maintenant);
  const jours = new Map(sources.map((element) => [element.id, element.rang]));
  const dates = new Map(sources.map((element) => [element.id, { repereUsuel: element.repereUsuel }]));
  const [episode, sections] = await Promise.all([
    lireEpisode(id, transport),
    chargerSections(id, transport, verrouilles, jours, dates, source.annee, avecNoeuds),
  ]);
  if (episode.etat === "erreur") return { etat: "erreur" };
  const ligne = episode.etat === "ok" ? episode.lignes[0] : undefined;
  return {
    etat: "ouvert",
    id,
    rang: source.rang,
    titre: texte(ligne?.titre) ?? source.titre,
    resume: texte(ligne?.resume) ?? source.resume,
    annee: source.annee,
    libelleDate: source.libelleDate,
    repereUsuel: source.repereUsuel,
    corps: texte(ligne?.corps) ?? "",
    questionId: place.question.id,
    questionTitre: place.question.intitule,
    saisonCode: place.question.saisonCode,
    saisonNom: place.question.saisonNom,
    ...sections,
    precedent: voisinDepuis(sources[index - 1], maintenant),
    suivant: voisinDepuis(sources[index + 1], maintenant),
    mentionSuite:
      voisinDepuis(sources[index + 1], maintenant)?.etat === "ouvert"
        ? null
        : texteJourSuivant(place.question.prochainePublication, maintenant),
    joursFermes: sources
      .filter((element) => !jourEstVisible(element.datePublication, element.publieLe, maintenant))
      .map((element) => ({ id: element.id, rang: element.rang })),
    rangsOuverts: sources
      .filter((element) => jourEstVisible(element.datePublication, element.publieLe, maintenant))
      .map((element) => element.rang),
  };
}

function instantVisible(valeur: string | null): number | null {
  if (!valeur) return null;
  const instant = new Date(valeur).getTime();
  return Number.isNaN(instant) ? null : instant;
}

/** Questions qui ont au moins un jour visible, la plus récente (`visible_depuis`) d'abord. */
export async function lireQuestionsPubliees(
  transport: Transport = transportParDefaut(),
  maintenant: Date = new Date(),
): Promise<{ etat: "ok"; questions: QuestionCarte[] } | { etat: "vide" } | { etat: "erreur" }> {
  const questions = await questionsBrutes(transport);
  if (questions.etat !== "ok") return questions;
  const visibles: QuestionBrute[] = [];
  for (const question of questions.questions) {
    const elements = await chargerElements(question.id, transport);
    if (elements.etat === "erreur") return { etat: "erreur" };
    const parus = projeterElements(elements.elements, maintenant).filter((element) => element.etat === "ouvert");
    if (parus.length === 0) continue;
    visibles.push(question);
  }
  if (visibles.length === 0) return { etat: "vide" };
  visibles.sort((a, b) => (instantVisible(b.visibleDepuis) ?? Number.NEGATIVE_INFINITY) - (instantVisible(a.visibleDepuis) ?? Number.NEGATIVE_INFINITY));
  return { etat: "ok", questions: visibles.map(versCarte) };
}

export async function lireIdsQuestions(transport: Transport = transportParDefaut()): Promise<string[]> {
  const accueil = await lireAccueilQuestions(transport);
  if (accueil.etat !== "ok") return [];
  return [accueil.courante.id, ...accueil.precedentes.map((question) => question.id)];
}

export async function lireIdsElements(transport: Transport = transportParDefaut(), maintenant: Date = new Date()): Promise<string[]> {
  const ids = await lireIdsQuestions(transport);
  const trouves: string[] = [];
  for (const id of ids) {
    const elements = await chargerElements(id, transport);
    if (elements.etat !== "ok") continue;
    for (const element of projeterElements(elements.elements, maintenant)) {
      if (element.etat === "ouvert") trouves.push(element.id);
    }
  }
  return trouves;
}
