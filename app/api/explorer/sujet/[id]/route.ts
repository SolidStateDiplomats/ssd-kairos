import { NextResponse } from "next/server";
import { sujetEnCache } from "@/app/fiches-cache";
import { identifiantFiche } from "@/lib/lecture-fiches";

const ENTETES_OK = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
const ENTETES_ERREUR = { "Cache-Control": "private, no-store" };

function texte(valeur: unknown): string | null {
  return typeof valeur === "string" && valeur.trim() ? valeur.trim() : null;
}

export async function GET(_requete: Request, contexte: { params: Promise<{ id: string }> }) {
  const { id } = await contexte.params;
  if (!identifiantFiche(id)) return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
  try {
    const { sujet, entites, evenements, carte } = await sujetEnCache(id);
    if (!sujet || !texte(sujet.titre)) return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
    return NextResponse.json(
      {
        id,
        titre: sujet.titre,
        accroche: texte(sujet.accroche),
        texte: texte(sujet.texte),
        visuel: texte(sujet.visuel_url),
        themeId: texte(sujet.theme_id),
        themeTitre: texte(sujet.theme_titre),
        debut: sujet.periode_debut,
        fin: sujet.periode_fin,
        causes: sujet.causes_macro,
        consequences: sujet.consequences_macro,
        entites: entites.flatMap((ligne) => (texte(ligne.entite_id) && texte(ligne.titre) ? [{ id: texte(ligne.entite_id), titre: texte(ligne.titre) }] : [])),
        evenements: evenements.flatMap((ligne) =>
          texte(ligne.evenement_id) && texte(ligne.titre) ? [{ id: texte(ligne.evenement_id), titre: texte(ligne.titre) }] : [],
        ),
        points: carte.flatMap((ligne) =>
          typeof ligne.latitude === "number" && typeof ligne.longitude === "number" ? [{ latitude: ligne.latitude, longitude: ligne.longitude }] : [],
        ),
      },
      { headers: ENTETES_OK },
    );
  } catch {
    return NextResponse.json({ erreur: "Sujet indisponible." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
