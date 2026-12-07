import Link from "next/link";
import { formaterDateParution } from "@/lib/annees";
import { MentionDate } from "@/components/mention-date";
import type { ElementCarte } from "@/lib/kairos-data";

function Cadenas() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function ElementsQuestion({ elements }: { elements: readonly ElementCarte[] }) {
  const publies = elements.filter((element) => element.etat === "ouvert");
  if (publies.length === 0) return null;
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {publies.map((element) =>
        element.etat === "ouvert" ? (
          <li key={element.id} className="min-w-0">
            <Link
              href={`/jour/${element.id}`}
              prefetch={false}
              className="flex h-full min-w-0 gap-4 rounded-2xl border border-ligne border-l-4 border-l-terre bg-ciel p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-mer"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-terre font-serif text-xl text-white">
                {element.rang}
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-lg leading-snug text-encre">{element.titre}</span>
                {element.resume ? <span className="mt-1 block text-sm leading-relaxed text-mute">{element.resume}</span> : null}
                {element.libelleDate ? (
                  <span className="mt-2 block text-sm text-terre">
                    <MentionDate libelle={element.libelleDate} repereUsuel={element.repereUsuel} />
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ) : (
          <li key={`verrou-${element.rang}`} className="min-w-0">
            <div aria-disabled="true" className="flex h-full gap-4 rounded-2xl border border-dashed border-olivier bg-olivier-clair p-4 text-encre">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-olivier font-serif text-xl text-olivier">
                {element.rang}
              </span>
              <span>
                <span className="flex items-center gap-2 text-sm">
                  <Cadenas />
                  Verrouillé
                </span>
                <span className="mt-1 block text-sm">Paraît le {formaterDateParution(element.datePublication)}</span>
              </span>
            </div>
          </li>
        ),
      )}
    </ol>
  );
}
