export type PersonnageEpisode = {
  ordre: number;
  nom: string;
  role: string | null;
  epoque: string | null;
};

type Ligne = Record<string, unknown>;
type Lecture = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLONNES = "episode_id,ordre,nom,role_ligne,epoque_libelle";

export function personnagesDepuis(lignes: readonly Ligne[]): PersonnageEpisode[] {
  return lignes
    .flatMap((ligne) => {
      const nom = texte(ligne.nom);
      if (!nom) return [];
      return [
        {
          ordre: entier(ligne.ordre) ?? 0,
          nom,
          role: texte(ligne.role_ligne),
          epoque: texte(ligne.epoque_libelle),
        },
      ];
    })
    .sort((a, b) => a.ordre - b.ordre);
}

export async function lirePersonnagesEpisode(
  episodeId: string,
  lire: (chemin: string) => Promise<Lecture> = lireParDefaut,
): Promise<PersonnageEpisode[]> {
  if (!UUID.test(episodeId)) return [];
  const vue = await lire(
    `/rest/v1/v_element_personnages?select=${COLONNES}&episode_id=eq.${encodeURIComponent(episodeId)}&order=ordre.asc`,
  );
  if (vue.etat !== "ok") return [];
  return personnagesDepuis(vue.lignes);
}

async function lireParDefaut(chemin: string): Promise<Lecture> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return { etat: "vide" };
  try {
    const reponse = await fetch(`${url}${chemin}`, {
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 },
    } as RequestInit);
    if (!reponse.ok) return { etat: "vide" };
    const json: unknown = await reponse.json();
    if (!Array.isArray(json)) return { etat: "vide" };
    return { etat: "ok", lignes: json as Ligne[] };
  } catch {
    return { etat: "vide" };
  }
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}
