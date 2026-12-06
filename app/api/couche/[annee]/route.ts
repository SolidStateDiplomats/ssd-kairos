import { cacheLife } from "next/cache";
import { NextResponse } from "next/server";
import { MESSAGE_COUCHE_INDISPONIBLE, lireCouchePourAnnee } from "@/lib/donnees";

const ENTETES_OK = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
  "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
};

const ENTETES_ERREUR = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

/** Succès seulement : une erreur levée n'entre pas dans ce cache. */
async function coucheEnCache(annee: number) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });
  return lireCouchePourAnnee(annee);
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
    const couche = await coucheEnCache(annee);
    return NextResponse.json(couche, { headers: ENTETES_OK });
  } catch {
    return NextResponse.json({ erreur: MESSAGE_COUCHE_INDISPONIBLE }, { status: 503, headers: ENTETES_ERREUR });
  }
}
