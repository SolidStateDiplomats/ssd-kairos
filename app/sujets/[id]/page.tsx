import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sujetEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteAffichee } from "@/components/carte-affichee";
import { CarteEntiteFiche, CarteEvenementFiche, GrilleFiches } from "@/components/fiches-cartes";
import { Frise } from "@/components/frise";
import { LegendeCouleurs } from "@/components/legende-couleurs";
import { nomVisible, TEINTES_TYPE, type ElementPose, type MarqueurCarte } from "@/lib/affichage";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";
import { libelleEpoque, paragraphe, participantsDepuis, type Ligne } from "@/lib/fiches";

type Props = { params: Promise<{ id: string }> };

const GROUPES = [
  ["personne", "Personnes"],
  ["peuple", "Peuples"],
  ["institution", "Institutions"],
  ["lieu", "Lieux"],
] as const;

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sujet } = await sujetEnCache((await params).id);
  return { title: nomVisible(sujet?.titre) || "Introuvable" };
}

export default function PageSujet({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Sujet params={params} />
    </Suspense>
  );
}

async function Sujet({ params }: Props) {
  const id = (await params).id;
  const { sujet, entites, evenements, carte, frise, causes, connexions } = await sujetEnCache(id);
  if (!sujet || !nomVisible(sujet.titre)) notFound();
  const epoque = libelleEpoque(texte(sujet.epoque_libelle), entier(sujet.periode_debut), entier(sujet.periode_fin));
  const annee = entier(sujet.periode_debut);
  const marqueurs = marqueursDepuis(carte);
  const descriptions = descriptionsDepuis(entites, evenements, causes);
  const posee = friseDepuis(frise, descriptions);
  const causesVues = causes.map(causeDepuis).filter((cause) => cause.effet || cause.origine);
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm text-mute">
        <Link href={`/themes/${texte(sujet.theme_id)}`} className="text-mer underline-offset-2 hover:underline">
          {nomVisible(sujet.theme_titre, "Thème")}
        </Link>
        {entier(sujet.rang) != null ? ` › Sujet ${entier(sujet.rang)}` : " › Sujet"}
      </p>
      <nav className="mt-3 flex justify-between gap-3 text-sm" aria-label="Sujets voisins">
        {texte(sujet.sujet_precedent_id) ? (
          <Link href={`/sujets/${texte(sujet.sujet_precedent_id)}`} className="text-mer underline-offset-2 hover:underline">
            Sujet précédent
          </Link>
        ) : (
          <span />
        )}
        {texte(sujet.sujet_suivant_id) ? (
          <Link href={`/sujets/${texte(sujet.sujet_suivant_id)}`} className="text-mer underline-offset-2 hover:underline">
            Sujet suivant
          </Link>
        ) : (
          <span />
        )}
      </nav>
      {texte(sujet.visuel_url) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={texte(sujet.visuel_url)!} alt={nomVisible(sujet.visuel_alt, nomVisible(sujet.titre, ""))} className="mt-4 aspect-video w-full rounded-2xl bg-papier object-contain" />
      ) : null}
      <h1 className="mt-4 font-serif text-4xl leading-tight">{nomVisible(sujet.titre)}</h1>
      {texte(sujet.accroche) ? <p className="mt-3 text-lg text-mute">{texte(sujet.accroche)}</p> : null}
      <p className="mt-2 text-sm text-terre">{[epoque, texte(sujet.region_libelle)].filter(Boolean).join(" · ")}</p>
      <LegendeCouleurs />
      <div className="mt-6 max-w-[70ch] space-y-4 leading-relaxed">
        {paragraphe(texte(sujet.texte)).map((bloc) => (
          <p key={bloc.slice(0, 32)}>{bloc}</p>
        ))}
      </div>
      <h2 className="mt-10 font-serif text-2xl">Carte</h2>
      {marqueurs.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <div className="mt-4">
          <CarteAffichee annee={annee} features={marqueurs} />
          <p className="mt-2 text-sm text-mute">
            <span className="mr-3 inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-entite" /> Entité</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-evenement" /> Événement</span>
            <span className="ml-3">Les points plus gros sont des éléments clés.</span>
          </p>
        </div>
      )}
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      {posee.debut == null || posee.fin == null ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <Frise debut={posee.debut} fin={posee.fin} entites={posee.entites} evenements={posee.evenements} liens={posee.liens} titreBarres="Entités" />
      )}
      <section className="mt-10" id="dans-ce-sujet" aria-labelledby="dans-ce-sujet-titre">
        <h2 id="dans-ce-sujet-titre" className="font-serif text-2xl">
          Dans ce sujet
        </h2>
        {GROUPES.map(([type, titre]) => {
          const lignes = trierCles(entites.filter((ligne) => texte(ligne.type) === type));
          if (lignes.length === 0) return null;
          return (
            <div key={type} className="mt-6">
              <h3 className="font-serif text-xl">{titre}</h3>
              <GrilleFiches>
                {lignes.map((ligne) => (
                  <CarteEntiteFiche
                    key={texte(ligne.entite_id)}
                    id={texte(ligne.entite_id) ?? ""}
                    titre={texte(ligne.titre) ?? ""}
                    type={texte(ligne.type)}
                    date={texte(ligne.date_libelle)}
                    description={texte(ligne.description_courte)}
                    dimensions={lireDimensions(ligne.dimensions)}
                    principale={lireDimensionPrincipale(ligne.dimension_principale)}
                    fiabilite={texte(ligne.fiabilite)}
                    cle={ligne.element_cle === true}
                  />
                ))}
              </GrilleFiches>
            </div>
          );
        })}
        {evenements.length > 0 ? (
          <div className="mt-8">
            <h3 className="font-serif text-xl">Événements</h3>
            <GrilleFiches>
              {trierCles(evenements).map((ligne) => {
                const evenementId = texte(ligne.evenement_id) ?? "";
                return (
                  <CarteEvenementFiche
                    key={evenementId}
                    id={evenementId}
                    titre={texte(ligne.titre) ?? ""}
                    date={texte(ligne.date_libelle)}
                    description={texte(ligne.description_courte)}
                    dimensions={lireDimensions(ligne.dimensions)}
                    principale={lireDimensionPrincipale(ligne.dimension_principale)}
                    fiabilite={texte(ligne.fiabilite)}
                    cle={ligne.element_cle === true}
                    participants={participantsDepuis(ligne.participants).map((participant) => ({ id: participant.id, titre: participant.titre }))}
                    causes={causesVues
                      .filter((cause) => cause.effetId === evenementId)
                      .map((cause) => ({ id: cause.id, titre: cause.origine || cause.titre }))}
                  />
                );
              })}
            </GrilleFiches>
          </div>
        ) : null}
      </section>
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Causes</h2>
        {causesVues.length === 0 ? (
          <p className="mt-3 text-mute">Contenu en préparation.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {causesVues.map((cause) => (
              <li key={cause.id} className="rounded-2xl border border-cause/20 bg-cause-fond p-4 shadow-sm">
                <p className="text-sm leading-snug">
                  {cause.origineId ? (
                    <Link href={`/evenements/${cause.origineId}`} className="font-medium text-cause underline-offset-2 hover:underline">
                      {cause.origine}
                    </Link>
                  ) : (
                    <span className="font-medium text-cause">{cause.origine || cause.titre}</span>
                  )}
                  <span className="px-1 text-cause" aria-hidden>→</span>
                  {cause.effetId ? (
                    <Link href={`/evenements/${cause.effetId}`} className="font-medium text-cause underline-offset-2 hover:underline">
                      {cause.effet}
                    </Link>
                  ) : (
                    <span className="font-medium text-cause">{cause.effet}</span>
                  )}
                </p>
                {cause.texte ? <p className="mt-2 text-sm leading-relaxed">{cause.texte}</p> : null}
                {cause.date ? <p className="mt-1 text-xs text-mute">{cause.date}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Connexions lignes={connexions} />
    </article>
  );
}

function Connexions({ lignes }: { lignes: readonly Ligne[] }) {
  const groupes = new Map<string, Ligne[]>();
  for (const ligne of lignes) {
    const relation = nomVisible(ligne.relation, nomVisible(ligne.type, "lien"));
    const liste = groupes.get(relation) ?? [];
    liste.push(ligne);
    groupes.set(relation, liste);
  }
  const cles = [...groupes.keys()].sort((a, b) => a.localeCompare(b, "fr"));
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Connexions</h2>
      {cles.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        cles.map((relation) => (
          <div key={relation} className="mt-4">
            <h3 className="font-serif text-lg">{relation}</h3>
            <ul className="mt-2 space-y-2">
              {(groupes.get(relation) ?? []).map((ligne) => {
                const source = nomVisible(ligne.source_titre, "Entité");
                const cible = nomVisible(ligne.cible_titre, "Entité");
                return (
                  <li key={texte(ligne.connexion_id) ?? `${source}-${cible}`} className="text-sm leading-relaxed">
                    <LienEntite id={texte(ligne.source_id)} titre={source} type={texte(ligne.source_type)} hors={ligne.source_dans_sujet === false} />
                    <span> {nomVisible(ligne.relation, relation)} </span>
                    <LienEntite id={texte(ligne.cible_id)} titre={cible} type={texte(ligne.cible_type)} hors={ligne.cible_dans_sujet === false} />
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

function LienEntite({ id, titre, type, hors }: { id: string | null; titre: string; type: string | null; hors: boolean }) {
  const couleur = TEINTES_TYPE[type ?? ""] ?? "#2F5D8A";
  const nom = nomVisible(titre, "Entité");
  return (
    <span>
      {id ? (
        <Link href={`/entites/${id}`} className="font-medium underline-offset-2 hover:underline" style={{ color: couleur }}>
          {nom}
        </Link>
      ) : (
        <span style={{ color: couleur }}>{nom}</span>
      )}
      {hors ? <span className="ml-1 text-xs text-mute">hors de ce sujet</span> : null}
    </span>
  );
}

function marqueursDepuis(lignes: readonly Ligne[]): MarqueurCarte[] {
  return lignes.flatMap((ligne) => {
    const id = texte(ligne.id);
    const titre = nomVisible(ligne.titre);
    if (!id || !titre) return [];
    const genre = texte(ligne.element_type) === "evenement" ? "evenement" : "entite";
    return [
      {
        geojson: ligne.geojson ?? null,
        titre,
        href: genre === "evenement" ? `/evenements/${id}` : `/entites/${id}`,
        cle: ligne.element_cle === true,
        genre,
        latitude: nombre(ligne.latitude),
        longitude: nombre(ligne.longitude),
        localisation: texte(ligne.localisation),
      },
    ];
  });
}

function friseDepuis(lignes: readonly Ligne[], descriptions: ReadonlyMap<string, string | null>) {
  const debut = entier(lignes[0]?.sujet_debut_annee);
  const fin = entier(lignes[0]?.sujet_fin_annee);
  const entites: ElementPose[] = [];
  const evenements: ElementPose[] = [];
  const positions = new Map<string, number>();
  for (const ligne of lignes) {
    const type = texte(ligne.element_type);
    const id = texte(ligne.element_id);
    const titre = nomVisible(ligne.titre);
    const triDebut = entier(ligne.tri_debut);
    const triFin = entier(ligne.tri_fin) ?? triDebut;
    if (!type || !id || !titre || triDebut == null || triFin == null) continue;
    if (type === "evenement") positions.set(id, triDebut);
    const pose: ElementPose = {
      id,
      titre,
      href: type === "entite" ? `/entites/${id}` : type === "evenement" ? `/evenements/${id}` : `/evenements/${texte(ligne.evenement_id) ?? id}`,
      debut: triDebut,
      fin: triFin,
      hors: ligne.hors_periode_sujet === true,
      date: nomVisible(ligne.date_affichage, ""),
      description: descriptions.get(id) ?? texte(ligne.sous_titre),
      cle: ligne.element_cle === true,
      dateOrigine: texte(ligne.date_origine),
    };
    if (type === "entite") entites.push(pose);
    if (type === "evenement") evenements.push(pose);
  }
  const liens = lignes.flatMap((ligne) => {
    if (texte(ligne.element_type) !== "cause") return [];
    const id = texte(ligne.element_id);
    const titre = nomVisible(ligne.titre);
    const de = entier(ligne.tri_debut);
    const effet = texte(ligne.evenement_id);
    const vers = effet ? positions.get(effet) : null;
    if (!id || !titre || de == null || vers == null) return [];
    return [{ id, de, vers, titre, href: effet ? `/evenements/${effet}` : `/evenements/${id}`, hors: ligne.hors_periode_sujet === true, date: nomVisible(ligne.date_affichage, "") }];
  });
  return { debut, fin, entites, evenements, liens };
}

function descriptionsDepuis(entites: readonly Ligne[], evenements: readonly Ligne[], causes: readonly Ligne[]) {
  const descriptions = new Map<string, string | null>();
  for (const ligne of entites) {
    const id = texte(ligne.entite_id);
    if (id) descriptions.set(id, texte(ligne.description_courte));
  }
  for (const ligne of evenements) {
    const id = texte(ligne.evenement_id);
    if (id) descriptions.set(id, texte(ligne.description_courte));
  }
  for (const ligne of causes) {
    const id = texte(ligne.cause_id);
    if (id) descriptions.set(id, texte(ligne.texte));
  }
  return descriptions;
}

function causeDepuis(ligne: Ligne) {
  return {
    id: texte(ligne.cause_id) ?? nomVisible(ligne.titre, "cause"),
    titre: nomVisible(ligne.titre, "Cause"),
    texte: texte(ligne.texte),
    date: texte(ligne.date_libelle),
    origine: nomVisible(ligne.evenement_cause_titre, nomVisible(ligne.titre, "")),
    origineId: texte(ligne.evenement_cause_id),
    effet: nomVisible(ligne.evenement_titre, "Événement"),
    effetId: texte(ligne.evenement_id),
  };
}

function trierCles(lignes: Ligne[]): Ligne[] {
  return [...lignes].sort((a, b) => Number(b.element_cle === true) - Number(a.element_cle === true) || (entier(a.ordre) ?? 0) - (entier(b.ordre) ?? 0));
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return Math.trunc(valeur);
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Math.trunc(Number(valeur));
  return null;
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}
