import type { DateCarte } from "./donnees.ts";
import type { AttributionReferentiel, CoucheLieux } from "./lieux.ts";
import type { LieuMisEnAvant } from "./mises-en-avant.ts";

/** [ouest, sud, est, nord], même ordre que `?bbox=`. */
export type BboxCarte = [number, number, number, number];

export type PropsCarte = {
  annee?: number;
  bbox?: BboxCarte;
  centre?: { lat: number; lng: number };
  zoom?: number;
  misesEnAvant?: readonly LieuMisEnAvant[];
  /** Noms d'entités à souligner, en plus de la règle Égypte. */
  entitesEnAvant?: readonly string[];
  /** Conserve ce paramètre dans l'URL partageable. */
  miseEnAvantUrl?: string | null;
  /** Écrit l'année et le cadrage dans l'URL sans recharger la page. */
  synchroniserUrl?: boolean;
  /** Dates déjà lues : le curseur n'attend pas la couche. */
  datesInitiales?: readonly DateCarte[];
  /** Le curseur des dates. Fermé sur la carte d'un jour. */
  curseur?: boolean;
  /**
   * Vrai pour la saison du Nil : le cadrage actuel est conservé.
   * Faux : la vue suit l'emprise publiée, pas la vallée.
   */
  cadrageNil?: boolean;
  /** Emprise des lieux de l'épisode. Présente : la vue s'y tient, pas sur le Nil. */
  empriseLieux?: BboxCarte | null;
  lieuxEpisode?: CoucheLieux | null;
  referentiels?: readonly AttributionReferentiel[];
  className?: string;
};
