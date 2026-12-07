import type { Metadata } from "next";
import { Suspense } from "react";
import { corpusEnCache } from "@/app/corpus-themes";
import { Compte, FiltresEntites, LigneEntite } from "@/components/catalogue-themes";
import { filtrerEntites, lireFiltresEntites } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Entités",
  description: "Personnes, lieux, peuples et institutions des questions en cours.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PageEntites({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-mute">Chargement des entités…</p>}>
      <Liste searchParams={searchParams} />
    </Suspense>
  );
}

async function Liste({ searchParams }: Props) {
  const filtres = lireFiltresEntites(await searchParams);
  const corpus = await corpusEnCache();
  const entites = filtrerEntites(corpus.entites, corpus.themes, filtres);
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">Entités</h1>
      <FiltresEntites themes={corpus.themes} filtres={filtres} />
      <Compte nombre={entites.length} />
      {entites.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {entites.map((entite) => (
            <LigneEntite key={entite.id} entite={entite} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl border border-ligne bg-ciel px-4 py-6 text-mute">Aucune entité ne correspond.</p>
      )}
    </article>
  );
}
