import { themeDepuis, type Ligne, type PageListe, type ThemeFiche } from "./fiches.ts";

type Lecture = { lignes: Ligne[]; total: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DELAIS_RELANCE_MS = [250, 400] as const;

export function identifiantFiche(id: string): boolean {
  return UUID.test(id);
}

export async function lireThemes(): Promise<ThemeFiche[]> {
  const lecture = await lire("/rest/v1/v_theme_fiche?select=*&order=ordre_trame.asc.nullslast");
  return lecture.lignes.flatMap((ligne) => {
    const theme = themeDepuis(ligne);
    return theme ? [theme] : [];
  });
}

export async function lireTheme(id: string): Promise<ThemeFiche | null> {
  if (!identifiantFiche(id)) return null;
  const lecture = await lire(`/rest/v1/v_theme_fiche?select=*&theme_id=eq.${encodeURIComponent(id)}&limit=1`);
  return themeDepuis(lecture.lignes[0]);
}

export async function lireSujetsDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  return lirePages(
    `/rest/v1/v_sujet?select=sujet_id,texte,accroche,debut_annee,periode_debut,rang,causes_macro,consequences_macro,visuel_url,visuel_alt&theme_id=eq.${encodeURIComponent(themeId)}&order=rang.asc.nullslast`,
  );
}

export async function lireSujet(id: string): Promise<Ligne | null> {
  if (!identifiantFiche(id)) return null;
  const lecture = await lire(`/rest/v1/v_sujet?select=*&sujet_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireSujetEntites(id: string): Promise<Ligne[]> {
  if (!identifiantFiche(id)) return [];
  const lecture = await lire(
    `/rest/v1/v_sujet_entite?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=ordre.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lireSujetEvenements(id: string): Promise<Ligne[]> {
  if (!identifiantFiche(id)) return [];
  const lecture = await lire(
    `/rest/v1/v_sujet_evenement?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=debut_annee.asc.nullslast,ordre.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lireEntite(id: string): Promise<Ligne | null> {
  if (!identifiantFiche(id)) return null;
  const lecture = await lire(`/rest/v1/v_entite_fiche?select=*&entite_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireEvenement(id: string): Promise<Ligne | null> {
  if (!identifiantFiche(id)) return null;
  const lecture = await lire(`/rest/v1/v_evenement_fiche?select=*&evenement_id=eq.${encodeURIComponent(id)}&limit=1`);
  return lecture.lignes[0] ?? null;
}

export async function lireConnexionsSujet(id: string): Promise<Ligne[]> {
  if (!identifiantFiche(id)) return [];
  const lecture = await lire(
    `/rest/v1/v_sujet_connexion?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=relation.asc,source_titre.asc`,
  );
  return lecture.lignes;
}

export async function lireCarteSujet(id: string): Promise<Ligne[]> {
  if (!identifiantFiche(id)) return [];
  const lecture = await lire(`/rest/v1/v_sujet_carte?select=*&sujet_id=eq.${encodeURIComponent(id)}&order=ordre.asc.nullslast`);
  return lecture.lignes;
}

export async function lireEntitesDesThemes(themeIds: readonly string[]): Promise<Ligne[]> {
  const ids = themeIds.filter(identifiantFiche);
  if (ids.length === 0) return [];
  return lirePages(`/rest/v1/v_sujet_entite?select=theme_id,entite_id,type&theme_id=in.(${ids.join(",")})&order=entite_id.asc`);
}

export async function lireEntitesDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  return lirePages(
    `/rest/v1/v_sujet_entite?select=sujet_id,entite_id,type,titre,date_libelle,debut_annee,fin_annee,description_courte,latitude,longitude,approximatif&theme_id=eq.${encodeURIComponent(themeId)}&order=ordre.asc.nullslast`,
  );
}

export async function lireEvenementsDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  return lirePages(
    `/rest/v1/v_sujet_evenement?select=sujet_id,evenement_id,titre,date_libelle,debut_annee,fin_annee,description_courte,latitude,longitude,approximatif&theme_id=eq.${encodeURIComponent(themeId)}&order=debut_annee.asc.nullslast,ordre.asc.nullslast`,
  );
}

export async function lireConnexionsDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  return lirePages(
    `/rest/v1/v_sujet_connexion?select=sujet_id,source_id,source_titre,cible_id,cible_titre,relation,type&theme_id=eq.${encodeURIComponent(themeId)}&order=relation.asc,source_titre.asc`,
  );
}

export async function lireLiensCauseDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  const theme = encodeURIComponent(themeId);
  return lirePages(
    `/rest/v1/v_evenement_liens?select=lien_id,type,phrase,source_id,source_titre,source_annee,source_lat,source_lon,source_theme_ids,source_sujet_ids,cible_id,cible_titre,cible_annee,cible_lat,cible_lon,cible_theme_ids,cible_sujet_ids&or=(source_theme_ids.cs.{${theme}},cible_theme_ids.cs.{${theme}})&order=source_annee.asc.nullslast,lien_id.asc`,
  );
}

export async function lireTagsDuTheme(themeId: string): Promise<Ligne[]> {
  if (!identifiantFiche(themeId)) return [];
  try {
    return await lirePages(
      `/rest/v1/v_evenement_fiche?select=evenement_id,tags&theme_ids=cs.{${encodeURIComponent(themeId)}}&order=evenement_id.asc`,
    );
  } catch (erreur) {
    if (erreur instanceof Error && erreur.message.includes("42703")) return [];
    throw erreur;
  }
}

export async function lireCarteDesSujets(sujetIds: readonly string[]): Promise<Ligne[]> {
  const ids = sujetIds.filter(identifiantFiche);
  if (ids.length === 0) return [];
  return lirePages(
    `/rest/v1/v_sujet_carte?select=id,sujet_id,theme_id,element_type,entite_type,titre,latitude,longitude,geojson,localisation,element_cle,date_libelle,annee,fin_annee,approximatif&sujet_id=in.(${ids.join(",")})&order=ordre.asc.nullslast`,
  );
}

export async function lireFriseSujet(id: string): Promise<Ligne[]> {
  if (!identifiantFiche(id)) return [];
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
  if (!identifiantFiche(id)) return [];
  const lecture = await lire(
    `/rest/v1/entite_nom?select=nom,langue,debut_annee,fin_annee,approximatif&entite_id=eq.${encodeURIComponent(id)}&order=debut_annee.asc.nullslast`,
  );
  return lecture.lignes;
}

export async function lirePointEntite(id: string): Promise<Ligne | null> {
  if (!identifiantFiche(id)) return null;
  const lecture = await lire(
    `/rest/v1/v_entite_fiche?select=entite_id,titre,latitude,longitude,geojson&entite_id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return lecture.lignes[0] ?? null;
}

export async function lireTagsEvenements(ids: readonly string[]): Promise<Ligne[]> {
  const propres = ids.filter(identifiantFiche);
  if (propres.length === 0) return [];
  try {
    return await lirePages(`/rest/v1/v_evenement_fiche?select=evenement_id,tags&evenement_id=in.(${propres.join(",")})&order=evenement_id.asc`);
  } catch (erreur) {
    if (erreur instanceof Error && erreur.message.includes("42703")) return [];
    throw erreur;
  }
}

export async function lireCatalogueEvenements(): Promise<Ligne[]> {
  return lirePages(
    "/rest/v1/v_evenement_fiche?select=evenement_id,titre,date_libelle,debut_annee,fin_annee,approximatif,description_courte,lieu_titre,theme_ids,themes&order=debut_annee.asc",
  );
}

export async function lireListe(chemin: string): Promise<PageListe<Ligne>> {
  const lecture = await lire(chemin, true);
  return { lignes: lecture.lignes, total: lecture.total };
}

async function lire(chemin: string, compter = false): Promise<Lecture> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "").trim();
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !cle) throw new Error("Configuration Supabase absente.");
  let derniere = "Lecture Supabase impossible.";
  for (let essai = 0; essai <= DELAIS_RELANCE_MS.length; essai += 1) {
    if (essai > 0) await attendre(DELAIS_RELANCE_MS[essai - 1] ?? 400);
    let reponse: Response;
    try {
      const headers: Record<string, string> = { apikey: cle, Authorization: `Bearer ${cle}`, Accept: "application/json" };
      if (compter) headers.Prefer = "count=exact";
      reponse = await fetch(`${url}${chemin}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      derniere = "Lecture Supabase impossible (réseau).";
      continue;
    }
    if (reponse.ok) {
      const json: unknown = await reponse.json();
      if (!Array.isArray(json)) throw new Error("Réponse Supabase illisible.");
      const lignes = json as Ligne[];
      return { lignes, total: compter ? totalDepuis(reponse.headers.get("content-range"), lignes.length) : lignes.length };
    }
    const code = await codeErreur(reponse);
    if (reponse.status === 400 && code === "22P02") return { lignes: [], total: 0 };
    derniere = `Lecture Supabase impossible (${reponse.status}${code ? ` ${code}` : ""}).`;
    if (!transitoire(reponse.status)) throw new Error(derniere);
  }
  throw new Error(derniere);
}

function transitoire(statut: number): boolean {
  return statut >= 500 || statut === 429 || statut === 408;
}

async function codeErreur(reponse: Response): Promise<string | null> {
  try {
    const corps = (await reponse.json()) as { code?: unknown };
    return typeof corps.code === "string" ? corps.code : null;
  } catch {
    return null;
  }
}

function attendre(delai: number): Promise<void> {
  return new Promise((resoudre) => setTimeout(resoudre, delai));
}

function totalDepuis(entete: string | null, repli: number): number {
  const compte = /\/(\d+)\s*$/.exec(entete ?? "");
  if (!compte) return repli;
  const total = Number(compte[1]);
  return Number.isFinite(total) ? total : repli;
}
