import Link from "next/link";
import { formaterAnnee } from "@/lib/annees";
import { libelleDimension } from "@/lib/dimensions";

type PointFrise = {
  id: string;
  titre: string;
  href: string;
  debut: number | null;
  fin: number | null;
  couleur: string | null;
};

export function FriseSimple({
  debut,
  fin,
  evenements,
  entites,
  sansDate,
}: {
  debut: number | null;
  fin: number | null;
  evenements: readonly PointFrise[];
  entites: readonly PointFrise[];
  sansDate: readonly PointFrise[];
}) {
  const bornes = elargir(debut, fin, [...evenements, ...entites]);
  return (
    <div className="mt-4">
      {bornes ? (
        <>
          <p className="text-sm text-mute">
            {formaterAnnee(bornes.debut)} – {formaterAnnee(bornes.fin)}
          </p>
          <Piste titre="Événements" points={evenements} bornes={bornes} />
          <Piste titre="Entités" points={entites} bornes={bornes} />
        </>
      ) : null}
      {sansDate.length > 0 ? (
        <div className="mt-4">
          <h3 className="font-serif text-lg">Sans date</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {sansDate.map((point) => (
              <li key={point.id}>
                <Link href={point.href} className="text-mer underline-offset-2 hover:underline">
                  {point.titre}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Piste({
  titre,
  points,
  bornes,
}: {
  titre: string;
  points: readonly PointFrise[];
  bornes: { debut: number; fin: number };
}) {
  const dates = points.filter((point) => point.debut != null);
  if (dates.length === 0) return null;
  const largeur = Math.max(1, bornes.fin - bornes.debut);
  return (
    <div className="mt-3">
      <p className="text-sm text-mute">{titre}</p>
      <div className="relative mt-6 h-10 rounded-full bg-ciel">
        {dates.map((point) => {
          const gauche = (((point.debut ?? bornes.debut) - bornes.debut) / largeur) * 100;
          const droite = (((point.fin ?? point.debut ?? bornes.debut) - bornes.debut) / largeur) * 100;
          const etendu = Math.max(droite - gauche, 1.5);
          return (
            <Link
              key={point.id}
              href={point.href}
              title={point.titre}
              className="absolute top-2 h-6 rounded-full"
              style={{
                left: `${Math.min(gauche, 98)}%`,
                width: `${Math.min(etendu, 100 - gauche)}%`,
                backgroundColor: teinte(point.couleur),
              }}
            >
              <span className="sr-only">
                {point.titre}
                {point.couleur ? `, ${libelleDimension(point.couleur)}` : ""}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function teinte(code: string | null): string {
  const couleurs: Record<string, string> = {
    militaire: "#7a2e2e",
    politique: "#b34e39",
    culturelle: "#8a5a2a",
    scientifique: "#1f6fa8",
    economique: "#5a6e2e",
    religieuse: "#5c4a86",
  };
  return (code && couleurs[code]) || "#b34e39";
}

function elargir(debut: number | null, fin: number | null, points: readonly PointFrise[]) {
  const valeurs = points.flatMap((point) => [point.debut, point.fin].filter((annee): annee is number => annee != null));
  if (debut != null) valeurs.push(debut);
  if (fin != null) valeurs.push(fin);
  if (valeurs.length === 0) return null;
  return { debut: Math.min(...valeurs), fin: Math.max(...valeurs) };
}
