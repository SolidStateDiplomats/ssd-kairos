import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { corpusEnCache } from "@/app/corpus-themes";
import { Compte, EtatVide, FiltresEvenements, LigneConnexion, LigneEvenement } from "@/components/catalogue-themes";
import { filtrerConnexions, filtrerEvenements, lireFiltresEvenements } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Événements",
  description: "Événements et connexions des questions en cours.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PageEvenements({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-8 text-mute">Chargement des événements…</p>}>
      <Liste searchParams={searchParams} />
    </Suspense>
  );
}

async function Liste({ searchParams }: Props) {
  const filtres = lireFiltresEvenements(await searchParams);
  const corpus = await corpusEnCache();
  const evenements = filtrerEvenements(corpus.evenements, corpus.themes, filtres);
  const connexions = filtrerConnexions(corpus.connexions, corpus.themes, filtres);
  const entites = [...corpus.entites].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">Événements</h1>
      <FiltresEvenements themes={corpus.themes} entites={entites} filtres={filtres} />
      <section className="mt-8" aria-labelledby="evenements-titre">
        <h2 id="evenements-titre" className="font-serif text-2xl">
          Événements
        </h2>
        <Compte nombre={evenements.length} />
        {corpus.evenements.length === 0 ? (
          <EtatVide texte="Aucun événement publié pour l'instant." />
        ) : evenements.length === 0 ? (
          <EtatVide texte="Aucun événement ne correspond." />
        ) : (
          <ul className="mt-4 space-y-3">
            {evenements.map((evenement) => (
              <LigneEvenement key={evenement.id} evenement={evenement} />
            ))}
          </ul>
        )}
      </section>
      <section className="mt-10" aria-labelledby="connexions-titre">
        <h2 id="connexions-titre" className="font-serif text-2xl">
          Connexions
        </h2>
        <p className="mt-2 text-sm">
          <Link href="/connexions" className="text-mer underline-offset-2 hover:underline">
            Toutes les connexions
          </Link>
        </p>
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
      </section>
    </article>
  );
}
