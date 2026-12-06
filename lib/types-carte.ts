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
  className?: string;
};
