export type PeriodeWhen = { debut: number; fin: number };

export type RepereSujet = {
  etape: number;
  titre: string;
  debut: number;
  fin: number;
};

export function periodeThemeWhen(
  debutTheme: number | null,
  finTheme: number | null,
  sujets: readonly PeriodeWhen[],
): PeriodeWhen | null {
  const debuts = [debutTheme, ...sujets.map((sujet) => sujet.debut)].filter((annee): annee is number => annee != null);
  const fins = [finTheme, ...sujets.map((sujet) => sujet.fin)].filter((annee): annee is number => annee != null);
  if (debuts.length === 0 || fins.length === 0) return null;
  return { debut: Math.min(...debuts), fin: Math.max(...fins) };
}

export function positionWhen(annee: number, periode: PeriodeWhen): number {
  const span = Math.max(1, periode.fin - periode.debut);
  return Math.min(1, Math.max(0, (annee - periode.debut) / span));
}

export function anneeDepuisPosition(position: number, periode: PeriodeWhen): number {
  const p = Math.min(1, Math.max(0, position));
  return Math.round(periode.debut + p * (periode.fin - periode.debut));
}

export function densiteEvenements(annees: readonly number[], periode: PeriodeWhen, cases = 48): number[] {
  const bins = new Array<number>(cases).fill(0);
  const span = Math.max(1, periode.fin - periode.debut);
  for (const annee of annees) {
    if (!Number.isFinite(annee) || annee < periode.debut || annee > periode.fin) continue;
    const index = Math.min(cases - 1, Math.max(0, Math.floor(((annee - periode.debut) / span) * cases)));
    bins[index] += 1;
  }
  return bins;
}

export function etapePourAnnee(annee: number, reperes: readonly RepereSujet[]): number {
  if (reperes.length === 0) return 1;
  const dedans = reperes.filter((repere) => annee >= Math.min(repere.debut, repere.fin) && annee <= Math.max(repere.debut, repere.fin));
  if (dedans.length > 0) return dedans[0]!.etape;
  return reperes.reduce((meilleur, repere) => {
    const centre = (repere.debut + repere.fin) / 2;
    const centreMeilleur = (meilleur.debut + meilleur.fin) / 2;
    return Math.abs(centre - annee) < Math.abs(centreMeilleur - annee) ? repere : meilleur;
  }).etape;
}

export function anneeLectureEtape(debut: number, fin: number, progression: number): number {
  const p = Math.min(1, Math.max(0, progression));
  return Math.round(debut + (fin - debut) * p);
}

/** Empile les pastilles trop proches pour que chaque numéro reste lisible. */
export function rangsReperes(positions: readonly number[], largeur: number, diametre = 22): number[] {
  const rangs = positions.map(() => 0);
  if (largeur <= 0) return rangs;
  const occupes: Array<{ x: number; rang: number }> = [];
  const ordre = positions
    .map((position, index) => ({ x: position * largeur, index }))
    .sort((a, b) => a.x - b.x || a.index - b.index);
  for (const item of ordre) {
    let rang = 0;
    while (occupes.some((occupe) => occupe.rang === rang && Math.abs(occupe.x - item.x) < diametre)) rang += 1;
    rangs[item.index] = rang;
    occupes.push({ x: item.x, rang });
  }
  return rangs;
}
