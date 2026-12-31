import type { ContenuInfobulle } from "./infobulle-scene.ts";

const LIBELLE_TYPE: Record<string, string> = {
  personne: "Personne",
  peuple: "Peuple",
  organisation: "Organisation",
  lieu: "Lieu",
  evenement: "Événement",
  entite: "Entité",
};

export function libelleTypeResume(type: string | null | undefined): string | null {
  if (!type) return null;
  return LIBELLE_TYPE[type] ?? type;
}

export function contenuResume(opts: {
  titre: string;
  type?: string | null;
  date?: string | null;
  phrase?: string | null;
  href?: string | null;
}): ContenuInfobulle {
  return {
    texte: opts.titre,
    type: libelleTypeResume(opts.type) ?? undefined,
    mention: opts.date ?? null,
    phrase: opts.phrase ?? null,
    href: opts.href ?? null,
    lien: opts.href ? "Fiche complète" : null,
  };
}
