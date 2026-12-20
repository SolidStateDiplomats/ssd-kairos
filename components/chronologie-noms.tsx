import { libelleLangue, nomsChronologiques, periodeNom, type NomDate } from "@/lib/noms-fiches";

export function ChronologieNoms({ noms }: { noms: readonly NomDate[] }) {
  const ordre = nomsChronologiques(noms);
  if (ordre.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl">Noms</h2>
      <ol className="mt-3 space-y-2">
        {ordre.map((nom) => {
          const periode = periodeNom(nom);
          const langue = libelleLangue(nom.langue);
          return (
            <li key={`${nom.nom}-${nom.debutAnnee ?? ""}-${nom.langue ?? ""}`} className="text-sm">
              <span className="font-serif text-lg text-encre">{nom.nom}</span>
              {periode || langue ? (
                <span className="text-mute">
                  {" "}
                  · {[periode, langue].filter(Boolean).join(" · ")}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
