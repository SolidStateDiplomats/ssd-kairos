"use client";

import { useState } from "react";
import { formaterAnnee } from "@/lib/annees";
import {
  causesEtConsequences,
  disposerReseau,
  placerReseauVertical,
  styleLien,
  type LienCause,
  type NoeudCause,
} from "@/lib/liens-cause";
import { sansInterp } from "@/lib/interp";
import { contenuResume } from "@/lib/resume-scene";
import { ancreDepuisElement, type AncreInfobulle } from "@/components/infobulle-scene";

export function ListeCauses({
  liens,
  sujetId,
  noeudActif,
  onNoeud,
  onSurvol,
  onInfobulle,
}: {
  liens: readonly LienCause[];
  sujetId: string;
  noeudActif: string | null;
  onNoeud: (noeud: NoeudCause) => void;
  onSurvol?: (id: string | null) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
}) {
  const reseau = disposerReseau(liens);
  const place = placerReseauVertical(reseau.noeuds);
  const listes = causesEtConsequences(liens, sujetId);
  const [presse, setPresse] = useState<string | null>(null);
  const noeudPresse = place.noeuds.find((noeud) => noeud.id === presse) ?? null;
  return (
    <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3" data-liste-causes>
      {liens.length === 0 ? <p className="text-sm text-white/70">Aucun lien de cause à effet pour ce sujet.</p> : null}
      {place.noeuds.length > 0 ? (
        <div className="relative mb-3 w-full overflow-hidden" data-reseau-causes>
          <svg
            width="100%"
            height={place.hauteur}
            viewBox={`0 0 ${place.largeur} ${place.hauteur}`}
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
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
          </svg>
          <ol className="relative" style={{ minHeight: place.hauteur }}>
            {place.noeuds.map((noeud) => {
              const actif = noeud.id === noeudActif;
              const titre = sansInterp(noeud.titre);
              const annee = noeud.annee != null ? formaterAnnee(noeud.annee) : "date inconnue";
              return (
                <li key={noeud.id} className="flex min-h-[54px] items-start gap-2">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    data-noeud-cause={noeud.id}
                    data-noeud-actif={actif ? "1" : undefined}
                    onClick={() => onNoeud(noeud)}
                    onPointerDown={() => setPresse(noeud.id)}
                    onPointerUp={() => setPresse(null)}
                    onPointerCancel={() => setPresse(null)}
                    onPointerEnter={(event) => {
                      onSurvol?.(noeud.id);
                      onInfobulle?.(
                        ancreDepuisElement(
                          event.currentTarget,
                          titre,
                          { x: event.clientX, y: event.clientY },
                          contenuResume({
                            titre,
                            type: "evenement",
                            date: annee,
                            href: `/evenements/${noeud.id}`,
                          }),
                        ),
                      );
                    }}
                    onPointerLeave={() => {
                      onSurvol?.(null);
                      onInfobulle?.(null);
                    }}
                  >
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${actif ? "bg-[#f0c14a]" : "bg-[#f4f1ea]"}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] text-white/60">{annee}</span>
                      <span className="line-clamp-2 text-xs leading-snug text-white" data-libelle-noeud={noeud.id}>
                        {titre}
                      </span>
                    </span>
                  </button>
                  <a
                    href={`/evenements/${noeud.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Ouvrir la fiche complète : ${titre}`}
                    title="Ouvrir la fiche complète"
                    className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80"
                    data-fiche-complete
                    onClick={(event) => event.stopPropagation()}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                      <path d="M6 3H3v10h10v-3M9 3h4v4M7 9l6-6" fill="none" stroke="currentColor" strokeWidth="1.3" />
                    </svg>
                  </a>
                </li>
              );
            })}
          </ol>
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
