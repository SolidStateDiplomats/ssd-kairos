"use client";

import { useSearchParams } from "next/navigation";
import { Carte } from "@/components/carte";
import { SAISON_EN_COURS } from "@/config/saison";
import type { DateCarte } from "@/lib/donnees";
import { lireParametresCarte } from "@/lib/parametres-carte";

export function Explorateur({ datesInitiales = [] }: { datesInitiales?: readonly DateCarte[] }) {
  const params = useSearchParams();
  const lus = lireParametresCarte(params);
  const positionDemandee = lus.bbox != null || lus.centre != null;
  return (
    <Carte
      className="h-full"
      annee={lus.annee ?? SAISON_EN_COURS.anneeParDefaut}
      bbox={lus.bbox ?? undefined}
      centre={positionDemandee ? (lus.centre ?? undefined) : undefined}
      zoom={lus.zoom ?? undefined}
      misesEnAvant={lus.lieux}
      entitesEnAvant={lus.entites}
      miseEnAvantUrl={params.get("miseEnAvant")}
      datesInitiales={datesInitiales}
      synchroniserUrl
    />
  );
}
