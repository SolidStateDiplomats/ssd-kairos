import type { Metadata } from "next";
import { Suspense } from "react";
import { themesEnCache } from "@/app/fiches-cache";
import { AttenteCarte } from "@/components/attente-carte";
import { Explorer } from "@/components/explorer";
import { lireDatesCarte } from "@/lib/donnees";

export const metadata: Metadata = { title: "Explorer", description: "Explorer le monde au fil des années." };

export default function PageExplorer() {
  return (
    <div className="h-[calc(100dvh-4.25rem)] min-h-[32rem] overflow-hidden">
      <Suspense fallback={<AttenteCarte className="h-full" />}>
        <ExplorerServeur />
      </Suspense>
    </div>
  );
}

async function ExplorerServeur() {
  const [dates, themes] = await Promise.all([lireDatesCarte(), themesEnCache()]);
  if (!dates.ok) throw new Error("Dates de carte indisponibles.");
  return (
    <Explorer
      annees={dates.donnees.map((date) => date.annee)}
      themes={themes.map((theme) => ({
        id: theme.id,
        titre: theme.titre,
        debutAnnee: theme.debutAnnee,
        finAnnee: theme.finAnnee,
        sujets: theme.sujets.map((sujet) => ({ id: sujet.id, titre: sujet.titre, rang: sujet.rang })),
      }))}
    />
  );
}
