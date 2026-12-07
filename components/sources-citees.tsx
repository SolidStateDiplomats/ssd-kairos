import { libelleLienCourt } from "@/lib/licences";
import type { Citation } from "@/lib/modele-simple";

export function SourcesCitees({ citations }: { citations: readonly Citation[] }) {
  if (citations.length === 0) return null;
  return (
    <section className="ancre-jour mx-auto mt-10 max-w-[70ch]" id="sources" aria-labelledby="sources-titre">
      <h2 id="sources-titre" className="font-serif text-2xl">
        Sources
      </h2>
      <ul className="mt-4 space-y-3">
        {citations.map((citation) => {
          const lien = citation.sourceUrl ? libelleLienCourt(citation.sourceUrl) : null;
          const libelle = citation.sourceLibelle || lien?.libelle || null;
          return (
            <li key={citation.cle} className="min-w-0 break-words text-sm leading-relaxed">
              <span className="font-serif text-base">{citation.nom}</span>
              {libelle ? (
                <span className="text-mute">
                  {" — "}
                  {lien ? (
                    <a className="text-mer underline-offset-2 hover:underline" href={lien.href} target="_blank" rel="noreferrer">
                      {libelle}
                    </a>
                  ) : (
                    libelle
                  )}
                </span>
              ) : null}
              {citation.fiabilite ? <span className="mt-0.5 block text-mute">Fiabilité : {citation.fiabilite}</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
