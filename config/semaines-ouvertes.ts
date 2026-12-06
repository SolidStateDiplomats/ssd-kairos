/**
 * Semaines entièrement débloquées, sans attendre la parution quotidienne.
 *
 * Test du 6 décembre 2026 : la semaine Égypte (saison S1, semaine 1,
 * question « Le fleuve qui fit un État »).
 *
 * On indexe la grande question par saison_code + numéro de semaine,
 * ou par question_id. Le code de saison en base est « egypte ».
 */
export type SemaineOuverte = {
  saison: string;
  semaine: number;
  intitule: string;
  questionId?: string;
};

export const SEMAINES_OUVERTES: readonly SemaineOuverte[] = [
  {
    saison: "egypte",
    semaine: 1,
    intitule: "Le fleuve qui fit un État",
    questionId: "8f763b99-95f9-437f-ba38-77b1c6868b25",
  },
];
