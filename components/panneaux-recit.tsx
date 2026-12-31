"use client";

import { useLayoutEffect, useRef } from "react";
import { formaterAnnee } from "@/lib/annees";
import { TAGS_EVENEMENT } from "@/lib/explorer";
import {
  constellation,
  grouperActeurs,
  type ActeurRecit,
  type EvenementFenetre,
  type LienFenetre,
} from "@/lib/fenetre-recit";
import { sansInterp } from "@/lib/interp";
import { ListeCauses } from "@/components/reseau-causes";
import type { LienCause, NoeudCause } from "@/lib/liens-cause";
import type { AncreInfobulle } from "@/components/infobulle-scene";

const LIBELLE_TYPE: Record<string, string> = {
  personne: "Personne",
  peuple: "Peuple",
  organisation: "Organisation",
  lieu: "Lieu",
};

export type PlanMobile = "recit" | "texte" | "acteurs" | "evenements" | "causes";
export type OngletPanneau = "acteurs" | "evenements" | "causes";

export function PanneauWhoWhat({
  onglet,
  elargi,
  epingle,
  acteurs,
  evenements,
  liens,
  liensCause,
  sujetId,
  noeudActif,
  tags,
  onOnglet,
  onElargir,
  onEpingler,
  onFermer,
  onTags,
  onSurvol,
  onActeur,
  onEvenement,
  onNoeudCause,
  onInfobulle,
}: {
  onglet: OngletPanneau;
  elargi: boolean;
  epingle: boolean;
  acteurs: readonly ActeurRecit[];
  evenements: readonly EvenementFenetre[];
  liens: readonly LienFenetre[];
  liensCause: readonly LienCause[];
  sujetId: string;
  noeudActif: string | null;
  tags: readonly string[];
  onOnglet: (onglet: OngletPanneau) => void;
  onElargir: () => void;
  onEpingler: () => void;
  onFermer: () => void;
  onTags: (tags: string[]) => void;
  onSurvol: (id: string | null) => void;
  onActeur: (acteur: ActeurRecit) => void;
  onEvenement: (evenement: EvenementFenetre) => void;
  onNoeudCause: (noeud: NoeudCause) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
}) {
  return (
    <aside
      className={`absolute bottom-[11.5rem] right-0 top-12 z-[2350] flex flex-col border-l border-white/15 bg-black/80 text-white shadow-xl ${elargi ? "w-[min(28rem,92vw)]" : "w-[min(20rem,88vw)]"}`}
      data-panneau-recit={onglet}
    >
      <div className="border-b border-white/15 px-2 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={`rounded-full px-2.5 py-1 text-xs ${onglet === "acteurs" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("acteurs")}
          >
            Acteurs
          </button>
          <button
            type="button"
            className={`rounded-full px-2.5 py-1 text-xs ${onglet === "evenements" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("evenements")}
          >
            Événements
          </button>
          <button
            type="button"
            className={`rounded-full px-2.5 py-1 text-xs ${onglet === "causes" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("causes")}
          >
            Causes
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <button type="button" className="rounded-full border border-white/30 px-2 py-1 text-xs" onClick={onEpingler} aria-pressed={epingle}>
            {epingle ? "Épinglé" : "Épingler"}
          </button>
          <button type="button" className="rounded-full border border-white/30 px-2 py-1 text-xs" onClick={onElargir}>
            {elargi ? "Réduire" : "Agrandir"}
          </button>
          <button type="button" className="rounded-full border border-white/30 px-2 py-1 text-xs" onClick={onFermer}>
            Fermer
          </button>
        </div>
      </div>
      {onglet === "acteurs" ? (
        <ListeActeurs acteurs={acteurs} liens={liens} sujetId={sujetId} onSurvol={onSurvol} onActeur={onActeur} />
      ) : onglet === "evenements" ? (
        <ListeEvenements evenements={evenements} tags={tags} onTags={onTags} onEvenement={onEvenement} />
      ) : (
        <ListeCauses liens={liensCause} sujetId={sujetId} noeudActif={noeudActif} onNoeud={onNoeudCause} onInfobulle={onInfobulle} />
      )}
    </aside>
  );
}

export function ListeActeurs({
  acteurs,
  liens,
  sujetId,
  onSurvol,
  onActeur,
}: {
  acteurs: readonly ActeurRecit[];
  liens: readonly LienFenetre[];
  sujetId: string;
  onSurvol: (id: string | null) => void;
  onActeur: (acteur: ActeurRecit) => void;
}) {
  const defile = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  useLayoutEffect(() => {
    if (defile.current) defile.current.scrollTop = position.current;
  }, [acteurs, sujetId]);
  const groupes = grouperActeurs(acteurs, sujetId);
  const graphe = constellation(acteurs, liens, sujetId);
  return (
    <div
      ref={defile}
      className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
      data-liste-acteurs
      onScroll={(event) => {
        position.current = event.currentTarget.scrollTop;
      }}
    >
      {graphe ? (
        <svg viewBox="0 0 100 100" className="mb-3 h-36 w-full" role="img" aria-label="Relations entre les acteurs">
          {graphe.aretes.map((arete) => {
            const source = graphe.noeuds.find((noeud) => noeud.id === arete.sourceId);
            const cible = graphe.noeuds.find((noeud) => noeud.id === arete.cibleId);
            if (!source || !cible) return null;
            return <line key={`${arete.sourceId}-${arete.cibleId}-${arete.relation}`} x1={source.x} y1={source.y} x2={cible.x} y2={cible.y} stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />;
          })}
          {graphe.noeuds.map((noeud) => (
            <g key={noeud.id}>
              <circle cx={noeud.x} cy={noeud.y} r="2.4" fill="#d7e6f5" />
              <text x={noeud.x} y={noeud.y - 4} textAnchor="middle" fill="white" fontSize="3.2">
                {noeud.titre.length > 16 ? `${noeud.titre.slice(0, 15)}…` : noeud.titre}
              </text>
            </g>
          ))}
        </svg>
      ) : null}
      {groupes.length === 0 ? <p className="text-sm text-white/70">Aucun acteur dans cette fenêtre.</p> : null}
      {groupes.map((groupe) => (
        <section key={groupe.type} className="mb-4">
          <h3 className="text-xs uppercase tracking-wide text-white/60">{groupe.libelle}</h3>
          <ul className="mt-2 space-y-2">
            {groupe.acteurs.map((acteur) => {
              const duSujet = acteur.sujetIds.includes(sujetId);
              return (
                <li key={acteur.id}>
                  <button
                    type="button"
                    data-acteur={acteur.id}
                    className={`w-full rounded-xl border px-3 py-2 text-left ${duSujet ? "border-white/70 bg-white/15" : "border-white/15 bg-white/5"}`}
                    onMouseEnter={() => onSurvol(acteur.id)}
                    onMouseLeave={() => onSurvol(null)}
                    onFocus={() => onSurvol(acteur.id)}
                    onBlur={() => onSurvol(null)}
                    onClick={() => onActeur(acteur)}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{sansInterp(acteur.titre)}</span>
                      {duSujet ? <span className="shrink-0 text-[10px] uppercase tracking-wide text-white/80">Ce sujet</span> : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-white/70">
                      {[LIBELLE_TYPE[acteur.type] ?? acteur.type, acteur.date].filter(Boolean).join(" · ")}
                    </span>
                    {acteur.role ? <span className="mt-1 block text-xs leading-snug text-white/80">{sansInterp(acteur.role)}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ListeEvenements({
  evenements,
  tags,
  onTags,
  onEvenement,
}: {
  evenements: readonly EvenementFenetre[];
  tags: readonly string[];
  onTags: (tags: string[]) => void;
  onEvenement: (evenement: EvenementFenetre) => void;
}) {
  const defile = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  useLayoutEffect(() => {
    if (defile.current) defile.current.scrollTop = position.current;
  }, [evenements]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-3 py-2" data-filtre-tags>
        {TAGS_EVENEMENT.map((tag) => {
          const actif = tags.includes(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              className={`rounded-full border px-2 py-0.5 text-xs ${actif ? "border-white bg-white text-encre" : "border-white/30"}`}
              aria-pressed={actif}
              onClick={() => onTags(actif ? tags.filter((id) => id !== tag.id) : [...tags, tag.id])}
            >
              {tag.libelle}
            </button>
          );
        })}
      </div>
      <div
        ref={defile}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
        data-liste-evenements
        onScroll={(event) => {
          position.current = event.currentTarget.scrollTop;
        }}
      >
        {evenements.length === 0 ? <p className="text-sm text-white/70">Aucun événement dans cette fenêtre.</p> : null}
        <ol className="space-y-2">
          {evenements.map((evenement) => (
            <li key={evenement.id}>
              <button
                type="button"
                data-evenement={evenement.id}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-left"
                onClick={() => onEvenement(evenement)}
              >
                <span className="block text-xs text-white/70">
                  {evenement.date ?? (evenement.debut != null ? formaterAnnee(evenement.debut) : "Date inconnue")}
                </span>
                <span className="mt-0.5 block text-sm font-medium">{sansInterp(evenement.titre)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function OngletsMobile({ plan, onPlan }: { plan: PlanMobile; onPlan: (plan: PlanMobile) => void }) {
  const plans: Array<[PlanMobile, string]> = [
    ["recit", "Récit"],
    ["texte", "Texte"],
    ["acteurs", "Acteurs"],
    ["evenements", "Événements"],
    ["causes", "Causes"],
  ];
  return (
    <div className="flex gap-1 px-3 pt-2" role="tablist" aria-label="Plans du récit" data-onglets-mobile>
      {plans.map(([id, libelle]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={plan === id}
          className={`rounded-full px-3 py-1 text-xs ${plan === id ? "bg-white text-encre" : "border border-white/30"}`}
          onClick={() => onPlan(id)}
        >
          {libelle}
        </button>
      ))}
    </div>
  );
}
