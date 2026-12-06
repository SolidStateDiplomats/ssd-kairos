"use client";

import dynamic from "next/dynamic";
import { AttenteCarte } from "@/components/attente-carte";
import type { PropsCarte } from "@/lib/types-carte";

const CarteInterieure = dynamic(() => import("@/components/carte-leaflet"), {
  ssr: false,
  loading: () => <AttenteCarte />,
});

/** Carte du monde réutilisable. Les paramètres mettent à jour la vue sans recharger la page. */
export function Carte(props: PropsCarte) {
  return <CarteInterieure {...props} />;
}
