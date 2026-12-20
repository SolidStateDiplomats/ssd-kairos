import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { ETIQUETTE_COUCHES, etiquetteCouche, etiquetteElements, etiquetteVilles } from "@/lib/donnees";

const SANS_CACHE = { "Cache-Control": "private, no-store" };

function secretFourni(requete: Request): string {
  const autorisation = requete.headers.get("authorization") ?? "";
  const bearer = /^Bearer\s+(.+)$/i.exec(autorisation.trim());
  return bearer?.[1]?.trim() ?? "";
}

/** Purge le cache d'une année, ou de toutes les couches si le corps n'a pas d'année. */
export async function POST(requete: Request) {
  const attendu = process.env.KAIROS_REVALIDATE_SECRET?.trim() ?? "";
  if (!attendu) {
    return NextResponse.json({ erreur: "Revalidation non configurée." }, { status: 503, headers: SANS_CACHE });
  }
  if (secretFourni(requete) !== attendu) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401, headers: SANS_CACHE });
  }
  let corps: { annee?: unknown } = {};
  try {
    const texte = await requete.text();
    if (texte.trim()) corps = JSON.parse(texte) as { annee?: unknown };
  } catch {
    return NextResponse.json({ erreur: "Corps invalide." }, { status: 400, headers: SANS_CACHE });
  }
  if (!("annee" in corps) || corps.annee == null) {
    revalidateTag(ETIQUETTE_COUCHES, { expire: 0 });
    revalidateTag("villes", { expire: 0 });
    revalidateTag("elements", { expire: 0 });
    return NextResponse.json({ ok: true, annee: null }, { headers: SANS_CACHE });
  }
  if (typeof corps.annee !== "number" || !Number.isInteger(corps.annee)) {
    return NextResponse.json({ erreur: "Année invalide." }, { status: 400, headers: SANS_CACHE });
  }
  revalidateTag(etiquetteCouche(corps.annee), { expire: 0 });
  revalidateTag(etiquetteVilles(corps.annee), { expire: 0 });
  revalidateTag(etiquetteElements(corps.annee), { expire: 0 });
  return NextResponse.json({ ok: true, annee: corps.annee }, { headers: SANS_CACHE });
}
