import { Suspense } from "react";
import { themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { ListeThemes } from "@/components/liste-themes";
import { RepriseLecture } from "@/components/reprise-lecture";
import type { ThemeListe } from "@/lib/navigation-themes";

export default function PageAccueil() {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const themes = await themesEnCache();
  if (themes.length === 0) {
    return (
      <article className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-4xl">Thèmes</h1>
        <p className="mt-4 text-lg text-mute">Contenu en préparation.</p>
      </article>
    );
  }
  const liste: ThemeListe[] = themes.map((theme) => ({
    id: theme.id,
    titre: theme.titre,
    accroche: theme.accroche,
    visuelUrl: theme.visuelUrl,
    visuelAlt: theme.visuelAlt,
    debutAnnee: theme.debutAnnee,
    finAnnee: theme.finAnnee,
    epoqueLibelle: theme.epoqueLibelle,
    regionLibelle: theme.regionLibelle,
    ordreTrame: theme.ordreTrame,
    nbSujets: theme.nbSujets,
    approximatif: theme.approximatif,
    sujetIds: theme.sujets.map((sujet) => sujet.id),
  }));
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">Thèmes</h1>
      <p className="mt-3 text-mute">La trame des époques et des régions couvertes.</p>
      <RepriseLecture />
      <ListeThemes themes={liste} />
    </article>
  );
}
