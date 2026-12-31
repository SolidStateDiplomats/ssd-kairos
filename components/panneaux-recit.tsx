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
import { contenuResume } from "@/lib/resume-scene";
import { ListeCauses } from "@/components/reseau-causes";
import type { LienCause, NoeudCause } from "@/lib/liens-cause";
import { ancreDepuisElement, type AncreInfobulle } from "@/components/infobulle-scene";

const LIBELLE_TYPE: Record<string, string> = {
  personne: "Personne",
  peuple: "Peuple",
  organisation: "Organisation",
  lieu: "Lieu",
};

export type PlanMobile = "recit" | "texte" | "acteurs" | "evenements" | "causes";
export type OngletPanneau = "acteurs" | "evenements" | "causes";

function IconeEpingle({ plein }: { plein: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        d="M8 1.5 9.2 5l3.3.3-2.5 2.2.8 3.3L8 9.2 4.999 10.8l.8-3.3L3.5 5.3 6.8 5 8 1.5Z"
        fill={plein ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function IconeElargir({ reduire }: { reduire: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      {reduire ? (
        <path d="M6 3H3v3M10 3h3v3M6 13H3v-3M10 13h3v-3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      ) : (
        <path d="M3 6V3h3M13 6V3h-3M3 10v3h3M13 10v3h-3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      )}
    </svg>
  );
}

function IconeFermer() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function LienFiche({ href, titre }: { href: string; titre: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ouvrir la fiche complète : ${titre}`}
      title="Ouvrir la fiche complète"
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80 hover:bg-white/10"
      data-fiche-complete
      onClick={(event) => event.stopPropagation()}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M6 3H3v10h10v-3M9 3h4v4M7 9l6-6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    </a>
  );
}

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
      className="flex h-full min-h-0 w-full flex-col border-l border-white/15 bg-black/80 text-white shadow-xl"
      data-panneau-recit={onglet}
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-white/15 px-2 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            className={`rounded-full px-2 py-1 text-xs ${onglet === "acteurs" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("acteurs")}
          >
            Acteurs
          </button>
          <button
            type="button"
            className={`rounded-full px-2 py-1 text-xs ${onglet === "evenements" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("evenements")}
          >
            Événements
          </button>
          <button
            type="button"
            className={`rounded-full px-2 py-1 text-xs ${onglet === "causes" ? "bg-white text-encre" : "border border-white/30"}`}
            onClick={() => onOnglet("causes")}
          >
            Causes
          </button>
        </div>
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/30"
          onClick={onEpingler}
          aria-pressed={epingle}
          aria-label={epingle ? "Désépingler" : "Épingler"}
          title={epingle ? "Désépingler" : "Épingler"}
          data-icone-epingler
        >
          <IconeEpingle plein={epingle} />
        </button>
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/30"
          onClick={onElargir}
          aria-label={elargi ? "Réduire" : "Agrandir"}
          title={elargi ? "Réduire" : "Agrandir"}
          data-icone-elargir
        >
          <IconeElargir reduire={elargi} />
        </button>
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/30"
          onClick={onFermer}
          aria-label="Fermer"
          title="Fermer"
          data-icone-fermer
        >
          <IconeFermer />
        </button>
      </div>
      {onglet === "acteurs" ? (
        <ListeActeurs
          acteurs={acteurs}
          liens={liens}
          sujetId={sujetId}
          onSurvol={onSurvol}
          onActeur={onActeur}
          onInfobulle={onInfobulle}
        />
      ) : onglet === "evenements" ? (
        <ListeEvenements
          evenements={evenements}
          tags={tags}
          onTags={onTags}
          onEvenement={onEvenement}
          onSurvol={onSurvol}
          onInfobulle={onInfobulle}
        />
      ) : (
        <ListeCauses liens={liensCause} sujetId={sujetId} noeudActif={noeudActif} onNoeud={onNoeudCause} onSurvol={onSurvol} onInfobulle={onInfobulle} />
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
  onInfobulle,
}: {
  acteurs: readonly ActeurRecit[];
  liens: readonly LienFenetre[];
  sujetId: string;
  onSurvol: (id: string | null) => void;
  onActeur: (acteur: ActeurRecit) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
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
      className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3"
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
              <foreignObject x={noeud.x - 16} y={noeud.y - 12} width="32" height="10">
                <p className="line-clamp-2 text-center text-[3px] leading-tight text-white">{noeud.titre}</p>
              </foreignObject>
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
              const titre = sansInterp(acteur.titre);
              return (
                <li key={acteur.id}>
                  <div
                    className={`flex items-start gap-1 rounded-xl border px-2 py-2 ${duSujet ? "border-white/70 bg-white/15" : "border-white/15 bg-white/5"}`}
                  >
                    <button
                      type="button"
                      data-acteur={acteur.id}
                      className="min-w-0 flex-1 text-left"
                      onMouseEnter={(event) => {
                        onSurvol(acteur.id);
                        onInfobulle?.(
                          ancreDepuisElement(
                            event.currentTarget,
                            titre,
                            { x: event.clientX, y: event.clientY },
                            contenuResume({
                              titre,
                              type: acteur.type,
                              date: acteur.date,
                              phrase: acteur.role,
                              href: `/entites/${acteur.id}`,
                            }),
                          ),
                        );
                      }}
                      onMouseLeave={() => {
                        onSurvol(null);
                        onInfobulle?.(null);
                      }}
                      onFocus={(event) => {
                        onSurvol(acteur.id);
                        onInfobulle?.(ancreDepuisElement(event.currentTarget, titre, undefined, contenuResume({
                          titre,
                          type: acteur.type,
                          date: acteur.date,
                          phrase: acteur.role,
                          href: `/entites/${acteur.id}`,
                        })));
                      }}
                      onBlur={() => {
                        onSurvol(null);
                        onInfobulle?.(null);
                      }}
                      onClick={() => onActeur(acteur)}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium">{titre}</span>
                        {duSujet ? <span className="shrink-0 text-[10px] uppercase tracking-wide text-white/80">Ce sujet</span> : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-white/70">
                        {[LIBELLE_TYPE[acteur.type] ?? acteur.type, acteur.date].filter(Boolean).join(" · ")}
                      </span>
                      {acteur.role ? <span className="mt-1 block text-xs leading-snug text-white/80">{sansInterp(acteur.role)}</span> : null}
                    </button>
                    <LienFiche href={`/entites/${acteur.id}`} titre={titre} />
                  </div>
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
  onSurvol,
  onInfobulle,
}: {
  evenements: readonly EvenementFenetre[];
  tags: readonly string[];
  onTags: (tags: string[]) => void;
  onEvenement: (evenement: EvenementFenetre) => void;
  onSurvol?: (id: string | null) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
}) {
  const defile = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  useLayoutEffect(() => {
    if (defile.current) defile.current.scrollTop = position.current;
  }, [evenements]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-white/10 px-3 py-2" data-filtre-tags>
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
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3"
        data-liste-evenements
        onScroll={(event) => {
          position.current = event.currentTarget.scrollTop;
        }}
      >
        {evenements.length === 0 ? <p className="text-sm text-white/70">Aucun événement dans cette fenêtre.</p> : null}
        <ol className="space-y-2">
          {evenements.map((evenement) => {
            const titre = sansInterp(evenement.titre);
            const date = evenement.date ?? (evenement.debut != null ? formaterAnnee(evenement.debut) : "Date inconnue");
            return (
              <li key={evenement.id}>
                <div className="flex items-start gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2">
                  <button
                    type="button"
                    data-evenement={evenement.id}
                    className="min-w-0 flex-1 text-left"
                    onMouseEnter={(event) => {
                      onSurvol?.(evenement.id);
                      onInfobulle?.(
                        ancreDepuisElement(
                          event.currentTarget,
                          titre,
                          { x: event.clientX, y: event.clientY },
                          contenuResume({
                            titre,
                            type: "evenement",
                            date,
                            phrase: evenement.description,
                            href: `/evenements/${evenement.id}`,
                          }),
                        ),
                      );
                    }}
                    onMouseLeave={() => {
                      onSurvol?.(null);
                      onInfobulle?.(null);
                    }}
                    onFocus={(event) => {
                      onSurvol?.(evenement.id);
                      onInfobulle?.(
                        ancreDepuisElement(
                          event.currentTarget,
                          titre,
                          undefined,
                          contenuResume({
                            titre,
                            type: "evenement",
                            date,
                            phrase: evenement.description,
                            href: `/evenements/${evenement.id}`,
                          }),
                        ),
                      );
                    }}
                    onBlur={() => {
                      onSurvol?.(null);
                      onInfobulle?.(null);
                    }}
                    onClick={() => onEvenement(evenement)}
                  >
                    <span className="block text-xs text-white/70">{date}</span>
                    <span className="mt-0.5 block text-sm font-medium">{titre}</span>
                  </button>
                  <LienFiche href={`/evenements/${evenement.id}`} titre={titre} />
                </div>
              </li>
            );
          })}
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
    <div className="flex shrink-0 gap-1 overflow-x-auto px-3 pt-2" role="tablist" aria-label="Plans du récit" data-onglets-mobile>
      {plans.map(([id, libelle]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={plan === id}
          className={`shrink-0 rounded-full px-3 py-1 text-xs ${plan === id ? "bg-white text-encre" : "border border-white/30"}`}
          onClick={() => onPlan(id)}
        >
          {libelle}
        </button>
      ))}
    </div>
  );
}
