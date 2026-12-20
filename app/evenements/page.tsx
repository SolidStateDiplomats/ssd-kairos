import type { Metadata } from "next";
import { Suspense } from "react";
import { catalogueEvenementsEnCache, themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { ListeEvenements } from "@/components/liste-evenements";
import type { EvenementCatalogue } from "@/lib/catalogue-fiches";
import type { Ligne } from "@/lib/fiches";

export const metadata: Metadata = { title: "Événements", description: "Événements publiés." };

export default function PageEvenements() {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Liste />
    </Suspense>
  );
}

function themePrincipal(ligne: Ligne): string | null {
  const themes = Array.isArray(ligne.themes) ? ligne.themes : [];
  const premier = themes[0];
  if (!premier || typeof premier !== "object" || !("titre" in premier)) return null;
  return typeof premier.titre === "string" ? premier.titre : null;
}

async function Liste() {
  const [themes, lignes] = await Promise.all([themesEnCache(), catalogueEvenementsEnCache()]);
  const evenements: EvenementCatalogue[] = lignes.flatMap((ligne) => {
    const id = typeof ligne.evenement_id === "string" ? ligne.evenement_id : null;
    const titre = typeof ligne.titre === "string" ? ligne.titre : null;
    if (!id || !titre) return [];
    const themeIds = Array.isArray(ligne.theme_ids) ? ligne.theme_ids.filter((item): item is string => typeof item === "string") : [];
    return [
      {
        id,
        titre,
        dateLibelle: typeof ligne.date_libelle === "string" ? ligne.date_libelle : null,
        debutAnnee: typeof ligne.debut_annee === "number" ? ligne.debut_annee : null,
        finAnnee: typeof ligne.fin_annee === "number" ? ligne.fin_annee : null,
        approximatif: ligne.approximatif === true,
        description: typeof ligne.description_courte === "string" ? ligne.description_courte : null,
        lieu: typeof ligne.lieu_titre === "string" ? ligne.lieu_titre : null,
        themeIds,
        themeTitre: themePrincipal(ligne),
      },
    ];
  });
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl">Événements</h1>
      <Suspense fallback={<p className="mt-6 text-mute">Chargement…</p>}>
        <ListeEvenements evenements={evenements} themes={themes.map((theme) => ({ id: theme.id, titre: theme.titre }))} />
      </Suspense>
    </article>
  );
}
