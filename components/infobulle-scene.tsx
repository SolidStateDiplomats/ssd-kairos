"use client";

import { useEffect, useRef, useState } from "react";
import {
  DELAI_FERMETURE_INFOBULLE_MS,
  DELAI_OUVERTURE_INFOBULLE_MS,
  LARGEUR_INFOBULLE_MAX,
  placerInfobulle,
} from "@/lib/infobulle-scene";

export type AncreInfobulle = {
  texte: string;
  rect: { left: number; top: number; right: number; bottom: number; width: number; height: number };
  curseur?: { x: number; y: number };
};

export function InfobulleScene({ ancre }: { ancre: AncreInfobulle | null }) {
  const [visible, setVisible] = useState<AncreInfobulle | null>(null);
  const [place, setPlace] = useState({ left: 0, top: 0 });
  const bulle = useRef<HTMLParagraphElement>(null);
  const minuteur = useRef<number | null>(null);

  useEffect(() => {
    if (minuteur.current != null) window.clearTimeout(minuteur.current);
    if (ancre) {
      minuteur.current = window.setTimeout(() => setVisible(ancre), DELAI_OUVERTURE_INFOBULLE_MS);
    } else {
      minuteur.current = window.setTimeout(() => setVisible(null), DELAI_FERMETURE_INFOBULLE_MS);
    }
    return () => {
      if (minuteur.current != null) window.clearTimeout(minuteur.current);
    };
  }, [ancre]);

  useEffect(() => {
    if (!visible || !bulle.current) return;
    const taille = bulle.current.getBoundingClientRect();
    setPlace(
      placerInfobulle({
        ancre: visible.rect,
        taille: { width: taille.width, height: taille.height },
        vue: { width: window.innerWidth, height: window.innerHeight },
        curseur: visible.curseur,
      }),
    );
  }, [visible]);

  if (!visible) return null;
  return (
    <p
      ref={bulle}
      className="pointer-events-none fixed z-[2500] max-w-[280px] rounded-xl bg-black/85 px-2.5 py-1.5 text-xs leading-snug text-white shadow-lg"
      style={{ left: place.left, top: place.top, maxWidth: LARGEUR_INFOBULLE_MAX }}
      data-infobulle-scene
    >
      {visible.texte}
    </p>
  );
}

export function ancreDepuisElement(element: Element, texte: string, curseur?: { x: number; y: number }): AncreInfobulle {
  const rect = element.getBoundingClientRect();
  return {
    texte,
    rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
    curseur,
  };
}
