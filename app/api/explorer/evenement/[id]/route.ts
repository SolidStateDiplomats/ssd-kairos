import { NextResponse } from "next/server";
import { evenementEnCache } from "@/app/fiches-cache";
import { tagsDepuis } from "@/lib/carte-couches";
import { participantsDepuis, sourcesDepuis, sujetsLiensDepuis } from "@/lib/fiches";
import { identifiantFiche } from "@/lib/lecture-fiches";

const ENTETES_OK = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
const ENTETES_ERREUR = { "Cache-Control": "private, no-store" };

export async function GET(_requete: Request, contexte: { params: Promise<{ id: string }> }) {
  const { id } = await contexte.params;
  if (!identifiantFiche(id)) return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
  try {
    const fiche = await evenementEnCache(id);
    if (!fiche || typeof fiche.titre !== "string") return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
    return NextResponse.json(
      {
        id,
        titre: fiche.titre,
        date: fiche.date_libelle,
        debut: fiche.debut_annee,
        fin: fiche.fin_annee,
        tags: tagsDepuis(fiche.tags),
        description: fiche.description_courte,
        descriptionLongue: fiche.description_longue,
        lieu: typeof fiche.lieu_titre === "string" ? fiche.lieu_titre : null,
        lieuId: typeof fiche.lieu_id === "string" ? fiche.lieu_id : null,
        sources: sourcesDepuis(fiche.sources),
        participants: participantsDepuis(fiche.participants).map((item) => ({ id: item.id, titre: item.titre })),
        sujets: sujetsLiensDepuis(fiche.sujets),
      },
      { headers: ENTETES_OK },
    );
  } catch {
    return NextResponse.json({ erreur: "Fiche indisponible." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
