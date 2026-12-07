import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comprendre, FilsJour, presenceComprendre } from "@/components/comprendre";
import { SommaireJour } from "@/components/sommaire-jour";
import { TexteLong } from "@/components/texte-long";
import { TexteSource } from "@/components/texte-source";
import { MentionDate } from "@/components/mention-date";
import { modeCarte, saisonDuNil } from "@/lib/carte-episode";
import { exemplesActifs } from "@/lib/exemples";
import { aDeLaGeometrie, lireLieuxEpisode, lieuxFictifs, type CoucheLieux } from "@/lib/lieux";
import { filtrerCorps, retirerBlocSources, separerAttribution } from "@/lib/corps";
import { enonceAffiche } from "@/lib/enonces";
import { VERSION_LECTURE, VERSION_NOMS } from "@/lib/donnees";
import {
  elementFictifSansCarte,
  lireElement,
  lireIdsElements,
  lireNoeuds,
  type ElementLu,
  type NoeudAffiche,
  type ReferenceAffiche,
  type VoisinElement,
} from "@/lib/kairos-data";
import { libelleLicence, libelleLienCourt, licenceDejaEcrite } from "@/lib/licences";
import { liensRenvois } from "@/lib/renvois";

/**
 * Revalidation à 60 s pour qu'un jour paraisse à 6 h.
 * `expire` reste à 5 min : en dessous, Next.js refuse de précalculer la page.
 * Une erreur de lecture est levée : Next garde alors la dernière page réussie
 * au lieu d'enregistrer « Chargement impossible ».
 */
const REVALIDATE_JOUR_S = 60;
const EXPIRE_JOUR_S = 300;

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
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const element = await lireElement(id, undefined, undefined, false, false);
  if (element.etat === "erreur") throw new Error("chargement");
  return element;
}

function avecExemple(id: string, element: Exclude<ElementLu, { etat: "erreur" }>): Exclude<ElementLu, { etat: "erreur" }> {
  if (element.etat === "vide" && exemplesActifs()) return elementFictifSansCarte(id);
  return element;
}

async function lieuxEnCache(id: string): Promise<CoucheLieux> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lireLieuxEpisode(id, undefined, false);
}

function lieuxOuExemple(couche: CoucheLieux): CoucheLieux {
  if (couche.lieux.length === 0 && couche.trajets.length === 0 && exemplesActifs()) return lieuxFictifs();
  return couche;
}

async function noeudsEnCache(
  id: string,
  fermes: readonly { id: string; rang: number }[],
  ouverts: readonly number[],
): Promise<NoeudAffiche[]> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const resultat = await lireNoeuds(
    id,
    undefined,
    new Set(fermes.map((jour) => jour.id)),
    new Set(ouverts),
  );
  return resultat.etat === "ok" ? resultat.noeuds : [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const element = avecExemple(id, await elementEnCache(id));
  if (element.etat === "ouvert") return { title: element.titre, description: element.resume || undefined };
  return { title: "Introuvable" };
}

export default async function PageJour({ params }: Props) {
  const { id } = await params;
  return <Jour id={id} />;
}

async function Jour({ id }: { id: string }) {
  const element = avecExemple(id, await elementEnCache(id));
  if (element.etat !== "ouvert") notFound();

  const separe = separerAttribution(filtrerCorps(element.corps, element.titre));
  const corps = retirerBlocSources(separe.recit);
  const anneeCarte = element.cadrage?.annee;
  const lieux = lieuxOuExemple(await lieuxEnCache(element.id));
  const noeuds = await noeudsEnCache(element.id, element.joursFermes, element.rangsOuverts);
  const carte = aDeLaGeometrie(lieux)
    ? "emprise"
    : modeCarte({
        saisonNil: saisonDuNil(element.saisonCode, element.saisonNom),
        cadrage: element.cadrage,
        aDesLieux: false,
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
              lieux: lieux.lieux.length > 0 || lieux.trajets.length > 0,
            }),
          )
            .filter((entree) => entree[1])
            .map(([id]) => ({ id, libelle: id === "ou" ? "Où" : id[0].toUpperCase() + id.slice(1) })),
          { id: "sources", libelle: "Sources" },
          noeuds.length > 0 ? { id: "fils", libelle: "Les fils" } : null,
        ].filter((entree): entree is { id: string; libelle: string } => entree != null)}
      />
      {element.questionId ? (
        <p>
          <Link href={`/question/${element.questionId}`} className="text-sm text-mer underline-offset-2 hover:underline">
            {element.questionTitre}
          </Link>
        </p>
      ) : null}
      <div className="mx-auto mt-4 max-w-[70ch]">
        {element.rang > 0 || element.libelleDate ? (
          <p className="text-sm text-terre">
            {element.rang > 0 ? <>Jour {element.rang}</> : null}
            {element.libelleDate ? (
              <>
                {element.rang > 0 ? " · " : null}
                <MentionDate libelle={element.libelleDate} repereUsuel={element.repereUsuel} />
              </>
            ) : null}
          </p>
        ) : null}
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
        civilisations={element.civilisations}
        phrases={element.phrases}
        liensCausaux={element.liensCausaux}
        exemples={EXEMPLES}
        carte={carte}
        lieux={lieux}
      />
      <References references={element.references} attribution={separe.attribution} />
      <FilsJour noeuds={noeuds} />
      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Jours voisins">
        <LienVoisin sens="précédent" voisin={element.precedent?.etat === "ouvert" ? element.precedent : null} />
        {element.questionId ? (
          <Link href={`/question/${element.questionId}`} className={boutonPlein}>
            La question
          </Link>
        ) : (
          <span />
        )}
        {element.suivant?.etat === "ouvert" ? (
          <LienVoisin sens="suivant" voisin={element.suivant} bouton />
        ) : element.mentionSuite ? (
          <p className="max-w-[18rem] text-mute">{element.mentionSuite}</p>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}

function Attribution({ texte }: { texte: string | null }) {
  if (!texte) return null;
  return <p className="mt-6 text-sm leading-relaxed text-mute not-italic">{texte}</p>;
}

function References({ references, attribution }: { references: readonly ReferenceAffiche[]; attribution: string | null }) {
  if (references.length === 0) return null;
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
      prefetch={false}
      className={bouton ? `${boutonPlein} max-w-[18rem]` : "max-w-[16rem] text-mer underline-offset-2 hover:underline"}
    >
      {libelle}
    </Link>
  );
}
