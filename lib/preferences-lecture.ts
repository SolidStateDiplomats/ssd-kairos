export const CLE_PREFERENCES = "kairos-lecture";
export const LIBELLE_PARAMETRES_AFFICHAGE = "Paramètres d'affichage";

export type ThemeLecture = "clair" | "sepia" | "sombre";
export type TailleLecture = "normal" | "grand" | "tres-grand";

export type PreferencesLecture = {
  theme: ThemeLecture;
  taille: TailleLecture;
};

export const PREFERENCES_DEFAUT: PreferencesLecture = { theme: "clair", taille: "normal" };

export function lirePreferences(brut: string | null): PreferencesLecture {
  try {
    const valeur = JSON.parse(brut ?? "null") as Partial<PreferencesLecture> | null;
    const theme = valeur?.theme === "sepia" || valeur?.theme === "sombre" ? valeur.theme : "clair";
    const taille = valeur?.taille === "grand" || valeur?.taille === "tres-grand" ? valeur.taille : "normal";
    return { theme, taille };
  } catch {
    return PREFERENCES_DEFAUT;
  }
}

export function classesPreferences(preferences: PreferencesLecture): string[] {
  const classes: string[] = [];
  if (preferences.theme !== "clair") classes.push(`lecture-${preferences.theme}`);
  if (preferences.taille !== "normal") classes.push(`texte-${preferences.taille}`);
  return classes;
}

export const SCRIPT_PREFERENCES = `(function(){try{var p=JSON.parse(localStorage.getItem("${CLE_PREFERENCES}")||"{}");var h=document.documentElement;if(p.theme==="sepia"||p.theme==="sombre")h.classList.add("lecture-"+p.theme);if(p.taille==="grand"||p.taille==="tres-grand")h.classList.add("texte-"+p.taille);}catch(e){}})();`;
