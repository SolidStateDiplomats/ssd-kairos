"use client";

import dynamic from "next/dynamic";
import { AttributionCarte } from "@/components/attribution-carte";
import type { PropsCarte } from "@/lib/types-carte";

const CarteInterieure = dynamic(() => import("@/components/carte-leaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[24rem] flex-col bg-[#e7e2da]">
      <p className="px-4 py-6 text-sm text-mute">Chargement de la carte…</p>
      <div className="flex-1" />
      <AttributionCarte />
    </div>
  ),
});

/** Carte du monde réutilisable. Les paramètres mettent à jour la vue sans recharger la page. */
export function Carte(props: PropsCarte) {
  return <CarteInterieure {...props} />;
}
