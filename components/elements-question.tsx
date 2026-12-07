import Link from "next/link";
import { MentionDate } from "@/components/mention-date";
import type { ElementCarte } from "@/lib/kairos-data";

export function ElementsQuestion({ elements }: { elements: readonly ElementCarte[] }) {
  const publies = elements.filter((element) => element.etat === "ouvert");
  if (publies.length === 0) return null;
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {publies.map((element) => (
        <li key={element.id} className="min-w-0">
          <Link
            href={`/jour/${element.id}`}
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
      ))}
    </ol>
  );
}
