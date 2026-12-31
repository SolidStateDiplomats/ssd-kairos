"use client";

import { useEffect, useRef } from "react";
import { formaterAnnee } from "@/lib/annees";
import { sansInterp } from "@/lib/interp";
import { segmentsNoms, type NomCitable } from "@/lib/noms-dans-texte";
import { contenuResume } from "@/lib/resume-scene";
import { ancreDepuisElement, type AncreInfobulle } from "@/components/infobulle-scene";

export function PanneauTexteRecit({
  titre,
  debut,
  fin,
  texte,
  visuelUrl,
  visuelAlt,
  noms,
  onSurvol,
  onNom,
  onInfobulle,
  compact,
}: {
  titre: string;
  debut: number | null;
  fin: number | null;
  texte: string | null;
  visuelUrl: string | null;
  visuelAlt: string | null;
  noms: readonly NomCitable[];
  onSurvol: (id: string | null) => void;
  onNom: (nom: NomCitable, element: Element) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
  compact?: boolean;
}) {
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zone.current) zone.current.scrollTop = 0;
  }, [titre, texte]);
  const periode =
    debut != null && fin != null
      ? `${formaterAnnee(debut)} – ${formaterAnnee(fin)}`
      : debut != null
        ? formaterAnnee(debut)
        : fin != null
          ? formaterAnnee(fin)
          : null;
  const blocs = (texte ?? "").split(/\n{2,}/).map((bloc) => bloc.trim()).filter(Boolean);
  return (
    <div ref={zone} className="min-h-0 flex-1 overflow-y-auto px-4 py-3" data-panneau-texte>
      <h2 className="font-serif text-2xl leading-tight">{sansInterp(titre)}</h2>
      {periode ? <p className="mt-1 text-sm text-white/70">{periode}</p> : null}
      {visuelUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={visuelUrl}
          alt={sansInterp(visuelAlt || titre)}
          className={`mt-3 w-full rounded-xl object-contain ${compact ? "max-h-16" : "max-h-28"}`}
        />
      ) : null}
      {blocs.length === 0 ? <p className="mt-3 text-sm text-white/70">Texte en préparation.</p> : null}
      {blocs.map((bloc) => (
        <p key={bloc.slice(0, 32)} className="mt-3 text-sm leading-relaxed text-white/95">
          {segmentsNoms(sansInterp(bloc), noms).map((segment, index) =>
            segment.genre === "texte" ? (
              <span key={index}>{segment.texte}</span>
            ) : (
              <button
                key={`${segment.nom.id}-${index}`}
                type="button"
                className="text-left text-[#f0c14a] underline decoration-white/30 underline-offset-2"
                data-nom-cliquable={segment.nom.id}
                onMouseEnter={(event) => {
                  onSurvol(segment.nom.id);
                  onInfobulle?.(
                    ancreDepuisElement(
                      event.currentTarget,
                      segment.nom.titre,
                      { x: event.clientX, y: event.clientY },
                      contenuResume({
                        titre: segment.nom.titre,
                        type: segment.nom.type ?? segment.nom.genre,
                        date: segment.nom.date,
                        phrase: segment.nom.description,
                        href: segment.nom.genre === "evenement" ? `/evenements/${segment.nom.id}` : `/entites/${segment.nom.id}`,
                      }),
                    ),
                  );
                }}
                onMouseLeave={() => {
                  onSurvol(null);
                  onInfobulle?.(null);
                }}
                onFocus={(event) => {
                  onSurvol(segment.nom.id);
                  onInfobulle?.(
                    ancreDepuisElement(
                      event.currentTarget,
                      segment.nom.titre,
                      undefined,
                      contenuResume({
                        titre: segment.nom.titre,
                        type: segment.nom.type ?? segment.nom.genre,
                        date: segment.nom.date,
                        phrase: segment.nom.description,
                        href: segment.nom.genre === "evenement" ? `/evenements/${segment.nom.id}` : `/entites/${segment.nom.id}`,
                      }),
                    ),
                  );
                }}
                onBlur={() => {
                  onSurvol(null);
                  onInfobulle?.(null);
                }}
                onClick={(event) => onNom(segment.nom, event.currentTarget)}
              >
                {segment.texte}
              </button>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
