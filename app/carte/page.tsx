import { Suspense } from "react";
import { AttributionCarte } from "@/components/attribution-carte";
import { Explorateur } from "@/components/explorateur";

export const metadata = {
  title: "Carte du monde",
  description: "Explorer les empires et les États au fil des siècles.",
};

export default function PageCarte() {
  return (
    <div className="h-[calc(100dvh-4.25rem)] min-h-[32rem] overflow-hidden">
      <Suspense
        fallback={
          <div className="flex h-full flex-col bg-[#e7e2da]">
            <p className="px-4 py-6 text-sm text-mute">Chargement de la carte…</p>
            <div className="flex-1" />
            <AttributionCarte />
          </div>
        }
      >
        <Explorateur />
      </Suspense>
    </div>
  );
}
