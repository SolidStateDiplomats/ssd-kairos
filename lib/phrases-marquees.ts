export type NatureMarquee = "interpretation" | "non_sourcee";

export type MarquePhrase = {
  phrase: string;
  nature: NatureMarquee;
};

export type SegmentPhrase = {
  texte: string;
  nature: NatureMarquee | null;
};

type Ligne = Record<string, unknown>;
type Lecture = { etat: "ok"; lignes: Ligne[] } | { etat: "vide" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function natureMarquee(valeur: unknown): NatureMarquee | null {
  if (valeur === "interpretation" || valeur === "non_sourcee") return valeur;
  return null;
}

/** Une phrase absente ou de nature « fait » ne porte pas d'icône. */
export function marquesDepuis(lignes: readonly Ligne[]): Map<string, NatureMarquee> {
  const marques = new Map<string, NatureMarquee>();
  for (const ligne of lignes) {
    const phrase = texte(ligne.phrase);
    const nature = natureMarquee(ligne.nature);
    if (!phrase || !nature) continue;
    marques.set(phrase, nature);
  }
  return marques;
}

export function marquesCouche(valeur: unknown): Map<string, NatureMarquee> {
  const brut = typeof valeur === "string" ? json(valeur) : valeur;
  if (!Array.isArray(brut)) return new Map();
  return marquesDepuis(brut.filter((entree): entree is Ligne => Boolean(entree) && typeof entree === "object"));
}

export function fusionnerMarques(
  prioritaire: ReadonlyMap<string, NatureMarquee>,
  complement: ReadonlyMap<string, NatureMarquee>,
): Map<string, NatureMarquee> {
  const marques = new Map(complement);
  for (const [phrase, nature] of prioritaire) marques.set(phrase, nature);
  return marques;
}

export function decouperPhrases(texte: string, marques: ReadonlyMap<string, NatureMarquee>): SegmentPhrase[] {
  const trouvailles: Array<{ debut: number; fin: number; nature: NatureMarquee }> = [];
  for (const [phrase, nature] of marques) {
    if (!phrase) continue;
    let depuis = 0;
    while (depuis <= texte.length) {
      const index = texte.indexOf(phrase, depuis);
      if (index < 0) break;
      trouvailles.push({ debut: index, fin: index + phrase.length, nature });
      depuis = index + phrase.length;
    }
  }
  trouvailles.sort((a, b) => a.debut - b.debut || b.fin - a.fin);
  const retenues: typeof trouvailles = [];
  let finOccupee = 0;
  for (const trouve of trouvailles) {
    if (trouve.debut < finOccupee) continue;
    retenues.push(trouve);
    finOccupee = trouve.fin;
  }
  const segments: SegmentPhrase[] = [];
  let curseur = 0;
  for (const trouve of retenues) {
    if (trouve.debut > curseur) segments.push({ texte: texte.slice(curseur, trouve.debut), nature: null });
    segments.push({ texte: texte.slice(trouve.debut, trouve.fin), nature: trouve.nature });
    curseur = trouve.fin;
  }
  if (curseur < texte.length) segments.push({ texte: texte.slice(curseur), nature: null });
  return segments.length > 0 ? segments : [{ texte, nature: null }];
}

/** Mêmes découpes que le récit affiché : une phrase se cherche dans le texte réellement rendu. */
export function extraitsAffiches(texte: string): string[] {
  const extraits: string[] = [];
  const blocs = texte.replaceAll("\r\n", "\n").trim().split(/\n{2,}/);
  for (const bloc of blocs) {
    if (!bloc) continue;
    const lignes = bloc.split("\n");
    const titre = /^(#{1,3})\s+(.+)$/.exec(lignes[0] ?? "");
    if (titre && lignes.length === 1) {
      extraits.push(titre[2]);
      continue;
    }
    if (lignes.every((ligne) => ligne.startsWith("> "))) {
      extraits.push(...lignes.map((ligne) => ligne.slice(2)));
      continue;
    }
    if (lignes.every((ligne) => /^[-*]\s+/.test(ligne))) {
      extraits.push(...lignes.map((ligne) => ligne.replace(/^[-*]\s+/, "")));
      continue;
    }
    extraits.push(lignes.join(" "));
  }
  return extraits;
}

export function naturesTrouvees(
  textes: readonly string[],
  marques: ReadonlyMap<string, NatureMarquee>,
): NatureMarquee[] {
  const presentes = new Set<NatureMarquee>();
  for (const texte of textes) {
    for (const segment of decouperPhrases(texte, marques)) {
      if (segment.nature) presentes.add(segment.nature);
    }
  }
  return (["interpretation", "non_sourcee"] as const).filter((nature) => presentes.has(nature));
}

export function listeMarques(marques: ReadonlyMap<string, NatureMarquee>): MarquePhrase[] {
  return [...marques.entries()].map(([phrase, nature]) => ({ phrase, nature }));
}

export function indexMarques(marques: readonly MarquePhrase[]): Map<string, NatureMarquee> {
  return new Map(marques.map((marque) => [marque.phrase, marque.nature]));
}

export async function lireMarquesEpisode(
  episodeId: string,
  lire: (chemin: string) => Promise<Lecture> = lireParDefaut,
): Promise<MarquePhrase[]> {
  if (!UUID.test(episodeId)) return [];
  const filtre = `episode_id=eq.${encodeURIComponent(episodeId)}`;
  const [phrases, couches] = await Promise.all([
    lire(`/rest/v1/v_episode_phrases?select=episode_id,phrase,nature&${filtre}`),
    lire(`/rest/v1/v_element_couches?select=phrases_nature&${filtre}`),
  ]);
  const complement = new Map<string, NatureMarquee>();
  if (couches.etat === "ok") {
    for (const ligne of couches.lignes) {
      for (const [phrase, nature] of marquesCouche(ligne.phrases_nature)) complement.set(phrase, nature);
    }
  }
  const prioritaire = phrases.etat === "ok" ? marquesDepuis(phrases.lignes) : new Map();
  return listeMarques(fusionnerMarques(prioritaire, complement));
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
