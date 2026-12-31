import { sansInterp } from "./interp.ts";
import { etapePrecedente } from "./recit-theme.ts";

export const VITESSES_RECIT = [0.5, 1, 2] as const;
export type VitesseRecit = (typeof VITESSES_RECIT)[number];

export type MacroRecit = { titre: string; texte: string | null };

export type EmpriseScene = {
  sud: number;
  ouest: number;
  nord: number;
  est: number;
} | null;

/** État partagé de la scène : les plans suivants s'y branchent. */
export type EtatScene = {
  etape: number;
  lecture: boolean;
  vitesse: VitesseRecit;
  annee: number | null;
  emprise: EmpriseScene;
  debutEtapeMs: number;
};

export function macrosDepuis(valeur: unknown): MacroRecit[] {
  const brut = Array.isArray(valeur) ? valeur : [];
  return brut.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as { titre?: unknown; texte?: unknown };
    const titre = typeof ligne.titre === "string" ? sansInterp(ligne.titre).trim() : "";
    if (!titre) return [];
    const texte = typeof ligne.texte === "string" && ligne.texte.trim() ? sansInterp(ligne.texte).trim() : null;
    return [{ titre, texte }];
  });
}

export function delaiSelonVitesse(delaiMs: number, vitesse: VitesseRecit): number {
  return Math.max(200, Math.round(delaiMs / vitesse));
}

export function dureeSelonVitesse(dureeS: number, vitesse: VitesseRecit, reduit: boolean): number {
  if (reduit || dureeS <= 0) return 0;
  return dureeS / vitesse;
}

/** Après 2 s, le retour arrière reprend le début de l'étape ; sinon il revient à l'étape précédente. */
export function cibleRetourArriere(etape: number, total: number, ecouleMs: number): { etape: number; reprendre: boolean } {
  if (ecouleMs > 2000) return { etape, reprendre: true };
  const precedente = etapePrecedente(etape, total);
  return { etape: precedente, reprendre: precedente === etape };
}

export function vitesseSuivante(actuelle: VitesseRecit): VitesseRecit {
  const index = VITESSES_RECIT.indexOf(actuelle);
  return VITESSES_RECIT[(index + 1) % VITESSES_RECIT.length]!;
}
