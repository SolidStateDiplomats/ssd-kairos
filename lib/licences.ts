const LIBELLES: Record<string, string> = {
  domaine_public: "Domaine public",
  public_domain: "Domaine public",
  cc0: "CC0",
  cc0_1_0: "CC0 1.0",
  cc_by: "CC BY",
  cc_by_4_0: "CC BY 4.0",
  cc_by_sa: "CC BY-SA",
  cc_by_sa_4_0: "CC BY-SA 4.0",
  cc_by_nc: "CC BY-NC",
  cc_by_nc_4_0: "CC BY-NC 4.0",
  cc_by_nd: "CC BY-ND",
  cc_by_nd_4_0: "CC BY-ND 4.0",
  cc_by_3_0: "CC BY 3.0",
  cc_by_sa_3_0: "CC BY-SA 3.0",
  cc_by_sa_3_0_us: "CC BY-SA 3.0 US",
  cc_by_sa_igo_3_0: "CC BY-SA IGO 3.0",
};

function cleLicence(valeur: string): string {
  return valeur
    .trim()
    .toLowerCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_")
    .replace(/_+/g, "_");
}

/** Libellé lisible d'un code de licence. Repli : tirets bas en espaces, majuscule initiale. */
export function libelleLicence(valeur: string | null | undefined): string | null {
  const brut = valeur?.trim() ?? "";
  if (!brut) return null;
  const connu = LIBELLES[cleLicence(brut)];
  if (connu) return connu;
  const mots = brut.replaceAll("_", " ");
  return mots.charAt(0).toUpperCase() + mots.slice(1);
}

/** Remplace les codes connus à l'intérieur d'une attribution déjà rédigée. */
export function humaniserLicencesDansTexte(texte: string): string {
  const codes = Object.keys(LIBELLES).sort((a, b) => b.length - a.length);
  let resultat = texte;
  for (const code of codes) {
    resultat = resultat.replaceAll(new RegExp(code, "gi"), LIBELLES[code]);
  }
  return resultat;
}

/** L'attribution cite déjà la licence : on n'ajoute pas une seconde ligne. */
export function licenceDejaEcrite(attribution: string | null | undefined, licence: string | null | undefined): boolean {
  if (!attribution?.trim() || !licence?.trim()) return false;
  const humain = humaniserLicencesDansTexte(attribution);
  if (/licence\s*:/i.test(humain)) return true;
  const libelle = libelleLicence(licence);
  return Boolean(libelle && humain.toLowerCase().includes(libelle.toLowerCase()));
}

export type FragmentSource = { type: "texte"; texte: string } | { type: "lien"; href: string; libelle: string };

/** DOI et fiche UNESCO en libellé court. Les autres adresses perdent seulement le protocole. */
export function libelleLienCourt(adresse: string): { href: string; libelle: string } {
  const propre = adresse.trim().replace(/[.,;]+$/, "");
  const doiDirect = /^doi:\s*(10\.\d{4,9}\/\S+)$/i.exec(propre);
  const doiUrl = /(?:https?:\/\/)?(?:dx\.)?doi\.org\/(10\.\d{4,9}\/\S+)$/i.exec(propre);
  const identifiant = (doiDirect?.[1] ?? doiUrl?.[1])?.replace(/[.,;]+$/, "");
  if (identifiant) {
    const prefixe = identifiant.split("/")[0];
    return { href: `https://doi.org/${identifiant}`, libelle: `doi:${prefixe}/…` };
  }
  if (/unesco\.org/i.test(propre)) return { href: propre, libelle: "Fiche UNESCO" };
  return { href: propre, libelle: propre.replace(/^https?:\/\//, "") };
}

/** Découpe une attribution en texte et en liens courts. */
export function fragmentsSource(texte: string): FragmentSource[] {
  const humain = humaniserLicencesDansTexte(texte);
  const motif = /https?:\/\/[^\s<>"')\]]+|doi:\s*10\.\d{4,9}\/[^\s<>"')\]]+/gi;
  const fragments: FragmentSource[] = [];
  let curseur = 0;
  for (const correspondance of humain.matchAll(motif)) {
    const debut = correspondance.index ?? 0;
    if (debut > curseur) fragments.push({ type: "texte", texte: humain.slice(curseur, debut) });
    const lien = libelleLienCourt(correspondance[0]);
    fragments.push({ type: "lien", href: lien.href, libelle: lien.libelle });
    curseur = debut + correspondance[0].length;
  }
  if (curseur < humain.length) fragments.push({ type: "texte", texte: humain.slice(curseur) });
  return fragments;
}
