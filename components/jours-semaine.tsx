import Link from "next/link";
import { formaterDateParution } from "@/lib/annees";
import type { JourAffiche } from "@/lib/parution";

function Cadenas() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function JoursSemaine({ jours }: { jours: readonly JourAffiche[] }) {
  if (jours.length === 0) {
    return <EtatJours />;
  }
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {jours.map((jour) =>
        jour.etat === "ouvert" ? (
          <li key={jour.id}>
            <Link
              href={`/jour/${jour.id}`}
              prefetch={false}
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
        ) : (
          <li key={`verrou-${jour.rang}`}>
            <div
              aria-disabled="true"
              className="flex h-full gap-4 rounded-2xl border border-dashed border-ligne bg-papier p-4 text-mute"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ligne font-serif text-xl">
                {jour.rang}
              </span>
              <span>
                <span className="flex items-center gap-2 text-sm">
                  <Cadenas />
                  Verrouillé
                </span>
                <span className="mt-1 block text-sm">Paraît le {formaterDateParution(jour.datePublication)}</span>
              </span>
            </div>
          </li>
        ),
      )}
    </ol>
  );
}

function EtatJours() {
  return <p className="text-mute">Contenu bientôt disponible.</p>;
}
