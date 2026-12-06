import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { Comprendre, presenceComprendre } from "@/components/comprendre";
import { SommaireJour } from "@/components/sommaire-jour";
import { EtatVide } from "@/components/etat-vide";
import { TexteLong } from "@/components/texte-long";
import { TexteSource } from "@/components/texte-source";
import { formaterDateParution } from "@/lib/annees";
import { modeCarte, saisonDuNil } from "@/lib/carte-episode";
import { aDeLaGeometrie, lireLieuxEpisode } from "@/lib/lieux";
import { exemplesActifs } from "@/lib/exemples";
import { MentionDate } from "@/components/mention-date";
import { filtrerCorps, retirerBlocSources, separerAttribution } from "@/lib/corps";
import { enonceAffiche } from "@/lib/enonces";
import { MESSAGE_CHARGEMENT, MESSAGE_NON_PUBLIE, VERSION_LECTURE, VERSION_NOMS } from "@/lib/donnees";
import {
  elementFictifSansCarte,
  lireElement,
  lireIdsElements,
  type ElementLu,
  type ReferenceAffiche,
  type VoisinElement,
} from "@/lib/kairos-data";
import { libelleLicence, libelleLienCourt, licenceDejaEcrite } from "@/lib/licences";
import { liensRenvois } from "@/lib/renvois";

/** Le récit d'un jour change rarement. Une heure, puis le cache se reconstruit. */
const REVALIDATE_JOUR_S = 3600;

type Props = { params: Promise<{ id: string }> };

const EXEMPLES = process.env.NEXT_PUBLIC_KAIROS_MOCK === "1";

export async function generateStaticParams() {
  try {
    const ids = await lireIdsElements();
    return ids.map((id) => ({ id }));
  } catch {
    return [];
  }
}

async function elementEnCache(id: string): Promise<Exclude<ElementLu, { etat: "erreur" }>> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: REVALIDATE_JOUR_S * 24 });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const element = await lireElement(id, undefined, undefined, false);
  if (element.etat === "erreur") throw new Error("chargement");
  return element;
}

function avecExemple(id: string, element: Exclude<ElementLu, { etat: "erreur" }>): Exclude<ElementLu, { etat: "erreur" }> {
  if (element.etat === "vide" && exemplesActifs()) return elementFictifSansCarte(id);
  return element;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { id } = await params;
    const element = avecExemple(id, await elementEnCache(id));
    if (element.etat === "ouvert") return { title: element.titre, description: element.resume || undefined };
    if (element.etat === "verrouille") return { title: "Ce jour n’est pas encore paru" };
    return { title: MESSAGE_NON_PUBLIE };
  } catch {
    return { title: "Chargement impossible" };
  }
}

export default async function PageJour({ params }: Props) {
  const { id } = await params;
  return <Jour id={id} />;
}

async function Jour({ id }: { id: string }) {
  let element: Exclude<ElementLu, { etat: "erreur" }>;
  try {
    element = avecExemple(id, await elementEnCache(id));
  } catch {
    return <EtatVide titre="Chargement impossible" detail={MESSAGE_CHARGEMENT} />;
  }
  if (element.etat === "vide") {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
  }
  if (element.etat === "verrouille") {
    return (
      <article className="mx-auto max-w-[70ch] px-4 py-16">
        <p className="text-sm text-terre">Jour {element.rang}</p>
        <h1 className="mt-2 font-serif text-4xl">Ce jour paraît le {formaterDateParution(element.datePublication)}.</h1>
        <p className="mt-4 text-mute">Le texte, les sources et la carte de ce jour restent fermés jusqu’à cette date.</p>
        <p className="mt-6">
          <Link href={`/question/${element.questionId}`} className="text-mer underline-offset-2 hover:underline">
            Retour à la question
          </Link>
        </p>
      </article>
    );
  }

  const separe = separerAttribution(filtrerCorps(element.corps, element.titre));
  const corps = retirerBlocSources(separe.recit);
  const anneeCarte = element.cadrage?.annee;
  const lieux = await lireLieuxEpisode(element.id);
  const carte = modeCarte({
    saisonNil: saisonDuNil(element.saisonCode, element.saisonNom),
    cadrage: element.cadrage,
    aDesLieux: aDeLaGeometrie(lieux),
  });
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      {anneeCarte != null ? (
        <link
          rel="preload"
          as="fetch"
          href={`/api/couche/${encodeURIComponent(String(anneeCarte))}?v=${VERSION_NOMS}`}
        />
      ) : null}
      <SommaireJour
        entrees={[
          corps ? { id: "recit", libelle: "Récit" } : null,
          ...Object.entries(
            presenceComprendre({
              jalons: element.jalons,
              cadrage: element.cadrage,
              noeuds: element.noeuds,
              civilisations: element.civilisations,
              phrases: element.phrases,
              liensCausaux: element.liensCausaux,
              exemples: EXEMPLES,
              carte,
            }),
          )
            .filter((entree) => entree[1])
            .map(([id]) => ({ id, libelle: id === "ou" ? "Où" : id[0].toUpperCase() + id.slice(1) })),
          { id: "sources", libelle: "Sources" },
        ].filter((entree): entree is { id: string; libelle: string } => entree != null)}
      />
      <p>
        <Link href={`/question/${element.questionId}`} className="text-sm text-mer underline-offset-2 hover:underline">
          {element.questionTitre}
        </Link>
      </p>
      <div className="mx-auto mt-4 max-w-[70ch]">
        <p className="text-sm text-terre">
          Jour {element.rang}
          {element.libelleDate ? (
            <>
              {" · "}
              <MentionDate libelle={element.libelleDate} repereUsuel={element.repereUsuel} />
            </>
          ) : null}
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight">{element.titre}</h1>
        {element.resume ? <p className="mt-4 text-lg text-mute">{element.resume}</p> : null}
        {corps ? (
          <div id="recit" className="ancre-jour mt-6">
            <TexteLong
              texte={corps}
              liens={liensRenvois(
                corps,
                element.references.map((reference) => ({ ...reference, faitId: null })),
              )}
            />
          </div>
        ) : null}
      </div>
      <Comprendre
        jalons={element.jalons}
        cadrage={element.cadrage}
        noeuds={element.noeuds}
        civilisations={element.civilisations}
        phrases={element.phrases}
        liensCausaux={element.liensCausaux}
        exemples={EXEMPLES}
        carte={carte}
        lieux={lieux}
      />
      <References references={element.references} attribution={separe.attribution} />
      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Jours voisins">
        <LienVoisin sens="précédent" voisin={element.precedent} />
        <Link href={`/question/${element.questionId}`} className={boutonPlein}>
          La question
        </Link>
        <LienVoisin sens="suivant" voisin={element.suivant} bouton />
      </nav>
    </article>
  );
}

function Attribution({ texte }: { texte: string | null }) {
  if (!texte) return null;
  return <p className="mt-6 text-sm leading-relaxed text-mute not-italic">{texte}</p>;
}

function References({ references, attribution }: { references: readonly ReferenceAffiche[]; attribution: string | null }) {
  if (references.length === 0) {
    return (
      <section className="ancre-jour mx-auto mt-10 max-w-[70ch]" id="sources">
        <h2 className="font-serif text-2xl">Sources</h2>
        <p className="mt-3 text-mute">Aucune source n’est publiée pour ce jour.</p>
        <Attribution texte={attribution} />
      </section>
    );
  }
  const sources = new Map<string, ReferenceAffiche>();
  for (const reference of references) {
    const cle = reference.sourceId ?? reference.sourceTitre ?? String(reference.ordre);
    if (!sources.has(cle)) sources.set(cle, reference);
  }
  return (
    <section className="ancre-jour mx-auto mt-10 max-w-[70ch]" id="sources" aria-labelledby="sources-titre">
        <h2 id="sources-titre" className="font-serif text-2xl">
          Sources
        </h2>
        <ul className="mt-4 space-y-4">
          {[...sources.values()].map((source) => {
            const lien = source.sourceUrl ? libelleLienCourt(source.sourceUrl) : null;
            const titreLisible =
              source.sourceTitre && !/^https?:\/\//i.test(source.sourceTitre) ? source.sourceTitre : lien?.libelle;
            return (
              <li
                key={source.sourceId ?? source.ordre}
                id={source.sourceId ? `source-${source.sourceId}` : undefined}
                className="rounded-xl border border-ligne bg-ciel p-4 text-sm leading-relaxed"
              >
                <p>
                  {lien ? (
                    <a className="text-mer underline-offset-2 hover:underline" href={lien.href} target="_blank" rel="noreferrer">
                      {titreLisible}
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
            );
          })}
        </ul>
        <Attribution texte={attribution} />
        <details className="mt-6">
          <summary className="cursor-pointer font-serif text-xl">Passages</summary>
          <ol className="mt-4 space-y-4">
            {references.map((reference) => {
              const ancre = reference.sourceId ? `source-${reference.sourceId}` : undefined;
              return (
                <li key={reference.ordre} className="rounded-xl border border-ligne bg-ciel p-4 text-sm leading-relaxed">
                  {reference.passage ? (
                    <blockquote className="font-serif text-base">« {enonceAffiche(reference.passage, reference.sourceLibelle)} »</blockquote>
                  ) : null}
                  {reference.faitEnonce ? (
                    <p className="mt-2">{enonceAffiche(reference.faitEnonce, reference.sourceLibelle)}</p>
                  ) : null}
                  {ancre ? (
                    <p className="mt-2">
                      <a className="text-mer underline-offset-2 hover:underline" href={`#${ancre}`}>
                        {reference.sourceTitre || "Source"}
                      </a>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </details>
      </section>
  );
}

const boutonPlein =
  "inline-flex min-h-11 max-w-full items-center justify-center rounded-full bg-mer px-5 py-2 text-center text-sm font-medium text-white hover:bg-mer-profond";

function LienVoisin({
  sens,
  voisin,
  bouton = false,
}: {
  sens: "précédent" | "suivant";
  voisin: VoisinElement | null;
  bouton?: boolean;
}) {
  if (!voisin) return <span />;
  const libelle = voisin.etat === "ouvert" ? `Jour ${sens} : ${voisin.titre}` : `Jour ${sens}`;
  return (
    <Link
      href={`/jour/${voisin.id}`}
      className={bouton ? `${boutonPlein} max-w-[18rem]` : "max-w-[16rem] text-mer underline-offset-2 hover:underline"}
    >
      {libelle}
    </Link>
  );
}
