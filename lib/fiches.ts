import { formaterAnnee } from "./annees.ts";
import { lireDimensionPrincipale, lireDimensions } from "./dimensions.ts";

export type Ligne = Record<string, unknown>;

export type ThemeFiche = {
  id: string;
  titre: string;
  accroche: string | null;
  description: string | null;
  visuelUrl: string | null;
  visuelAlt: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  epoqueLibelle: string | null;
  regionLibelle: string | null;
  regionGeometrie: unknown;
  ordreTrame: number | null;
  nbSujets: number | null;
  approximatif: boolean;
  sujets: SujetResume[];
};

export type SujetResume = {
  id: string;
  rang: number | null;
  titre: string;
  accroche: string | null;
  visuelUrl: string | null;
  visuelAlt: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  epoqueLibelle: string | null;
};

export type PageListe<T> = { lignes: T[]; total: number };

const LIMITE_PAGE = 50;

export function altVisuel(alt: string | null | undefined, titre: string): string {
  const propre = alt?.trim();
  return propre || titre;
}

export function libelleEpoque(
  epoque: string | null,
  debut: number | null,
  fin: number | null,
): string | null {
  if (epoque) return epoque;
  if (debut != null && fin != null && debut !== fin) return `${formaterAnnee(debut)} – ${formaterAnnee(fin)}`;
  if (debut != null) return formaterAnnee(debut);
  if (fin != null) return formaterAnnee(fin);
  return null;
}

export function paragraphe(texte: string | null): string[] {
  if (!texte?.trim()) return [];
  return texte
    .replaceAll("\r\n", "\n")
    .split(/\n{2,}/)
    .map((bloc) => bloc.trim())
    .filter(Boolean);
}

export function typeGeometrie(valeur: unknown): "point" | "chemin" | "region" | null {
  const brut = typeof valeur === "string" ? json(valeur) : valeur;
  if (!brut || typeof brut !== "object" || !("type" in brut)) return null;
  const type = String((brut as { type: string }).type);
  if (type === "Point" || type === "MultiPoint") return "point";
  if (type === "LineString" || type === "MultiLineString") return "chemin";
  if (type === "Polygon" || type === "MultiPolygon") return "region";
  return null;
}

export function requeteEntites(filtres: {
  theme: string | null;
  tags: string[];
  principal: string | null;
  types: string[];
  de: number | null;
  a: number | null;
  fiabilite: string | null;
  q: string | null;
  page: number;
}): string {
  const params = [`select=entite_id,type,titre,date_libelle,debut_annee,fin_annee,description_courte,dimensions,dimension_principale,fiabilite,theme_ids,localisation`, `order=titre.asc`];
  ajouterFiltresCommuns(params, filtres, "titre");
  if (filtres.types.length > 0) {
    const types = filtres.types.flatMap((type) => (type === "organisation" ? ["organisation", "institution"] : [type]));
    params.push(`type=in.(${[...new Set(types)].join(",")})`);
  }
  params.push(`limit=${LIMITE_PAGE}`, `offset=${Math.max(0, filtres.page - 1) * LIMITE_PAGE}`);
  return `/rest/v1/v_entite_fiche?${params.join("&")}`;
}

export function requeteEvenements(filtres: {
  theme: string | null;
  tags: string[];
  principal: string | null;
  de: number | null;
  a: number | null;
  fiabilite: string | null;
  q: string | null;
  page: number;
}): string {
  const params = [
    `select=evenement_id,titre,date_libelle,debut_annee,fin_annee,description_courte,dimensions,dimension_principale,fiabilite,lieu_titre,theme_ids`,
    `order=debut_annee.asc.nullslast`,
  ];
  ajouterFiltresCommuns(params, filtres, "titre");
  params.push(`limit=${LIMITE_PAGE}`, `offset=${Math.max(0, filtres.page - 1) * LIMITE_PAGE}`);
  return `/rest/v1/v_evenement_fiche?${params.join("&")}`;
}

function ajouterFiltresCommuns(
  params: string[],
  filtres: {
    theme: string | null;
    tags: string[];
    principal: string | null;
    de: number | null;
    a: number | null;
    fiabilite: string | null;
    q: string | null;
  },
  champTexte: string,
) {
  if (filtres.theme) params.push(`theme_ids=cs.{${filtres.theme}}`);
  if (filtres.tags.length > 0) params.push(`dimensions=ov.{${filtres.tags.join(",")}}`);
  if (filtres.principal) params.push(`dimension_principale=eq.${filtres.principal}`);
  if (filtres.a != null) params.push(`debut_annee=lte.${filtres.a}`);
  if (filtres.fiabilite) params.push(`fiabilite=eq.${filtres.fiabilite}`);
  const cherche = filtreTexte(filtres.q);
  const periode =
    filtres.de != null
      ? `fin_annee.gte.${filtres.de},and(fin_annee.is.null,debut_annee.gte.${filtres.de})`
      : null;
  const motif = cherche ? encodeURIComponent(cherche) : null;
  const texte = motif ? `${champTexte}.ilike.*${motif}*,description_courte.ilike.*${motif}*` : null;
  if (periode && texte) params.push(`and=(or(${periode}),or(${texte}))`);
  else if (periode) params.push(`or=(${periode})`);
  else if (texte) params.push(`or=(${texte})`);
}

export function filtreTexte(valeur: string | null): string | null {
  if (!valeur) return null;
  const propre = valeur.replace(/[*,()]/g, " ").trim();
  return propre || null;
}

export function lireFiltresListe(params: Record<string, string | string[] | undefined>) {
  const tags = dimensionsDemandeesLocal(params.tags ?? params.dimension);
  const types = (premier(params.type) ?? "")
    .split(",")
    .map((type) => type.trim())
    .filter((type) => ["personne", "lieu", "peuple", "organisation", "institution"].includes(type));
  const page = Math.max(1, entier(premier(params.page)) ?? 1);
  return {
    theme: uuid(premier(params.theme)),
    tags,
    principal: tagsConnus(premier(params.principal)),
    types,
    de: entier(premier(params.de) ?? premier(params.debut)),
    a: entier(premier(params.a) ?? premier(params.fin)),
    fiabilite: (["sure", "incertaine", "contestee"] as const).find((code) => code === premier(params.fiabilite)) ?? null,
    q: premier(params.q),
    page,
  };
}

export function themeDepuis(ligne: Ligne | undefined): ThemeFiche | null {
  if (!ligne) return null;
  const id = texte(ligne.theme_id);
  const titre = texte(ligne.titre);
  if (!id || !titre) return null;
  return {
    id,
    titre,
    accroche: texte(ligne.accroche),
    description: texte(ligne.description),
    visuelUrl: texte(ligne.visuel_url),
    visuelAlt: texte(ligne.visuel_alt),
    debutAnnee: entier(ligne.debut_annee),
    finAnnee: entier(ligne.fin_annee),
    epoqueLibelle: texte(ligne.epoque_libelle),
    regionLibelle: texte(ligne.region_libelle),
    regionGeometrie: ligne.region_geometrie ?? null,
    ordreTrame: entier(ligne.ordre_trame),
    nbSujets: entier(ligne.nb_sujets),
    approximatif: ligne.approximatif === true,
    sujets: sujetsDepuis(ligne.sujets),
  };
}

export function sujetsDepuis(valeur: unknown): SujetResume[] {
  const brut = Array.isArray(valeur) ? valeur : [];
  return brut.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Ligne;
    const id = texte(ligne.sujet_id);
    const titre = texte(ligne.titre);
    if (!id || !titre) return [];
    return [
      {
        id,
        rang: entier(ligne.rang),
        titre,
        accroche: texte(ligne.accroche),
        visuelUrl: texte(ligne.visuel_url),
        visuelAlt: texte(ligne.visuel_alt),
        debutAnnee: entier(ligne.debut_annee),
        finAnnee: entier(ligne.fin_annee),
        epoqueLibelle: texte(ligne.epoque_libelle),
      },
    ];
  });
}

export type SourceFiche = { libelle: string | null; url: string | null; principale: boolean };

export type LienTheme = { id: string; titre: string };

export type LienSujet = { id: string; titre: string; rang: number | null };

export type EvenementLie = {
  id: string;
  titre: string;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  role: string | null;
};

export type ParticipantFiche = {
  id: string;
  titre: string;
  type: string | null;
  role: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  geojson: unknown;
};

export function sourcesDepuis(valeur: unknown): SourceFiche[] {
  const brut = Array.isArray(valeur) ? valeur : typeof valeur === "string" ? json(valeur) : [];
  const liste = (Array.isArray(brut) ? brut : []).flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Ligne;
    const libelle = texte(ligne.source_libelle) ?? texte(ligne.libelle) ?? texte(ligne.titre);
    const url = texte(ligne.source_url) ?? texte(ligne.url);
    if (!libelle && !url) return [];
    return [{ libelle, url, principale: ligne.principale === true }];
  });
  if (liste.length > 0 && !liste.some((source) => source.principale)) liste[0].principale = true;
  return liste.sort((a, b) => Number(b.principale) - Number(a.principale));
}

export function themesDepuis(valeur: unknown): LienTheme[] {
  return commeTableau(valeur).flatMap((ligne) => {
    const id = texte(ligne.theme_id) ?? texte(ligne.id);
    const titre = texte(ligne.titre) ?? texte(ligne.intitule);
    if (!id || !titre) return [];
    return [{ id, titre }];
  });
}

export function sujetsLiensDepuis(valeur: unknown): LienSujet[] {
  return commeTableau(valeur).flatMap((ligne) => {
    const id = texte(ligne.sujet_id) ?? texte(ligne.id);
    const titre = texte(ligne.titre);
    if (!id || !titre) return [];
    return [{ id, titre, rang: entier(ligne.rang) }];
  });
}

export function evenementsLiesDepuis(valeur: unknown): EvenementLie[] {
  return commeTableau(valeur).flatMap((ligne) => {
    const id = texte(ligne.evenement_id) ?? texte(ligne.id);
    const titre = texte(ligne.titre);
    if (!id || !titre) return [];
    return [
      {
        id,
        titre,
        dateLibelle: texte(ligne.date_libelle),
        debutAnnee: entier(ligne.debut_annee),
        finAnnee: entier(ligne.fin_annee),
        role: texte(ligne.role) ?? (ligne.lieu === true ? "lieu" : null),
      },
    ];
  });
}

export function participantsDepuis(valeur: unknown): ParticipantFiche[] {
  return commeTableau(valeur).flatMap((ligne) => {
    const id = texte(ligne.entite_id) ?? texte(ligne.id);
    const titre = texte(ligne.titre);
    if (!id || !titre) return [];
    return [
      {
        id,
        titre,
        type: texte(ligne.type),
        role: texte(ligne.role),
        debutAnnee: entier(ligne.debut_annee),
        finAnnee: entier(ligne.fin_annee),
        geojson: geometrieAffichee(ligne),
      },
    ];
  });
}

export function geometrieAffichee(ligne: Ligne): unknown {
  const geo = typeof ligne.geojson === "string" ? json(ligne.geojson) : ligne.geojson;
  if (geo && typeof geo === "object") return geo;
  if (texte(ligne.localisation) !== "point") return null;
  const lat = nombre(ligne.latitude);
  const lon = nombre(ligne.longitude);
  if (lat == null || lon == null) return null;
  return { type: "Point", coordinates: [lon, lat] };
}

export function lienPage(
  base: string,
  filtres: {
    theme: string | null;
    tags: readonly string[];
    principal: string | null;
    types: readonly string[];
    de: number | null;
    a: number | null;
    fiabilite: string | null;
    q: string | null;
  },
  page: number,
): string {
  const params = new URLSearchParams();
  if (filtres.theme) params.set("theme", filtres.theme);
  if (filtres.tags.length > 0) params.set("tags", filtres.tags.join(","));
  if (filtres.principal) params.set("principal", filtres.principal);
  if (filtres.types.length > 0) params.set("type", filtres.types.join(","));
  if (filtres.de != null) params.set("de", String(filtres.de));
  if (filtres.a != null) params.set("a", String(filtres.a));
  if (filtres.fiabilite) params.set("fiabilite", filtres.fiabilite);
  if (filtres.q) params.set("q", filtres.q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export { lireDimensions, lireDimensionPrincipale };

function dimensionsDemandeesLocal(valeur: string | string[] | undefined): string[] {
  const bruts = Array.isArray(valeur) ? valeur : valeur ? [valeur] : [];
  const codes = bruts.flatMap((entree) => entree.split(",").map((code) => code.trim()));
  return [...new Set(codes.filter((code) => tagsConnus(code)))];
}

function tagsConnus(code: string | null): string | null {
  if (!code) return null;
  return ["militaire", "politique", "culturelle", "scientifique", "economique", "religieuse"].includes(code) ? code : null;
}

function premier(valeur: string | string[] | undefined): string | null {
  const brut = Array.isArray(valeur) ? valeur[0] : valeur;
  const propre = brut?.trim() ?? "";
  return propre || null;
}

function texte(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

function entier(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return Math.trunc(valeur);
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Math.trunc(Number(valeur));
  return null;
}

function uuid(valeur: string | null): string | null {
  if (!valeur || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valeur)) return null;
  return valeur;
}

function commeTableau(valeur: unknown): Ligne[] {
  const brut = Array.isArray(valeur) ? valeur : typeof valeur === "string" ? json(valeur) : [];
  if (!Array.isArray(brut)) return [];
  return brut.filter((entree): entree is Ligne => Boolean(entree) && typeof entree === "object");
}

function nombre(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return null;
}

function json(valeur: string): unknown {
  try {
    return JSON.parse(valeur);
  } catch {
    return null;
  }
}

export const TAILLE_PAGE = LIMITE_PAGE;
