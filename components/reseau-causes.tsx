"use client";

import { formaterAnnee } from "@/lib/annees";
import {
  causesEtConsequences,
  disposerReseau,
  styleLien,
  type LienCause,
  type NoeudCause,
} from "@/lib/liens-cause";
import { sansInterp } from "@/lib/interp";

export function ListeCauses({
  liens,
  sujetId,
  onNoeud,
}: {
  liens: readonly LienCause[];
  sujetId: string;
  onNoeud: (noeud: NoeudCause) => void;
}) {
  const reseau = disposerReseau(liens);
  const listes = causesEtConsequences(liens, sujetId);
  const hauteur = Math.max(88, 28 + Math.max(0, ...reseau.noeuds.map((noeud) => noeud.y)));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" data-liste-causes>
      {liens.length === 0 ? <p className="text-sm text-white/70">Aucun lien de cause à effet pour ce sujet.</p> : null}
      {reseau.noeuds.length > 0 ? (
        <svg viewBox={`0 0 100 ${hauteur}`} className="mb-3 w-full" role="img" aria-label="Réseau des causes" data-reseau-causes>
          {reseau.liens.map((lien) => {
            const source = reseau.noeuds.find((noeud) => noeud.id === lien.sourceId);
            const cible = reseau.noeuds.find((noeud) => noeud.id === lien.cibleId);
            if (!source || !cible) return null;
            const style = styleLien(lien.type);
            return (
              <line
                key={lien.id}
                x1={source.x}
                y1={source.y}
                x2={cible.x}
                y2={cible.y}
                stroke={style.couleur}
                strokeWidth={style.epaisseur * 0.45}
                strokeDasharray={style.pointille ?? undefined}
              />
            );
          })}
          {reseau.noeuds.map((noeud) => (
            <g key={noeud.id} className="cursor-pointer" onClick={() => onNoeud(noeud)}>
              <circle cx={noeud.x} cy={noeud.y} r="2.6" fill="#f4f1ea" />
              <title>{noeud.titre}</title>
            </g>
          ))}
        </svg>
      ) : null}
      <BlocLiens titre="Causes" liens={listes.causes} />
      <BlocLiens titre="Conséquences" liens={listes.consequences} />
    </div>
  );
}

function BlocLiens({ titre, liens }: { titre: string; liens: readonly LienCause[] }) {
  if (liens.length === 0) return null;
  return (
    <section className="mb-4">
      <h3 className="text-xs uppercase tracking-wide text-white/60">{titre}</h3>
      <ul className="mt-2 space-y-2">
        {liens.map((lien) => (
          <li key={`${titre}-${lien.id}`} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2">
            <p className="text-xs text-white/70">
              {styleLien(lien.type).libelle} · {lien.sourceAnnee != null ? formaterAnnee(lien.sourceAnnee) : "date inconnue"} →{" "}
              {lien.cibleAnnee != null ? formaterAnnee(lien.cibleAnnee) : "date inconnue"}
            </p>
            <p className="mt-0.5 text-sm">
              {sansInterp(lien.sourceTitre)} → {sansInterp(lien.cibleTitre)}
            </p>
            {lien.phrase ? <p className="mt-1 text-xs leading-snug text-white/80">{sansInterp(lien.phrase)}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
