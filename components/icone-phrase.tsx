import type { ReactNode } from "react";
import { decouperPhrases, type NatureMarquee } from "@/lib/phrases-marquees";

const LIBELLES: Record<NatureMarquee, string> = {
  interpretation: "Interprétation",
  non_sourcee: "Non sourcée",
};

export function IconePhrase({ nature, decoratif = false }: { nature: NatureMarquee; decoratif?: boolean }) {
  const libelle = LIBELLES[nature];
  return (
    <span
      className="mx-0.5 inline-block translate-y-[-0.05em] align-middle text-mute"
      title={decoratif ? undefined : libelle}
      aria-label={decoratif ? undefined : libelle}
      role={decoratif ? undefined : "img"}
      aria-hidden={decoratif ? true : undefined}
      data-nature-phrase={nature}
    >
      {nature === "interpretation" ? <Crayon /> : <SansSource />}
    </span>
  );
}

export function TexteMarque({
  texte,
  marques,
  rendre,
}: {
  texte: string;
  marques: ReadonlyMap<string, NatureMarquee>;
  rendre: (partie: string, cle: string) => ReactNode;
}) {
  const morceaux = decouperPhrases(texte, marques);
  if (morceaux.length === 1 && morceaux[0]?.nature == null) return <>{rendre(texte, "0")}</>;
  return (
    <>
      {morceaux.map((morceau, index) => (
        <span key={index}>
          {rendre(morceau.texte, String(index))}
          {morceau.nature ? <IconePhrase nature={morceau.nature} /> : null}
        </span>
      ))}
    </>
  );
}

export function LegendePhrases({ natures }: { natures: readonly NatureMarquee[] }) {
  if (natures.length === 0) return null;
  return (
    <p className="mx-auto mt-8 flex max-w-[70ch] flex-wrap gap-x-4 gap-y-1 text-xs leading-relaxed text-mute" data-legende-phrases>
      {natures.map((nature) => (
        <span key={nature} className="inline-flex items-center gap-1">
          <IconePhrase nature={nature} decoratif />
          {LIBELLES[nature]}
        </span>
      ))}
    </p>
  );
}

function Crayon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
      <path d="M8.2 2.4 11.6 5.8 5.2 12.2 1.8 12.6 2.2 9.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M7.2 3.4 10.6 6.8" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function SansSource() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
      <circle cx="7" cy="7" r="4.2" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.2 1.6" />
      <path d="M7 4.8v2.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="7" cy="9.3" r="0.6" fill="currentColor" />
    </svg>
  );
}
