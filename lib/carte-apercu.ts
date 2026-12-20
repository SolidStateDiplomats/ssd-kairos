import type { MarqueurCarte } from "./affichage.ts";
import { htmlInterp } from "./interp.ts";

const SOUS_TYPES: Record<string, string> = {
  personne: "Personne",
  peuple: "Peuple",
  organisation: "Organisation",
  institution: "Organisation",
  lieu: "Lieu",
};

export function libellePoint(feature: Pick<MarqueurCarte, "genre" | "sousType">): string {
  if (feature.genre === "evenement") return "Événement";
  const sous = feature.sousType ? SOUS_TYPES[feature.sousType] : null;
  return sous ?? "Entité";
}

function echapper(valeur: string): string {
  return valeur.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function resumeCourt(texte: string): string {
  const propre = texte.trim();
  if (propre.length <= 180) return propre;
  const coupe = propre.lastIndexOf(" ", 180);
  return `${propre.slice(0, coupe >= 80 ? coupe : 180).trim()}…`;
}

/** Contenu de l'infobulle ouverte au clic. */
export function htmlApercuCarte(feature: MarqueurCarte): string {
  const lignes = [
    `<strong>${htmlInterp(feature.titre)}</strong>`,
    ...(feature.nomComplement ? [echapper(feature.nomComplement)] : []),
    echapper(libellePoint(feature)),
  ];
  if (feature.date) lignes.push(htmlInterp(feature.date));
  if (feature.resume) lignes.push(htmlInterp(resumeCourt(feature.resume)));
  if (feature.href) {
    lignes.push(`<a href="${echapper(feature.href)}">Voir la fiche</a>`);
  }
  return `<div class="apercu-carte">${lignes.join("<br />")}</div>`;
}
