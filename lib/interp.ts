import type { ReactNode } from "react";

const OUVERTURE = "{interp}";
const FERMETURE = "{/interp}";

export type SegmentInterp = { type: "texte" | "interp"; texte: string };

/** Découpe le balisage. Une balise orpheline ou imbriquée est retirée, jamais affichée. */
export function segmenterInterp(entree: string): SegmentInterp[] {
  const segments: SegmentInterp[] = [];
  let texte = "";
  let index = 0;
  const verser = () => {
    if (!texte) return;
    segments.push({ type: "texte", texte });
    texte = "";
  };
  while (index < entree.length) {
    if (entree.startsWith(OUVERTURE, index)) {
      const fin = entree.indexOf(FERMETURE, index + OUVERTURE.length);
      if (fin === -1) {
        index += OUVERTURE.length;
        continue;
      }
      const interieur = entree.slice(index + OUVERTURE.length, fin);
      if (interieur.includes(OUVERTURE)) {
        texte += interieur.replaceAll(OUVERTURE, "").replaceAll(FERMETURE, "");
        index = fin + FERMETURE.length;
        continue;
      }
      verser();
      if (interieur) segments.push({ type: "interp", texte: interieur });
      index = fin + FERMETURE.length;
      continue;
    }
    if (entree.startsWith(FERMETURE, index)) {
      index += FERMETURE.length;
      continue;
    }
    texte += entree[index];
    index += 1;
  }
  verser();
  return segments;
}

/** Texte brut pour un attribut, un titre de page ou une meta description. */
export function sansInterp(entree: string | null | undefined): string {
  if (!entree) return "";
  return segmenterInterp(entree)
    .map((segment) => segment.texte)
    .join("");
}

function echapper(valeur: string): string {
  return valeur.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** HTML échappé : les balises d'interprétation sont retirées, le texte reste normal. */
export function htmlInterp(entree: string | null | undefined): string {
  return echapper(sansInterp(entree));
}

/** Affiche le texte sans balises, dans le style courant. */
export function TexteInterp({ texte }: { texte: string | null | undefined }): ReactNode {
  const propre = sansInterp(texte);
  return propre || null;
}
