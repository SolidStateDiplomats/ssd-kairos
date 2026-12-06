"use client";

import type { KeyboardEvent } from "react";
import { formaterAnnee } from "@/lib/annees";

type Props = {
  annees: readonly number[];
  annee: number | null;
  onChoisir: (annee: number) => void;
  desactive?: boolean;
};

const REPERES: { libelle: string; annee: number }[] = [
  { libelle: "Antiquité", annee: -3000 },
  { libelle: "476", annee: 476 },
  { libelle: "Moyen Âge", annee: 800 },
  { libelle: "1492", annee: 1492 },
  { libelle: "Époque moderne", annee: 1600 },
  { libelle: "1789", annee: 1789 },
  { libelle: "Époque contemporaine", annee: 1900 },
];

function indexLePlusProche(annees: readonly number[], cible: number): number {
  let meilleur = 0;
  let distance = Infinity;
  annees.forEach((annee, index) => {
    const ecart = Math.abs(annee - cible);
    if (ecart < distance) {
      distance = ecart;
      meilleur = index;
    }
  });
  return meilleur;
}

export function SelecteurAnnees({ annees, annee, onChoisir, desactive = false }: Props) {
  const triees = [...annees].sort((a, b) => a - b);
  const index = annee == null ? -1 : triees.indexOf(annee);
  const indexAffiche = index >= 0 ? index : 0;
  const pret = !desactive && triees.length > 0;

  function choisirIndex(valeur: number) {
    const suivante = triees[valeur];
    if (suivante != null) onChoisir(suivante);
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
    <div className="relative z-10 bg-papier px-3 pt-2" data-selecteur onKeyDown={surClavier}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          className="min-h-11 rounded-full border border-ligne px-3 py-2 text-sm disabled:opacity-40"
          onClick={() => decaler(-1)}
          disabled={!pret || index <= 0}
        >
          Précédente
        </button>
        <p className="font-serif text-lg text-encre" aria-live="polite">
          {annee == null ? "—" : formaterAnnee(index >= 0 ? triees[index] : annee)}
        </p>
        <button
          type="button"
          className="min-h-11 rounded-full border border-ligne px-3 py-2 text-sm disabled:opacity-40"
          onClick={() => decaler(1)}
          disabled={!pret || index < 0 || index >= triees.length - 1}
        >
          Suivante
        </button>
      </div>
      <label className="block">
        <span className="sr-only">Date de la carte</span>
        <input
          type="range"
          min={0}
          max={Math.max(triees.length - 1, 0)}
          step={1}
          value={pret ? indexAffiche : 0}
          disabled={!pret}
          aria-valuetext={annee == null ? "aucune date" : formaterAnnee(annee)}
          onChange={(evenement) => choisirIndex(Number(evenement.target.value))}
          onInput={(evenement) => choisirIndex(Number(evenement.currentTarget.value))}
          className="curseur-annees w-full"
        />
      </label>
      <div className="mt-1 flex gap-1 overflow-x-auto pb-1">
        {REPERES.map((repere) => (
          <button
            key={repere.libelle}
            type="button"
            className="shrink-0 rounded-full border border-ligne px-2 py-1 text-[0.7rem] text-mute hover:border-brique hover:text-encre disabled:opacity-40"
            disabled={!pret}
            onClick={() => choisirIndex(indexLePlusProche(triees, repere.annee))}
          >
            {repere.libelle}
          </button>
        ))}
      </div>
    </div>
  );
}
