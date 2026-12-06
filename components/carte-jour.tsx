"use client";

import dynamic from "next/dynamic";
import type { PropsCarte } from "@/lib/types-carte";

const Carte = dynamic(() => import("@/components/carte").then((mod) => mod.Carte), {
  ssr: false,
  loading: () => (
    <div className="h-[300px] w-full max-w-[270px] bg-[#e7e2da] md:h-[380px] md:max-w-[320px]" aria-hidden="true" />
  ),
});

/** La carte du jour seule part côté client. Le cadre parent garde la hauteur. */
export function CarteJour(props: PropsCarte) {
  return <Carte {...props} />;
}
