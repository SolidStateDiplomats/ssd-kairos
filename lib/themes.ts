import { correspondDimension, dimensionsDemandees, lireDimensionPrincipale, lireDimensions } from "./dimensions.ts";

export type Theme = {
  id: string;
  intitule: string;
  saisonNom: string;
  semaine: number | null;
  nbEntites: number | null;
  nbEvenements: number | null;
  nbConnexions: number | null;
};

export type EntiteTheme = {
  id: string;
  nom: string;
  type: string;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  roleLigne: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
  themes: Theme[];
};

export type EntiteLiee = {
  id: string;
  nom: string;
  type: string | null;
  role: string | null;
};

export type EvenementTheme = {
  id: string;
  titre: string;
  description: string | null;
  dateLibelle: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  lieuId: string | null;
  lieuNom: string | null;
  sourceLibelle: string | null;
  sourceUrl: string | null;
  fiabilite: string | null;
  entites: EntiteLiee[];
  dimensions: string[];
  dimensionPrincipale: string | null;
  themes: Theme[];
};

export type ConnexionTheme = {
  id: string;
  type: string;
  deId: string;
  deNom: string;
  versId: string;
  versNom: string;
  sourceLibelle: string | null;
  fiabilite: string | null;
  themes: Theme[];
};

export type CorpusThemes = {
  themes: Theme[];
  entites: EntiteTheme[];
  evenements: EvenementTheme[];
  connexions: ConnexionTheme[];
};

export type FiltresEntites = {
  theme: string | null;
  type: string | null;
  debut: number | null;
  fin: number | null;
  fiabilite: string | null;
  q: string | null;
  entite: string | null;
};

export type FiltresEvenements = {
  theme: string | null;
  debut: number | null;
  fin: number | null;
  q: string | null;
  fiabilite: string | null;
  entite: string | null;
  evenement: string | null;
  connexion: string | null;
  dimensions: string[];
};

export type FiltresConnexions = {
  theme: string | null;
  connexion: string | null;
  entite: string | null;
};

export const TYPES_ENTITE = ["personne", "lieu", "peuple", "institution"] as const;
export const FIABILITES = ["sure", "incertaine", "contestee"] as const;
export const TYPES_CONNEXION = [
  "succede_a",
  "parent_de",
  "voyage_vers",
  "gouverne",
  "affronte",
  "membre_de",
  "situe_dans",
] as const;

const LIBELLES_CONNEXION: Record<string, string> = {
  succede_a: "succède à",
  parent_de: "parent de",
  voyage_vers: "voyage vers",
  gouverne: "gouverne",
  affronte: "affronte",
  membre_de: "membre de",
  situe_dans: "situé dans",
};

const LIBELLES_ROLE: Record<string, string> = {
  acteur: "acteur",
  temoin: "témoin",
  victime: "victime",
  organisateur: "organisateur",
};

const LIBELLES_FIABILITE: Record<string, string> = {
  sure: "sûre",
  incertaine: "incertaine",
  contestee: "contestée",
};

type Ligne = Record<string, unknown>;
type Lecture = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const LIMITE = 2000;

export function libelleConnexion(type: string): string {
  return LIBELLES_CONNEXION[type] ?? type.replaceAll("_", " ");
}

export function libelleRole(role: string | null): string | null {
  if (!role) return null;
  return LIBELLES_ROLE[role] ?? role;
}

export function libelleFiabilite(valeur: string | null): string | null {
  if (!valeur) return null;
  return LIBELLES_FIABILITE[valeur] ?? valeur;
}

export function lireFiltresEntites(params: Record<string, string | string[] | undefined>): FiltresEntites {
  const type = premier(params.type);
  const fiabilite = premier(params.fiabilite);
  return {
    theme: premier(params.theme),
    type: type && (TYPES_ENTITE as readonly string[]).includes(type) ? type : null,
    debut: entierParam(params.debut),
    fin: entierParam(params.fin),
    fiabilite: fiabilite && (FIABILITES as readonly string[]).includes(fiabilite) ? fiabilite : null,
    q: premier(params.q),
    entite: premier(params.entite),
  };
}

export function lireFiltresEvenements(params: Record<string, string | string[] | undefined>): FiltresEvenements {
  const fiabilite = premier(params.fiabilite);
  const connexion = premier(params.connexion);
  return {
    theme: premier(params.theme),
    debut: entierParam(params.debut),
    fin: entierParam(params.fin),
    q: premier(params.q),
    fiabilite: fiabilite && (FIABILITES as readonly string[]).includes(fiabilite) ? fiabilite : null,
    entite: premier(params.entite),
    evenement: premier(params.evenement),
    connexion: connexion && (TYPES_CONNEXION as readonly string[]).includes(connexion) ? connexion : null,
    dimensions: dimensionsDemandees(params.dimension),
  };
}

export function lireFiltresConnexions(params: Record<string, string | string[] | undefined>): FiltresConnexions {
  const connexion = premier(params.connexion);
  return {
    theme: premier(params.theme),
    connexion: connexion && (TYPES_CONNEXION as readonly string[]).includes(connexion) ? connexion : null,
    entite: premier(params.entite),
  };
}

export function filtrerEntites(
  entites: readonly EntiteTheme[],
  themes: readonly Theme[],
  filtres: FiltresEntites,
): EntiteTheme[] {
  const cherche = normaliser(filtres.q);
  const retenues = entites.filter((entite) => {
    if (filtres.entite && entite.id !== filtres.entite) return false;
    if (filtres.theme && !entite.themes.some((theme) => theme.id === filtres.theme)) return false;
    if (filtres.type && entite.type !== filtres.type) return false;
    if (filtres.fiabilite && entite.fiabilite !== filtres.fiabilite) return false;
    if (cherche && !normaliser(entite.nom).includes(cherche)) return false;
    if (!chevauche(entite.debutAnnee, entite.finAnnee, filtres.debut, filtres.fin)) return false;
    return true;
  });
  return trierEntites(retenues, themes);
}

export function filtrerEvenements(
  evenements: readonly EvenementTheme[],
  themes: readonly Theme[],
  filtres: FiltresEvenements,
): EvenementTheme[] {
  const cherche = normaliser(filtres.q);
  const retenus = evenements.filter((evenement) => {
    if (filtres.theme && !evenement.themes.some((theme) => theme.id === filtres.theme)) return false;
    if (filtres.fiabilite && evenement.fiabilite !== filtres.fiabilite) return false;
    if (cherche && !normaliser(`${evenement.titre}\n${evenement.description ?? ""}`).includes(cherche)) return false;
    if (!correspondDimension(evenement.dimensions, evenement.dimensionPrincipale, filtres.dimensions)) return false;
    if (filtres.evenement && evenement.id !== filtres.evenement) return false;
    if (filtres.entite && !evenementLie(evenement, filtres.entite)) return false;
    if (!chevauche(evenement.debutAnnee, evenement.finAnnee, filtres.debut, filtres.fin)) return false;
    return true;
  });
  return trierEvenements(retenus, themes);
}

export function filtrerConnexions(
  connexions: readonly ConnexionTheme[],
  themes: readonly Theme[],
  filtres: FiltresConnexions,
): ConnexionTheme[] {
  const retenues = connexions.filter((connexion) => {
    if (filtres.theme && !connexion.themes.some((theme) => theme.id === filtres.theme)) return false;
    if (filtres.connexion && connexion.type !== filtres.connexion) return false;
    if (filtres.entite && connexion.deId !== filtres.entite && connexion.versId !== filtres.entite) return false;
    return true;
  });
  const rang = rangThemes(themes);
  return [...retenues].sort((a, b) => {
    const theme = rangTheme(a.themes, rang) - rangTheme(b.themes, rang);
    if (theme !== 0) return theme;
    const type = libelleConnexion(a.type).localeCompare(libelleConnexion(b.type), "fr");
    if (type !== 0) return type;
    return a.deNom.localeCompare(b.deNom, "fr");
  });
}

export function assemblerCorpus(
  themesLignes: readonly Ligne[],
  entitesLignes: readonly Ligne[],
  evenementsLignes: readonly Ligne[],
  connexionsLignes: readonly Ligne[],
): CorpusThemes {
  const themes = themesDepuis(themesLignes);
  const parId = new Map(themes.map((theme) => [theme.id, theme]));
  return {
    themes,
    entites: regrouperEntites(entitesLignes, parId),
    evenements: regrouperEvenements(evenementsLignes, parId),
    connexions: regrouperConnexions(connexionsLignes, parId),
  };
}

export async function lireCorpusThemes(lire: (chemin: string) => Promise<Lecture> = lireParDefaut): Promise<CorpusThemes> {
  const [themes, entites, evenements, connexions] = await Promise.all([
    lire(`/rest/v1/v_theme?select=theme_id,intitule,saison_nom,semaine,nb_entites,nb_evenements,nb_connexions&order=semaine.asc,intitule.asc&limit=${LIMITE}`),
    lire(
      `/rest/v1/v_theme_entite?select=theme_id,entite_id,type,nom,date_libelle,debut_annee,fin_annee,role_ligne,fiabilite,source_libelle,source_url&limit=${LIMITE}`,
    ),
    lire(
      `/rest/v1/v_theme_evenement?select=theme_id,evenement_id,titre,description,date_libelle,debut_annee,fin_annee,lieu_id,lieu_nom,source_libelle,source_url,fiabilite,entites,dimensions,dimension_principale&limit=${LIMITE}`,
    ),
    lire(
      `/rest/v1/v_theme_connexion?select=theme_id,connexion_id,type,de_id,de_nom,vers_id,vers_nom,source_libelle,fiabilite&limit=${LIMITE}`,
    ),
  ]);
  return assemblerCorpus(
    themes.etat === "ok" ? themes.lignes : [],
    entites.etat === "ok" ? entites.lignes : [],
    evenements.etat === "ok" ? evenements.lignes : [],
    connexions.etat === "ok" ? connexions.lignes : [],
  );
}

function regrouperEntites(lignes: readonly Ligne[], themes: ReadonlyMap<string, Theme>): EntiteTheme[] {
  const groupes = new Map<string, EntiteTheme>();
  for (const ligne of lignes) {
    const id = texte(ligne.entite_id);
    const nom = texte(ligne.nom);
    if (!id || !nom) continue;
    const theme = themes.get(texte(ligne.theme_id) ?? "");
    const existant = groupes.get(id);
    if (existant) {
      if (theme && !existant.themes.some((connu) => connu.id === theme.id)) existant.themes.push(theme);
      existant.roleLigne = existant.roleLigne ?? texte(ligne.role_ligne);
      existant.dateLibelle = existant.dateLibelle ?? texte(ligne.date_libelle);
      existant.sourceLibelle = existant.sourceLibelle ?? texte(ligne.source_libelle);
      existant.sourceUrl = existant.sourceUrl ?? texte(ligne.source_url);
      existant.fiabilite = existant.fiabilite ?? texte(ligne.fiabilite);
      continue;
    }
    groupes.set(id, {
      id,
      nom,
      type: texte(ligne.type) ?? "",
      dateLibelle: texte(ligne.date_libelle),
      debutAnnee: entier(ligne.debut_annee),
      finAnnee: entier(ligne.fin_annee),
      roleLigne: texte(ligne.role_ligne),
      sourceLibelle: texte(ligne.source_libelle),
      sourceUrl: texte(ligne.source_url),
      fiabilite: texte(ligne.fiabilite),
      themes: theme ? [theme] : [],
    });
  }
  return [...groupes.values()];
}

function regrouperEvenements(lignes: readonly Ligne[], themes: ReadonlyMap<string, Theme>): EvenementTheme[] {
  const groupes = new Map<string, EvenementTheme>();
  for (const ligne of lignes) {
    const id = texte(ligne.evenement_id);
    const titre = texte(ligne.titre);
    if (!id || !titre) continue;
    const theme = themes.get(texte(ligne.theme_id) ?? "");
    const existant = groupes.get(id);
    if (existant) {
      if (theme && !existant.themes.some((connu) => connu.id === theme.id)) existant.themes.push(theme);
      for (const code of lireDimensions(ligne.dimensions)) {
        if (!existant.dimensions.includes(code)) existant.dimensions.push(code);
      }
      existant.dimensionPrincipale = existant.dimensionPrincipale ?? lireDimensionPrincipale(ligne.dimension_principale);
      existant.description = existant.description ?? texte(ligne.description);
      continue;
    }
    groupes.set(id, {
      id,
      titre,
      dateLibelle: texte(ligne.date_libelle),
      debutAnnee: entier(ligne.debut_annee),
      finAnnee: entier(ligne.fin_annee),
      lieuId: texte(ligne.lieu_id),
      lieuNom: texte(ligne.lieu_nom),
      sourceLibelle: texte(ligne.source_libelle),
      sourceUrl: texte(ligne.source_url),
      fiabilite: texte(ligne.fiabilite),
      entites: entitesLiees(ligne.entites),
      description: texte(ligne.description),
      dimensions: lireDimensions(ligne.dimensions),
      dimensionPrincipale: lireDimensionPrincipale(ligne.dimension_principale),
      themes: theme ? [theme] : [],
    });
  }
  return [...groupes.values()];
}

function regrouperConnexions(lignes: readonly Ligne[], themes: ReadonlyMap<string, Theme>): ConnexionTheme[] {
  const groupes = new Map<string, ConnexionTheme>();
  for (const ligne of lignes) {
    const id = texte(ligne.connexion_id);
    const deNom = texte(ligne.de_nom);
    const versNom = texte(ligne.vers_nom);
    if (!id || !deNom || !versNom) continue;
    const theme = themes.get(texte(ligne.theme_id) ?? "");
    const existant = groupes.get(id);
    if (existant) {
      if (theme && !existant.themes.some((connu) => connu.id === theme.id)) existant.themes.push(theme);
      continue;
    }
    groupes.set(id, {
      id,
      type: texte(ligne.type) ?? "",
      deId: texte(ligne.de_id) ?? "",
      deNom,
      versId: texte(ligne.vers_id) ?? "",
      versNom,
      sourceLibelle: texte(ligne.source_libelle),
      fiabilite: texte(ligne.fiabilite),
      themes: theme ? [theme] : [],
    });
  }
  return [...groupes.values()];
}

function themesDepuis(lignes: readonly Ligne[]): Theme[] {
  return lignes.flatMap((ligne) => {
    const id = texte(ligne.theme_id);
    const intitule = texte(ligne.intitule);
    if (!id || !intitule) return [];
    return [
      {
        id,
        intitule,
        saisonNom: texte(ligne.saison_nom) ?? "",
        semaine: entier(ligne.semaine),
        nbEntites: entier(ligne.nb_entites),
        nbEvenements: entier(ligne.nb_evenements),
        nbConnexions: entier(ligne.nb_connexions),
      },
    ];
  });
}

function trierEntites(entites: readonly EntiteTheme[], themes: readonly Theme[]): EntiteTheme[] {
  const rang = rangThemes(themes);
  return [...entites].sort((a, b) => {
    const theme = rangTheme(a.themes, rang) - rangTheme(b.themes, rang);
    if (theme !== 0) return theme;
    const debut = (a.debutAnnee ?? Number.POSITIVE_INFINITY) - (b.debutAnnee ?? Number.POSITIVE_INFINITY);
    if (debut !== 0) return debut;
    return a.nom.localeCompare(b.nom, "fr");
  });
}

function trierEvenements(evenements: readonly EvenementTheme[], themes: readonly Theme[]): EvenementTheme[] {
  const rang = rangThemes(themes);
  return [...evenements].sort((a, b) => {
    const theme = rangTheme(a.themes, rang) - rangTheme(b.themes, rang);
    if (theme !== 0) return theme;
    const debut = (a.debutAnnee ?? Number.POSITIVE_INFINITY) - (b.debutAnnee ?? Number.POSITIVE_INFINITY);
    if (debut !== 0) return debut;
    return a.titre.localeCompare(b.titre, "fr");
  });
}

function rangThemes(themes: readonly Theme[]): Map<string, number> {
  return new Map(
    [...themes]
      .sort((a, b) => (a.semaine ?? 0) - (b.semaine ?? 0) || a.intitule.localeCompare(b.intitule, "fr"))
      .map((theme, index) => [theme.id, index]),
  );
}

function rangTheme(themes: readonly Theme[], rang: ReadonlyMap<string, number>): number {
  if (themes.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(...themes.map((theme) => rang.get(theme.id) ?? Number.POSITIVE_INFINITY));
}

function chevauche(debut: number | null, fin: number | null, demandeDebut: number | null, demandeFin: number | null): boolean {
  if (demandeDebut == null && demandeFin == null) return true;
  const borneDebut = debut ?? fin;
  const borneFin = fin ?? debut;
  if (borneDebut == null || borneFin == null) return false;
  if (demandeFin != null && borneDebut > demandeFin) return false;
  if (demandeDebut != null && borneFin < demandeDebut) return false;
  return true;
}

function evenementLie(evenement: EvenementTheme, entiteId: string): boolean {
  if (evenement.lieuId === entiteId) return true;
  return evenement.entites.some((entite) => entite.id === entiteId);
}

function entitesLiees(valeur: unknown): EntiteLiee[] {
  const brut = typeof valeur === "string" ? json(valeur) : valeur;
  if (!Array.isArray(brut)) return [];
  return brut.flatMap((entree) => {
    if (!entree || typeof entree !== "object") return [];
    const ligne = entree as Ligne;
    const id = texte(ligne.entite_id);
    const nom = texte(ligne.nom);
    if (!id || !nom) return [];
    return [{ id, nom, type: texte(ligne.type), role: texte(ligne.role) }];
  });
}

function premier(valeur: string | string[] | undefined): string | null {
  const brut = Array.isArray(valeur) ? valeur[0] : valeur;
  const propre = brut?.trim() ?? "";
  return propre || null;
}

function entierParam(valeur: string | string[] | undefined): number | null {
  return entier(premier(valeur));
}

function normaliser(valeur: string | null | undefined): string {
  return (valeur ?? "").trim().toLocaleLowerCase("fr");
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
    const jsonCorps: unknown = await reponse.json();
    if (!Array.isArray(jsonCorps)) return { etat: "vide" };
    return { etat: "ok", lignes: jsonCorps as Ligne[] };
  } catch {
    return { etat: "vide" };
  }
}

function json(valeur: string): unknown {
  try {
    return JSON.parse(valeur);
  } catch {
    return null;
  }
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
