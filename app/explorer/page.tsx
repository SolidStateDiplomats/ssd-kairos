import type { Metadata } from "next";
import { Suspense } from "react";
import { themesEnCache } from "@/app/fiches-cache";
import { AttenteCarte } from "@/components/attente-carte";
import { Explorer } from "@/components/explorer";
import { lireDatesCarte } from "@/lib/donnees";
import { trierThemesChrono } from "@/lib/navigation-themes";

export const metadata: Metadata = { title: "Explorer", description: "Explorer le monde au fil des années." };

export default function PageExplorer() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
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
      themes={trierThemesChrono(themes).map((theme) => ({
        id: theme.id,
        titre: theme.titre,
        debutAnnee: theme.debutAnnee,
        finAnnee: theme.finAnnee,
        sujets: theme.sujets.map((sujet) => ({ id: sujet.id, titre: sujet.titre, rang: sujet.rang })),
      }))}
    />
  );
}
