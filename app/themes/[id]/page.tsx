import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { themeEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteGeo } from "@/components/carte-geo";
import { libelleEpoque, paragraphe } from "@/lib/fiches";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = await themeEnCache((await params).id);
  return { title: theme?.titre ?? "Introuvable" };
}

export default function PageTheme({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Theme params={params} />
    </Suspense>
  );
}

async function Theme({ params }: Props) {
  const theme = await themeEnCache((await params).id);
  if (!theme) notFound();
  const epoque = libelleEpoque(theme.epoqueLibelle, theme.debutAnnee, theme.finAnnee);
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      {theme.visuelUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={theme.visuelUrl} alt="" className="aspect-video w-full rounded-2xl bg-papier object-contain" />
      ) : null}
      <h1 className="mt-4 font-serif text-4xl leading-tight">{theme.titre}</h1>
      {theme.accroche ? <p className="mt-3 text-lg text-mute">{theme.accroche}</p> : null}
      <p className="mt-2 text-sm text-terre">{[epoque, theme.regionLibelle].filter(Boolean).join(" · ")}</p>
      {paragraphe(theme.description).map((bloc) => (
        <p key={bloc.slice(0, 24)} className="mt-4 leading-relaxed">
          {bloc}
        </p>
      ))}
      <CarteGeo
        annee={theme.debutAnnee}
        bbox={null}
        features={
          theme.regionGeometrie
            ? [{ geojson: theme.regionGeometrie, titre: theme.regionLibelle ?? theme.titre, href: null, cle: true }]
            : []
        }
      />
      <h2 className="mt-10 font-serif text-2xl">Sujets</h2>
      {theme.sujets.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {theme.sujets.map((sujet) => (
            <li key={sujet.id}>
              <Link href={`/sujets/${sujet.id}`} className="block rounded-xl border border-ligne bg-ciel px-4 py-3">
                <span className="text-sm text-terre">{sujet.rang != null ? `Sujet ${sujet.rang}` : "Sujet"}</span>
                <span className="mt-1 block font-serif text-xl">{sujet.titre}</span>
                {sujet.accroche ? <span className="mt-1 block text-sm text-mute">{sujet.accroche}</span> : null}
                <span className="mt-1 block text-sm text-terre">
                  {libelleEpoque(sujet.epoqueLibelle, sujet.debutAnnee, sujet.finAnnee)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-8 flex flex-wrap gap-4 text-sm">
        <Link href={`/entites?theme=${theme.id}`} className="text-mer underline-offset-2 hover:underline">
          Toutes les entités de ce thème
        </Link>
        <Link href={`/evenements?theme=${theme.id}`} className="text-mer underline-offset-2 hover:underline">
          Tous les événements
        </Link>
      </p>
    </article>
  );
}
