import type { LienCausal } from "./kairos-data.ts";

export type FaitGroupe = { cle: string; enonce: string; libelleSource: string | null };

export type PaireGroupe = {
  sourceCle: string;
  cibleCle: string;
  relation: string | null;
  ordre: number;
};

export type GroupeCausal = {
  noeudId: string | null;
  faits: FaitGroupe[];
  paires: PaireGroupe[];
};

function cleFait(id: string | null, role: "s" | "c", enonce: string): string {
  return id ?? `${role}:${enonce}`;
}

function enonceGarde(valeur: string | null | undefined): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre || null;
}

/** Une phrase par fait dans le nœud. Les énoncés vides sont écartés ; les paires complètes restent toutes. */
export function grouperLiensCausaux(liens: readonly LienCausal[]): GroupeCausal[] {
  const gardes = liens.flatMap((lien) => {
    const source = enonceGarde(lien.source);
    const cible = enonceGarde(lien.cible);
    if (!source || !cible) return [];
    return [{ ...lien, source, cible }];
  });
  const parNoeud = new Map<string, LienCausal[]>();
  for (const lien of gardes) {
    const cle = lien.noeudId ?? "";
    const liste = parNoeud.get(cle);
    if (liste) liste.push(lien);
    else parNoeud.set(cle, [lien]);
  }
  return [...parNoeud.entries()]
    .map(([cle, liste]) => {
      const tries = [...liste].sort((a, b) => a.ordre - b.ordre || a.source.localeCompare(b.source));
      const sources = new Map<string, { enonce: string; libelle: string | null }>();
      const cibles = new Map<string, { enonce: string; libelle: string | null }>();
      for (const lien of tries) {
        const sourceCle = cleFait(lien.sourceFaitId, "s", lien.source);
        const cibleCle = cleFait(lien.cibleFaitId, "c", lien.cible);
        if (!sources.has(sourceCle)) sources.set(sourceCle, { enonce: lien.source, libelle: lien.sourceLibelle });
        if (!cibles.has(cibleCle)) cibles.set(cibleCle, { enonce: lien.cible, libelle: lien.cibleLibelle });
      }
      const faits: FaitGroupe[] = [...sources.entries()].map(([faitCle, fait]) => ({
        cle: faitCle,
        enonce: fait.enonce,
        libelleSource: fait.libelle,
      }));
      for (const [faitCle, fait] of cibles) {
        if (!sources.has(faitCle)) faits.push({ cle: faitCle, enonce: fait.enonce, libelleSource: fait.libelle });
      }
      return {
        noeudId: cle === "" ? null : cle,
        faits,
        paires: tries.map((lien) => ({
          sourceCle: cleFait(lien.sourceFaitId, "s", lien.source),
          cibleCle: cleFait(lien.cibleFaitId, "c", lien.cible),
          relation: lien.relation,
          ordre: lien.ordre,
        })),
        ordre: tries[0]?.ordre ?? 0,
      };
    })
    .sort((a, b) => a.ordre - b.ordre)
    .map((groupe) => ({ noeudId: groupe.noeudId, faits: groupe.faits, paires: groupe.paires }));
}
