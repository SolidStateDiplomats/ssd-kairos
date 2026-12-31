"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formaterAnnee } from "@/lib/annees";
import {
  anneeDepuisPosition,
  densiteEvenements,
  etapePourAnnee,
  positionWhen,
  rangsReperes,
  type PeriodeWhen,
  type RepereSujet,
} from "@/lib/frise-when";
import { sansInterp } from "@/lib/interp";

export function FriseWhen({
  periode,
  anneesEvenements,
  reperes,
  annee,
  compacte,
  onApercu,
  onChoisir,
  onGlisse,
}: {
  periode: PeriodeWhen;
  anneesEvenements: readonly number[];
  reperes: readonly RepereSujet[];
  annee: number;
  compacte?: boolean;
  onApercu: (annee: number) => void;
  onChoisir: (etape: number, annee: number) => void;
  onGlisse: (actif: boolean) => void;
}) {
  const piste = useRef<HTMLDivElement>(null);
  const [survol, setSurvol] = useState<number | null>(null);
  const [largeur, setLargeur] = useState(0);
  const glisse = useRef(false);
  const origineX = useRef(0);
  const bouge = useRef(false);
  const bins = densiteEvenements(anneesEvenements, periode, compacte ? 32 : 56);
  const max = Math.max(1, ...bins);
  const tete = positionWhen(annee, periode);
  const diametre = compacte ? 18 : 20;
  const rangs = rangsReperes(
    reperes.map((repere) => positionWhen(repere.debut, periode)),
    largeur,
    diametre + 2,
  );
  const rangMax = Math.max(0, ...rangs);

  useEffect(() => {
    const element = piste.current;
    if (!element) return;
    const sync = () => setLargeur(element.getBoundingClientRect().width);
    sync();
    const observateur = new ResizeObserver(sync);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);

  function anneeDepuisClient(clientX: number): number {
    const box = piste.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return annee;
    return anneeDepuisPosition((clientX - box.left) / box.width, periode);
  }

  function surPointeurBas(event: PointerEvent<HTMLDivElement>) {
    glisse.current = true;
    bouge.current = false;
    origineX.current = event.clientX;
    onGlisse(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    onApercu(anneeDepuisClient(event.clientX));
  }

  function surPointeurBouge(event: PointerEvent<HTMLDivElement>) {
    if (!glisse.current) return;
    if (Math.abs(event.clientX - origineX.current) > 4) bouge.current = true;
    onApercu(anneeDepuisClient(event.clientX));
  }

  function surPointeurHaut(event: PointerEvent<HTMLDivElement>) {
    if (!glisse.current) return;
    glisse.current = false;
    const cible = event.target instanceof Element ? event.target.closest("[data-repere-etape]") : null;
    const etapeCible = cible ? Number(cible.getAttribute("data-repere-etape")) : NaN;
    if (!bouge.current && Number.isInteger(etapeCible)) {
      const repere = reperes.find((item) => item.etape === etapeCible);
      onChoisir(etapeCible, repere?.debut ?? anneeDepuisClient(event.clientX));
    } else {
      const choisie = anneeDepuisClient(event.clientX);
      onChoisir(etapePourAnnee(choisie, reperes), choisie);
    }
    onGlisse(false);
  }

  function surTouche(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Home") {
      onChoisir(etapePourAnnee(periode.debut, reperes), periode.debut);
      return;
    }
    if (event.key === "End") {
      onChoisir(etapePourAnnee(periode.fin, reperes), periode.fin);
      return;
    }
    const pas = Math.max(1, Math.round((periode.fin - periode.debut) / 80));
    const suivante = annee + (event.key === "ArrowRight" ? pas : -pas);
    const bornee = Math.min(periode.fin, Math.max(periode.debut, suivante));
    onChoisir(etapePourAnnee(bornee, reperes), bornee);
  }

  const hauteur = (compacte ? 40 : 56) + rangMax * (diametre - 4);
  const titreSurvol = sansInterp(reperes.find((repere) => repere.etape === survol)?.titre ?? "");
  const gaucheSurvol = survol == null ? 50 : positionWhen(reperes.find((repere) => repere.etape === survol)?.debut ?? periode.debut, periode) * 100;

  return (
    <div
      ref={piste}
      className="relative w-full touch-none select-none"
      style={{ height: hauteur }}
      data-frise-when={compacte ? "mobile" : "bureau"}
      tabIndex={0}
      role="slider"
      aria-label="Frise du récit"
      aria-valuemin={periode.debut}
      aria-valuemax={periode.fin}
      aria-valuenow={annee}
      aria-valuetext={formaterAnnee(annee)}
      onPointerDown={surPointeurBas}
      onPointerMove={surPointeurBouge}
      onPointerUp={surPointeurHaut}
      onPointerCancel={surPointeurHaut}
      onKeyDown={surTouche}
    >
      <div className="absolute inset-x-0 bottom-4 flex h-7 items-end gap-px">
        {bins.map((valeur, index) => (
          <span
            key={index}
            className="min-w-0 flex-1 rounded-t-sm bg-white/55"
            style={{ height: valeur === 0 ? "2px" : `${Math.max(18, (valeur / max) * 100)}%` }}
          />
        ))}
      </div>
      {reperes.map((repere, index) => {
        const gauche = positionWhen(repere.debut, periode) * 100;
        const rang = rangs[index] ?? 0;
        return (
          <button
            key={repere.etape}
            type="button"
            data-repere-etape={repere.etape}
            className="absolute z-10 flex -translate-x-1/2 items-center justify-center rounded-full bg-white font-medium text-encre"
            style={{
              left: `${gauche}%`,
              bottom: rang * (diametre - 2),
              width: diametre,
              height: diametre,
              fontSize: compacte ? 9 : 10,
            }}
            title={`${repere.etape}. ${sansInterp(repere.titre)}`}
            aria-label={`Étape ${repere.etape} : ${sansInterp(repere.titre)}`}
            onPointerEnter={() => setSurvol(repere.etape)}
            onPointerLeave={() => setSurvol(null)}
            onFocus={() => setSurvol(repere.etape)}
            onBlur={() => setSurvol(null)}
          >
            {repere.etape}
          </button>
        );
      })}
      <div className="pointer-events-none absolute bottom-3 top-0 w-0.5 bg-white" style={{ left: `${tete * 100}%` }} data-tete-lecture />
      <p className="pointer-events-none absolute right-0 top-0 z-20 rounded bg-black/55 px-1.5 text-[10px] text-white" data-annee-frise>
        {formaterAnnee(annee)}
      </p>
      {survol != null && titreSurvol ? (
        <p
          className="pointer-events-none absolute -top-7 z-20 max-w-[16rem] -translate-x-1/2 truncate rounded bg-papier px-2 py-0.5 text-xs text-encre"
          style={{ left: `${Math.min(88, Math.max(12, gaucheSurvol))}%` }}
        >
          {titreSurvol}
        </p>
      ) : null}
    </div>
  );
}
