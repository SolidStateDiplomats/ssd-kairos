import type { Metadata } from "next";
import { Suspense } from "react";
import { corpusEnCache } from "@/app/corpus-themes";
import { Compte, EtatVide, FiltresConnexions, LigneConnexion } from "@/components/catalogue-themes";
import { filtrerConnexions, lireFiltresConnexions } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Connexions",
  description: "Liens entre les entités des questions en cours.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PageConnexions({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-mute">Chargement des connexions…</p>}>
      <Liste searchParams={searchParams} />
    </Suspense>
  );
}

async function Liste({ searchParams }: Props) {
  const filtres = lireFiltresConnexions(await searchParams);
  const corpus = await corpusEnCache();
  const connexions = filtrerConnexions(corpus.connexions, corpus.themes, filtres);
  const entites = [...corpus.entites].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">Connexions</h1>
      <FiltresConnexions themes={corpus.themes} entites={entites} filtres={filtres} />
      <Compte nombre={connexions.length} />
      {corpus.connexions.length === 0 ? (
        <EtatVide texte="Aucune connexion publiée pour l'instant." />
      ) : connexions.length === 0 ? (
        <EtatVide texte="Aucune connexion ne correspond." />
      ) : (
        <ul className="mt-4 space-y-3">
          {connexions.map((connexion) => (
            <LigneConnexion key={connexion.id} connexion={connexion} />
          ))}
        </ul>
      )}
    </article>
  );
}
