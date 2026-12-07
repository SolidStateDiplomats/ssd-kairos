function propre(valeur: string | null | undefined): string | null {
  const texte = valeur?.trim() ?? "";
  return texte || null;
}

/**
 * Époque et région telles que `v_questions` les publie.
 * Une valeur absente ou vide ne s'affiche pas, pas même un tiret.
 * Les années ne servent pas de repli.
 */
export function ligneEpoqueRegion(question: {
  epoqueLibelle?: string | null;
  regionLibelle?: string | null;
}): string | null {
  const epoque = propre(question.epoqueLibelle);
  const region = propre(question.regionLibelle);
  if (epoque && region) return `${epoque} · ${region}`;
  return epoque ?? region;
}
