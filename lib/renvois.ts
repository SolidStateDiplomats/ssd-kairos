import type { ReferenceEpisode } from "./donnees.ts";

const MOTIF = /\[([A-Z]{1,3}\d{1,3})\]/g;

/**
 * Relie un code du texte à une source lorsqu'il n'apparaît que dans les
 * passages d'une seule source. Il n'existe pas de colonne dédiée (code, cle).
 * Sinon le renvoi pointe vers la section des sources.
 */
export function liensRenvois(texte: string, references: readonly ReferenceEpisode[]): Map<string, string> {
  const sourcesParCode = new Map<string, Set<string>>();
  for (const reference of references) {
    const blob = `${reference.passage ?? ""}\n${reference.faitEnonce ?? ""}`;
    const ancre = reference.sourceId ? `source-${reference.sourceId}` : "sources";
    for (const correspondance of blob.matchAll(MOTIF)) {
      const code = correspondance[1];
      const ensemble = sourcesParCode.get(code) ?? new Set<string>();
      ensemble.add(ancre);
      sourcesParCode.set(code, ensemble);
    }
  }
  const liens = new Map<string, string>();
  for (const correspondance of texte.matchAll(MOTIF)) {
    const code = correspondance[1];
    if (liens.has(code)) continue;
    const cibles = sourcesParCode.get(code);
    liens.set(code, cibles?.size === 1 ? `#${[...cibles][0]}` : "#sources");
  }
  return liens;
}
