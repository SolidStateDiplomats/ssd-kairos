import { NextResponse } from "next/server";
import { entiteEnCache, nomsEntiteEnCache } from "@/app/fiches-cache";
import { identifiantFiche } from "@/lib/lecture-fiches";
import { nomsChronologiques, periodeNom, libelleLangue } from "@/lib/noms-fiches";
import { sourcesDepuis, sujetsLiensDepuis, evenementsLiesDepuis } from "@/lib/fiches";

const ENTETES_OK = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
const ENTETES_ERREUR = { "Cache-Control": "private, no-store" };

export async function GET(_requete: Request, contexte: { params: Promise<{ id: string }> }) {
  const { id } = await contexte.params;
  if (!identifiantFiche(id)) return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
  try {
    const [fiche, noms] = await Promise.all([entiteEnCache(id), nomsEntiteEnCache(id)]);
    if (!fiche || typeof fiche.titre !== "string") return NextResponse.json({ erreur: "Introuvable." }, { status: 404, headers: ENTETES_ERREUR });
    return NextResponse.json(
      {
        id,
        titre: fiche.titre,
        type: fiche.type === "institution" ? "organisation" : fiche.type,
        date: fiche.date_libelle,
        debut: fiche.debut_annee,
        fin: fiche.fin_annee,
        description: fiche.description_courte,
        descriptionLongue: fiche.description_longue,
        noms: nomsChronologiques(
          noms.flatMap((nom) =>
            typeof nom.nom === "string"
              ? [{ nom: nom.nom, langue: typeof nom.langue === "string" ? nom.langue : null, debutAnnee: typeof nom.debut_annee === "number" ? nom.debut_annee : null, finAnnee: typeof nom.fin_annee === "number" ? nom.fin_annee : null, approximatif: nom.approximatif === true }]
              : [],
          ),
        ).map((nom) => ({ nom: nom.nom, periode: periodeNom(nom), langue: libelleLangue(nom.langue) })),
        sources: sourcesDepuis(fiche.sources),
        wikidata: typeof fiche.wikidata_id === "string" ? fiche.wikidata_id : null,
        evenements: evenementsLiesDepuis(fiche.evenements).map((item) => ({ id: item.id, titre: item.titre })),
        sujets: sujetsLiensDepuis(fiche.sujets),
      },
      { headers: ENTETES_OK },
    );
  } catch {
    return NextResponse.json({ erreur: "Fiche indisponible." }, { status: 503, headers: ENTETES_ERREUR });
  }
}
