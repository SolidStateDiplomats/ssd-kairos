import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { evenementEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { Descriptions, LiensThemesSujets, ListeSources } from "@/components/bloc-fiche";
import { CarteAffichee } from "@/components/carte-affichee";
import { Frise } from "@/components/frise";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { nomVisible } from "@/lib/affichage";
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
  const participants = participantsDepuis(fiche.participants);
  const geo = geometrieAffichee(fiche);
  const lieuId = texte(fiche.lieu_id);
  const features = [
    ...(geo
      ? [{ geojson: geo, titre: nomVisible(fiche.lieu_titre, titre), href: lieuId ? `/entites/${lieuId}` : null, cle: true, genre: "evenement" as const, latitude: nombre(fiche.latitude), longitude: nombre(fiche.longitude), localisation: texte(fiche.localisation) }]
      : []),
    ...participants.flatMap((participant) =>
      participant.geojson
        ? [{ geojson: participant.geojson, titre: nomVisible(participant.titre, "Entité"), href: `/entites/${participant.id}`, cle: participant.id === lieuId, genre: "entite" as const }]
        : [],
    ),
  ];
  const epoque = texte(fiche.date_libelle) ?? libelleEpoque(null, entier(fiche.debut_annee), entier(fiche.fin_annee));
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">{titre}</h1>
      {epoque ? <p className="mt-2 text-sm text-terre">{epoque}</p> : null}
      {texte(fiche.lieu_titre) ? <p className="text-sm text-mute">{texte(fiche.lieu_titre)}</p> : null}
      <EtiquettesDimensions dimensions={lireDimensions(fiche.dimensions)} principale={lireDimensionPrincipale(fiche.dimension_principale)} />
      <MarqueFiabilite valeur={texte(fiche.fiabilite)} />
      <Descriptions courte={texte(fiche.description_courte)} longue={texte(fiche.description_longue)} />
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
        causes={causes}
        participants={participants}
      />
      <section className="mt-10" aria-label="Chaîne causale">
        <h2 className="font-serif text-2xl">Chaîne causale</h2>
        <div className="mt-4 grid grid-cols-1 items-stretch gap-3 lg:grid-cols-3">
          <div className="rounded-2xl bg-cause-fond p-4">
            <h3 className="font-serif text-lg text-cause">Causes</h3>
            {causes.length === 0 ? (
              <p className="mt-2 text-sm text-mute">Contenu en préparation.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {causes.map((cause) => (
                  <li key={texte(cause.cause_id) ?? nomVisible(cause.titre)} className="text-sm">
                    {texte(cause.evenement_cause_id) ? (
                      <Link href={`/evenements/${texte(cause.evenement_cause_id)}`} className="font-medium text-cause underline-offset-2 hover:underline">
                        {nomVisible(cause.evenement_cause_titre, nomVisible(cause.titre, "Cause"))}
                      </Link>
                    ) : (
                      <span className="font-medium text-cause">{nomVisible(cause.titre, "Cause")}</span>
                    )}
                    <span className="px-1 text-cause" aria-hidden>→</span>
                    {texte(cause.texte) ? <p className="mt-1 leading-relaxed">{texte(cause.texte)}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border-4 border-evenement bg-evenement-fond p-4">
            <p className="text-xs uppercase tracking-wide text-evenement">Événement</p>
            <p className="mt-1 font-serif text-xl">{titre}</p>
            {epoque ? <p className="text-sm text-mute">{epoque}</p> : null}
          </div>
          <div className="rounded-2xl bg-cause-fond p-4">
            <h3 className="font-serif text-lg text-cause">Conséquences</h3>
            {consequences.length === 0 ? (
              <p className="mt-2 text-sm text-mute">Contenu en préparation.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {consequences.map((suite) => (
                  <li key={texte(suite.cause_id) ?? texte(suite.evenement_id)} className="text-sm">
                    <span className="text-cause" aria-hidden>→ </span>
                    <Link href={`/evenements/${texte(suite.evenement_id)}`} className="font-medium text-cause underline-offset-2 hover:underline">
                      {nomVisible(suite.evenement_titre, "Événement")}
                    </Link>
                    {texte(suite.texte) ? <p className="mt-1 leading-relaxed">{texte(suite.texte)}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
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

function FriseEvenement({
  id,
  titre,
  debut,
  fin,
  date,
  causes,
  participants,
}: {
  id: string;
  titre: string;
  debut: number | null;
  fin: number | null;
  date: string | null;
  causes: readonly LigneCause[];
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
  const liens = causes.flatMap((cause) => {
    const annee = entier(cause.debut_annee) ?? entier(cause.evenement_cause_debut_annee);
    const vers = debut;
    const causeId = texte(cause.cause_id);
    const libelle = nomVisible(cause.evenement_cause_titre, nomVisible(cause.titre, ""));
    if (annee == null || vers == null || !causeId || !libelle) return [];
    return [{ id: causeId, de: annee, vers, titre: libelle, href: texte(cause.evenement_cause_id) ? `/evenements/${texte(cause.evenement_cause_id)}` : `/evenements/${id}` }];
  });
  const annees = [...point.flatMap((item) => [item.debut, item.fin]), ...barres.flatMap((item) => [item.debut, item.fin]), ...liens.flatMap((lien) => [lien.de, lien.vers])];
  if (annees.length === 0) return null;
  return (
    <>
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <Frise debut={Math.min(...annees)} fin={Math.max(...annees)} barres={barres} points={point} liens={liens} titreBarres="Participants" />
    </>
  );
}

type LigneCause = Record<string, unknown>;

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
