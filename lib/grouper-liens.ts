import type { LienCausal } from "./kairos-data.ts";

export type FaitGroupe = { cle: string; enonce: string };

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

/** Une phrase par fait dans le nœud, puis toutes les paires, sans en retirer. */
export function grouperLiensCausaux(liens: readonly LienCausal[]): GroupeCausal[] {
  const parNoeud = new Map<string, LienCausal[]>();
  for (const lien of liens) {
    const cle = lien.noeudId ?? "";
    const liste = parNoeud.get(cle);
    if (liste) liste.push(lien);
    else parNoeud.set(cle, [lien]);
  }
  return [...parNoeud.entries()]
    .map(([cle, liste]) => {
      const tries = [...liste].sort((a, b) => a.ordre - b.ordre || a.source.localeCompare(b.source));
      const sources = new Map<string, string>();
      const cibles = new Map<string, string>();
      for (const lien of tries) {
        const sourceCle = cleFait(lien.sourceFaitId, "s", lien.source);
        const cibleCle = cleFait(lien.cibleFaitId, "c", lien.cible);
        if (!sources.has(sourceCle)) sources.set(sourceCle, lien.source);
        if (!cibles.has(cibleCle)) cibles.set(cibleCle, lien.cible);
      }
      const faits: FaitGroupe[] = [...sources.entries()].map(([faitCle, enonce]) => ({ cle: faitCle, enonce }));
      for (const [faitCle, enonce] of cibles) {
        if (!sources.has(faitCle)) faits.push({ cle: faitCle, enonce });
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
