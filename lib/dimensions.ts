export const DIMENSIONS = [
  { code: "militaire", libelle: "Militaire" },
  { code: "politique", libelle: "Politique" },
  { code: "culturelle", libelle: "Culturel" },
  { code: "scientifique", libelle: "Scientifique" },
  { code: "economique", libelle: "Économique" },
  { code: "religieuse", libelle: "Religieux" },
  { code: "naturelle", libelle: "Naturel" },
] as const;

const CODES = new Set<string>(DIMENSIONS.map((dimension) => dimension.code));
const LIBELLES = new Map<string, string>(DIMENSIONS.map((dimension) => [dimension.code, dimension.libelle]));

export function libelleDimension(code: string): string {
  return LIBELLES.get(code) ?? code;
}

export function lireDimensions(valeur: unknown): string[] {
  if (Array.isArray(valeur)) {
    return [...new Set(valeur.flatMap((entree) => (typeof entree === "string" && entree.trim() ? [entree.trim()] : [])))];
  }
  if (typeof valeur === "string") {
    const propre = valeur.trim().replace(/^\{|\}$/g, "");
    if (!propre) return [];
    return [...new Set(propre.split(",").map((code) => code.trim().replace(/^"|"$/g, "")).filter(Boolean))];
  }
  return [];
}

export function lireDimensionPrincipale(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

export function dimensionsDemandees(valeur: string | string[] | undefined): string[] {
  const bruts = Array.isArray(valeur) ? valeur : valeur ? [valeur] : [];
  const codes = bruts.flatMap((entree) => entree.split(",").map((code) => code.trim()));
  return [...new Set(codes.filter((code) => CODES.has(code)))];
}

export function correspondDimension(
  dimensions: readonly string[],
  principale: string | null,
  demandees: readonly string[],
): boolean {
  if (demandees.length === 0) return true;
  const presentes = new Set(dimensions);
  if (principale) presentes.add(principale);
  return demandees.some((code) => presentes.has(code));
}
