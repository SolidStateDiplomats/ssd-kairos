import Link from "next/link";
import type { JourAffiche } from "@/lib/parution";

export function JoursSemaine({ jours }: { jours: readonly JourAffiche[] }) {
  const ouverts = jours.filter((jour) => jour.etat === "ouvert");
  if (ouverts.length === 0) {
    return <EtatJours />;
  }
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {ouverts.map((jour) => (
        <li key={jour.id}>
          <Link
            href={`/jour/${jour.id}`}
            className="flex h-full gap-4 rounded-2xl border border-ligne bg-ciel p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-mer"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-terre font-serif text-xl text-white">
              {jour.rang}
            </span>
            <span>
              <span className="block font-serif text-lg leading-snug text-encre">{jour.titre}</span>
              <span className="mt-1 block text-sm leading-relaxed text-mute">{jour.resume}</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function EtatJours() {
  return <p className="text-mute">Contenu bientôt disponible.</p>;
}
