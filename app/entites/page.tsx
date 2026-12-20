import type { Metadata } from "next";
import { Suspense } from "react";
import { catalogueEntitesEnCache, themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { ListeEntites } from "@/components/liste-entites";
import type { EntiteCatalogue } from "@/lib/catalogue-fiches";
import type { Ligne } from "@/lib/fiches";

export const metadata: Metadata = { title: "Entités", description: "Personnes, lieux, peuples et organisations." };

export default function PageEntites() {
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
  const [themes, lignes] = await Promise.all([themesEnCache(), catalogueEntitesEnCache()]);
  const entites: EntiteCatalogue[] = lignes.flatMap((ligne) => {
    const id = typeof ligne.entite_id === "string" ? ligne.entite_id : null;
    const titre = typeof ligne.titre === "string" ? ligne.titre : null;
    if (!id || !titre) return [];
    const sujets = Array.isArray(ligne.sujets) ? ligne.sujets : [];
    const themeIds = Array.isArray(ligne.theme_ids) ? ligne.theme_ids.filter((item): item is string => typeof item === "string") : [];
    const noms = Array.isArray(ligne.noms_anciens) ? ligne.noms_anciens.filter((item): item is string => typeof item === "string") : [];
    return [
      {
        id,
        titre,
        type: typeof ligne.type === "string" ? ligne.type : "",
        dateLibelle: typeof ligne.date_libelle === "string" ? ligne.date_libelle : null,
        debutAnnee: typeof ligne.debut_annee === "number" ? ligne.debut_annee : null,
        finAnnee: typeof ligne.fin_annee === "number" ? ligne.fin_annee : null,
        approximatif: ligne.approximatif === true,
        description: typeof ligne.description_courte === "string" ? ligne.description_courte : null,
        nomsAnciens: noms,
        themeIds,
        themeTitre: themePrincipal(ligne),
        nbSujets: sujets.length,
      },
    ];
  });
  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl">Entités</h1>
      <Suspense fallback={<p className="mt-6 text-mute">Chargement…</p>}>
        <ListeEntites entites={entites} themes={themes.map((theme) => ({ id: theme.id, titre: theme.titre }))} />
      </Suspense>
    </article>
  );
}
