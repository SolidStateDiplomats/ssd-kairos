/**
 * Saison affichée par défaut sur la carte du monde.
 * L'emprise est [[lat, lng] sud-ouest, [lat, lng] nord-est].
 * L'utilisateur peut ensuite naviguer sur l'ensemble du monde.
 */
export const SAISON_EN_COURS = {
  code: "S1",
  nom: "Égypte",
  emprise: [
    [15, 20],
    [37, 40],
  ] as const,
  anneeParDefaut: -2560,
} as const;

/** [ouest, sud, est, nord], ordre du paramètre d'URL `bbox`. */
export function empriseSaison(): [number, number, number, number] {
  const [[sud, ouest], [nord, est]] = SAISON_EN_COURS.emprise;
  return [ouest, sud, est, nord];
}
