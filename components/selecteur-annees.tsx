"use client";

import type { KeyboardEvent } from "react";
import { REPERES_FACULTATIFS } from "@/config/reperes";
import { formaterAnnee } from "@/lib/annees";
import { anneeLaPlusProche, plagesPeriodes, positionAnnee, segmentsVisuels } from "@/lib/echelle";

type Props = {
  annees: readonly number[];
  annee: number | null;
  onChoisir: (annee: number) => void;
  desactive?: boolean;
};

export function SelecteurAnnees({ annees, annee, onChoisir, desactive = false }: Props) {
  const triees = [...annees].sort((a, b) => a - b);
  const bornes = triees.length > 0 ? triees : [annee ?? 0];
  const min = bornes[0];
  const max = bornes[bornes.length - 1];
  const segments = segmentsVisuels(min, max);
  const periodes = plagesPeriodes(min, max);
  const position = annee == null ? 0 : Math.round(positionAnnee(annee, segments) * 1000);
  const index = annee == null ? -1 : triees.indexOf(annee);

  function choisirPosition(valeur: number) {
    if (triees.length === 0) return;
    onChoisir(anneeLaPlusProche(valeur / 1000, triees, segments));
  }

  function decaler(sens: -1 | 1) {
    if (index < 0) return;
    const suivante = triees[index + sens];
    if (suivante != null) onChoisir(suivante);
  }

  function surClavier(evenement: KeyboardEvent<HTMLDivElement>) {
    if (evenement.key !== "ArrowLeft" && evenement.key !== "ArrowRight") return;
    evenement.preventDefault();
    decaler(evenement.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <div className="px-3 pt-2" data-selecteur onKeyDown={surClavier}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          className="rounded-full border border-ligne px-3 py-1 text-sm disabled:opacity-40"
          onClick={() => decaler(-1)}
          disabled={desactive || index <= 0}
        >
          Précédente
        </button>
        <p className="font-serif text-lg text-encre" aria-live="polite">
          {annee == null ? "—" : formaterAnnee(annee)}
        </p>
        <button
          type="button"
          className="rounded-full border border-ligne px-3 py-1 text-sm disabled:opacity-40"
          onClick={() => decaler(1)}
          disabled={desactive || index < 0 || index >= triees.length - 1}
        >
          Suivante
        </button>
      </div>
      <label className="block">
        <span className="sr-only">Année de la carte</span>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={position}
          disabled={desactive || triees.length === 0}
          aria-valuetext={annee == null ? "aucune date" : formaterAnnee(annee)}
          onChange={(evenement) => choisirPosition(Number(evenement.target.value))}
          className="curseur-annees w-full"
        />
      </label>
      <div className="relative mt-1 h-8">
        {periodes.map((periode) => (
          <span
            key={periode.id}
            className="absolute top-0 overflow-hidden text-center text-[0.65rem] leading-tight text-mute"
            style={{ left: `${periode.gauche * 100}%`, width: `${periode.largeur * 100}%` }}
            title={`${periode.libelle}, jusqu'en ${periode.id === "contemporaine" ? formaterAnnee(periode.fin) : periode.fin}`}
          >
            {periode.libelle}
          </span>
        ))}
        <span className="sr-only">
          Repères facultatifs, non sélectionnables :{" "}
          {REPERES_FACULTATIFS.map((repere) => formaterAnnee(repere)).join(", ")}
        </span>
      </div>
    </div>
  );
}
