import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { entiteEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { Descriptions, LiensThemesSujets, ListeSources } from "@/components/bloc-fiche";
import { CarteAffichee } from "@/components/carte-affichee";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";
import {
  evenementsLiesDepuis,
  geometrieAffichee,
  libelleEpoque,
  sourcesDepuis,
  sujetsLiensDepuis,
  themesDepuis,
} from "@/lib/fiches";
import { libelleRole } from "@/lib/themes";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fiche = await entiteEnCache((await params).id);
  return { title: texte(fiche?.titre) ?? "Introuvable" };
}

export default function PageEntite({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Fiche params={params} />
    </Suspense>
  );
}

async function Fiche({ params }: Props) {
  const ligne = await entiteEnCache((await params).id);
  if (!ligne || !texte(ligne.titre)) notFound();
  const titre = texte(ligne.titre)!;
  const geo = geometrieAffichee(ligne);
  const evenements = evenementsLiesDepuis(ligne.evenements);
  const epoque = texte(ligne.date_libelle) ?? libelleEpoque(null, entier(ligne.debut_annee), entier(ligne.fin_annee));
  const wikidata = identifiant(ligne.wikidata_id);
  const geonames = identifiant(ligne.geonames_id);
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <p className="text-sm text-terre">{texte(ligne.type)}</p>
      <h1 className="mt-1 font-serif text-4xl leading-tight">{titre}</h1>
      {epoque ? <p className="mt-2 text-sm text-mute">{epoque}</p> : null}
      <EtiquettesDimensions dimensions={lireDimensions(ligne.dimensions)} principale={lireDimensionPrincipale(ligne.dimension_principale)} />
      <MarqueFiabilite valeur={texte(ligne.fiabilite)} />
      <Descriptions courte={texte(ligne.description_courte)} longue={texte(ligne.description_longue)} />
      {geo ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Carte</h2>
          <CarteAffichee
            annee={entier(ligne.debut_annee)}
            features={[{ geojson: geo, titre, href: null, cle: true, genre: "entite", latitude: nombre(ligne.latitude), longitude: nombre(ligne.longitude), localisation: texte(ligne.localisation) }]}
          />
        </>
      ) : null}
      <h2 className="mt-10 font-serif text-2xl">Événements</h2>
      {evenements.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <>
          <ul className="mt-3 space-y-3">
            {evenements.map((evenement) => (
              <li key={evenement.id}>
                <Link href={`/evenements/${evenement.id}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                  {evenement.titre}
                </Link>
                {evenement.dateLibelle ? <span className="text-sm text-mute"> · {evenement.dateLibelle}</span> : null}
                {evenement.role ? (
                  <span className="text-sm text-mute"> · {evenement.role === "lieu" ? "lieu de l'événement" : libelleRole(evenement.role)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
      <LiensThemesSujets themes={themesDepuis(ligne.themes)} sujets={sujetsLiensDepuis(ligne.sujets)} />
      {wikidata || geonames ? (
        <p className="mt-8 flex flex-wrap gap-4 text-sm">
          {wikidata ? (
            <a href={`https://www.wikidata.org/wiki/${wikidata}`} className="text-mer underline-offset-2 hover:underline">
              Wikidata
            </a>
          ) : null}
          {geonames ? (
            <a href={`https://www.geonames.org/${geonames}`} className="text-mer underline-offset-2 hover:underline">
              GeoNames
            </a>
          ) : null}
        </p>
      ) : null}
      <ListeSources sources={sourcesDepuis(ligne.sources)} />
    </article>
  );
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return Math.trunc(valeur);
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Math.trunc(Number(valeur));
  return null;
}

function identifiant(valeur: unknown): string | null {
  const propre = texte(valeur);
  if (!propre || !/^[\w.-]+$/.test(propre)) return null;
  return propre;
}
