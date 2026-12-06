import { cacheLife, cacheTag } from "next/cache";
import { NextResponse } from "next/server";
import {
  ETIQUETTE_COUCHES,
  MESSAGE_COUCHE_INDISPONIBLE,
  VERSION_NOMS,
  etiquetteCouche,
  lireCouchePourAnnee,
  retenirCouche,
} from "@/lib/donnees";

const ENTETES_OK = {
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=60",
  "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=60",
};

const ENTETES_ERREUR = {
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

/**
 * Succès seulement : une erreur levée n'entre pas dans ce cache.
 * `version` entre dans la clé. Une heure, puis le tag permet de purger l'année.
 */
async function coucheEnCache(annee: number, version: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 3600, expire: 86400 });
  cacheTag(etiquetteCouche(annee));
  cacheTag(ETIQUETTE_COUCHES);
  if (!version) throw new Error("version");
  return lireCouchePourAnnee(annee);
}

export async function GET(requete: Request, contexte: { params: Promise<{ annee: string }> }) {
  const { annee: brut } = await contexte.params;
  if (!/^-?\d{1,6}$/.test(brut)) {
    return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: ENTETES_ERREUR });
  }
  const annee = Number(brut);
  if (annee < -4000 || annee > 2100) {
    return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: ENTETES_ERREUR });
  }
  if (requete.signal.aborted) {
    return new NextResponse(null, { status: 499, headers: ENTETES_ERREUR });
  }
  const relacher = retenirCouche(annee);
  let libere = false;
  const liberer = () => {
    if (libere) return;
    libere = true;
    relacher();
  };
  requete.signal.addEventListener("abort", liberer, { once: true });
  try {
    const couche = await coucheEnCache(annee, VERSION_NOMS);
    if (requete.signal.aborted) return new NextResponse(null, { status: 499, headers: ENTETES_ERREUR });
    return NextResponse.json(couche, { headers: ENTETES_OK });
  } catch {
    if (requete.signal.aborted) return new NextResponse(null, { status: 499, headers: ENTETES_ERREUR });
    return NextResponse.json({ erreur: MESSAGE_COUCHE_INDISPONIBLE }, { status: 503, headers: ENTETES_ERREUR });
  } finally {
    liberer();
  }
}
