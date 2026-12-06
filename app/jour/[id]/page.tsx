import { cacheLife } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Carte } from "@/components/carte";
import { EtatVide } from "@/components/etat-vide";
import { TexteLong } from "@/components/texte-long";
import { formaterDateParution } from "@/lib/annees";
import { lireJour, type ReferenceEpisode, type VoisinJour } from "@/lib/donnees";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const episode = await lireJour(id);
  if (episode.etat === "ouvert") {
    return { title: episode.titre, description: episode.resume || undefined };
  }
  if (episode.etat === "verrouille") return { title: "Ce jour n’est pas encore paru" };
  return { title: "Contenu bientôt disponible" };
}

export default function PageJour({ params }: Props) {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-mute">Chargement…</p>}>
      <Jour params={params} />
    </Suspense>
  );
}

async function Jour({ params }: Props) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const { id } = await params;
  const episode = await lireJour(id);

  if (episode.etat === "vide") {
    return <EtatVide />;
  }
  if (episode.etat === "verrouille") {
    return (
      <article className="mx-auto max-w-[70ch] px-4 py-16">
        <p className="text-sm text-brique">Jour {episode.rang}</p>
        <h1 className="mt-2 font-serif text-4xl">Ce jour paraît le {formaterDateParution(episode.datePublication)}.</h1>
        <p className="mt-4 text-mute">Le texte, les sources et la carte de ce jour restent fermés jusqu’à cette date.</p>
        <p className="mt-6">
          <Link href="/" className="text-brique underline-offset-2 hover:underline">
            Retour à l’accueil
          </Link>
        </p>
      </article>
    );
  }

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <p className="text-sm text-brique">Jour {episode.rang}</p>
      <h1 className="mt-2 max-w-[22ch] font-serif text-4xl leading-tight">{episode.titre}</h1>
      {episode.resume ? <p className="mt-4 max-w-[70ch] text-lg text-mute">{episode.resume}</p> : null}
      {episode.corps ? (
        <div className="mt-6">
          <TexteLong texte={episode.corps} />
        </div>
      ) : null}
      <References references={episode.references} />
      <section className="mt-10" aria-label="Carte du jour">
        {episode.cadrage.repriseSaison ? (
          <p className="mb-2 text-sm text-mute">
            Cadrée sur l’Égypte de la saison.
          </p>
        ) : null}
        <div className="h-[70vh] min-h-[28rem] overflow-hidden rounded-2xl border border-ligne">
          <Carte annee={episode.cadrage.annee ?? undefined} bbox={episode.cadrage.bbox} />
        </div>
      </section>
      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Jours voisins">
        <LienVoisin sens="précédent" voisin={episode.precedent} />
        <Link href="/" className="text-brique underline-offset-2 hover:underline">
          Accueil
        </Link>
        <LienVoisin sens="suivant" voisin={episode.suivant} />
      </nav>
    </article>
  );
}

function References({ references }: { references: readonly ReferenceEpisode[] }) {
  if (references.length === 0) {
    return (
      <section className="mt-10 max-w-[70ch]">
        <h2 className="font-serif text-2xl">Sources et références</h2>
        <p className="mt-3 text-mute">Contenu bientôt disponible.</p>
      </section>
    );
  }
  const sources = new Map<string, ReferenceEpisode>();
  for (const reference of references) {
    const cle = reference.sourceId ?? reference.sourceTitre ?? String(reference.ordre);
    if (!sources.has(cle)) sources.set(cle, reference);
  }
  return (
    <>
      <section className="mt-10 max-w-[70ch]" aria-labelledby="passages-titre">
        <h2 id="passages-titre" className="font-serif text-2xl">
          Passages
        </h2>
        <ol className="mt-4 space-y-4">
          {references.map((reference) => {
            const ancre = reference.sourceId ? `source-${reference.sourceId}` : undefined;
            return (
              <li key={reference.ordre} className="rounded-xl border border-ligne bg-carte p-4 text-sm leading-relaxed">
                {reference.passage ? <blockquote className="font-serif text-base">« {reference.passage} »</blockquote> : null}
                {reference.faitEnonce ? <p className="mt-2">{reference.faitEnonce}</p> : null}
                {ancre ? (
                  <p className="mt-2">
                    <a className="text-brique underline-offset-2 hover:underline" href={`#${ancre}`}>
                      {reference.sourceTitre || "Source"}
                    </a>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>
      <section className="mt-10 max-w-[70ch]" aria-labelledby="sources-titre">
        <h2 id="sources-titre" className="font-serif text-2xl">
          Sources
        </h2>
        <ul className="mt-4 space-y-4">
          {[...sources.values()].map((source) => (
            <li
              key={source.sourceId ?? source.ordre}
              id={source.sourceId ? `source-${source.sourceId}` : undefined}
              className="rounded-xl border border-ligne bg-carte p-4 text-sm leading-relaxed"
            >
              <p>
                {source.sourceUrl ? (
                  <a className="text-brique underline-offset-2 hover:underline" href={source.sourceUrl} target="_blank" rel="noreferrer">
                    {source.sourceTitre || source.sourceUrl}
                  </a>
                ) : (
                  source.sourceTitre
                )}
                {source.sourceAuteur ? ` — ${source.sourceAuteur}` : ""}
              </p>
              {source.sourceAttribution ? <p className="mt-1 text-mute">{source.sourceAttribution}</p> : null}
              {source.sourceLicence ? (
                <p className="mt-1 text-mute">Licence : {source.sourceLicence.replaceAll("_", " ")}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function LienVoisin({ sens, voisin }: { sens: "précédent" | "suivant"; voisin: VoisinJour | null }) {
  if (!voisin) return <span />;
  const libelle = voisin.etat === "ouvert" ? `Jour ${sens} : ${voisin.titre}` : `Jour ${sens}`;
  return (
    <Link href={`/jour/${voisin.id}`} className="max-w-[16rem] text-brique underline-offset-2 hover:underline">
      {libelle}
    </Link>
  );
}
