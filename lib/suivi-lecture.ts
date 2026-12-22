export const CLE_LUS = "kairos-sujets-lus";
export const CLE_DERNIER = "kairos-dernier-sujet";

export type DernierSujet = {
  id: string;
  titre: string;
  themeId: string;
  themeTitre: string;
  horodatage: number;
};

export type StockageLecture = {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
};

export function lireSujetsLus(stockage: StockageLecture): string[] {
  try {
    const brut = JSON.parse(stockage.getItem(CLE_LUS) ?? "[]") as unknown;
    if (!Array.isArray(brut)) return [];
    return brut.filter((id): id is string => typeof id === "string" && id.length > 0);
  } catch {
    return [];
  }
}

export function sujetEstLu(stockage: StockageLecture, id: string): boolean {
  return lireSujetsLus(stockage).includes(id);
}

export function definirSujetLu(stockage: StockageLecture, id: string, lu: boolean): string[] {
  const lus = new Set(lireSujetsLus(stockage));
  if (lu) lus.add(id);
  else lus.delete(id);
  const liste = [...lus];
  stockage.setItem(CLE_LUS, JSON.stringify(liste));
  return liste;
}

export function lireDernierSujet(stockage: StockageLecture): DernierSujet | null {
  try {
    const brut = JSON.parse(stockage.getItem(CLE_DERNIER) ?? "null") as Partial<DernierSujet> | null;
    if (!brut || typeof brut.id !== "string" || typeof brut.titre !== "string") return null;
    return {
      id: brut.id,
      titre: brut.titre,
      themeId: typeof brut.themeId === "string" ? brut.themeId : "",
      themeTitre: typeof brut.themeTitre === "string" ? brut.themeTitre : "",
      horodatage: typeof brut.horodatage === "number" ? brut.horodatage : 0,
    };
  } catch {
    return null;
  }
}

export function enregistrerDernierSujet(stockage: StockageLecture, sujet: Omit<DernierSujet, "horodatage">, horodatage = Date.now()): void {
  stockage.setItem(CLE_DERNIER, JSON.stringify({ ...sujet, horodatage }));
}

export function progressionTheme(sujetIds: readonly string[], lus: readonly string[]): { lus: number; total: number } {
  const connus = new Set(lus);
  return { lus: sujetIds.filter((id) => connus.has(id)).length, total: sujetIds.length };
}
