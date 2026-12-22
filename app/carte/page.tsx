import { Suspense } from "react";
import { AttenteCarte } from "@/components/attente-carte";
import { Explorateur } from "@/components/explorateur";
import { lireDatesCarte } from "@/lib/donnees";

export const metadata = {
  title: "Carte du monde",
  description: "Explorer les empires et les États au fil des siècles.",
};

export default function PageCarte() {
  return (
    <div className="h-[calc(100dvh-4.25rem)] min-h-[32rem] overflow-hidden">
      <Suspense fallback={<AttenteCarte className="h-full" />}>
        <CarteServeur />
      </Suspense>
    </div>
  );
}

async function CarteServeur() {
  const dates = await lireDatesCarte();
  if (!dates.ok) throw new Error("Dates de carte indisponibles.");
  return <Explorateur datesInitiales={dates.donnees} />;
}
