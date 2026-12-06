/**
 * FICTIF — aperçu uniquement lorsque la vue est absente et que
 * NEXT_PUBLIC_KAIROS_MOCK vaut « 1 ». Une vue qui répond 0 ligne ne passe
 * jamais par ici : la couche reste masquée.
 * Aucun identifiant d'épisode n'est écrit en dur : l'identifiant vient de l'appel.
 */

export type JalonFictif = {
  jalonType: "element_question" | "repere_long";
  libelle: string;
  annee: number;
  cibleEpisodeId: string | null;
  ordre: number;
  fictif: true;
};

export type NoeudFictif = {
  noeudId: string;
  libelle: string;
  role: "cause" | "consequence" | null;
  descriptionCourte: string;
  ordre: number;
  fictif: true;
};

export type CivilisationFictive = {
  civilisationId: string;
  nom: string;
  descriptionCourte: string;
  fictif: true;
};

/** FICTIF. Frise d'exemple, rattachée à l'élément demandé. */
export function friseFictive(episodeId: string): JalonFictif[] {
  return [
    {
      jalonType: "repere_long",
      libelle: "Repère d'exemple",
      annee: -5000,
      cibleEpisodeId: null,
      ordre: 0,
      fictif: true,
    },
    {
      jalonType: "element_question",
      libelle: "Jour d'exemple",
      annee: -1000,
      cibleEpisodeId: episodeId,
      ordre: 1,
      fictif: true,
    },
  ];
}

/** FICTIF. Un nœud sans rôle, pour la liste « Lié à ». */
export function noeudsFictifs(episodeId: string): NoeudFictif[] {
  return [
    {
      noeudId: `exemple-lie-${episodeId}`,
      libelle: "Lien d'exemple",
      role: null,
      descriptionCourte: "Texte d'exemple, sans accent volontaire.",
      ordre: 1,
      fictif: true,
    },
  ];
}

/** FICTIF. Civilisation d'exemple, sans zone réelle. */
export function civilisationsFictives(): CivilisationFictive[] {
  return [
    {
      civilisationId: "exemple-civilisation",
      nom: "Civilisation d'exemple",
      descriptionCourte: "Description d'exemple.",
      fictif: true,
    },
  ];
}
