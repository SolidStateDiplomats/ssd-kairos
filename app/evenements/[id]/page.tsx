import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { evenementEnCache, pointEntiteEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { RetourListe } from "@/components/retour-liste";
import { Descriptions, LiensThemesSujets, ListeSources } from "@/components/bloc-fiche";
import { CarteAffichee } from "@/components/carte-affichee";
import { MiniCarteChargee } from "@/components/mini-carte-chargee";
import { Frise } from "@/components/frise";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { nomVisible } from "@/lib/affichage";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";
import { dateAffichee } from "@/lib/annees";
import { sansInterp, TexteInterp } from "@/lib/interp";
import { geometrieAffichee, libelleEpoque, participantsDepuis, sourcesDepuis, sujetsLiensDepuis, themesDepuis } from "@/lib/fiches";
import { pointDepuisGeojson } from "@/lib/noms-fiches";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fiche = await evenementEnCache((await params).id);
  return { title: sansInterp(texte(fiche?.titre)) || "Introuvable" };
}

export default function PageEvenement({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Fiche params={params} />
    </Suspense>
  );
}

async function Fiche({ params }: Props) {
  const fiche = await evenementEnCache((await params).id);
  if (!fiche || !texte(fiche.titre)) notFound();
  const titre = texte(fiche.titre)!;
  const participants = participantsDepuis(fiche.participants);
  const geo = geometrieAffichee(fiche);
  const lieuId = texte(fiche.lieu_id);
  const lieu =
    nombre(fiche.latitude) == null && nombre(fiche.longitude) == null && lieuId ? await pointEntiteEnCache(lieuId) : null;
  const point =
    nombre(fiche.latitude) != null && nombre(fiche.longitude) != null
      ? { latitude: nombre(fiche.latitude)!, longitude: nombre(fiche.longitude)! }
      : lieu && nombre(lieu.latitude) != null && nombre(lieu.longitude) != null
        ? { latitude: nombre(lieu.latitude)!, longitude: nombre(lieu.longitude)! }
        : pointDepuisGeojson(geo ?? (lieu ? geometrieAffichee(lieu) : null));
  const features = [
    ...(geo
      ? [{ geojson: geo, titre: nomVisible(fiche.lieu_titre, titre), href: lieuId ? `/entites/${lieuId}` : null, cle: true, genre: "evenement" as const, latitude: nombre(fiche.latitude), longitude: nombre(fiche.longitude), localisation: texte(fiche.localisation), date: dateAffichee(texte(fiche.date_libelle) ?? libelleEpoque(null, entier(fiche.debut_annee), entier(fiche.fin_annee)), fiche.approximatif === true), resume: texte(fiche.description_courte) }]
      : []),
    ...participants.flatMap((participant) =>
      participant.geojson
        ? [{ geojson: participant.geojson, titre: nomVisible(participant.titre, "Entité"), href: `/entites/${participant.id}`, cle: participant.id === lieuId, genre: "entite" as const }]
        : [],
    ),
  ];
  const epoque = dateAffichee(
    texte(fiche.date_libelle) ?? libelleEpoque(null, entier(fiche.debut_annee), entier(fiche.fin_annee)),
    fiche.approximatif === true,
  );
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm">
        <RetourListe href="/evenements" libelle="Tous les événements" cle="kairos-evenements" />
      </p>
      <h1 className="mt-2 font-serif text-4xl leading-tight">
        <TexteInterp texte={titre} />
      </h1>
      {epoque ? <p className="mt-2 text-sm text-terre">{epoque}</p> : null}
      {texte(fiche.lieu_titre) ? <p className="text-sm text-mute">{texte(fiche.lieu_titre)}</p> : null}
      <EtiquettesDimensions dimensions={lireDimensions(fiche.dimensions)} principale={lireDimensionPrincipale(fiche.dimension_principale)} />
      <MarqueFiabilite valeur={texte(fiche.fiabilite)} />
      <Descriptions courte={texte(fiche.description_courte)} longue={texte(fiche.description_longue)} />
      {point ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Localisation</h2>
          <MiniCarteChargee latitude={point.latitude} longitude={point.longitude} titre={sansInterp(titre)} />
        </>
      ) : null}
      {features.length > 0 ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Carte</h2>
          <CarteAffichee annee={entier(fiche.debut_annee)} features={features} />
        </>
      ) : null}
      <FriseEvenement
        id={texte(fiche.evenement_id) ?? ""}
        titre={titre}
        debut={entier(fiche.debut_annee)}
        fin={entier(fiche.fin_annee)}
        date={epoque}
        participants={participants}
      />
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Participants</h2>
        {participants.length === 0 ? (
          <p className="mt-3 text-mute">Contenu en préparation.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {participants.map((participant) => (
              <li key={participant.id}>
                <Link href={`/entites/${participant.id}`} className="text-mer underline-offset-2 hover:underline">
                  <TexteInterp texte={participant.titre} />
                </Link>
                <span className="text-sm text-mute">
                  {[participant.type, participant.role].filter(Boolean).join(" · ") ? ` · ${[participant.type, participant.role].filter(Boolean).join(" · ")}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <LiensThemesSujets themes={themesDepuis(fiche.themes)} sujets={sujetsLiensDepuis(fiche.sujets)} />
      <ListeSources sources={sourcesDepuis(fiche.sources)} />
    </article>
  );
}

function FriseEvenement({
  id,
  titre,
  debut,
  fin,
  date,
  participants,
}: {
  id: string;
  titre: string;
  debut: number | null;
  fin: number | null;
  date: string | null;
  participants: readonly { id: string; titre: string; debutAnnee: number | null; finAnnee: number | null }[];
}) {
  const point =
    debut == null
      ? []
      : [
          {
            id,
            titre: nomVisible(titre, "Événement"),
            href: `/evenements/${id}`,
            debut,
            fin: fin ?? debut,
            hors: false,
            date: date ?? "",
            description: null,
            cle: true,
          },
        ];
  const barres = participants.flatMap((participant) =>
    participant.debutAnnee == null
      ? []
      : [
          {
            id: participant.id,
            titre: nomVisible(participant.titre, "Entité"),
            href: `/entites/${participant.id}`,
            debut: participant.debutAnnee,
            fin: participant.finAnnee ?? participant.debutAnnee,
            hors: false,
            date: "",
            description: null,
            cle: false,
          },
        ],
  );
  const annees = [...point.flatMap((item) => [item.debut, item.fin]), ...barres.flatMap((item) => [item.debut, item.fin])];
  if (annees.length === 0) return null;
  return (
    <>
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <Frise debut={Math.min(...annees)} fin={Math.max(...annees)} barres={barres} points={point} titreBarres="Participants" />
    </>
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
