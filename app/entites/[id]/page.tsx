import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { entiteEnCache, nomsEntiteEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { RetourListe } from "@/components/retour-liste";
import { Descriptions, LiensThemesSujets, ListeSources } from "@/components/bloc-fiche";
import { CarteAffichee } from "@/components/carte-affichee";
import { ChronologieNoms } from "@/components/chronologie-noms";
import { MiniCarteChargee } from "@/components/mini-carte-chargee";
import { Frise } from "@/components/frise";
import { nomVisible } from "@/lib/affichage";
import { dateAffichee } from "@/lib/annees";
import { sansInterp, TexteInterp } from "@/lib/interp";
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
import { pointDepuisGeojson, type NomDate } from "@/lib/noms-fiches";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fiche = await entiteEnCache((await params).id);
  return { title: sansInterp(texte(fiche?.titre)) || "Introuvable" };
}

export default function PageEntite({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Fiche params={params} />
    </Suspense>
  );
}

async function Fiche({ params }: Props) {
  const id = (await params).id;
  const [ligne, nomsBruts] = await Promise.all([entiteEnCache(id), nomsEntiteEnCache(id)]);
  if (!ligne || !texte(ligne.titre)) notFound();
  const titre = texte(ligne.titre)!;
  const geo = geometrieAffichee(ligne);
  const point =
    nombre(ligne.latitude) != null && nombre(ligne.longitude) != null
      ? { latitude: nombre(ligne.latitude)!, longitude: nombre(ligne.longitude)! }
      : pointDepuisGeojson(geo);
  const noms: NomDate[] = nomsBruts.flatMap((nom) => {
    const libelle = texte(nom.nom);
    if (!libelle) return [];
    return [
      {
        nom: libelle,
        langue: texte(nom.langue),
        debutAnnee: entier(nom.debut_annee),
        finAnnee: entier(nom.fin_annee),
        approximatif: nom.approximatif === true,
      },
    ];
  });
  const evenements = evenementsLiesDepuis(ligne.evenements);
  const epoque = dateAffichee(
    texte(ligne.date_libelle) ?? libelleEpoque(null, entier(ligne.debut_annee), entier(ligne.fin_annee)),
    ligne.approximatif === true,
  );
  const wikidata = identifiant(ligne.wikidata_id);
  const geonames = identifiant(ligne.geonames_id);
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <p className="text-sm">
        <RetourListe href="/entites" libelle="Toutes les entités" cle="kairos-entites" />
      </p>
      <p className="mt-2 text-sm text-terre">{typeEntite(texte(ligne.type))}</p>
      <h1 className="mt-1 font-serif text-4xl leading-tight">
        <TexteInterp texte={titre} />
      </h1>
      {epoque ? <p className="mt-2 text-sm text-mute">{epoque}</p> : null}
      <EtiquettesDimensions dimensions={lireDimensions(ligne.dimensions)} principale={lireDimensionPrincipale(ligne.dimension_principale)} />
      <MarqueFiabilite valeur={texte(ligne.fiabilite)} />
      <Descriptions courte={texte(ligne.description_courte)} longue={texte(ligne.description_longue)} />
      <ChronologieNoms noms={noms} />
      {point ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Localisation</h2>
          <MiniCarteChargee latitude={point.latitude} longitude={point.longitude} titre={sansInterp(titre)} />
        </>
      ) : null}
      {geo && texte(ligne.localisation) !== "point" ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Carte</h2>
          <CarteAffichee
            annee={entier(ligne.debut_annee)}
            features={[{ geojson: geo, titre, href: null, cle: true, genre: "entite", latitude: nombre(ligne.latitude), longitude: nombre(ligne.longitude), localisation: texte(ligne.localisation), sousType: typeEntite(texte(ligne.type)), date: epoque, resume: texte(ligne.description_courte) }]}
          />
        </>
      ) : null}
      <FriseEntite titre={titre} id={texte(ligne.entite_id) ?? ""} debut={entier(ligne.debut_annee)} fin={entier(ligne.fin_annee)} date={epoque} evenements={evenements} />
      <h2 className="mt-10 font-serif text-2xl">Événements</h2>
      {evenements.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <>
          <ul className="mt-3 space-y-3">
            {evenements.map((evenement) => (
              <li key={evenement.id}>
                <Link href={`/evenements/${evenement.id}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                  <TexteInterp texte={evenement.titre} />
                </Link>
                {evenement.dateLibelle ? <span className="text-sm text-mute"> · {evenement.dateLibelle}</span> : null}
                {evenement.role ? <span className="text-sm text-mute"> · {libelleRole(evenement.role)}</span> : null}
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

function FriseEntite({
  titre,
  id,
  debut,
  fin,
  date,
  evenements,
}: {
  titre: string;
  id: string;
  debut: number | null;
  fin: number | null;
  date: string | null;
  evenements: readonly { id: string; titre: string; dateLibelle: string | null; debutAnnee: number | null; finAnnee: number | null }[];
}) {
  const points = evenements.flatMap((evenement) =>
    evenement.debutAnnee == null
      ? []
      : [
          {
            id: evenement.id,
            titre: nomVisible(evenement.titre, "Événement"),
            href: `/evenements/${evenement.id}`,
            debut: evenement.debutAnnee,
            fin: evenement.finAnnee ?? evenement.debutAnnee,
            hors: false,
            date: evenement.dateLibelle ?? "",
            description: null,
            cle: false,
          },
        ],
  );
  const barres =
    debut == null
      ? []
      : [
          {
            id,
            titre: nomVisible(titre, "Entité"),
            href: `/entites/${id}`,
            debut,
            fin: fin ?? debut,
            hors: false,
            date: date ?? "",
            description: null,
            cle: false,
          },
        ];
  const annees = [...barres.flatMap((barre) => [barre.debut, barre.fin]), ...points.flatMap((point) => [point.debut, point.fin])];
  if (annees.length === 0) return null;
  return (
    <>
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <Frise debut={Math.min(...annees)} fin={Math.max(...annees)} barres={barres} points={points} titreBarres="Entité" />
    </>
  );
}

function typeEntite(type: string | null): string | null {
  if (type === "institution") return "organisation";
  return type;
}

function libelleRole(role: string | null): string | null {
  if (!role) return null;
  if (role === "lieu") return "lieu de l'événement";
  const connus: Record<string, string> = { acteur: "acteur", temoin: "témoin", victime: "victime", organisateur: "organisateur" };
  return connus[role] ?? role.replaceAll("_", " ");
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
