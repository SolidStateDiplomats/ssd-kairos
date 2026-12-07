import type { ReactNode } from "react";

/** Le « e » ou « er » d'un siècle (« XIIIe », « Ier ») devient un exposant. « De » reste intact. */
function avecExposant(texte: string): ReactNode[] {
  const motif = /\b([IVXLCDM]+)(er|e)(?=\s+(?:siècle|au)\b)/g;
  const noeuds: ReactNode[] = [];
  let curseur = 0;
  for (const correspondance of texte.matchAll(motif)) {
    const debut = correspondance.index ?? 0;
    if (debut > curseur) noeuds.push(<span key={`t-${curseur}`}>{texte.slice(curseur, debut)}</span>);
    noeuds.push(
      <span key={debut}>
        {correspondance[1]}
        <sup>{correspondance[2]}</sup>
      </span>,
    );
    curseur = debut + correspondance[0].length;
  }
  if (curseur < texte.length) noeuds.push(<span key={`t-${curseur}`}>{texte.slice(curseur)}</span>);
  return noeuds;
}

export function LigneSituation({ texte, variante }: { texte: string; variante: "page" | "carte" }) {
  const classe =
    variante === "page"
      ? "mt-3 max-w-[70ch] text-lg leading-snug text-mute"
      : "mt-2 block text-base leading-snug text-mute";
  if (variante === "page") {
    return (
      <p className={classe} data-epoque>
        {avecExposant(texte)}
      </p>
    );
  }
  return (
    <span className={classe} data-epoque>
      {avecExposant(texte)}
    </span>
  );
}
