import { cacheLife, unstable_noStore as noStore } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Carte } from "@/components/carte";
import { EtatVide } from "@/components/etat-vide";
import { TexteLong } from "@/components/texte-long";
import { TexteSource } from "@/components/texte-source";
import { formaterDateParution } from "@/lib/annees";
import { filtrerCorps } from "@/lib/corps";
import {
  FRAICHEUR_PAGES_S,
  MESSAGE_CHARGEMENT,
  MESSAGE_NON_PUBLIE,
  lireIdsJours,
  lireJour,
  type EpisodeLu,
  type ReferenceEpisode,
  type VoisinJour,
} from "@/lib/donnees";
import { libelleLicence, libelleLienCourt, licenceDejaEcrite } from "@/lib/licences";
import { liensRenvois } from "@/lib/renvois";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const ids = await lireIdsJours();
  return ids.map((id) => ({ id }));
}

async function lireJourCache(id: string): Promise<Exclude<EpisodeLu, { etat: "erreur" }>> {
  "use cache";
  cacheLife({ stale: FRAICHEUR_PAGES_S, revalidate: FRAICHEUR_PAGES_S, expire: FRAICHEUR_PAGES_S * 4 });
  const episode = await lireJour(id);
  if (episode.etat === "erreur") throw new Error("chargement");
  return episode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { id } = await params;
    const episode = await lireJourCache(id);
    if (episode.etat === "ouvert") {
      return { title: episode.titre, description: episode.resume || undefined };
    }
    if (episode.etat === "verrouille") return { title: "Ce jour n’est pas encore paru" };
    return { title: MESSAGE_NON_PUBLIE };
  } catch {
    return { title: "Chargement impossible" };
  }
}

export default function PageJour({ params }: Props) {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-mute">Chargement…</p>}>
      <Jour params={params} />
    </Suspense>
  );
}

async function Jour({ params }: Props) {
  const { id } = await params;
  let episode: Exclude<EpisodeLu, { etat: "erreur" }>;
  try {
    episode = await lireJourCache(id);
  } catch {
    noStore();
    return <EtatVide titre="Chargement impossible" detail={MESSAGE_CHARGEMENT} />;
  }

  if (episode.etat === "vide") {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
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

  const corps = filtrerCorps(episode.corps, episode.titre);
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-[70ch]">
      <p className="text-sm text-brique">Jour {episode.rang}</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight">{episode.titre}</h1>
      {episode.resume ? <p className="mt-4 text-lg text-mute">{episode.resume}</p> : null}
      {corps ? (
        <div className="mt-6">
          <TexteLong texte={corps} liens={liensRenvois(corps, episode.references)} />
        </div>
      ) : null}
      </div>
      <References references={episode.references} />
      <section className="mt-10" aria-label="Carte du jour">
        {episode.cadrage.repriseSaison ? (
          <p className="mb-2 text-sm text-mute">
            Cadrée sur l’Égypte de la saison.
          </p>
        ) : null}
        <div data-carte-jour className="h-[70vh] min-h-[28rem] overflow-hidden rounded-2xl border border-ligne">
          <Carte className="h-full" annee={episode.cadrage.annee ?? undefined} bbox={episode.cadrage.bbox} curseur={false} />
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
        <p className="mt-3 text-mute">Aucune source n’est publiée pour ce jour.</p>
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
      <section className="mx-auto mt-10 max-w-[70ch]" aria-labelledby="passages-titre">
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
      <section className="mx-auto mt-10 max-w-[70ch]" id="sources" aria-labelledby="sources-titre">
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
                  <a className="text-brique underline-offset-2 hover:underline" href={libelleLienCourt(source.sourceUrl).href} target="_blank" rel="noreferrer">
                    {source.sourceTitre && !/^https?:\/\//i.test(source.sourceTitre)
                      ? source.sourceTitre
                      : libelleLienCourt(source.sourceUrl).libelle}
                  </a>
                ) : (
                  source.sourceTitre
                )}
                {source.sourceAuteur ? ` — ${source.sourceAuteur}` : ""}
              </p>
              {source.sourceAttribution ? (
                <p className="mt-1 text-mute">
                  <TexteSource texte={source.sourceAttribution} />
                </p>
              ) : null}
              {source.sourceLicence && !licenceDejaEcrite(source.sourceAttribution, source.sourceLicence) ? (
                <p className="mt-1 text-mute">Licence : {libelleLicence(source.sourceLicence)}</p>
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
