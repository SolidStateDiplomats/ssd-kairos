const TIRET = "[—–-]";

function ligneNette(brut: string): string {
  return brut
    .trim()
    .replace(/^\*+/, "")
    .replace(/\*+$/, "")
    .replace(/^#{1,3}\s+/, "")
    .trim();
}

/** Ligne d'en-tête répétée par la base, pas un paragraphe du récit. */
export function estLigneMeta(brut: string, titre: string): boolean {
  const nu = ligneNette(brut);
  if (!nu) return false;
  if (titre.trim() !== "" && nu === titre.trim()) return true;
  if (new RegExp(`^Kairos\\s*${TIRET}\\s*Saison\\b`, "i").test(nu) && /publié\s*$/i.test(nu)) return true;
  if (new RegExp(`^Élément du jour\\s+\\d+\\s*/\\s*\\d+\\s*${TIRET}`, "i").test(nu)) return true;
  return false;
}

/**
 * Retire seulement l'en-tête qui répète le titre ou les mentions de publication.
 * Le reste du corps, y compris une reprise plus loin, est conservé.
 */
export function filtrerCorps(corps: string, titre: string): string {
  const lignes = corps.replaceAll("\r\n", "\n").split("\n");
  let index = 0;
  while (index < lignes.length && lignes[index].trim() === "") index += 1;
  while (index < lignes.length) {
    const brut = lignes[index].trim();
    if (brut === "") {
      let suivant = index + 1;
      while (suivant < lignes.length && lignes[suivant].trim() === "") suivant += 1;
      if (suivant < lignes.length && estLigneMeta(lignes[suivant], titre)) {
        index = suivant;
        continue;
      }
      break;
    }
    if (!estLigneMeta(brut, titre)) break;
    index += 1;
  }
  return lignes.slice(index).join("\n").trim();
}
