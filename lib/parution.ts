import { SEMAINES_OUVERTES } from "../config/semaines-ouvertes.ts";

const FUSEAU = "Europe/Paris";

export type CleSemaine = {
  saison?: string | null;
  semaine?: number | string | null;
  intitule?: string | null;
  questionId?: string | null;
};

export type JourSource = {
  id: string;
  rang: number;
  titre: string;
  resume: string;
  datePublication: string;
};

export type JourOuvert = {
  etat: "ouvert";
  id: string;
  rang: number;
  titre: string;
  resume: string;
  datePublication: string;
};

export type JourVerrouille = {
  etat: "verrouille";
  rang: number;
  datePublication: string;
};

export type JourAffiche = JourOuvert | JourVerrouille;

/** Jour calendaire à Paris, au format AAAA-MM-JJ. */
export function calendrierParis(instant: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/**
 * Ramène une date de publication à un jour calendaire.
 * Une date seule (AAAA-MM-JJ) n'est pas interprétée comme un instant UTC.
 * Un horodatage est converti en jour de Paris.
 */
export function calendrierPublication(valeur: string): string {
  const texte = valeur.trim();
  const jour = /^(\d{4}-\d{2}-\d{2})/.exec(texte);
  if (!jour) return texte;
  if (/^\d{4}-\d{2}-\d{2}$/.test(texte)) return jour[1];
  const instant = new Date(texte);
  if (Number.isNaN(instant.getTime())) return jour[1];
  return calendrierParis(instant);
}

/** Un jour est paru lorsque sa date est antérieure ou égale à aujourd'hui, heure de Paris. */
export function estParu(datePublication: string, maintenant: Date): boolean {
  const publication = calendrierPublication(datePublication);
  const aujourdhui = calendrierParis(maintenant);
  return publication <= aujourdhui;
}

function normaliserTexte(valeur: string | null | undefined): string {
  return (valeur ?? "")
    .trim()
    .replaceAll("’", "'")
    .replaceAll("`", "'")
    .toLowerCase();
}

export function semaineEstOuverte(cle: CleSemaine): boolean {
  const saison = (cle.saison ?? "").trim().toUpperCase();
  const semaine =
    cle.semaine == null || cle.semaine === "" || Number.isNaN(Number(cle.semaine))
      ? null
      : Number(cle.semaine);
  const intitule = normaliserTexte(cle.intitule);
  const questionId = (cle.questionId ?? "").trim();

  return SEMAINES_OUVERTES.some((ouverte) => {
    const memePeriode = saison === ouverte.saison.toUpperCase() && semaine === ouverte.semaine;
    const memeIntitule = intitule !== "" && intitule === normaliserTexte(ouverte.intitule);
    const memeId =
      questionId !== "" && ouverte.questionId != null && questionId === ouverte.questionId;
    return memePeriode || memeIntitule || memeId;
  });
}

/**
 * Projette les jours pour l'affichage.
 * Un jour verrouillé ne conserve ni identifiant, ni titre, ni résumé :
 * ces champs ne doivent pas descendre vers le HTML.
 */
export function projeterJours(
  jours: readonly JourSource[],
  cle: CleSemaine,
  maintenant: Date,
): JourAffiche[] {
  const ouverte = semaineEstOuverte(cle);
  return [...jours]
    .sort((a, b) => a.rang - b.rang)
    .map((jour) => {
      const visible = ouverte || estParu(jour.datePublication, maintenant);
      if (!visible) {
        return {
          etat: "verrouille",
          rang: jour.rang,
          datePublication: jour.datePublication,
        };
      }
      return {
        etat: "ouvert",
        id: jour.id,
        rang: jour.rang,
        titre: jour.titre,
        resume: jour.resume,
        datePublication: jour.datePublication,
      };
    });
}
