import { formaterAnneeEre } from "./annees.ts";

type Ere = "av" | "apr";

type Siecle = { numero: number; ere: Ere };

function anneeEntiere(valeur: number | null): number | null {
  if (valeur == null || !Number.isFinite(valeur)) return null;
  return Math.trunc(valeur);
}

/** 1201–1300 : XIIIe siècle. −1300 : XIIIe siècle av. J.-C. L'an 0 n'appartient à aucun siècle. */
function siecle(annee: number): Siecle | null {
  if (annee === 0) return null;
  if (annee > 0) return { numero: Math.ceil(annee / 100), ere: "apr" };
  return { numero: Math.ceil(Math.abs(annee) / 100), ere: "av" };
}

function debutDuSiecle(connu: Siecle): number {
  if (connu.ere === "apr") return (connu.numero - 1) * 100 + 1;
  return -connu.numero * 100;
}

function finDuSiecle(connu: Siecle): number {
  if (connu.ere === "apr") return connu.numero * 100;
  return -((connu.numero - 1) * 100 + 1);
}

function romain(valeur: number): string {
  const table: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let reste = valeur;
  let texte = "";
  for (const [seuil, symbole] of table) {
    while (reste >= seuil) {
      texte += symbole;
      reste -= seuil;
    }
  }
  return texte;
}

/** L'exposant « er » est réservé au Ier siècle. Les autres prennent « e ». */
function ordinal(numero: number): string {
  const chiffre = romain(numero);
  return numero === 1 ? `${chiffre}er` : `${chiffre}e`;
}

function nomSiecle(connu: Siecle, ereExplicite: boolean): string {
  const base = `${ordinal(connu.numero)} siècle`;
  if (connu.ere === "av") return `${base} av. J.-C.`;
  if (ereExplicite) return `${base} apr. J.-C.`;
  return base;
}

function nomEtendue(debut: Siecle, fin: Siecle): string {
  if (debut.ere === fin.ere) {
    const base = `Du ${ordinal(debut.numero)} au ${ordinal(fin.numero)} siècle`;
    return debut.ere === "av" ? `${base} av. J.-C.` : base;
  }
  return `Du ${nomSiecle(debut, true)} au ${nomSiecle(fin, true)}`;
}

/**
 * Époque déduite des années, en intervalle.
 * Une colonne `epoque_libelle` renseignée prime sur ce calcul.
 */
export function libelleEpoque(debut: number | null, fin: number | null): string | null {
  const anneeDebut = anneeEntiere(debut);
  const anneeFin = anneeEntiere(fin);
  if (anneeDebut == null && anneeFin == null) return null;
  if (anneeDebut != null && anneeFin == null) return `De ${formaterAnneeEre(anneeDebut)} à nos jours`;
  if (anneeDebut == null || anneeFin == null) return `Jusqu'en ${formaterAnneeEre(anneeFin ?? 0)}`;
  const siecleDebut = siecle(anneeDebut);
  const siecleFin = siecle(anneeFin);
  if (siecleDebut && siecleFin && siecleDebut.ere === siecleFin.ere && siecleDebut.numero === siecleFin.numero) {
    return nomSiecle(siecleDebut, false);
  }
  const bornesJustes =
    siecleDebut &&
    siecleFin &&
    anneeDebut === debutDuSiecle(siecleDebut) &&
    anneeFin === finDuSiecle(siecleFin);
  if (bornesJustes && siecleDebut && siecleFin) return nomEtendue(siecleDebut, siecleFin);
  return `De ${formaterAnneeEre(anneeDebut)} à ${formaterAnneeEre(anneeFin)}`;
}

function propre(valeur: string | null | undefined): string | null {
  const texte = valeur?.trim() ?? "";
  return texte || null;
}

/** « XIIIe siècle · Steppes d'Eurasie », ou l'époque seule si la région est vide. */
export function ligneEpoqueRegion(question: {
  epoqueLibelle?: string | null;
  regionLibelle?: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
}): string | null {
  const epoque = propre(question.epoqueLibelle) ?? libelleEpoque(question.debutAnnee, question.finAnnee);
  const region = propre(question.regionLibelle);
  if (epoque && region) return `${epoque} · ${region}`;
  return epoque ?? region;
}
