import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { entitesThemesEnCache, sujetEnCache, themeEnCache, themesEnCache } from "@/app/fiches-cache";
import { lireDatesCarte } from "@/lib/donnees";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteAffichee } from "@/components/carte-affichee";
import { CarteEntiteFiche, CarteEvenementFiche, GrilleFiches } from "@/components/fiches-cartes";
import { Frise } from "@/components/frise";
import { LegendeCouleurs } from "@/components/legende-couleurs";
import { NavigationSujetBas, NavigationSujetHaut } from "@/components/navigation-sujet";
import { SuiviSujet } from "@/components/suivi-sujet";
import { ThemesLies } from "@/components/themes-lies";
import { nomVisible, TEINTES_TYPE, type ElementPose, type MarqueurCarte } from "@/lib/affichage";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";
import { dateAffichee } from "@/lib/annees";
import { sansInterp, TexteInterp } from "@/lib/interp";
import { libelleEpoque, paragraphe, participantsDepuis, type Ligne } from "@/lib/fiches";
import { navigationSujets } from "@/lib/navigation-sujets";
import { sourcesThemesLies, themesLies } from "@/lib/themes-lies";

type Props = { params: Promise<{ id: string }> };

const GROUPES = [
  ["personne", "Personnes"],
  ["peuple", "Peuples"],
  ["organisation", "Organisations"],
  ["lieu", "Lieux"],
] as const;

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sujet } = await sujetEnCache((await params).id);
  return { title: sansInterp(nomVisible(sujet?.titre)) || "Introuvable" };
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
  const { sujet, entites, evenements, carte, frise, connexions } = await sujetEnCache(id);
  if (!sujet || !nomVisible(sujet.titre)) notFound();
  const epoque = dateAffichee(
    libelleEpoque(texte(sujet.epoque_libelle), entier(sujet.periode_debut), entier(sujet.periode_fin)),
    sujet.approximatif === true,
  );
  const annee = entier(sujet.periode_debut);
  const finPeriode = entier(sujet.periode_fin);
  const marqueurs = marqueursDepuis(carte);
  const descriptions = descriptionsDepuis(entites, evenements);
  const posee = friseDepuis(frise, descriptions);
  const causesMacro = macrosDepuis(sujet.causes_macro);
  const consequencesMacro = macrosDepuis(sujet.consequences_macro);
  const themeId = texte(sujet.theme_id);
  const [datesCarte, theme, themesPublies] = await Promise.all([
    lireDatesCarte(),
    themeId ? themeEnCache(themeId) : Promise.resolve(null),
    themesEnCache(),
  ]);
  if (!datesCarte.ok) throw new Error("Dates de carte indisponibles.");
  const anneesSnapshots = datesCarte.donnees.map((date) => date.annee);
  const navigation = navigationSujets(theme?.sujets ?? [], id);
  const themeTitre = theme?.titre ?? nomVisible(sujet.theme_titre, "Thème");
  const liensThemes = themeId
    ? themesLies(themeId, sourcesThemesLies(themesPublies, await entitesThemesEnCache(themesPublies.map((item) => item.id))))
    : [];
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {themeId ? <NavigationSujetHaut themeId={themeId} themeTitre={themeTitre} navigation={navigation} /> : null}
      {texte(sujet.visuel_url) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={texte(sujet.visuel_url)!} alt={sansInterp(nomVisible(sujet.visuel_alt, nomVisible(sujet.titre, "")))} className="mt-4 aspect-video w-full rounded-2xl bg-papier object-contain" />
      ) : null}
      <h1 className="mt-4 font-serif text-4xl leading-tight">
        <TexteInterp texte={nomVisible(sujet.titre)} />
      </h1>
      {texte(sujet.accroche) ? (
        <p className="mt-3 text-lg text-mute">
          <TexteInterp texte={texte(sujet.accroche)} />
        </p>
      ) : null}
      <p className="mt-2 text-sm text-terre">{[epoque, texte(sujet.region_libelle)].filter(Boolean).join(" · ")}</p>
      <SuiviSujet id={id} titre={nomVisible(sujet.titre)} themeId={themeId ?? ""} themeTitre={themeTitre} />
      <LegendeCouleurs />
      <div className="mt-6 max-w-[70ch] space-y-4 leading-relaxed">
        {paragraphe(texte(sujet.texte)).map((bloc, index) => (
          <p key={index}>
            <TexteInterp texte={bloc} />
          </p>
        ))}
      </div>
      {causesMacro.length > 0 || consequencesMacro.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {causesMacro.length > 0 ? <BlocMacro titre="Causes" items={causesMacro} vert /> : null}
          {consequencesMacro.length > 0 ? <BlocMacro titre="Conséquences" items={consequencesMacro} /> : null}
        </div>
      ) : null}
      <h2 className="mt-10 font-serif text-2xl">Carte</h2>
      {marqueurs.length === 0 && annee == null && finPeriode == null ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <div className="mt-4">
          <CarteAffichee
            annee={annee}
            features={marqueurs}
            sujet={{ debut: annee, fin: finPeriode, dates: anneesSnapshots }}
          />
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
        <Frise debut={posee.debut} fin={posee.fin} entites={posee.entites} evenements={posee.evenements} titreBarres="Entités" />
      )}
      {entites.length > 0 ? (
        <details className="mt-10 rounded-2xl border border-ligne bg-ciel px-4 py-3">
          <summary className="cursor-pointer font-serif text-2xl">Entités liées ({entites.length})</summary>
          {GROUPES.map(([type, titre]) => {
            const lignes = trierCles(entites.filter((ligne) => typeEntite(texte(ligne.type)) === type));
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
                      type={typeEntite(texte(ligne.type))}
                      date={dateAffichee(texte(ligne.date_libelle), ligne.approximatif === true)}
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
        </details>
      ) : null}
      {evenements.length > 0 ? (
        <details className="mt-4 rounded-2xl border border-ligne bg-ciel px-4 py-3">
          <summary className="cursor-pointer font-serif text-2xl">Événements liés ({evenements.length})</summary>
          <div className="mt-4">
            <GrilleFiches>
              {trierCles(evenements).map((ligne) => {
                const evenementId = texte(ligne.evenement_id) ?? "";
                return (
                  <CarteEvenementFiche
                    key={evenementId}
                    id={evenementId}
                    titre={texte(ligne.titre) ?? ""}
                    date={dateAffichee(texte(ligne.date_libelle), ligne.approximatif === true)}
                    description={texte(ligne.description_courte)}
                    dimensions={lireDimensions(ligne.dimensions)}
                    principale={lireDimensionPrincipale(ligne.dimension_principale)}
                    fiabilite={texte(ligne.fiabilite)}
                    cle={ligne.element_cle === true}
                    participants={participantsDepuis(ligne.participants).map((participant) => ({ id: participant.id, titre: participant.titre }))}
                  />
                );
              })}
            </GrilleFiches>
          </div>
        </details>
      ) : null}
      <Connexions lignes={connexions} />
      <ThemesLies themes={liensThemes} />
      <div id="fin-lecture-sujet" className="h-px" aria-hidden />
      {themeId ? <NavigationSujetBas themeId={themeId} themeTitre={themeTitre} navigation={navigation} /> : null}
    </article>
  );
}

function BlocMacro({ titre, items, vert = false }: { titre: string; items: readonly { titre: string; texte: string | null }[]; vert?: boolean }) {
  return (
    <section>
      <h2 className="font-serif text-2xl" style={vert ? { color: "#3F7D58" } : undefined}>
        {titre}
      </h2>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.titre}>
            <p className="font-semibold" style={vert ? { color: "#3F7D58" } : undefined}>
              <TexteInterp texte={item.titre} />
            </p>
            {item.texte ? (
              <p className="mt-1 text-sm leading-relaxed">
                <TexteInterp texte={item.texte} />
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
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
          <TexteInterp texte={nom} />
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
        sousType: texte(ligne.entite_type) ?? texte(ligne.type),
        date: dateAffichee(
          texte(ligne.date_libelle) ?? libelleEpoque(null, entier(ligne.annee) ?? entier(ligne.debut_annee), entier(ligne.fin_annee)),
          ligne.approximatif === true,
        ),
      },
    ];
  });
}

function friseDepuis(lignes: readonly Ligne[], descriptions: ReadonlyMap<string, string | null>) {
  const debut = entier(lignes[0]?.sujet_debut_annee);
  const fin = entier(lignes[0]?.sujet_fin_annee);
  const entites: ElementPose[] = [];
  const evenements: ElementPose[] = [];
  for (const ligne of lignes) {
    const type = texte(ligne.element_type);
    const id = texte(ligne.element_id);
    const titre = nomVisible(ligne.titre);
    const triDebut = entier(ligne.tri_debut);
    const triFin = entier(ligne.tri_fin) ?? triDebut;
    if (type !== "entite" && type !== "evenement") continue;
    if (!id || !titre || triDebut == null || triFin == null) continue;
    const pose: ElementPose = {
      id,
      titre,
      href: type === "entite" ? `/entites/${id}` : `/evenements/${id}`,
      debut: triDebut,
      fin: triFin,
      hors: ligne.hors_periode_sujet === true,
      date: dateAffichee(nomVisible(ligne.date_affichage, ""), ligne.approximatif === true) ?? "",
      description: descriptions.get(id) ?? texte(ligne.sous_titre),
      cle: ligne.element_cle === true,
      dateOrigine: texte(ligne.date_origine),
    };
    if (type === "entite") entites.push(pose);
    if (type === "evenement") evenements.push(pose);
  }
  return { debut, fin, entites, evenements };
}

function descriptionsDepuis(entites: readonly Ligne[], evenements: readonly Ligne[]) {
  const descriptions = new Map<string, string | null>();
  for (const ligne of entites) {
    const id = texte(ligne.entite_id);
    if (id) descriptions.set(id, texte(ligne.description_courte));
  }
  for (const ligne of evenements) {
    const id = texte(ligne.evenement_id);
    if (id) descriptions.set(id, texte(ligne.description_courte));
  }
  return descriptions;
}

function macrosDepuis(valeur: unknown): { titre: string; texte: string | null }[] {
  const brut = Array.isArray(valeur) ? valeur : [];
  return brut.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Ligne;
    const titre = nomVisible(ligne.titre);
    if (!titre) return [];
    return [{ titre, texte: texte(ligne.texte) }];
  });
}

function typeEntite(type: string | null): string | null {
  if (type === "institution") return "organisation";
  return type;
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
