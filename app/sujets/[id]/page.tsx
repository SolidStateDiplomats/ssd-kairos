import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connexionsEnCache, sujetEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteGeo } from "@/components/carte-geo";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { FriseSimple } from "@/components/frise-simple";
import { lireDatesCarte } from "@/lib/donnees";
import { libelleConnexion } from "@/lib/themes";
import { geometrieAffichee, libelleEpoque, paragraphe, participantsDepuis, type Ligne } from "@/lib/fiches";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

const GROUPES = [
  ["personne", "Personnes"],
  ["peuple", "Peuples"],
  ["institution", "Institutions"],
  ["lieu", "Lieux"],
] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sujet } = await sujetEnCache((await params).id);
  return { title: texte(sujet?.titre) ?? "Introuvable" };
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
  const { sujet, entites, evenements } = await sujetEnCache(id);
  if (!sujet || !texte(sujet.titre)) notFound();
  const noms = new Map(entites.map((ligne) => [texte(ligne.entite_id), texte(ligne.titre)]));
  const connexions = await connexionsEnCache(entites.flatMap((ligne) => (texte(ligne.entite_id) ? [texte(ligne.entite_id)!] : [])));
  const epoque = libelleEpoque(texte(sujet.epoque_libelle), entier(sujet.periode_debut), entier(sujet.periode_fin));
  const bbox = boite(sujet);
  const annee = await anneeDeCarte(entier(sujet.periode_debut), entier(sujet.periode_fin));
  const features = [
    ...entites.flatMap((ligne) => featureDe(ligne, `/entites/${texte(ligne.entite_id)}`)),
    ...evenements.flatMap((ligne) => featureDe(ligne, `/evenements/${texte(ligne.evenement_id)}`)),
  ];
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <p className="text-sm text-mute">
        <Link href={`/themes/${texte(sujet.theme_id)}`} className="text-mer underline-offset-2 hover:underline">
          {texte(sujet.theme_titre) ?? "Thème"}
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
        <img src={texte(sujet.visuel_url)!} alt="" className="mt-4 aspect-video w-full rounded-2xl bg-papier object-contain" />
      ) : null}
      <h1 className="mt-4 font-serif text-4xl leading-tight">{texte(sujet.titre)}</h1>
      {texte(sujet.accroche) ? <p className="mt-3 text-lg text-mute">{texte(sujet.accroche)}</p> : null}
      <p className="mt-2 text-sm text-terre">{[epoque, texte(sujet.region_libelle)].filter(Boolean).join(" · ")}</p>
      <div className="mt-6 max-w-[70ch] space-y-4 leading-relaxed">
        {paragraphe(texte(sujet.texte)).map((bloc) => (
          <p key={bloc.slice(0, 32)}>{bloc}</p>
        ))}
      </div>
      <h2 className="mt-10 font-serif text-2xl">Carte</h2>
      {features.length === 0 && !bbox ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <div className="mt-4">
          <CarteGeo annee={annee} bbox={bbox} features={features} />
        </div>
      )}
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <FriseSimple
        debut={entier(sujet.periode_debut)}
        fin={entier(sujet.periode_fin)}
        evenements={evenements.flatMap((ligne) => pointFrise(ligne, "evenement"))}
        entites={entites.flatMap((ligne) => pointFrise(ligne, "entite"))}
        sansDate={[...entites, ...evenements].flatMap((ligne) =>
          entier(ligne.debut_annee) == null && entier(ligne.fin_annee) == null ? pointFrise(ligne, texte(ligne.evenement_id) ? "evenement" : "entite") : [],
        )}
      />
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
              <ul className="mt-2 space-y-3">
                {lignes.map((ligne) => (
                  <li key={texte(ligne.entite_id)} className="min-w-0 break-words">
                    <Link href={`/entites/${texte(ligne.entite_id)}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                      {texte(ligne.titre)}
                    </Link>
                    {ligne.element_cle === true ? <span className="ml-2 text-xs text-terre">clé</span> : null}
                    <EtiquettesDimensions dimensions={lireDimensions(ligne.dimensions)} principale={lireDimensionPrincipale(ligne.dimension_principale)} />
                    {texte(ligne.description_courte) ? <p className="text-sm text-mute">{texte(ligne.description_courte)}</p> : null}
                    <MarqueFiabilite valeur={texte(ligne.fiabilite)} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {evenements.length > 0 ? (
          <div className="mt-6">
            <h3 className="font-serif text-xl">Événements</h3>
            <ul className="mt-2 space-y-3">
              {trierCles(evenements).map((ligne) => (
                <li key={texte(ligne.evenement_id)} className="min-w-0 break-words">
                  <Link href={`/evenements/${texte(ligne.evenement_id)}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                    {texte(ligne.titre)}
                  </Link>
                  {ligne.element_cle === true ? <span className="ml-2 text-xs text-terre">clé</span> : null}
                  {texte(ligne.date_libelle) ? <span className="text-sm text-mute"> · {texte(ligne.date_libelle)}</span> : null}
                  {texte(ligne.description_courte) ? <p className="text-sm leading-relaxed">{texte(ligne.description_courte)}</p> : null}
                  <EtiquettesDimensions dimensions={lireDimensions(ligne.dimensions)} principale={lireDimensionPrincipale(ligne.dimension_principale)} />
                  {participantsDepuis(ligne.participants).length > 0 ? (
                    <p className="text-sm text-mute">
                      {participantsDepuis(ligne.participants).map((participant, index) => (
                        <span key={participant.id}>
                          {index > 0 ? ", " : ""}
                          <Link href={`/entites/${participant.id}`} className="text-mer underline-offset-2 hover:underline">
                            {participant.titre}
                          </Link>
                          {participant.role ? ` (${participant.role})` : ""}
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {entier(ligne.nb_causes) ? (
                    <p className="text-sm">
                      <Link href={`/evenements/${texte(ligne.evenement_id)}`} className="text-mer underline-offset-2 hover:underline">
                        causes ({entier(ligne.nb_causes)})
                      </Link>
                    </p>
                  ) : null}
                  <MarqueFiabilite valeur={texte(ligne.fiabilite)} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {connexions.length > 0 ? (
          <details className="mt-6">
            <summary className="cursor-pointer font-serif text-xl">Connexions du sujet</summary>
            <ul className="mt-3 space-y-2 text-sm">
              {connexions.map((ligne) => (
                <li key={texte(ligne.id)}>
                  {noms.get(texte(ligne.de_id)) ?? texte(ligne.de_id)} {libelleConnexion(texte(ligne.type) ?? "")}{" "}
                  {noms.get(texte(ligne.vers_id)) ?? texte(ligne.vers_id)}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>
    </article>
  );
}

function featureDe(ligne: Ligne, href: string) {
  const geo = geometrieAffichee(ligne);
  if (!geo) return [];
  return [{ geojson: geo, titre: texte(ligne.titre) ?? "", href, cle: ligne.element_cle === true }];
}

async function anneeDeCarte(debut: number | null, fin: number | null): Promise<number | null> {
  if (debut != null) return debut;
  const dates = await lireDatesCarte();
  if (!dates.ok || dates.donnees.length === 0) return fin;
  const cible = fin ?? 0;
  return dates.donnees.reduce((meilleure, date) =>
    Math.abs(date.annee - cible) < Math.abs(meilleure - cible) ? date.annee : meilleure,
  dates.donnees[0].annee);
}

function pointFrise(ligne: Ligne, genre: "entite" | "evenement") {
  const id = texte(genre === "entite" ? ligne.entite_id : ligne.evenement_id);
  const titre = texte(ligne.titre);
  if (!id || !titre) return [];
  return [
    {
      id,
      titre,
      href: genre === "entite" ? `/entites/${id}` : `/evenements/${id}`,
      debut: entier(ligne.debut_annee),
      fin: entier(ligne.fin_annee),
      couleur: lireDimensionPrincipale(ligne.dimension_principale),
    },
  ];
}

function trierCles(lignes: Ligne[]): Ligne[] {
  return [...lignes].sort((a, b) => Number(b.element_cle === true) - Number(a.element_cle === true) || (entier(a.ordre) ?? 0) - (entier(b.ordre) ?? 0));
}

function boite(ligne: Ligne): [number, number, number, number] | null {
  const ouest = nombre(ligne.ouest);
  const sud = nombre(ligne.sud);
  const est = nombre(ligne.est);
  const nord = nombre(ligne.nord);
  if (ouest == null || sud == null || est == null || nord == null) return null;
  return [ouest, sud, est, nord];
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
