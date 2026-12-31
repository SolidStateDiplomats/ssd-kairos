"use client";

import { useState } from "react";
import { formaterAnnee } from "@/lib/annees";
import {
  causesEtConsequences,
  disposerReseau,
  placerReseauLibelle,
  styleLien,
  titreNoeudCourt,
  type LienCause,
  type NoeudCause,
} from "@/lib/liens-cause";
import { sansInterp } from "@/lib/interp";
import { ancreDepuisElement, type AncreInfobulle } from "@/components/infobulle-scene";

export function ListeCauses({
  liens,
  sujetId,
  noeudActif,
  onNoeud,
  onInfobulle,
}: {
  liens: readonly LienCause[];
  sujetId: string;
  noeudActif: string | null;
  onNoeud: (noeud: NoeudCause) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
}) {
  const reseau = disposerReseau(liens);
  const place = placerReseauLibelle(reseau.noeuds);
  const listes = causesEtConsequences(liens, sujetId);
  const [presse, setPresse] = useState<string | null>(null);
  const noeudPresse = place.noeuds.find((noeud) => noeud.id === presse) ?? null;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" data-liste-causes>
      {liens.length === 0 ? <p className="text-sm text-white/70">Aucun lien de cause à effet pour ce sujet.</p> : null}
      {place.noeuds.length > 0 ? (
        <div className="mb-3 overflow-x-auto" data-reseau-causes>
          <svg
            width={place.largeur}
            height={place.hauteur}
            viewBox={`0 0 ${place.largeur} ${place.hauteur}`}
            className="block"
            role="img"
            aria-label="Réseau des causes"
          >
            {reseau.liens.map((lien) => {
              const source = place.noeuds.find((noeud) => noeud.id === lien.sourceId);
              const cible = place.noeuds.find((noeud) => noeud.id === lien.cibleId);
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
                  strokeWidth={style.epaisseur * 0.7}
                  strokeDasharray={style.pointille ?? undefined}
                />
              );
            })}
            {place.noeuds.map((noeud) => {
              const actif = noeud.id === noeudActif;
              const titre = sansInterp(noeud.titre);
              const annee = noeud.annee != null ? formaterAnnee(noeud.annee) : "date inconnue";
              const labelY = noeud.libelleDessus ? noeud.y - 32 : noeud.y + 18;
              return (
                <g
                  key={noeud.id}
                  className="cursor-pointer"
                  data-noeud-cause={noeud.id}
                  data-noeud-actif={actif ? "1" : undefined}
                  onClick={() => onNoeud(noeud)}
                  onPointerDown={() => setPresse(noeud.id)}
                  onPointerUp={() => setPresse(null)}
                  onPointerCancel={() => setPresse(null)}
                  onPointerEnter={(event) =>
                    onInfobulle?.(
                      ancreDepuisElement(event.currentTarget, titre, { x: event.clientX, y: event.clientY }),
                    )
                  }
                  onPointerLeave={() => onInfobulle?.(null)}
                >
                  <circle
                    cx={noeud.x}
                    cy={noeud.y}
                    r={actif ? 7 : 5}
                    fill={actif ? "#f0c14a" : "#f4f1ea"}
                    stroke={actif ? "#ffffff" : "transparent"}
                    strokeWidth={actif ? 2 : 0}
                  />
                  <text
                    x={noeud.x}
                    y={labelY}
                    textAnchor="middle"
                    fill={actif ? "#f0c14a" : "#f4f1ea"}
                    fontSize="10"
                    fontWeight={actif ? 700 : 500}
                  >
                    <tspan x={noeud.x} dy="0">
                      {annee}
                    </tspan>
                    <tspan x={noeud.x} dy="12">
                      {titreNoeudCourt(titre)}
                    </tspan>
                  </text>
                </g>
              );
            })}
          </svg>
          {noeudPresse ? (
            <p className="mt-1 text-xs text-white/90" data-titre-noeud-cause>
              {sansInterp(noeudPresse.titre)}
            </p>
          ) : null}
        </div>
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
