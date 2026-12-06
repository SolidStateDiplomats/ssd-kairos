const MARQUES = /[\u0300-\u036f]/g;

function cleRelation(relation: string): string {
  return relation.normalize("NFD").replace(MARQUES, "").toLowerCase().replaceAll("_", " ").replace(/\s+/g, " ").trim();
}

/** Verbe court posé sur la flèche du schéma. `null` : flèche seule, sans mot technique. */
export function verbeLiaison(relation: string | null | undefined): string | null {
  if (!relation) return null;
  const cle = cleRelation(relation);
  if (!cle) return null;
  if (cle.includes("inverse") || cle.endsWith(" par") || cle.startsWith("est ")) return "à cause de";
  if (cle === "conditionne" || cle === "permet") return "permet";
  if (cle === "provoque" || cle === "entraine" || cle === "cause") return "entraîne";
  return null;
}

/** Liaison en français courant. `null` : type inconnu, le rendu n'affiche qu'une flèche. */
export function libelleRelation(relation: string | null | undefined): string | null {
  if (!relation) return null;
  const cle = cleRelation(relation);
  if (!cle) return null;
  if (cle.includes("inverse") || cle.endsWith(" par") || cle.startsWith("est ")) return "à cause de";
  if (cle === "conditionne" || cle === "permet") return "ce qui permet que";
  if (cle === "provoque" || cle === "entraine" || cle === "cause") return "ce qui entraîne";
  return null;
}
