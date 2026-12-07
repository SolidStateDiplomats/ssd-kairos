import Link from "next/link";
import { EtiquettesDimensions } from "@/components/catalogue-themes";
import type { EntiteQui, EvenementQuand } from "@/lib/modele-simple";

export function LiensDuJour({ qui, quand }: { qui: readonly EntiteQui[]; quand: readonly EvenementQuand[] }) {
  if (qui.length === 0 && quand.length === 0) return null;
  return (
    <section className="ancre-jour mx-auto mt-10 max-w-[70ch]" id="dans-ce-jour" aria-labelledby="dans-ce-jour-titre">
      <h2 id="dans-ce-jour-titre" className="font-serif text-2xl">
        Dans ce jour
      </h2>
      {qui.length > 0 ? (
        <div className="mt-4">
          <h3 className="font-serif text-xl">Entités</h3>
          <ul className="mt-2 space-y-2">
            {qui.map((entite) => (
              <li key={`${entite.ordre}-${entite.id || entite.nom}`} className="min-w-0 break-words text-sm leading-relaxed">
                <Link
                  href={
                    entite.id
                      ? `/entites?entite=${encodeURIComponent(entite.id)}#entite-${entite.id}`
                      : `/entites?q=${encodeURIComponent(entite.nom)}`
                  }
                  className="font-serif text-base text-mer underline-offset-2 hover:underline"
                >
                  {entite.nom}
                </Link>
                {entite.dateLibelle ? <span className="text-mute"> · {entite.dateLibelle}</span> : null}
                {entite.role ? <span className="mt-0.5 block text-mute">{entite.role}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {quand.length > 0 ? (
        <div className="mt-6">
          <h3 className="font-serif text-xl">Événements</h3>
          <ul className="mt-2 space-y-2">
            {quand.map((evenement) => (
              <li key={`${evenement.ordre}-${evenement.id}`} className="min-w-0 break-words text-sm leading-relaxed">
                <Link
                  href={`/evenements?evenement=${encodeURIComponent(evenement.id)}`}
                  className="font-serif text-base text-mer underline-offset-2 hover:underline"
                >
                  {evenement.titre}
                </Link>
                {evenement.description ? <span className="mt-0.5 block leading-relaxed">{evenement.description}</span> : null}
                <EtiquettesDimensions dimensions={evenement.dimensions} principale={evenement.dimensionPrincipale} />
                {evenement.dateLibelle ? <span className="text-mute"> · {evenement.dateLibelle}</span> : null}
                {evenement.lieuNom ? <span className="mt-0.5 block text-mute">{evenement.lieuNom}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
