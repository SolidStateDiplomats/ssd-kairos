import Link from "next/link";
import { CarteJour } from "@/components/carte-jour";
import { MentionDate } from "@/components/mention-date";
import { enonceAffiche } from "@/lib/enonces";
import { grouperLiensCausaux, type FaitGroupe, type GroupeCausal } from "@/lib/grouper-liens";
import { aDeLaGeometrie, empriseLieux, libelleEtapes, LIEUX_VIDES, type CoucheLieux } from "@/lib/lieux";
import type { PersonnageEpisode } from "@/lib/personnages";
import { libellePeriode, type EntiteQui, type EvenementQuand, type LieuSimple, type ModeleSimple } from "@/lib/modele-simple";
import type { NatureMarquee } from "@/lib/phrases-marquees";
import { TexteMarque } from "@/components/icone-phrase";
import { verbeLiaison } from "@/lib/relations";
import type {
  CadrageElement,
  CivilisationAffiche,
  Couche,
  GroupeNoeud,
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
  lieux?: CoucheLieux;
  personnages?: readonly PersonnageEpisode[];
  modele?: ModeleSimple | null;
}): { quand: boolean; ou: boolean; pourquoi: boolean; qui: boolean } {
  const frise = garder(entree.jalons, entree.exemples);
  const tous = garder(entree.noeuds, entree.exemples);
  const peuples = garder(entree.civilisations, entree.exemples).filter((peuple) => peuple.nom);
  const fleches = garder(entree.liensCausaux, entree.exemples);
  const de = (couche: Couche) => tous.filter((noeud) => noeud.couche === couche);
  const sansCouche = tous.filter((noeud) => noeud.couche == null);
  if (entree.modele?.actif) {
    return {
      quand: entree.modele.quand.length > 0,
      ou: entree.modele.ou.length > 0 || entree.modele.cadrage != null,
      pourquoi:
        Boolean(phraseDe(entree.phrases, "pourquoi")) || fleches.length > 0 || de("pourquoi").length > 0 || sansCouche.length > 0,
      qui: entree.modele.qui.length > 0,
    };
  }
  return {
    quand: Boolean(phraseDe(entree.phrases, "quand")) || frise.length > 0 || de("quand").length > 0,
    ou:
      Boolean(phraseDe(entree.phrases, "ou")) ||
      entree.cadrage != null ||
      (entree.lieux?.lieux.length ?? 0) > 0 ||
      de("ou").length > 0,
    pourquoi:
      Boolean(phraseDe(entree.phrases, "pourquoi")) || fleches.length > 0 || de("pourquoi").length > 0 || sansCouche.length > 0,
    qui:
      (entree.personnages?.length ?? 0) > 0 ||
      Boolean(phraseDe(entree.phrases, "qui")) ||
      peuples.length > 0 ||
      de("qui").length > 0,
  };
}

export function Comprendre({
  jalons,
  cadrage,
  noeuds,
  civilisations,
  phrases,
  liensCausaux,
  exemples,
  lieux = LIEUX_VIDES,
  anneeLieux = null,
  personnages = [],
  marques = new Map(),
  modele = null,
}: {
  jalons: readonly JalonAffiche[];
  cadrage: CadrageElement | null;
  noeuds: readonly NoeudAffiche[];
  civilisations: readonly CivilisationAffiche[];
  phrases: readonly PhraseCouche[];
  liensCausaux: readonly LienCausal[];
  exemples: boolean;
  lieux?: CoucheLieux;
  anneeLieux?: number | null;
  personnages?: readonly PersonnageEpisode[];
  marques?: ReadonlyMap<string, NatureMarquee>;
  modele?: ModeleSimple | null;
}) {
  const frise = garder(jalons, exemples);
  const tous = garder(noeuds, exemples);
  const peuples = garder(civilisations, exemples).filter((peuple) => peuple.nom);
  const fleches = garder(liensCausaux, exemples);
  const de = (couche: Couche) => tous.filter((noeud) => noeud.couche === couche);
  const sansCouche = tous.filter((noeud) => noeud.couche == null);
  const quandPhrase = phraseDe(phrases, "quand");
  const ouPhrase = phraseDe(phrases, "ou");
  const pourquoiPhrase = phraseDe(phrases, "pourquoi");
  const quiPhrase = phraseDe(phrases, "qui");
  const { quand: montreQuand, ou: montreOu, pourquoi: montrePourquoi, qui: montreQui } = presenceComprendre({
    jalons,
    cadrage,
    noeuds,
    civilisations,
    phrases,
    liensCausaux,
    exemples,
    lieux,
    personnages,
    modele,
  });
  if (!montreQuand && !montreOu && !montrePourquoi && !montreQui) return null;
  return (
    <section className="mt-12" aria-labelledby="comprendre-titre">
      <h2 id="comprendre-titre" className="font-serif text-3xl">
        Comprendre
      </h2>
      {montreQuand ? (
        modele?.actif ? (
          <QuandSimple evenements={modele.quand} />
        ) : (
          <Quand phrase={quandPhrase} jalons={frise} noeuds={de("quand")} marques={marques} />
        )
      ) : null}
      {montreOu ? (
        <Ou
          phrase={modele?.actif ? null : ouPhrase}
          cadrage={cadrage}
          lieux={lieux}
          anneeLieux={anneeLieux}
          noeuds={modele?.actif ? [] : de("ou")}
          marques={marques}
          lieuxSimples={modele?.actif ? modele.ou : null}
        />
      ) : null}
      {montrePourquoi ? (
        <Pourquoi phrase={pourquoiPhrase} liens={fleches} noeuds={[...de("pourquoi"), ...sansCouche]} marques={marques} />
      ) : null}
      {montreQui ? (
        modele?.actif ? (
          <QuiSimple entites={modele.qui} />
        ) : (
          <Qui phrase={quiPhrase} civilisations={peuples} noeuds={de("qui")} personnages={personnages} marques={marques} />
        )
      ) : null}
    </section>
  );
}

function Phrase({ texte, marques }: { texte: string | null; marques: ReadonlyMap<string, NatureMarquee> }) {
  if (!texte) return null;
  return (
    <p className="mt-3 max-w-[70ch] text-lg leading-relaxed break-words">
      <TexteMarque texte={texte} marques={marques} rendre={(partie) => partie} />
    </p>
  );
}

function QuandSimple({ evenements }: { evenements: readonly EvenementQuand[] }) {
  return (
    <section id="quand" className="ancre-jour mt-8 rounded-2xl bg-ciel px-4 py-5 sm:px-6" aria-labelledby="quand-titre">
      <h3 id="quand-titre" className="font-serif text-2xl">
        Quand
      </h3>
      <ol className="mt-4 max-w-[70ch] space-y-4">
        {evenements.map((evenement) => {
          const periode = libellePeriode(evenement.dateLibelle, evenement.debutAnnee, evenement.finAnnee);
          return (
            <li key={`${evenement.ordre}-${evenement.id}`} className="min-w-0 break-words">
              {periode ? <p className="text-sm text-terre">{periode}</p> : null}
              <p className="font-serif text-lg leading-snug">{evenement.titre}</p>
              {evenement.lieuNom ? <p className="text-sm text-mute">{evenement.lieuNom}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Quand({
  phrase,
  jalons,
  noeuds,
  marques,
}: {
  phrase: string | null;
  jalons: readonly JalonAffiche[];
  noeuds: readonly NoeudAffiche[];
  marques: ReadonlyMap<string, NatureMarquee>;
}) {
  return (
    <section id="quand" className="ancre-jour mt-8 rounded-2xl bg-ciel px-4 py-5 sm:px-6" aria-labelledby="quand-titre">
      <h3 id="quand-titre" className="font-serif text-2xl">
        Quand
      </h3>
      <Phrase texte={phrase} marques={marques} />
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
              {jalon.href && jalon.libelle ? (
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
      <Noeuds noeuds={noeuds} />
    </section>
  );
}

function Ou({
  phrase,
  cadrage,
  lieux,
  anneeLieux,
  noeuds,
  marques,
  lieuxSimples = null,
}: {
  phrase: string | null;
  cadrage: CadrageElement | null;
  lieux: CoucheLieux;
  anneeLieux: number | null;
  noeuds: readonly NoeudAffiche[];
  marques: ReadonlyMap<string, NatureMarquee>;
  lieuxSimples?: readonly LieuSimple[] | null;
}) {
  const emprise = empriseLieux(lieux);
  const dessine = aDeLaGeometrie(lieux) || cadrage != null;
  const sansPosition = lieux.lieux.filter((lieu) => lieu.typeGeo === "non_localisable");
  const annee = cadrage?.annee ?? anneeLieux ?? undefined;
  return (
    <section id="ou" className="ancre-jour mt-6 rounded-2xl bg-ciel px-4 py-5 sm:px-6" aria-labelledby="ou-titre">
      <h3 id="ou-titre" className="font-serif text-2xl">
        Où
      </h3>
      <Phrase texte={phrase} marques={marques} />
      {cadrage?.repriseSaison && !emprise ? <p className="mt-2 text-sm text-mute">Cadrée sur l’Égypte de la saison.</p> : null}
      {dessine ? (
        <div
          data-carte-jour
          className="mt-4 flex h-[min(32rem,calc(100dvh-12rem))] min-h-[18rem] max-w-full flex-col overflow-hidden rounded-2xl border border-ligne"
        >
          <CarteJour
            className="h-full min-h-0"
            annee={annee}
            bbox={emprise ?? cadrage?.bbox}
            curseur={false}
            empriseLieux={emprise}
            lieuxEpisode={lieux}
            referentiels={lieux.attributions}
          />
        </div>
      ) : lieux.lieux.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-ligne bg-papier px-4 py-6 text-mute" data-carte-absente>
          Carte à venir
        </p>
      ) : null}
      {lieux.trajets.some((trajet) => trajet.etapes.length > 1) ? (
        <ol className="mt-3 max-w-[70ch] space-y-1 text-sm" data-legende-trajet>
          {lieux.trajets.map((trajet) => (
            <li key={`${trajet.nom}-${trajet.ordre}`}>{libelleEtapes(trajet)}</li>
          ))}
        </ol>
      ) : null}
      {lieuxSimples ? (
        <ul className="mt-4 max-w-[70ch] space-y-2" data-lieux-simples>
          {lieuxSimples.map((lieu) => (
            <li key={`${lieu.ordre}-${lieu.nom}`} className="min-w-0 break-words">
              <span className="font-serif font-bold">{lieu.nom}</span>
              {lieu.situeDans ? <span className="text-sm text-mute"> · {lieu.situeDans}</span> : null}
            </li>
          ))}
        </ul>
      ) : sansPosition.length > 0 ? (
        <div className="mt-3 max-w-[70ch]" data-lieux-sans-position>
          <h4 className="font-serif text-lg">Lieux cités sans position connue</h4>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {sansPosition.map((lieu) => (
              <li key={lieu.id}>{lieu.nom}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <Noeuds noeuds={noeuds} enLien />
    </section>
  );
}

function Pourquoi({
  phrase,
  liens,
  noeuds,
  marques,
}: {
  phrase: string | null;
  liens: readonly LienCausal[];
  noeuds: readonly NoeudAffiche[];
  marques: ReadonlyMap<string, NatureMarquee>;
}) {
  return (
    <section id="pourquoi" className="ancre-jour mt-6 rounded-2xl bg-terre-clair px-4 py-5 sm:px-6" aria-labelledby="pourquoi-titre">
      <h3 id="pourquoi-titre" className="font-serif text-2xl">
        Pourquoi
      </h3>
      <Phrase texte={phrase} marques={marques} />
      <LiensCausaux liens={liens} noeuds={noeuds} />
      <Noeuds noeuds={noeuds} enLien titrePourRoleNul={noeuds.some((noeud) => noeud.couche == null)} />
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

function QuiSimple({ entites }: { entites: readonly EntiteQui[] }) {
  return (
    <section id="qui" className="ancre-jour mt-6 rounded-2xl bg-olivier-clair px-4 py-5 sm:px-6" aria-labelledby="qui-titre">
      <h3 id="qui-titre" className="font-serif text-2xl">
        Qui
      </h3>
      <ul className="mt-4 max-w-[70ch] space-y-4" data-personnages>
        {entites.map((entite) => {
          const periode = libellePeriode(entite.dateLibelle, entite.debutAnnee, entite.finAnnee);
          return (
            <li key={`${entite.ordre}-${entite.nom}`} className="min-w-0">
              <p className="font-serif text-lg leading-snug break-words">
                <span className="font-bold">{entite.nom}</span>
                {entite.type ? <span className="font-sans text-sm font-normal text-mute"> · {entite.type}</span> : null}
                {periode ? <span className="font-sans text-sm font-normal text-mute"> · {periode}</span> : null}
              </p>
              {entite.role ? <p className="mt-1 text-sm leading-relaxed break-words">{entite.role}</p> : null}
              {entite.membreDe ? <p className="mt-1 text-sm text-mute">Membre de {entite.membreDe}</p> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Qui({
  phrase,
  civilisations,
  noeuds,
  personnages,
  marques,
}: {
  phrase: string | null;
  civilisations: readonly CivilisationAffiche[];
  noeuds: readonly NoeudAffiche[];
  personnages: readonly PersonnageEpisode[];
  marques: ReadonlyMap<string, NatureMarquee>;
}) {
  const fiches = personnages.length > 0;
  return (
    <section id="qui" className="ancre-jour mt-6 rounded-2xl bg-olivier-clair px-4 py-5 sm:px-6" aria-labelledby="qui-titre">
      <h3 id="qui-titre" className="font-serif text-2xl">
        Qui
      </h3>
      {fiches ? <ListePersonnages personnages={personnages} /> : <Phrase texte={phrase} marques={marques} />}
      {!fiches && civilisations.length > 0 ? (
        <ul className="mt-4 max-w-[70ch] space-y-3">
          {civilisations.map((civilisation, index) => (
            <li key={`${civilisation.id}-${index}`} className="font-serif text-xl break-words">
              {civilisation.nom}
              {civilisation.fictif ? <span className="ml-2 text-sm text-mute">Exemple</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <Noeuds noeuds={noeuds} enLien />
    </section>
  );
}

function ListePersonnages({ personnages }: { personnages: readonly PersonnageEpisode[] }) {
  return (
    <ul className="mt-4 max-w-[70ch] space-y-4" data-personnages>
      {personnages.map((personnage) => (
        <li key={`${personnage.ordre}-${personnage.nom}`} className="min-w-0">
          <p className="font-serif text-lg leading-snug break-words">
            <span className="font-bold">{personnage.nom}</span>
            {personnage.epoque ? <span className="font-sans text-sm font-normal text-mute"> · {personnage.epoque}</span> : null}
          </p>
          {personnage.role ? <p className="mt-1 text-sm leading-relaxed break-words">{personnage.role}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function secondLigne(noeud: NoeudAffiche): string | null {
  if (noeud.description) return enonceAffiche(noeud.description);
  const relation = noeud.liens.find((lien) => lien.titre && lien.titre !== noeud.libelle)?.titre ?? null;
  return relation;
}

function Noeuds({
  noeuds,
  titrePourRoleNul = false,
  enLien = false,
}: {
  noeuds: readonly NoeudAffiche[];
  titrePourRoleNul?: boolean;
  enLien?: boolean;
}) {
  if (noeuds.length === 0) return null;
  const trier = (groupe: GroupeNoeud) => noeuds.filter((noeud) => noeud.groupe === groupe).sort((a, b) => a.ordre - b.ordre);
  const lies = trier("lie");
  const presents = [
    { id: "cause", titre: "Causes", liste: trier("cause") },
    { id: "consequence", titre: "Conséquences", liste: trier("consequence") },
    { id: "lie-couche", titre: null, liste: lies.filter((noeud) => noeud.couche != null) },
    {
      id: "lie",
      titre: titrePourRoleNul ? "Lié à" : null,
      liste: lies.filter((noeud) => noeud.couche == null),
    },
  ].filter((groupe) => groupe.liste.length > 0);
  return (
    <div className="mt-4 max-w-[70ch] space-y-4">
      {presents.map((groupe) => (
        <div key={groupe.id}>
          {groupe.titre ? <h4 className="font-serif text-xl">{groupe.titre}</h4> : null}
          <ul className="mt-3 space-y-3">
            {groupe.liste.map((noeud) => {
              if (enLien) return <NoeudLien key={noeud.id} noeud={noeud} />;
              const developpable = Boolean(noeud.description) || noeud.liens.length > 0 || noeud.fictif;
              return (
                <li key={noeud.id} className="min-w-0 rounded-xl border border-olivier bg-papier">
                  {developpable ? (
                    <details className="group">
                      <summary className="cursor-pointer list-none px-4 py-3 font-serif text-lg break-words [&::-webkit-details-marker]:hidden">
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">{noeud.libelle}</span>
                          <span aria-hidden="true" className="shrink-0 text-sm text-mute group-open:hidden">
                            Ouvrir
                          </span>
                        </span>
                      </summary>
                      <div className="space-y-3 px-4 pb-4 text-sm leading-relaxed">
                        {noeud.fictif ? <p className="text-mute">Exemple</p> : null}
                        {noeud.description ? <p>{enonceAffiche(noeud.description)}</p> : null}
                        {noeud.liens.length > 0 ? (
                          <ul className="space-y-1">
                            {noeud.liens.map((lien, index) => (
                              <li key={`${lien.href}-${index}`} className="min-w-0 break-words">
                                <Link href={lien.href} className="text-mer underline-offset-2 hover:underline">
                                  {lien.titre}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </details>
                  ) : (
                    <p className="px-4 py-3 font-serif text-lg break-words">{noeud.libelle}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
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
