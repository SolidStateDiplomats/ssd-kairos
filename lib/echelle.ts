/**
 * Échelle non linéaire du curseur.
 * La longue durée qui va jusqu'en 50 ne doit pas écraser les siècles suivants,
 * où les dates publiées seront nombreuses.
 */
const MODELE = [
  { fin: 50, part: 0.16 },
  { fin: 476, part: 0.18 },
  { fin: 1492, part: 0.24 },
  { fin: 1789, part: 0.18 },
  { fin: Number.POSITIVE_INFINITY, part: 0.24 },
] as const;

export type SegmentVisuel = {
  debut: number;
  fin: number;
  part: number;
};

export type PlagePeriode = {
  id: "antiquite" | "moyen-age" | "moderne" | "contemporaine";
  libelle: string;
  debut: number;
  fin: number;
  gauche: number;
  largeur: number;
};

const PERIODES: { id: PlagePeriode["id"]; libelle: string; fin: number }[] = [
  { id: "antiquite", libelle: "Antiquité", fin: 476 },
  { id: "moyen-age", libelle: "Moyen Âge", fin: 1492 },
  { id: "moderne", libelle: "Époque moderne", fin: 1789 },
  { id: "contemporaine", libelle: "Époque contemporaine", fin: Number.POSITIVE_INFINITY },
];

export function segmentsVisuels(minAnnee: number, maxAnnee: number): SegmentVisuel[] {
  if (!Number.isFinite(minAnnee) || !Number.isFinite(maxAnnee) || maxAnnee <= minAnnee) {
    const debut = Number.isFinite(minAnnee) ? minAnnee : 0;
    return [{ debut, fin: debut + 1, part: 1 }];
  }

  const bruts: SegmentVisuel[] = [];
  let curseur = minAnnee;
  for (const modele of MODELE) {
    if (curseur >= maxAnnee) break;
    const fin = Math.min(modele.fin, maxAnnee);
    if (fin > curseur) {
      bruts.push({ debut: curseur, fin, part: modele.part });
      curseur = fin;
    }
  }
  if (curseur < maxAnnee) {
    bruts.push({ debut: curseur, fin: maxAnnee, part: 0.24 });
  }
  const somme = bruts.reduce((total, segment) => total + segment.part, 0) || 1;
  return bruts.map((segment) => ({ ...segment, part: segment.part / somme }));
}

/** Position visuelle entre 0 et 1. */
export function positionAnnee(annee: number, segments: readonly SegmentVisuel[]): number {
  if (segments.length === 0) return 0;
  if (annee <= segments[0].debut) return 0;
  const dernier = segments[segments.length - 1];
  if (annee >= dernier.fin) return 1;
  let accumule = 0;
  for (const segment of segments) {
    if (annee <= segment.fin) {
      const duree = segment.fin - segment.debut;
      const fraction = duree === 0 ? 0 : (annee - segment.debut) / duree;
      return accumule + fraction * segment.part;
    }
    accumule += segment.part;
  }
  return 1;
}

export function anneeLaPlusProche(
  position: number,
  annees: readonly number[],
  segments: readonly SegmentVisuel[],
): number {
  if (annees.length === 0) return 0;
  let meilleure = annees[0];
  let distance = Infinity;
  for (const annee of annees) {
    const ecart = Math.abs(positionAnnee(annee, segments) - position);
    if (ecart < distance || (ecart === distance && annee < meilleure)) {
      distance = ecart;
      meilleure = annee;
    }
  }
  return meilleure;
}

export function plagesPeriodes(minAnnee: number, maxAnnee: number): PlagePeriode[] {
  const segments = segmentsVisuels(minAnnee, maxAnnee);
  const plages: PlagePeriode[] = [];
  let debut = minAnnee;
  for (const periode of PERIODES) {
    const fin = Math.min(periode.fin, maxAnnee);
    if (fin <= debut) continue;
    const gauche = positionAnnee(debut, segments);
    const droite = positionAnnee(fin, segments);
    plages.push({
      id: periode.id,
      libelle: periode.libelle,
      debut,
      fin,
      gauche,
      largeur: Math.max(droite - gauche, 0),
    });
    debut = fin;
    if (debut >= maxAnnee) break;
  }
  return plages;
}
