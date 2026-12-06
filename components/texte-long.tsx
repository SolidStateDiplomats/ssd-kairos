import type { ReactNode } from "react";

function lienSur(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}

function ligneEnLigne(texte: string, cle: string, liens?: ReadonlyMap<string, string>): ReactNode[] {
  const noeuds: ReactNode[] = [];
  const motif = /(\[[A-Z]{1,3}\d{1,3}\]|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let curseur = 0;
  let index = 0;
  for (const correspondance of texte.matchAll(motif)) {
    const debut = correspondance.index ?? 0;
    if (debut > curseur) noeuds.push(texte.slice(curseur, debut));
    const morceau = correspondance[0];
    const code = /^\[([A-Z]{1,3}\d{1,3})\]$/.exec(morceau);
    if (code) {
      noeuds.push(
        <a key={`${cle}-c${index}`} href={liens?.get(code[1]) ?? "#sources"} className="renvoi">
          {morceau}
        </a>,
      );
    } else if (morceau.startsWith("**")) {
      noeuds.push(<strong key={`${cle}-${index}`}>{morceau.slice(2, -2)}</strong>);
    } else if (morceau.startsWith("*")) {
      noeuds.push(<em key={`${cle}-${index}`}>{morceau.slice(1, -1)}</em>);
    } else {
      const lien = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(morceau);
      if (lien && lienSur(lien[2])) {
        noeuds.push(
          <a key={`${cle}-${index}`} href={lien[2]} target="_blank" rel="noreferrer">
            {lien[1]}
          </a>,
        );
      } else {
        noeuds.push(morceau);
      }
    }
    curseur = debut + morceau.length;
    index += 1;
  }
  if (curseur < texte.length) noeuds.push(texte.slice(curseur));
  return noeuds;
}

/** Sous-ensemble de Markdown, sans HTML brut. Les codes [J01] deviennent des renvois. */
export function TexteLong({ texte, liens }: { texte: string; liens?: ReadonlyMap<string, string> }) {
  const blocs = texte.replaceAll("\r\n", "\n").trim().split(/\n{2,}/);
  return (
    <div className="texte-long">
      {blocs.map((bloc, index) => {
        const lignes = bloc.split("\n");
        const titre = /^(#{1,3})\s+(.+)$/.exec(lignes[0] ?? "");
        if (titre && lignes.length === 1) {
          const niveau = titre[1].length;
          const contenu = ligneEnLigne(titre[2], `t${index}`, liens);
          if (niveau === 1) return <h2 key={index}>{contenu}</h2>;
          if (niveau === 2) return <h3 key={index}>{contenu}</h3>;
          return <h4 key={index}>{contenu}</h4>;
        }
        if (lignes.every((ligne) => ligne.startsWith("> "))) {
          return (
            <blockquote key={index}>
              {lignes.map((ligne, ligneIndex) => (
                <p key={ligneIndex}>{ligneEnLigne(ligne.slice(2), `q${index}-${ligneIndex}`, liens)}</p>
              ))}
            </blockquote>
          );
        }
        if (lignes.every((ligne) => /^[-*]\s+/.test(ligne))) {
          return (
            <ul key={index}>
              {lignes.map((ligne, ligneIndex) => (
                <li key={ligneIndex}>{ligneEnLigne(ligne.replace(/^[-*]\s+/, ""), `l${index}-${ligneIndex}`, liens)}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{ligneEnLigne(lignes.join(" "), `p${index}`, liens)}</p>;
      })}
    </div>
  );
}
