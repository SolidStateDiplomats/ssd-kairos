"use client";

import dynamic from "next/dynamic";
import type { MarqueurCarte } from "@/lib/affichage";

const Carte = dynamic(() => import("@/components/carte-geo").then((module) => module.CarteGeo), {
  ssr: false,
  loading: () => <div className="h-80 w-full rounded-2xl border border-ligne bg-carte" style={{ height: "20rem" }} aria-hidden />,
});

export function CarteAffichee({ annee, features }: { annee: number | null; features: readonly MarqueurCarte[] }) {
  if (features.length === 0) return null;
  return <Carte annee={annee} features={features} />;
}
