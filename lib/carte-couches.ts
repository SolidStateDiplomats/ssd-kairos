export type VilleCarte = {
  id: string;
  titre: string;
  nomEpoque: string;
  latitude: number;
  longitude: number;
  dateLibelle: string | null;
  descriptionCourte: string | null;
};

export type ElementAnnee = {
  id: string;
  elementType: "entite" | "evenement";
  titre: string;
  entiteType: string | null;
  latitude: number;
  longitude: number;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  descriptionCourte: string | null;
  tags: string[];
};

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function coordonnees(ligne: Record<string, unknown>): { latitude: number; longitude: number } | null {
  const latitude = nombre(ligne.latitude);
  const longitude = nombre(ligne.longitude);
  if (latitude == null || longitude == null) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export function villesDepuis(valeur: unknown): VilleCarte[] {
  if (!Array.isArray(valeur)) return [];
  return valeur.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Record<string, unknown>;
    const id = texte(ligne.id);
    const titre = texte(ligne.titre);
    const point = coordonnees(ligne);
    if (!id || !titre || !point) return [];
    return [
      {
        id,
        titre,
        nomEpoque: texte(ligne.nom_epoque) ?? titre,
        latitude: point.latitude,
        longitude: point.longitude,
        dateLibelle: texte(ligne.date_libelle),
        descriptionCourte: texte(ligne.description_courte),
      },
    ];
  });
}

export function elementsDepuis(valeur: unknown): ElementAnnee[] {
  if (!Array.isArray(valeur)) return [];
  return valeur.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Record<string, unknown>;
    const id = texte(ligne.id);
    const titre = texte(ligne.titre);
    const point = coordonnees(ligne);
    const elementType = ligne.element_type === "evenement" ? "evenement" : ligne.element_type === "entite" ? "entite" : null;
    if (!id || !titre || !point || !elementType) return [];
    return [
      {
        id,
        elementType,
        titre,
        entiteType: texte(ligne.entite_type),
        latitude: point.latitude,
        longitude: point.longitude,
        dateLibelle: texte(ligne.date_libelle),
        debutAnnee: nombre(ligne.debut_annee),
        finAnnee: nombre(ligne.fin_annee),
        descriptionCourte: texte(ligne.description_courte),
        tags: tagsDepuis(ligne.tags),
      },
    ];
  });
}

const TAGS_CONNUS = new Set(["politique", "militaire", "economie", "sciences", "culture", "societe", "nature"]);

export function tagsDepuis(valeur: unknown): string[] {
  const brut = Array.isArray(valeur) ? valeur : typeof valeur === "string" ? valeur.replace(/[{}]/g, "").split(",") : [];
  return [...new Set(brut.flatMap((item) => (typeof item === "string" && TAGS_CONNUS.has(item.trim()) ? [item.trim()] : [])))];
}

/** Snapshot dans la période, le plus proche du milieu ; sinon le plus proche du milieu. */
export function anneeSnapshotSujet(debut: number, fin: number, dates: readonly number[]): number | null {
  if (dates.length === 0) return null;
  const bas = Math.min(debut, fin);
  const haut = Math.max(debut, fin);
  const milieu = (bas + haut) / 2;
  const dans = dates.filter((annee) => annee >= bas && annee <= haut);
  const pool = dans.length > 0 ? dans : dates;
  return pool.reduce((meilleure, annee) => (Math.abs(annee - milieu) < Math.abs(meilleure - milieu) ? annee : meilleure));
}

export function anneeReferenceSujet(debut: number | null, fin: number | null, dates: readonly number[]): number | null {
  if (debut == null && fin == null) return null;
  const bas = debut ?? fin!;
  const haut = fin ?? debut!;
  return anneeSnapshotSujet(bas, haut, dates) ?? Math.round((bas + haut) / 2);
}

export function nomVilleAffiche(ville: Pick<VilleCarte, "nomEpoque" | "titre">): string {
  return ville.nomEpoque || ville.titre;
}

export function complementVille(ville: Pick<VilleCarte, "nomEpoque" | "titre">): string | null {
  if (!ville.nomEpoque || !ville.titre) return null;
  return ville.nomEpoque === ville.titre ? null : ville.titre;
}

/** Écarte une ville déjà dessinée comme entité du sujet, par identifiant ou par proximité. */
export function villesSansDoublon(
  villes: readonly VilleCarte[],
  presents: readonly { href: string | null; latitude?: number | null; longitude?: number | null }[],
): VilleCarte[] {
  return villes.filter((ville) => {
    if (presents.some((present) => present.href === `/entites/${ville.id}`)) return false;
    return !presents.some((present) => {
      if (present.latitude == null || present.longitude == null) return false;
      return Math.hypot(present.latitude - ville.latitude, present.longitude - ville.longitude) < 0.08;
    });
  });
}
