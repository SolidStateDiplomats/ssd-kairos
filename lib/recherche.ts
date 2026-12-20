import { sansInterp } from "./interp.ts";
import { normaliserRecherche } from "./navigation-themes.ts";

export type GenreRecherche = "theme" | "sujet" | "entite" | "evenement";

export type EntreeRecherche = {
  id: string;
  genre: GenreRecherche;
  titre: string;
  href: string;
  detail: string | null;
  texte: string;
};

export type IndexRecherche = {
  themes: EntreeRecherche[];
  sujets: EntreeRecherche[];
  entites: EntreeRecherche[];
  evenements: EntreeRecherche[];
};

export type GroupeRecherche = {
  titre: string;
  entrees: EntreeRecherche[];
};

const LIMITE = 6;

export function filtrerRecherche(index: IndexRecherche, requete: string): GroupeRecherche[] {
  const terme = normaliserRecherche(requete);
  if (terme.length < 2) return [];
  const groupes: GroupeRecherche[] = [
    { titre: "Thèmes", entrees: index.themes },
    { titre: "Sujets", entrees: index.sujets },
    { titre: "Entités", entrees: index.entites },
    { titre: "Événements", entrees: index.evenements },
  ];
  return groupes
    .map((groupe) => ({
      titre: groupe.titre,
      entrees: groupe.entrees.filter((entree) => entree.texte.includes(terme)).slice(0, LIMITE),
    }))
    .filter((groupe) => groupe.entrees.length > 0);
}

export function texteRecherche(...morceaux: readonly (string | null | undefined)[]): string {
  return normaliserRecherche(morceaux.filter(Boolean).join(" "));
}

export function titreRecherche(valeur: string): string {
  return sansInterp(valeur).trim();
}
