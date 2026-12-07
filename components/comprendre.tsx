import Link from "next/link";
import { CarteJour } from "@/components/carte-jour";
import { MentionDate } from "@/components/mention-date";
import { enonceAffiche } from "@/lib/enonces";
import { grouperLiensCausaux, type FaitGroupe, type GroupeCausal } from "@/lib/grouper-liens";
import { verbeLiaison } from "@/lib/relations";
import type { ModeCarte } from "@/lib/carte-episode";
import { aDeLaGeometrie, empriseLieux, libelleEtapes, LIEUX_VIDES, type CoucheLieux } from "@/lib/lieux";
import type {
  CadrageElement,
  CivilisationAffiche,
  Couche,
  JalonAffiche,
  LienCausal,
  NoeudAffiche,
  PhraseCouche,
} from "@/lib/kairos-data";

function garder<T extends { fictif: boolean }>(items: readonly T[], exemples: boolean): T[] {
  return exemples ? [...items] : items.filter((item) => !item.fictif);
}

function phraseDe(phrases: readonly PhraseCouche[], couche: Couche): string | null {
  return phrases.find((phrase) => phrase.couche === couche)?.phrase ?? null;
}

export function presenceComprendre(entree: {
  jalons: readonly JalonAffiche[];
  cadrage: CadrageElement | null;
  noeuds: readonly NoeudAffiche[];
  civilisations: readonly CivilisationAffiche[];
  phrases: readonly PhraseCouche[];
  liensCausaux: readonly LienCausal[];
  exemples: boolean;
  carte?: ModeCarte;
  lieux?: boolean;
}): { quand: boolean; ou: boolean; pourquoi: boolean; qui: boolean } {
  const frise = garder(entree.jalons, entree.exemples);
  const peuples = garder(entree.civilisations, entree.exemples).filter((peuple) => peuple.nom);
  const fleches = garder(entree.liensCausaux, entree.exemples);
  return {
    quand: Boolean(phraseDe(entree.phrases, "quand")) || frise.length > 0,
    ou:
      Boolean(phraseDe(entree.phrases, "ou")) ||
      entree.cadrage != null ||
      entree.carte === "absente" ||
      entree.lieux === true,
    pourquoi: Boolean(phraseDe(entree.phrases, "pourquoi")) || fleches.length > 0,
    qui: Boolean(phraseDe(entree.phrases, "qui")) || peuples.length > 0,
  };
}

export function Comprendre({
  jalons,
  cadrage,
  civilisations,
  phrases,
  liensCausaux,
  exemples,
  carte = "nil",
  lieux = LIEUX_VIDES,
}: {
  jalons: readonly JalonAffiche[];
  cadrage: CadrageElement | null;
  civilisations: readonly CivilisationAffiche[];
  phrases: readonly PhraseCouche[];
  liensCausaux: readonly LienCausal[];
  exemples: boolean;
  carte?: ModeCarte;
  lieux?: CoucheLieux;
}) {
  const frise = garder(jalons, exemples);
  const peuples = garder(civilisations, exemples).filter((peuple) => peuple.nom);
  const fleches = garder(liensCausaux, exemples);
  const quandPhrase = phraseDe(phrases, "quand");
  const ouPhrase = phraseDe(phrases, "ou");
  const pourquoiPhrase = phraseDe(phrases, "pourquoi");
  const quiPhrase = phraseDe(phrases, "qui");
  const { quand: montreQuand, ou: montreOu, pourquoi: montrePourquoi, qui: montreQui } = presenceComprendre({
    jalons,
    cadrage,
    noeuds: [],
    civilisations,
    phrases,
    liensCausaux,
    exemples,
    carte,
    lieux: lieux.lieux.length > 0 || lieux.trajets.length > 0,
  });
  if (!montreQuand && !montreOu && !montrePourquoi && !montreQui) return null;
  return (
    <section className="mt-12" aria-labelledby="comprendre-titre">
      <h2 id="comprendre-titre" className="font-serif text-3xl">
        Comprendre
      </h2>
      {montreQuand ? <Quand phrase={quandPhrase} jalons={frise} /> : null}
      {montreOu ? <Ou phrase={ouPhrase} cadrage={cadrage} carte={carte} lieux={lieux} /> : null}
      {montrePourquoi ? (
        <Pourquoi phrase={pourquoiPhrase} liens={fleches} />
      ) : null}
      {montreQui ? <Qui phrase={quiPhrase} civilisations={peuples} /> : null}
    </section>
  );
}

/** Même marge intérieure pour Quand, Où, Pourquoi et Qui. */
const margeSection = "px-4 py-5 sm:px-6";

function Phrase({ texte }: { texte: string | null }) {
  if (!texte) return null;
  return <p className="mt-3 max-w-[70ch] text-lg leading-relaxed break-words">{texte}</p>;
}

function Quand({ phrase, jalons }: { phrase: string | null; jalons: readonly JalonAffiche[] }) {
  return (
    <section id="quand" className={`ancre-jour mt-8 min-w-0 overflow-x-hidden rounded-2xl bg-ciel ${margeSection}`} aria-labelledby="quand-titre">
      <h3 id="quand-titre" className="font-serif text-2xl">
        Quand
      </h3>
      <Phrase texte={phrase} />
      {jalons.length > 0 ? (
        <ol className="mt-5 ml-3 max-w-full border-l border-ligne">
          {jalons.map((jalon) => (
            <li key={jalon.cle} className="relative min-w-0 py-3 pl-6" aria-current={jalon.courant ? "step" : undefined}>
              <span
                aria-hidden="true"
                className={`absolute top-4 -left-[7px] h-3.5 w-3.5 rounded-full border-2 border-papier ${jalon.courant ? "bg-terre" : "bg-olivier"}`}
              />
              <p className="text-sm text-terre">
                {[
                  jalon.type === "repere_long" ? "Repère" : jalon.jour != null ? `Jour ${jalon.jour}` : null,
                  jalon.fictif ? "Exemple" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {jalon.libelleDate ? (
                  <>
                    {jalon.type === "repere_long" || jalon.jour != null || jalon.fictif ? " · " : null}
                    <MentionDate libelle={jalon.libelleDate} repereUsuel={jalon.repereUsuel} />
                  </>
                ) : null}
              </p>
              {jalon.verrouille ? (
                <p className="mt-1 text-mute">À venir</p>
              ) : jalon.href && jalon.libelle ? (
                <Link href={jalon.href} className="mt-1 block font-serif text-lg leading-snug break-words text-encre underline-offset-2 hover:underline">
                  {jalon.libelle}
                </Link>
              ) : (
                <p className="mt-1 font-serif text-lg leading-snug break-words">{jalon.libelle}</p>
              )}
              {jalon.courant ? <p className="mt-1 text-sm text-mute">Vous êtes ici</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

function Ou({
  phrase,
  cadrage,
  carte,
  lieux,
}: {
  phrase: string | null;
  cadrage: CadrageElement | null;
  carte: ModeCarte;
  lieux: CoucheLieux;
}) {
  const couche = lieux;
  const emprise = empriseLieux(couche);
  const dessine = aDeLaGeometrie(couche);
  const aucunLieu = couche.lieux.length === 0 && couche.trajets.length === 0;
  const nil = !emprise && carte === "nil" && cadrage != null;
  const plan = !emprise && carte === "emprise" && cadrage != null && !cadrage.repriseSaison;
  const sansPosition = couche.lieux.filter((lieu) => lieu.typeGeo === "non_localisable");
  return (
    <section
      id="ou"
      className={`ancre-jour mt-6 min-w-0 max-w-full overflow-x-hidden rounded-2xl bg-ciel break-words ${margeSection}`}
      aria-labelledby="ou-titre"
      data-ou
    >
      <h3 id="ou-titre" className="font-serif text-2xl">
        Où
      </h3>
      <Phrase texte={phrase} />
      {nil && cadrage?.repriseSaison ? <p className="mt-2 text-sm text-mute break-words">Cadrée sur l’Égypte de la saison.</p> : null}
      {dessine || nil || plan ? (
        <div
          data-carte-jour
          className="mt-4 flex h-[min(32rem,calc(100dvh-12rem))] min-h-[18rem] max-w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-ligne"
        >
          <CarteJour
            className="h-full min-h-0"
            annee={cadrage?.annee ?? undefined}
            bbox={cadrage?.bbox}
            curseur={false}
            cadrageNil={nil}
            empriseLieux={emprise}
            lieuxEpisode={couche}
            referentiels={couche.attributions}
          />
        </div>
      ) : aucunLieu ? (
        <p className="mt-4 rounded-2xl border border-ligne bg-papier px-4 py-6 text-mute break-words" data-carte-absente>
          Carte à venir
        </p>
      ) : null}
      {couche.trajets.length > 0 ? (
        <ol className="mt-3 max-w-[70ch] space-y-1 text-sm break-words" data-legende-trajet>
          {couche.trajets.map((trajet) => (
            <li key={`${trajet.nom}-${trajet.ordre}`}>{libelleEtapes(trajet)}</li>
          ))}
        </ol>
      ) : null}
      {sansPosition.length > 0 ? (
        <div className="mt-3 max-w-[70ch]" data-lieux-sans-position>
          <h4 className="font-serif text-lg">Lieux cités sans position connue</h4>
          <ul className="mt-2 list-disc pl-5 text-sm break-words">
            {sansPosition.map((lieu) => (
              <li key={lieu.id}>{lieu.nom}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Pourquoi({
  phrase,
  liens,
}: {
  phrase: string | null;
  liens: readonly LienCausal[];
}) {
  return (
    <section id="pourquoi" className={`ancre-jour mt-6 min-w-0 overflow-x-hidden rounded-2xl bg-terre-clair ${margeSection}`} aria-labelledby="pourquoi-titre">
      <h3 id="pourquoi-titre" className="font-serif text-2xl">
        Pourquoi
      </h3>
      <Phrase texte={phrase} />
      <LiensCausaux liens={liens} noeuds={[]} />
    </section>
  );
}

function LiensCausaux({ liens, noeuds }: { liens: readonly LienCausal[]; noeuds: readonly NoeudAffiche[] }) {
  const groupes = grouperLiensCausaux(liens);
  if (groupes.length === 0) return null;
  const titres = new Map(noeuds.map((noeud) => [noeud.id, noeud.libelle]));
  return (
    <div className="mt-4 max-w-full space-y-6">
      {groupes.map((groupe) => {
        const titre = groupe.noeudId ? titres.get(groupe.noeudId) : null;
        return (
          <section key={groupe.noeudId ?? "episode"} className="min-w-0">
            {titre ? <h4 className="font-serif text-xl leading-snug">{titre}</h4> : null}
            <div className={titre ? "mt-3 space-y-4" : "space-y-4"}>
              {schemasDuGroupe(groupe).map((schema) => (
                <SchemaCausal key={schema.cle} schema={schema} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function schemasDuGroupe(groupe: GroupeCausal) {
  const faits = new Map(groupe.faits.map((fait) => [fait.cle, fait]));
  const schemas = new Map<
    string,
    { cle: string; verbe: string | null; sources: FaitGroupe[]; cibles: FaitGroupe[]; ordre: number; vus: Set<string> }
  >();
  for (const paire of groupe.paires) {
    const verbe = verbeLiaison(paire.relation);
    const cle = verbe ?? "fleche";
    const schema = schemas.get(cle) ?? { cle, verbe, sources: [], cibles: [], ordre: paire.ordre, vus: new Set<string>() };
    const source = faits.get(paire.sourceCle);
    const cible = faits.get(paire.cibleCle);
    if (source && !schema.vus.has(`s:${source.cle}`)) {
      schema.sources.push(source);
      schema.vus.add(`s:${source.cle}`);
    }
    if (cible && !schema.vus.has(`c:${cible.cle}`)) {
      schema.cibles.push(cible);
      schema.vus.add(`c:${cible.cle}`);
    }
    schemas.set(cle, schema);
  }
  return [...schemas.values()].sort((a, b) => a.ordre - b.ordre);
}

function SchemaCausal({
  schema,
}: {
  schema: { verbe: string | null; sources: FaitGroupe[]; cibles: FaitGroupe[] };
}) {
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {schema.sources.map((fait) => (
          <BoiteFait key={fait.cle} fait={fait} />
        ))}
      </ul>
      <p className="flex shrink-0 items-center justify-center gap-2 py-1 text-sm font-medium text-terre lg:flex-col lg:px-3">
        <span aria-hidden="true" className="text-xl leading-none lg:hidden">
          ↓
        </span>
        <span aria-hidden="true" className="hidden text-xl leading-none lg:inline">
          →
        </span>
        {schema.verbe ? <span>{schema.verbe}</span> : <span className="sr-only">vers</span>}
      </p>
      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {schema.cibles.map((fait) => (
          <BoiteFait key={fait.cle} fait={fait} />
        ))}
      </ul>
    </div>
  );
}

function BoiteFait({ fait }: { fait: FaitGroupe }) {
  return (
    <li className="rounded-xl border border-terre bg-terre-clair px-3 py-2.5 font-serif text-base leading-snug break-words text-encre">
      {enonceAffiche(fait.enonce, fait.libelleSource)}
    </li>
  );
}

function Qui({
  phrase,
  civilisations,
}: {
  phrase: string | null;
  civilisations: readonly CivilisationAffiche[];
}) {
  return (
    <section id="qui" className={`ancre-jour mt-6 min-w-0 overflow-x-hidden rounded-2xl bg-olivier-clair ${margeSection}`} aria-labelledby="qui-titre">
      <h3 id="qui-titre" className="font-serif text-2xl">
        Qui
      </h3>
      <Phrase texte={phrase} />
      {civilisations.length > 0 ? (
        <ul className="mt-4 max-w-full space-y-3">
          {civilisations.map((civilisation, index) => (
            <li key={`${civilisation.id}-${index}`} className="min-w-0 overflow-hidden rounded-xl border border-olivier bg-papier px-4 py-3">
              <p className="font-serif text-xl break-words">{civilisation.nom}</p>
              {civilisation.description ? (
                <p className="mt-2 text-sm leading-relaxed break-words">{enonceAffiche(civilisation.description)}</p>
              ) : null}
              {civilisation.fictif ? <p className="mt-1 text-sm text-mute">Exemple</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function FilsJour({
  noeuds,
  titre = "Les fils qui relient ce jour aux autres",
  id = "fils",
}: {
  noeuds: readonly NoeudAffiche[];
  titre?: string;
  id?: string;
}) {
  if (noeuds.length === 0) return null;
  const liste = [...noeuds].sort((a, b) => a.ordre - b.ordre || a.id.localeCompare(b.id));
  const blocs = [
    ["qui", "Qui sont-ils ?"],
    ["quand", "Quand ?"],
    ["fait", "Ce qu'ils ont fait"],
  ] as const;
  const groupes = liste.some((noeud) => noeud.bloc);
  return (
    <section id={id} className={`ancre-jour mx-auto mt-10 min-w-0 max-w-[70ch] overflow-x-hidden rounded-2xl bg-ciel ${margeSection}`} aria-labelledby={`${id}-titre`}>
      <h2 id={`${id}-titre`} className="font-serif text-2xl break-words">
        {titre}
      </h2>
      {groupes ? (
        blocs.map(([cle, libelle]) => {
          const part = liste.filter((noeud) => noeud.bloc === cle);
          if (part.length === 0) return null;
          return (
            <div key={cle} className="mt-4 min-w-0" data-bloc={cle}>
              <h3 className="font-serif text-xl break-words">{libelle}</h3>
              <ul className="mt-3 space-y-3">
                {part.map((noeud) => (
                  <NoeudLien key={noeud.id} noeud={noeud} />
                ))}
              </ul>
            </div>
          );
        })
      ) : (
        <ul className="mt-4 space-y-3">
          {liste.map((noeud) => (
            <NoeudLien key={noeud.id} noeud={noeud} />
          ))}
        </ul>
      )}
    </section>
  );
}

function secondLigne(noeud: NoeudAffiche): string | null {
  if (noeud.description) return enonceAffiche(noeud.description);
  const relation = noeud.liens.find((lien) => lien.titre && lien.titre !== noeud.libelle)?.titre ?? null;
  return relation;
}

function NoeudLien({ noeud }: { noeud: NoeudAffiche }) {
  const ligne = secondLigne(noeud);
  const seul = noeud.liens.length === 1 ? noeud.liens[0] : null;
  const contenu = (
    <>
      <span className="block font-serif text-lg leading-snug break-words text-encre">{noeud.libelle}</span>
      {ligne ? <span className="mt-1 block text-sm leading-relaxed text-mute">{ligne}</span> : null}
      {noeud.fictif ? <span className="mt-1 block text-sm text-mute">Exemple</span> : null}
      {noeud.liens.length === 1 ? (
        <span className="mt-2 inline-flex items-center gap-1 text-sm text-mer">
          Lire <span aria-hidden="true">›</span>
        </span>
      ) : null}
    </>
  );
  if (seul) {
    return (
      <li className="min-w-0">
        <Link href={seul.href} className="block min-w-0 rounded-xl border border-olivier bg-papier px-4 py-3 hover:border-mer">
          {contenu}
        </Link>
      </li>
    );
  }
  return (
    <li className="min-w-0 rounded-xl border border-olivier bg-papier px-4 py-3">
      {contenu}
      {noeud.liens.length > 1 ? (
        <ul className="mt-2 space-y-1">
          {noeud.liens.map((lien, index) => (
            <li key={`${lien.href}-${index}`} className="min-w-0 break-words">
              <Link href={lien.href} className="text-sm text-mer underline-offset-2 hover:underline">
                {lien.titre} <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
