export type JourSource = {
  id: string;
  rang: number;
  titre: string;
  resume: string;
  datePublication: string;
  /** Conservé tel que la vue le donne. Il ne filtre plus l'affichage. */
  publieLe?: string | null;
};

export type JourOuvert = {
  etat: "ouvert";
  id: string;
  rang: number;
  titre: string;
  resume: string;
  datePublication: string;
};

export type JourAffiche = JourOuvert;

/**
 * Projette les jours pour l'affichage.
 * Une ligne présente dans la vue sort ouverte, quelle que soit sa date.
 */
export function projeterJours(jours: readonly JourSource[]): JourAffiche[] {
  return [...jours]
    .sort((a, b) => a.rang - b.rang)
    .map((jour) => ({
      etat: "ouvert",
      id: jour.id,
      rang: jour.rang,
      titre: jour.titre,
      resume: jour.resume,
      datePublication: jour.datePublication,
    }));
}
