/** Préfixe « vers » quand la date est marquée approximative, sans le doubler. */
export function dateAffichee(libelle: string | null, approximatif: boolean): string | null {
  if (!libelle) return null;
  if (!approximatif || /^(vers|env\.)\b/i.test(libelle)) return libelle;
  return `vers ${libelle}`;
}

/** Année affichée : « 196 av. J.-C. » si elle est négative, nombre nu sinon (« 50 », « 121 »). */
export function formaterAnnee(annee: number): string {
  if (!Number.isFinite(annee)) return "—";
  const arrondi = Math.trunc(annee);
  if (arrondi < 0) return `${Math.abs(arrondi)} av. J.-C.`;
  return String(arrondi);
}

/** Ère explicite : « 3000 av. J.-C. », « 50 apr. J.-C. ». Le curseur de la carte garde `formaterAnnee`. */
export function formaterAnneeEre(annee: number): string {
  if (!Number.isFinite(annee)) return "—";
  const arrondi = Math.trunc(annee);
  if (arrondi < 0) return `${Math.abs(arrondi)} av. J.-C.`;
  if (arrondi > 0) return `${arrondi} apr. J.-C.`;
  return "0";
}

/** Année publiée la plus proche, en valeur absolue. */
export function anneeChronologiqueLaPlusProche(cible: number, annees: readonly number[]): number | null {
  if (annees.length === 0) return null;
  return annees.reduce((meilleure, annee) =>
    Math.abs(annee - cible) < Math.abs(meilleure - cible) ? annee : meilleure,
  );
}

/** Lien Wikipédia : URL telle quelle, ou titre de page anglais. */
export function lienWikipedia(valeur: string | null | undefined): string | null {
  const texte = valeur?.trim() ?? "";
  if (!texte || /^n\.?\s*d\.?$/i.test(texte)) return null;
  if (/^https?:\/\//i.test(texte)) return texte;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(texte.replaceAll(" ", "_"))}`;
}

/** Date de parution affichée en français, sans décaler un jour calendaire. */
export function formaterDateParution(valeur: string): string {
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})/.exec(valeur.trim());
  if (!correspondance) return valeur.trim();
  const date = new Date(
    Date.UTC(Number(correspondance[1]), Number(correspondance[2]) - 1, Number(correspondance[3]), 12),
  );
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
