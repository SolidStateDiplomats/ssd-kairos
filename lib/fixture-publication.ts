import type { ReponseTransport } from "./kairos-data.ts";

/**
 * FICTIF — uniquement lorsque NEXT_PUBLIC_KAIROS_MOCK vaut « 1 ».
 * Deux questions, un jour déjà daté et un épisode à date future, tous deux visibles.
 * Les dates sont calculées à partir de maintenant : aucun jour réel n'est écrit en dur.
 */

type Ligne = Record<string, unknown>;

function calendrier(decalageJours: number, maintenant = new Date()): string {
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Luxembourg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(maintenant);
  const nombre = (type: string) => Number(parties.find((partie) => partie.type === type)?.value);
  return new Date(Date.UTC(nombre("year"), nombre("month") - 1, nombre("day") + decalageJours)).toISOString().slice(0, 10);
}

function question(
  id: string,
  intitule: string,
  jour: string,
  courante: boolean,
  visibleDepuis: string | null,
  prochaine: string | null,
): Ligne {
  return {
    question_id: id,
    saison_code: "fixture",
    saison_nom: "Saison d'essai",
    semaine: courante ? 2 : 1,
    intitule,
    accroche: null,
    presentation: null,
    illustration_url: courante
      ? "https://gnbdjoxcdlscdmtmpuhw.supabase.co/storage/v1/object/public/illustrations/questions/8f763b99-95f9-437f-ba38-77b1c6868b25.jpg"
      : "https://gnbdjoxcdlscdmtmpuhw.supabase.co/storage/v1/object/public/illustrations/questions/a435ff74-6ea7-4d86-89bd-e3a6e1514363.jpg",
    illustration_generee: true,
    epoque_libelle: null,
    region_libelle: courante ? "Vallée du Nil" : "Steppes d'Eurasie",
    debut_annee: courante ? -3000 : 1201,
    fin_annee: courante ? null : 1300,
    date_debut: jour,
    est_courante: courante,
    ouverture_complete: false,
    visible_depuis: visibleDepuis,
    prochaine_publication: prochaine,
  };
}

function episodes(maintenant = new Date()): Ligne[] {
  const hier = calendrier(-1, maintenant);
  const avant = calendrier(-3, maintenant);
  const futur = calendrier(14, maintenant);
  return [
    {
      id: "jour-visible",
      question_id: "question-recente",
      episode_id: "jour-visible",
      rang: 1,
      titre: "Jour déjà paru",
      resume: "Un jour visible.",
      corps: "Récit de fixture.",
      annee: null,
      date_publication: hier,
      publie_le: null,
      libelle_date: null,
      libelle_date_nature: null,
    },
    {
      id: "jour-futur",
      question_id: "question-recente",
      episode_id: "jour-futur",
      rang: 2,
      titre: "Jour à venir",
      resume: "Publié avant sa date.",
      corps: "Récit à date future.",
      annee: null,
      date_publication: futur,
      publie_le: null,
      libelle_date: null,
      libelle_date_nature: null,
    },
    {
      id: "jour-ancien",
      question_id: "question-ancienne",
      episode_id: "jour-ancien",
      rang: 1,
      titre: "Jour ancien",
      resume: "Un jour plus ancien.",
      corps: "Récit ancien.",
      annee: null,
      date_publication: avant,
      publie_le: null,
      libelle_date: null,
      libelle_date_nature: null,
    },
  ];
}

function questions(maintenant = new Date()): Ligne[] {
  const hier = calendrier(-1, maintenant);
  const avant = calendrier(-3, maintenant);
  return [
    question("question-recente", "Question récente", hier, true, `${hier}T00:00:00.000Z`, null),
    question("question-ancienne", "Question ancienne", avant, false, `${avant}T00:00:00.000Z`, null),
    question("question-sans-jour", "Question sans jour", hier, false, null, null),
  ];
}

function filtrer(lignes: Ligne[], url: string): Ligne[] {
  const egal = /(?:id|episode_id|question_id)=eq\.([^&]+)/.exec(url);
  if (egal) {
    const id = decodeURIComponent(egal[1]);
    return lignes.filter((ligne) => ligne.id === id || ligne.episode_id === id || ligne.question_id === id);
  }
  const liste = /id=in\.\(([^)]*)\)/.exec(url);
  if (liste) {
    const ids = new Set(liste[1].split(",").map((id) => decodeURIComponent(id)));
    return lignes.filter((ligne) => ids.has(String(ligne.id ?? ligne.episode_id)));
  }
  return lignes;
}

/** Réponse locale. `null` si l'adresse n'est pas une vue Kairos. */
export function reponseFixture(url: string, maintenant = new Date()): ReponseTransport | null {
  const vue = /\/rest\/v1\/([^?]+)/.exec(url)?.[1];
  if (!vue) return null;
  let lignes: Ligne[] = [];
  if (vue === "v_questions") lignes = filtrer(questions(maintenant), url);
  else if (vue === "v_question_elements" || vue === "v_semaine_jours" || vue === "v_episode_publie") {
    lignes = filtrer(episodes(maintenant), url);
  }
  else if (vue === "v_accueil_semaine") lignes = [];
  return { ok: true, status: 200, json: async () => lignes };
}
