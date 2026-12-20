"use client";

import dynamic from "next/dynamic";
import type { MarqueurCarte } from "@/lib/affichage";

const Carte = dynamic(() => import("@/components/carte-geo").then((module) => module.CarteGeo), {
  ssr: false,
  loading: () => <div className="h-80 w-full rounded-2xl border border-ligne bg-carte" style={{ height: "20rem" }} aria-hidden />,
});

export function CarteAffichee({
  annee,
  features,
  sujet,
}: {
  annee: number | null;
  features: readonly MarqueurCarte[];
  sujet?: { debut: number | null; fin: number | null; dates: readonly number[] } | null;
}) {
  if (!sujet && features.length === 0) return null;
  return <Carte annee={annee} features={features} sujet={sujet} />;
}
