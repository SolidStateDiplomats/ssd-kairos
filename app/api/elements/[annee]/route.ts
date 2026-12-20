import { cacheLife, cacheTag } from "next/cache";
import { NextResponse } from "next/server";
import { etiquetteElements, lireElementsPourAnnee } from "@/lib/donnees";

const ENTETES_OK = {
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=60",
  "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=60",
};

const ENTETES_ERREUR = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

async function elementsEnCache(annee: number) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 3600, expire: 86400 });
  cacheTag(etiquetteElements(annee));
  cacheTag("elements");
  return lireElementsPourAnnee(annee);
}

export async function GET(_requete: Request, contexte: { params: Promise<{ annee: string }> }) {
  const { annee: brut } = await contexte.params;
  if (!/^-?\d{1,6}$/.test(brut)) {
    return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: ENTETES_ERREUR });
  }
  const annee = Number(brut);
  if (annee < -4000 || annee > 2100) {
    return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: ENTETES_ERREUR });
  }
  try {
    return NextResponse.json(await elementsEnCache(annee), { headers: ENTETES_OK });
  } catch {
    return NextResponse.json({ erreur: "Éléments indisponibles pour cette date." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
