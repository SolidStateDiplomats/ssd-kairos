import Link from "next/link";
import { paragraphe, type LienSujet, type LienTheme, type SourceFiche } from "@/lib/fiches";
import { TexteInterp } from "@/lib/interp";

export function Descriptions({ courte, longue }: { courte: string | null; longue: string | null }) {
  const blocs = paragraphe(longue);
  if (!courte && blocs.length === 0) return null;
  return (
    <div className="mt-4 max-w-[70ch] space-y-4 leading-relaxed">
      {courte ? (
        <p className="text-lg">
          <TexteInterp texte={courte} />
        </p>
      ) : null}
      {blocs.map((bloc, index) => (
        <p key={index}>
          <TexteInterp texte={bloc} />
        </p>
      ))}
    </div>
  );
}

export function ListeSources({ sources }: { sources: readonly SourceFiche[] }) {
  if (sources.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Sources</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {sources.map((source, index) => (
          <li key={`${source.url ?? source.libelle ?? "source"}-${index}`}>
            {source.principale ? <span className="mr-2 text-xs text-terre">principale</span> : null}
            {source.url ? (
              <a href={source.url} className="text-mer underline-offset-2 hover:underline">
                {source.libelle ?? source.url}
              </a>
            ) : (
              <span>{source.libelle}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LiensThemesSujets({ themes, sujets }: { themes: readonly LienTheme[]; sujets: readonly LienSujet[] }) {
  if (themes.length === 0 && sujets.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Dans la trame</h2>
      {themes.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {themes.map((theme) => (
            <li key={theme.id}>
              <Link href={`/themes/${theme.id}`} className="text-mer underline-offset-2 hover:underline">
                <TexteInterp texte={theme.titre} />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {sujets.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {sujets.map((sujet) => (
            <li key={sujet.id}>
              <Link href={`/sujets/${sujet.id}`} className="text-mer underline-offset-2 hover:underline">
                {sujet.rang != null ? `Sujet ${sujet.rang} · ` : ""}
                <TexteInterp texte={sujet.titre} />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
