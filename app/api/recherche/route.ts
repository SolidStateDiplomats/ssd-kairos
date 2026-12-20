import { cacheLife, cacheTag } from "next/cache";
import { NextResponse } from "next/server";
import { VERSION_LECTURE } from "@/lib/donnees";
import { lireCatalogueEntites, lireCatalogueEvenements, lireNomsEntites, lireThemes } from "@/lib/lecture-fiches";
import { texteRecherche, titreRecherche, type EntreeRecherche, type IndexRecherche } from "@/lib/recherche";

const ENTETES_OK = {
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

const ENTETES_ERREUR = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

async function indexEnCache(): Promise<IndexRecherche> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3600, expire: 86400 });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  cacheTag("recherche");
  const [themes, entites, noms, evenements] = await Promise.all([
    lireThemes(),
    lireCatalogueEntites(),
    lireNomsEntites(),
    lireCatalogueEvenements(),
  ]);
  const nomsParEntite = new Map<string, string[]>();
  for (const ligne of noms) {
    const id = typeof ligne.entite_id === "string" ? ligne.entite_id : null;
    const nom = typeof ligne.nom === "string" ? ligne.nom.trim() : "";
    if (!id || !nom) continue;
    const liste = nomsParEntite.get(id) ?? [];
    liste.push(nom);
    nomsParEntite.set(id, liste);
  }
  const indexThemes: EntreeRecherche[] = themes.map((theme) => ({
    id: theme.id,
    genre: "theme",
    titre: titreRecherche(theme.titre),
    href: `/themes/${theme.id}`,
    detail: theme.epoqueLibelle,
    texte: texteRecherche(theme.titre, theme.accroche, theme.regionLibelle, theme.epoqueLibelle),
  }));
  const sujets: EntreeRecherche[] = themes.flatMap((theme) =>
    theme.sujets.map((sujet) => ({
      id: sujet.id,
      genre: "sujet" as const,
      titre: titreRecherche(sujet.titre),
      href: `/sujets/${sujet.id}`,
      detail: titreRecherche(theme.titre),
      texte: texteRecherche(sujet.titre, sujet.accroche, theme.titre),
    })),
  );
  const indexEntites: EntreeRecherche[] = entites.flatMap((ligne) => {
    const id = typeof ligne.entite_id === "string" ? ligne.entite_id : null;
    const titre = typeof ligne.titre === "string" ? titreRecherche(ligne.titre) : "";
    if (!id || !titre) return [];
    const anciens = (nomsParEntite.get(id) ?? []).filter((nom) => titreRecherche(nom) !== titre);
    return [
      {
        id,
        genre: "entite" as const,
        titre,
        href: `/entites/${id}`,
        detail: anciens[0] ?? null,
        texte: texteRecherche(titre, typeof ligne.description_courte === "string" ? ligne.description_courte : null, ...anciens),
      },
    ];
  });
  const indexEvenements: EntreeRecherche[] = evenements.flatMap((ligne) => {
    const id = typeof ligne.evenement_id === "string" ? ligne.evenement_id : null;
    const titre = typeof ligne.titre === "string" ? titreRecherche(ligne.titre) : "";
    if (!id || !titre) return [];
    return [
      {
        id,
        genre: "evenement" as const,
        titre,
        href: `/evenements/${id}`,
        detail: typeof ligne.date_libelle === "string" ? ligne.date_libelle : null,
        texte: texteRecherche(
          titre,
          typeof ligne.description_courte === "string" ? ligne.description_courte : null,
          typeof ligne.lieu_titre === "string" ? ligne.lieu_titre : null,
        ),
      },
    ];
  });
  return { themes: indexThemes, sujets, entites: indexEntites, evenements: indexEvenements };
}

export async function GET() {
  try {
    const index = await indexEnCache();
    if (index.themes.length === 0 && index.entites.length === 0) {
      return NextResponse.json({ erreur: "Recherche indisponible." }, { status: 503, headers: ENTETES_ERREUR });
    }
    return NextResponse.json(index, { headers: ENTETES_OK });
  } catch {
    return NextResponse.json({ erreur: "Recherche indisponible." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
