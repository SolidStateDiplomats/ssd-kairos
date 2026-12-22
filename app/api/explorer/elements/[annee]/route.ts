import { cacheLife, cacheTag } from "next/cache";
import { NextResponse } from "next/server";
import { tagsDepuis } from "@/lib/carte-couches";
import { etiquetteElements, lireElementsPourAnnee } from "@/lib/donnees";
import { lireTagsEvenements } from "@/lib/lecture-fiches";

const ENTETES_OK = {
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=60",
  "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=60",
};
const ENTETES_ERREUR = { "Cache-Control": "private, no-store", "Vercel-CDN-Cache-Control": "no-store" };

async function elementsExplorer(annee: number) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 3600, expire: 86400 });
  cacheTag(etiquetteElements(annee));
  cacheTag("elements");
  const elements = await lireElementsPourAnnee(annee);
  if (elements.some((element) => element.tags.length > 0)) return elements;
  const ids = elements.filter((element) => element.elementType === "evenement").map((element) => element.id);
  const lignes = await lireTagsEvenements(ids);
  if (lignes.length === 0) return elements;
  const parId = new Map(lignes.map((ligne) => [String(ligne.evenement_id ?? ""), tagsDepuis(ligne.tags)]));
  return elements.map((element) => (element.elementType === "evenement" ? { ...element, tags: parId.get(element.id) ?? [] } : element));
}

export async function GET(_requete: Request, contexte: { params: Promise<{ annee: string }> }) {
  const { annee: brut } = await contexte.params;
  if (!/^-?\d{1,6}$/.test(brut)) return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: ENTETES_ERREUR });
  const annee = Number(brut);
  try {
    return NextResponse.json(await elementsExplorer(annee), { headers: ENTETES_OK });
  } catch {
    return NextResponse.json({ erreur: "Éléments indisponibles pour cette date." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
