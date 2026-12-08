import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { evenementEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { Descriptions, LiensThemesSujets, ListeSources } from "@/components/bloc-fiche";
import { CarteGeo } from "@/components/carte-geo";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { FriseSimple } from "@/components/frise-simple";
import { lireDimensionPrincipale, lireDimensions } from "@/lib/dimensions";
import { geometrieAffichee, libelleEpoque, participantsDepuis, sourcesDepuis, sujetsLiensDepuis, themesDepuis } from "@/lib/fiches";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fiche } = await evenementEnCache((await params).id);
  return { title: texte(fiche?.titre) ?? "Introuvable" };
}

export default function PageEvenement({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Fiche params={params} />
    </Suspense>
  );
}

async function Fiche({ params }: Props) {
  const { fiche, causes, consequences } = await evenementEnCache((await params).id);
  if (!fiche || !texte(fiche.titre)) notFound();
  const titre = texte(fiche.titre)!;
  const id = texte(fiche.evenement_id)!;
  const participants = participantsDepuis(fiche.participants);
  const geo = geometrieAffichee(fiche);
  const lieuId = texte(fiche.lieu_id);
  const features = [
    ...(geo ? [{ geojson: geo, titre: texte(fiche.lieu_titre) ?? titre, href: lieuId ? `/entites/${lieuId}` : null, cle: true }] : []),
    ...participants.flatMap((participant) =>
      participant.geojson
        ? [{ geojson: participant.geojson, titre: participant.titre, href: `/entites/${participant.id}`, cle: participant.id === lieuId }]
        : [],
    ),
  ];
  const epoque = texte(fiche.date_libelle) ?? libelleEpoque(null, entier(fiche.debut_annee), entier(fiche.fin_annee));
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">{titre}</h1>
      {epoque ? <p className="mt-2 text-sm text-terre">{epoque}</p> : null}
      {texte(fiche.lieu_titre) ? <p className="text-sm text-mute">{texte(fiche.lieu_titre)}</p> : null}
      <EtiquettesDimensions dimensions={lireDimensions(fiche.dimensions)} principale={lireDimensionPrincipale(fiche.dimension_principale)} />
      <MarqueFiabilite valeur={texte(fiche.fiabilite)} />
      <Descriptions courte={texte(fiche.description_courte)} longue={texte(fiche.description_longue)} />
      {features.length > 0 ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Carte</h2>
          <CarteGeo annee={entier(fiche.debut_annee)} bbox={null} features={features} />
        </>
      ) : null}
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <FriseSimple
        debut={entier(fiche.debut_annee)}
        fin={entier(fiche.fin_annee)}
        evenements={[
          {
            id,
            titre,
            href: `/evenements/${id}`,
            debut: entier(fiche.debut_annee),
            fin: entier(fiche.fin_annee),
            couleur: lireDimensionPrincipale(fiche.dimension_principale),
          },
          ...causes.flatMap((cause) => {
            const debut = entier(cause.debut_annee) ?? entier(cause.evenement_cause_debut_annee);
            const causeId = texte(cause.evenement_cause_id) ?? texte(cause.cause_id);
            const causeTitre = texte(cause.evenement_cause_titre) ?? texte(cause.titre);
            if (debut == null || !causeId || !causeTitre) return [];
            return [
              {
                id: causeId,
                titre: causeTitre,
                href: texte(cause.evenement_cause_id) ? `/evenements/${texte(cause.evenement_cause_id)}` : `/evenements/${id}`,
                debut,
                fin: debut,
                couleur: null,
              },
            ];
          }),
        ]}
        entites={participants.map((participant) => ({
          id: participant.id,
          titre: participant.titre,
          href: `/entites/${participant.id}`,
          debut: participant.debutAnnee,
          fin: participant.finAnnee,
          couleur: null,
        }))}
        sansDate={causes.flatMap((cause) => {
          if (entier(cause.debut_annee) != null || entier(cause.evenement_cause_debut_annee) != null) return [];
          const causeTitre = texte(cause.titre);
          if (!causeTitre) return [];
          return [
            {
              id: texte(cause.cause_id) ?? causeTitre,
              titre: causeTitre,
              href: texte(cause.evenement_cause_id) ? `/evenements/${texte(cause.evenement_cause_id)}` : `/evenements/${id}`,
              debut: null,
              fin: null,
              couleur: null,
            },
          ];
        })}
      />
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Causes</h2>
        {causes.length === 0 ? (
          <p className="mt-3 text-mute">Contenu en préparation.</p>
        ) : (
          <ol className="mt-3 space-y-4">
            {causes.map((cause) => (
              <li key={texte(cause.cause_id) ?? texte(cause.titre)}>
                <p className="font-medium">{texte(cause.titre)}</p>
                {texte(cause.texte) ? <p className="mt-1 text-sm leading-relaxed">{texte(cause.texte)}</p> : null}
                {texte(cause.date_libelle) ? <p className="text-sm text-mute">{texte(cause.date_libelle)}</p> : null}
                {texte(cause.evenement_cause_id) ? (
                  <p className="mt-1 text-sm">
                    <Link href={`/evenements/${texte(cause.evenement_cause_id)}`} className="text-mer underline-offset-2 hover:underline">
                      ← {texte(cause.evenement_cause_titre) ?? "Événement cause"}
                    </Link>
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Conséquences</h2>
        {consequences.length === 0 ? (
          <p className="mt-3 text-mute">Contenu en préparation.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {consequences.map((suite) => (
              <li key={texte(suite.cause_id) ?? texte(suite.evenement_id)}>
                <Link href={`/evenements/${texte(suite.evenement_id)}`} className="text-mer underline-offset-2 hover:underline">
                  a contribué à → {texte(suite.evenement_titre) ?? "Événement"}
                </Link>
                {texte(suite.texte) ? <p className="mt-1 text-sm leading-relaxed">{texte(suite.texte)}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-10">
        <h2 className="font-serif text-2xl">Participants</h2>
        {participants.length === 0 ? (
          <p className="mt-3 text-mute">Contenu en préparation.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {participants.map((participant) => (
              <li key={participant.id}>
                <Link href={`/entites/${participant.id}`} className="text-mer underline-offset-2 hover:underline">
                  {participant.titre}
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
