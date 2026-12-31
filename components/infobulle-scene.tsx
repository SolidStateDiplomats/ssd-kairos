"use client";

import { useEffect, useRef, useState } from "react";
import {
  DELAI_FERMETURE_INFOBULLE_MS,
  DELAI_OUVERTURE_INFOBULLE_MS,
  LARGEUR_INFOBULLE_MAX,
  LARGEUR_INFOBULLE_MIN,
  placerInfobulle,
  type AncreInfobulle,
  type BornesInfobulle,
  type ContenuInfobulle,
} from "@/lib/infobulle-scene";

export type { AncreInfobulle };

export function InfobulleScene({
  ancre,
  bornes,
  onGarder,
  onQuitter,
}: {
  ancre: AncreInfobulle | null;
  bornes?: BornesInfobulle;
  onGarder?: () => void;
  onQuitter?: () => void;
}) {
  const [visible, setVisible] = useState<AncreInfobulle | null>(null);
  const [place, setPlace] = useState({ left: 0, top: 0 });
  const bulle = useRef<HTMLDivElement>(null);
  const minuteur = useRef<number | null>(null);
  const tenue = useRef(false);

  useEffect(() => {
    if (minuteur.current != null) window.clearTimeout(minuteur.current);
    if (ancre) {
      minuteur.current = window.setTimeout(() => setVisible(ancre), DELAI_OUVERTURE_INFOBULLE_MS);
    } else if (!tenue.current) {
      const delai = visible?.contenu?.href ? 220 : DELAI_FERMETURE_INFOBULLE_MS;
      minuteur.current = window.setTimeout(() => setVisible(null), delai);
    }
    return () => {
      if (minuteur.current != null) window.clearTimeout(minuteur.current);
    };
  }, [ancre, visible?.contenu?.href]);

  useEffect(() => {
    if (!visible || !bulle.current) return;
    const taille = bulle.current.getBoundingClientRect();
    setPlace(
      placerInfobulle({
        ancre: visible.rect,
        taille: { width: taille.width, height: taille.height },
        vue: { width: window.innerWidth, height: window.innerHeight },
        curseur: visible.curseur,
        bornes,
      }),
    );
  }, [visible, bornes]);

  if (!visible) return null;
  const contenu = visible.contenu ?? { texte: visible.texte };
  const dispo = Math.max(
    160,
    window.innerWidth - (bornes?.gauche ?? 0) - (bornes?.droite ?? 0) - 16,
  );
  const largeurMax = Math.min(LARGEUR_INFOBULLE_MAX, dispo);
  const largeurMin = Math.min(LARGEUR_INFOBULLE_MIN, largeurMax);
  const hauteurMax = Math.max(
    72,
    window.innerHeight - (bornes?.haut ?? 0) - (bornes?.bas ?? 0) - 16,
  );
  const interactive = Boolean(contenu.href);
  return (
    <div
      ref={bulle}
      className={`fixed z-[2500] rounded-xl bg-black/85 px-3 py-2 text-xs leading-snug text-white shadow-lg ${interactive ? "pointer-events-auto" : "pointer-events-none"}`}
      style={{
        left: place.left,
        top: place.top,
        width: "max-content",
        minWidth: largeurMin,
        maxWidth: largeurMax,
        maxHeight: hauteurMax,
        overflowY: "auto",
      }}
      data-infobulle-scene
      onPointerEnter={() => {
        if (!interactive) return;
        tenue.current = true;
        if (minuteur.current != null) window.clearTimeout(minuteur.current);
        onGarder?.();
      }}
      onPointerLeave={() => {
        if (!interactive) return;
        tenue.current = false;
        onQuitter?.();
      }}
    >
      {contenu.type || contenu.mention ? (
        <p className="text-[10px] uppercase tracking-wide text-white/60">
          {[contenu.type, contenu.mention].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {contenu.texte && (contenu.type || contenu.phrase || contenu.href) ? (
        <p className="mt-1 font-medium text-white">{contenu.texte}</p>
      ) : null}
      {contenu.phrase ? <p className="mt-1 text-white/95">{contenu.phrase}</p> : null}
      {contenu.sens ? <p className="mt-1 text-white/80">{contenu.sens}</p> : null}
      {!contenu.type && !contenu.phrase && !contenu.sens && !contenu.href && contenu.texte ? <p>{contenu.texte}</p> : null}
      {contenu.href ? (
        <a
          href={contenu.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-[11px] text-[#f0c14a] underline underline-offset-2"
          data-fiche-complete
        >
          {contenu.lien ?? "Fiche complète"}
        </a>
      ) : null}
    </div>
  );
}

export function ancreDepuisElement(
  element: Element,
  texte: string,
  curseur?: { x: number; y: number },
  contenu?: ContenuInfobulle,
): AncreInfobulle {
  const rect = element.getBoundingClientRect();
  return {
    texte,
    contenu,
    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
    curseur,
  };
}
