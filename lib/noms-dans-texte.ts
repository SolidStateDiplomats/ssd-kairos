export type NomCitable = {
  id: string;
  titre: string;
  genre: "entite" | "evenement";
  latitude: number | null;
  longitude: number | null;
  date: string | null;
  description: string | null;
  type?: string | null;
  approximatif?: boolean;
};

export type SegmentTexte =
  | { genre: "texte"; texte: string }
  | { genre: "nom"; texte: string; nom: NomCitable };

export function plierNom(valeur: string): string {
  return valeur
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export function segmentsNoms(texte: string, noms: readonly NomCitable[]): SegmentTexte[] {
  if (!texte) return [];
  const tries = [...noms]
    .filter((nom) => nom.titre.trim().length >= 3)
    .sort((a, b) => b.titre.length - a.titre.length || a.titre.localeCompare(b.titre, "fr"));
  const plie = plierNom(texte);
  const pris = new Array<boolean>(texte.length).fill(false);
  const marques: Array<{ debut: number; fin: number; nom: NomCitable }> = [];
  for (const nom of tries) {
    const cible = plierNom(nom.titre.trim());
    if (cible.length < 3) continue;
    let depuis = 0;
    while (depuis <= plie.length - cible.length) {
      const debut = plie.indexOf(cible, depuis);
      if (debut < 0) break;
      const fin = debut + cible.length;
      const libre = pris.slice(debut, fin).every((casePrise) => !casePrise);
      const avant = debut === 0 || !estLettre(plie[debut - 1]!);
      const apres = fin === plie.length || !estLettre(plie[fin]!);
      if (libre && avant && apres) {
        for (let i = debut; i < fin; i += 1) pris[i] = true;
        marques.push({ debut, fin, nom });
        break;
      }
      depuis = debut + 1;
    }
  }
  marques.sort((a, b) => a.debut - b.debut);
  const segments: SegmentTexte[] = [];
  let curseur = 0;
  for (const marque of marques) {
    if (marque.debut > curseur) segments.push({ genre: "texte", texte: texte.slice(curseur, marque.debut) });
    segments.push({ genre: "nom", texte: texte.slice(marque.debut, marque.fin), nom: marque.nom });
    curseur = marque.fin;
  }
  if (curseur < texte.length) segments.push({ genre: "texte", texte: texte.slice(curseur) });
  return segments;
}

function estLettre(caractere: string): boolean {
  return /\p{L}|\p{N}/u.test(caractere);
}
