"use client";

import dynamic from "next/dynamic";

const Carte = dynamic(() => import("@/components/mini-carte").then((module) => module.MiniCarte), {
  ssr: false,
  loading: () => <div className="mt-3 w-full rounded-2xl border border-ligne bg-carte" style={{ height: "14rem" }} aria-hidden />,
});

export function MiniCarteChargee({ latitude, longitude, titre }: { latitude: number; longitude: number; titre: string }) {
  return <Carte latitude={latitude} longitude={longitude} titre={titre} />;
}
