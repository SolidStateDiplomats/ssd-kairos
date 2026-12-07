import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comprendre, presenceComprendre } from "@/components/comprendre";
import { SommaireJour } from "@/components/sommaire-jour";
import { TexteLong } from "@/components/texte-long";
import { LegendePhrases } from "@/components/icone-phrase";
import { SourcesCitees } from "@/components/sources-citees";
import { LiensDuJour } from "@/components/liens-jour";
import { TexteSource } from "@/components/texte-source";
import { MentionDate } from "@/components/mention-date";
import { filtrerCorps, retirerBlocSources, separerAttribution } from "@/lib/corps";
import { lireLieuxEpisode, type CoucheLieux } from "@/lib/lieux";
import { lirePersonnagesEpisode, type PersonnageEpisode } from "@/lib/personnages";
import {
  extraitsAffiches,
  indexMarques,
  lireMarquesEpisode,
  naturesTrouvees,
  type MarquePhrase,
} from "@/lib/phrases-marquees";
import { citationsDuModele, lieuxDepuisOu, lireModeleSimple, MODELE_INACTIF, type ModeleSimple } from "@/lib/modele-simple";
import { auteurSourceVisible, enonceAffiche, titreSourceVisible } from "@/lib/enonces";
import { VERSION_LECTURE, VERSION_NOMS } from "@/lib/donnees";
import { lireElement, lireIdsElements, type ElementLu, type ReferenceAffiche, type VoisinElement } from "@/lib/kairos-data";
import { libelleLicence, libelleLienCourt, licenceDejaEcrite } from "@/lib/licences";
import { liensRenvois } from "@/lib/renvois";

/**
 * Revalidation à 60 s. Une ligne de la vue est déjà visible, sans attendre une heure.
 * `expire` reste à 5 min : en dessous, Next.js refuse de précalculer la page.
 * Une erreur de lecture est levée : Next garde alors la dernière page réussie
 * au lieu d'enregistrer « Chargement impossible ».
 */
/** Revalidation à 60 s, expiration à 300 s : sous le plafond de 300 s. */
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
  const element = await lireElement(id);
  if (element.etat === "erreur") throw new Error("chargement");
  return element;
}

async function lieuxEnCache(id: string): Promise<CoucheLieux> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lireLieuxEpisode(id);
}

async function personnagesEnCache(id: string): Promise<PersonnageEpisode[]> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lirePersonnagesEpisode(id);
}

async function modeleEnCache(id: string): Promise<ModeleSimple> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lireModeleSimple(id);
}

async function marquesEnCache(id: string): Promise<MarquePhrase[]> {
  "use cache";
  cacheLife({ stale: REVALIDATE_JOUR_S, revalidate: REVALIDATE_JOUR_S, expire: EXPIRE_JOUR_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  return lireMarquesEpisode(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const element = await elementEnCache(id);
  if (element.etat === "ouvert") return { title: element.titre, description: element.resume || undefined };
  return { title: "Introuvable" };
}

export default async function PageJour({ params }: Props) {
  const { id } = await params;
  return <Jour id={id} />;
}

async function Jour({ id }: { id: string }) {
  const element = await elementEnCache(id);
  if (element.etat !== "ouvert") notFound();

  const separe = separerAttribution(filtrerCorps(element.corps, element.titre));
  const corps = retirerBlocSources(separe.recit);
  const [lieux, personnages, marquesLues, modeleLu] = await Promise.all([
    lieuxEnCache(element.id),
    personnagesEnCache(element.id),
    marquesEnCache(element.id),
    modeleEnCache(element.id),
  ]);
  const modele = modeleLu ?? MODELE_INACTIF;
  const textePublie = aUnTextePublie({
    corps,
    resume: element.resume,
    jalons: element.jalons.length,
    phrases: element.phrases.length,
    noeuds: element.noeuds.length,
    civilisations: element.civilisations.length,
    liens: element.liensCausaux.length,
    references: element.references.length,
    lieux: lieux.lieux.length + lieux.trajets.length,
    personnages: personnages.length,
  });
  const modelePage = modele.actif && !textePublie ? modele : null;
  const lieuxCarte = modelePage ? lieuxDepuisOu(modelePage.ou) : lieux;
  const cadrageCarte = modelePage ? modelePage.cadrage : element.cadrage;
  const citations = modelePage ? citationsDuModele(modelePage) : [];
  const liensDuJour = textePublie && (modele.qui.length > 0 || modele.quand.length > 0);
  const marques = indexMarques(marquesLues);
  const phraseCouche = (couche: string) => element.phrases.find((phrase) => phrase.couche === couche)?.phrase;
  const textesMarques = [
    ...extraitsAffiches(corps),
    phraseCouche("pourquoi"),
    modelePage ? null : phraseCouche("quand"),
    modelePage ? null : phraseCouche("ou"),
    modelePage || personnages.length > 0 ? null : phraseCouche("qui"),
  ].filter((texte): texte is string => Boolean(texte));
  const naturesMarquees = naturesTrouvees(textesMarques, marques);
  const anneeCarte = cadrageCarte?.annee ?? anneePubliee(element.libelleDate);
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
              cadrage: cadrageCarte,
              noeuds: element.noeuds,
              civilisations: element.civilisations,
              phrases: element.phrases,
              liensCausaux: element.liensCausaux,
              exemples: EXEMPLES,
              lieux: lieuxCarte,
              personnages,
              modele: modelePage,
            }),
          )
            .filter((entree) => entree[1])
            .map(([id]) => ({ id, libelle: id === "ou" ? "Où" : id[0].toUpperCase() + id.slice(1) })),
          { id: "sources", libelle: "Sources" },
          liensDuJour ? { id: "dans-ce-jour", libelle: "Dans ce jour" } : null,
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
              marques={marques}
            />
          </div>
        ) : null}
        <SourcesCitees citations={citations} />
      </div>
      <Comprendre
        jalons={element.jalons}
        cadrage={cadrageCarte}
        noeuds={element.noeuds}
        civilisations={element.civilisations}
        phrases={element.phrases}
        liensCausaux={element.liensCausaux}
        exemples={EXEMPLES}
        lieux={lieuxCarte}
        anneeLieux={anneeCarte}
        personnages={personnages}
        marques={marques}
        modele={modelePage}
      />
      <References
        references={element.references}
        attribution={separe.attribution}
        ancre={citations.length > 0 ? "bibliographie" : "sources"}
      />
      {liensDuJour ? <LiensDuJour qui={modele.qui} quand={modele.quand} /> : null}
      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Jours voisins">
        <LienVoisin sens="précédent" voisin={element.precedent} />
        {element.questionId ? (
          <Link href={`/question/${element.questionId}`} className={boutonPlein}>
            La question
          </Link>
        ) : (
          <span />
        )}
        {element.suivant ? <LienVoisin sens="suivant" voisin={element.suivant} bouton /> : <span />}
      </nav>
      <LegendePhrases natures={naturesMarquees} />
    </article>
  );
}

function aUnTextePublie(entree: {
  corps: string;
  resume: string;
  jalons: number;
  phrases: number;
  noeuds: number;
  civilisations: number;
  liens: number;
  references: number;
  lieux: number;
  personnages: number;
}): boolean {
  if (entree.corps.trim() || entree.resume.trim()) return true;
  return (
    entree.jalons +
      entree.phrases +
      entree.noeuds +
      entree.civilisations +
      entree.liens +
      entree.references +
      entree.lieux +
      entree.personnages >
    0
  );
}

function Attribution({ texte }: { texte: string | null }) {
  if (!texte || /Gazetteer|Pleiades contributors|types\s*:/i.test(texte)) return null;
  return <p className="mt-6 text-sm leading-relaxed text-mute not-italic">{texte}</p>;
}

function References({
  references,
  attribution,
  ancre = "sources",
}: {
  references: readonly ReferenceAffiche[];
  attribution: string | null;
  ancre?: string;
}) {
  if (references.length === 0) return null;
  const sources = new Map<string, ReferenceAffiche>();
  for (const reference of references) {
    const cle = reference.sourceId ?? reference.sourceTitre ?? String(reference.ordre);
    if (!sources.has(cle)) sources.set(cle, reference);
  }
  return (
    <section className="ancre-jour mx-auto mt-10 max-w-[70ch]" id={ancre} aria-labelledby={`${ancre}-titre`}>
        <h2 id={`${ancre}-titre`} className="font-serif text-2xl">
          Sources
        </h2>
        <ul className="mt-4 space-y-4">
          {[...sources.values()].map((source) => {
            const lien = source.sourceUrl ? libelleLienCourt(source.sourceUrl) : null;
            const titreLisible =
              titreSourceVisible(source.sourceTitre, source.sourceLibelle) ?? lien?.libelle;
            const auteurLisible = auteurSourceVisible(source.sourceAuteur);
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
                    titreSourceVisible(source.sourceTitre, source.sourceLibelle)
                  )}
                  {auteurLisible ? ` — ${auteurLisible}` : ""}
                </p>
                {source.sourceAttribution && !/Gazetteer|Pleiades contributors|types\s*:/i.test(source.sourceAttribution) ? (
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
                        {titreSourceVisible(reference.sourceTitre, reference.sourceLibelle) || "Source"}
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

function anneePubliee(libelle: string | null): number | null {
  const correspondance = /^(-?\d+)$/.exec(libelle?.trim() ?? "");
  return correspondance ? Number(correspondance[1]) : null;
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
  const libelle = `Jour ${sens} : ${voisin.titre}`;
  return (
    <Link
      href={`/jour/${voisin.id}`}
      className={bouton ? `${boutonPlein} max-w-[18rem]` : "max-w-[16rem] text-mer underline-offset-2 hover:underline"}
    >
      {libelle}
    </Link>
  );
}
