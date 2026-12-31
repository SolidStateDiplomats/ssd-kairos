"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as EvenementPointeur } from "react";
import { formaterAnnee } from "@/lib/annees";
import { COULEUR_ENTITE, type ElementPose } from "@/lib/affichage";
import {
  PX_PAR_SIECLE,
  RACCOURCIS_FRISE,
  echelleFriseAccueil,
  graduationsFrise,
  largeurEchelle,
  poserBarresAccueil,
  scrollApresZoom,
  scrollOuverture,
  scrollRaccourci,
  xDepuisAnnee,
  zoomSuivant,
} from "@/lib/frise-accueil";
import { sansInterp, TexteInterp } from "@/lib/interp";

export function FriseAccueil({ barres }: { barres: readonly ElementPose[] }) {
  const piste = useRef<HTMLDivElement>(null);
  const [pxParSiecle, setPxParSiecle] = useState(PX_PAR_SIECLE);
  const [largeurVue, setLargeurVue] = useState(0);
  const [placee, setPlacee] = useState(false);
  const glisse = useRef({ actif: false, x: 0, y: 0, scroll: 0, deplace: false, horizontal: false });
  const [infobulle, setInfobulle] = useState<{ id: string; x: number; y: number } | null>(null);
  const apercu = useRef<string | null>(null);
  const anneeCourante = new Date().getFullYear();
  const echelle = echelleFriseAccueil(
    barres.map((barre) => ({ debut: barre.debut, fin: barre.fin })),
    anneeCourante,
  );
  const largeur = largeurEchelle(echelle.debut, echelle.fin, pxParSiecle);
  const poses = poserBarresAccueil(barres, echelle.debut, echelle.fin, pxParSiecle);
  const lignes = Math.max(1, ...poses.map((pose) => pose.ligne + 1));
  const ticks = graduationsFrise(echelle.debut, echelle.fin, pxParSiecle);

  useEffect(() => {
    const element = piste.current;
    if (!element) return;
    const lire = () => setLargeurVue(element.clientWidth);
    lire();
    const observateur = new ResizeObserver(lire);
    observateur.observe(element);
    const molette = (event: WheelEvent) => {
      const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal) return;
      event.preventDefault();
      element.scrollLeft += event.shiftKey ? event.deltaY : event.deltaX;
    };
    element.addEventListener("wheel", molette, { passive: false });
    return () => {
      observateur.disconnect();
      element.removeEventListener("wheel", molette);
    };
  }, []);

  useEffect(() => {
    const element = piste.current;
    if (!element || largeurVue <= 0 || placee) return;
    element.scrollLeft = scrollOuverture(
      barres.map((barre) => ({ debut: barre.debut, fin: barre.fin })),
      echelle.debut,
      echelle.fin,
      pxParSiecle,
      largeurVue,
    );
    setPlacee(true);
  }, [barres, echelle.debut, echelle.fin, largeurVue, pxParSiecle, placee]);

  function reduit(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function aller(scroll: number) {
    const element = piste.current;
    if (!element) return;
    element.scrollTo({ left: scroll, behavior: reduit() ? "auto" : "smooth" });
  }

  function surPointeurBas(event: EvenementPointeur<HTMLDivElement>) {
    const element = piste.current;
    if (!element) return;
    glisse.current = { actif: true, x: event.clientX, y: event.clientY, scroll: element.scrollLeft, deplace: false, horizontal: false };
  }

  function surPointeurBouge(event: EvenementPointeur<HTMLDivElement>) {
    const element = piste.current;
    const etat = glisse.current;
    if (!element || !etat.actif) return;
    const dx = event.clientX - etat.x;
    const dy = event.clientY - etat.y;
    if (!etat.horizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        etat.actif = false;
        return;
      }
      etat.horizontal = true;
      element.setPointerCapture(event.pointerId);
    }
    etat.deplace = true;
    element.scrollLeft = etat.scroll - dx;
  }

  function surPointeurHaut(event: EvenementPointeur<HTMLDivElement>) {
    const element = piste.current;
    if (element?.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    glisse.current.actif = false;
  }

  function zoomer(sens: 1 | -1) {
    const element = piste.current;
    if (!element) return;
    const suivant = zoomSuivant(pxParSiecle, sens);
    if (suivant === pxParSiecle) return;
    const prochain = scrollApresZoom(element.scrollLeft, element.clientWidth, pxParSiecle, suivant, echelle.debut, echelle.fin);
    setPxParSiecle(suivant);
    requestAnimationFrame(() => {
      if (piste.current) piste.current.scrollLeft = prochain;
    });
  }

  if (barres.length === 0) return null;

  return (
    <div className="mt-4" data-frise>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="min-h-11 min-w-11 rounded-full border border-ligne px-3" aria-label="Reculer la frise" onClick={() => aller((piste.current?.scrollLeft ?? 0) - Math.max(160, largeurVue * 0.7))}>
          ‹
        </button>
        <button type="button" className="min-h-11 min-w-11 rounded-full border border-ligne px-3" aria-label="Avancer la frise" onClick={() => aller((piste.current?.scrollLeft ?? 0) + Math.max(160, largeurVue * 0.7))}>
          ›
        </button>
        <button type="button" className="min-h-11 min-w-11 rounded-full border border-ligne px-3" aria-label="Réduire l'échelle" onClick={() => zoomer(-1)}>
          −
        </button>
        <button type="button" className="min-h-11 min-w-11 rounded-full border border-ligne px-3" aria-label="Agrandir l'échelle" onClick={() => zoomer(1)}>
          +
        </button>
        <p className="text-sm text-mute">
          {formaterAnnee(echelle.debut)} – {formaterAnnee(echelle.fin)}
        </p>
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1" data-raccourcis-frise>
        {RACCOURCIS_FRISE.map((raccourci) => (
          <button
            key={raccourci.id}
            type="button"
            className="min-h-11 shrink-0 rounded-full border border-ligne px-3 py-1 text-sm"
            onClick={() => aller(scrollRaccourci(raccourci.id, echelle.debut, echelle.fin, pxParSiecle, largeurVue || 1))}
          >
            {raccourci.libelle}
          </button>
        ))}
      </div>
      <div
        ref={piste}
        className="mt-3 cursor-grab overflow-x-auto overflow-y-visible pb-3 active:cursor-grabbing"
        style={{ touchAction: "pan-y" }}
        data-piste="accueil"
        onPointerDown={surPointeurBas}
        onPointerMove={surPointeurBouge}
        onPointerUp={surPointeurHaut}
        onPointerCancel={surPointeurHaut}
      >
        <div className="relative" style={{ width: largeur }}>
          <div className="relative h-7 border-b border-ardoise/40">
            {ticks.map((annee, index) => {
              const gauche = xDepuisAnnee(annee, echelle.debut, pxParSiecle);
              return (
                <span
                  key={`${annee}-${index}`}
                  className="absolute top-0 whitespace-nowrap text-[11px] text-ardoise"
                  style={{
                    left: gauche,
                    transform: index === 0 ? "none" : index === ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
                  }}
                >
                  <span className="mx-auto block h-2 w-px bg-ardoise" />
                  {formaterAnnee(annee)}
                </span>
              );
            })}
          </div>
          <div
            className="relative mt-2 rounded-2xl border border-ligne"
            style={{ background: "var(--color-entite-fond)", height: `${1.8 + lignes * 2.05}rem` }}
            data-couloir="Thèmes"
          >
            <p className="sticky left-2 top-1 z-10 w-max text-[11px] font-medium" style={{ color: COULEUR_ENTITE }}>
              Thèmes
            </p>
            {barres.map((barre, index) => {
              const pose = poses[index]!;
              return (
                <Link
                  key={barre.id}
                  href={barre.href}
                  data-libelle={sansInterp(barre.titre)}
                  className="absolute flex h-6 items-center rounded-full px-2 text-[11px] text-white"
                  style={{
                    left: pose.x,
                    width: pose.w,
                    top: `${1.45 + pose.ligne * 2.05}rem`,
                    background: COULEUR_ENTITE,
                  }}
                  onMouseEnter={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    setInfobulle({ id: barre.id, x: box.left, y: box.top });
                  }}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "mouse") return;
                    const box = event.currentTarget.getBoundingClientRect();
                    setInfobulle({ id: barre.id, x: box.left, y: box.top });
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") setInfobulle((actuel) => (actuel?.id === barre.id ? null : actuel));
                  }}
                  onFocus={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    setInfobulle({ id: barre.id, x: box.left, y: box.top });
                  }}
                  onBlur={() => setInfobulle((actuel) => (actuel?.id === barre.id ? null : actuel))}
                  onClick={(event) => {
                    if (glisse.current.deplace) {
                      event.preventDefault();
                      glisse.current.deplace = false;
                      return;
                    }
                    const mobile = window.matchMedia("(pointer: coarse), (max-width: 700px)").matches;
                    if (mobile && apercu.current !== barre.id) {
                      event.preventDefault();
                      const box = event.currentTarget.getBoundingClientRect();
                      apercu.current = barre.id;
                      setInfobulle({ id: barre.id, x: box.left, y: box.top });
                    }
                  }}
                >
                  <span className="sticky left-2 max-w-full truncate">
                    <TexteInterp texte={barre.titre} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      {infobulle ? (
        <div
          role="tooltip"
          data-infobulle-frise
          className="pointer-events-none fixed z-[3000] w-72 rounded-xl border border-ligne bg-papier p-2 text-xs text-encre shadow-md"
          style={{ left: Math.min(infobulle.x, window.innerWidth - 300), top: Math.max(8, infobulle.y - 72) }}
        >
          <p className="font-medium">{sansInterp(barres.find((barre) => barre.id === infobulle.id)?.titre ?? "")}</p>
          {barres.find((barre) => barre.id === infobulle.id)?.date ? (
            <p className="mt-1 text-mute">{barres.find((barre) => barre.id === infobulle.id)?.date}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
