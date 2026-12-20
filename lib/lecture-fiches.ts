import { themeDepuis, type Ligne, type PageListe, type ThemeFiche } from "./fiches.ts";

type Lecture = { ok: boolean; lignes: Ligne[]; total: number };

export async function lireThemes(): Promise<ThemeFiche[]> {
  const lecture = await lire("/rest/v1/v_theme_fiche?select=*&order=ordre_trame.asc.nullslast");
  return lecture.lignes.flatMap((ligne) => {
    const theme = themeDepuis(ligne);
    return theme ? [theme] : [];
  });
}

export async function lireTheme(id: string): Promise<ThemeFiche | null> {
  const lecture = await lire(`/rest/v1/v_theme_fiche?select=*&theme_id=eq.${encodeURIComponent(id)}&limit=1`);
  return themeDepuis(lecture.lignes[0]);
}

export async function lireSujet(id: string): Promise<Ligne | null> {
  const lecture = await lire(`/rest/v1/v_sujet?select=*&sujet_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireSujetEntites(id: string): Promise<Ligne[]> {
  const lecture = await lire(
    `/rest/v1/v_sujet_entite?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=ordre.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lireSujetEvenements(id: string): Promise<Ligne[]> {
  const lecture = await lire(
    `/rest/v1/v_sujet_evenement?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=debut_annee.asc.nullslast,ordre.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lireEntite(id: string): Promise<Ligne | null> {
  const lecture = await lire(`/rest/v1/v_entite_fiche?select=*&entite_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireEvenement(id: string): Promise<Ligne | null> {
  const lecture = await lire(`/rest/v1/v_evenement_fiche?select=*&evenement_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireConnexionsSujet(id: string): Promise<Ligne[]> {
  const lecture = await lire(
    `/rest/v1/v_sujet_connexion?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=relation.asc,source_titre.asc`,
  );
  return lecture.lignes;
}

export async function lireCarteSujet(id: string): Promise<Ligne[]> {
  const lecture = await lire(`/rest/v1/v_sujet_carte?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=ordre.asc.nullslast`);
  return lecture.lignes;
}

export async function lireFriseSujet(id: string): Promise<Ligne[]> {
  const lecture = await lire(`/rest/v1/v_sujet_frise?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=tri_debut.asc.nullslast`);
  return lecture.lignes;
}

async function lirePages(chemin: string): Promise<Ligne[]> {
  const lignes: Ligne[] = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const lecture = await lire(`${chemin}&limit=1000&offset=${offset}`);
    lignes.push(...lecture.lignes);
    if (lecture.lignes.length < 1000) break;
  }
  return lignes;
}

export async function lireCatalogueEntites(): Promise<Ligne[]> {
  return lirePages(
    "/rest/v1/v_entite_fiche?select=entite_id,type,titre,date_libelle,debut_annee,fin_annee,approximatif,description_courte,theme_ids,themes,sujets&order=titre.asc",
  );
}

export async function lireNomsEntites(): Promise<Ligne[]> {
  return lirePages("/rest/v1/entite_nom?select=entite_id,nom&order=nom.asc");
}

export async function lireNomsEntite(id: string): Promise<Ligne[]> {
  const lecture = await lire(
    `/rest/v1/entite_nom?select=nom,langue,debut_annee,fin_annee,approximatif&entite_id=eq.${encodeURIComponent(id)}&order=debut_annee.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lirePointEntite(id: string): Promise<Ligne | null> {
  const lecture = await lire(
    `/rest/v1/v_entite_fiche?select=entite_id,titre,latitude,longitude,geojson&entite_id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return lecture.lignes[0] ?? null;
}

export async function lireCatalogueEvenements(): Promise<Ligne[]> {
  return lirePages(
    "/rest/v1/v_evenement_fiche?select=evenement_id,titre,date_libelle,debut_annee,fin_annee,approximatif,description_courte,lieu_titre,theme_ids,themes&order=debut_annee.asc",
  );
}

export async function lireListe(chemin: string): Promise<PageListe<Ligne>> {
  const lecture = await lire(chemin);
  return { lignes: lecture.lignes, total: lecture.total };
}

async function lire(chemin: string): Promise<Lecture> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) return { ok: false, lignes: [], total: 0 };
  try {
    const reponse = await fetch(`${url}${chemin}`, {
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json", Prefer: "count=exact" },
      signal: AbortSignal.timeout(8000),
    });
    if (!reponse.ok) return { ok: false, lignes: [], total: 0 };
    const json: unknown = await reponse.json();
    const lignes = Array.isArray(json) ? (json as Ligne[]) : [];
    const total = totalDepuis(reponse.headers.get("content-range"), lignes.length);
    return { ok: true, lignes, total };
  } catch {
    return { ok: false, lignes: [], total: 0 };
  }
}

function totalDepuis(entete: string | null, repli: number): number {
  const compte = /\/(\d+)\s*$/.exec(entete ?? "");
  if (!compte) return repli;
  const total = Number(compte[1]);
  return Number.isFinite(total) ? total : repli;
}
