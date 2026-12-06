"use client";

import dynamic from "next/dynamic";
import type { PropsCarte } from "@/lib/types-carte";

const Carte = dynamic(() => import("@/components/carte").then((mod) => mod.Carte), {
  ssr: false,
  loading: () => <div className="h-full min-h-0 w-full bg-[#e7e2da]" aria-hidden="true" />,
});

/** La carte du jour seule part côté client. Le cadre parent garde la hauteur. */
export function CarteJour(props: PropsCarte) {
  return <Carte {...props} />;
}
