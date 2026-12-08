import { DIMENSIONS, libelleDimension } from "@/lib/dimensions";

const LIBELLES_FIABILITE: Record<string, string> = {
  sure: "sûre",
  incertaine: "incertaine",
  contestee: "contestée",
};

export function EtiquettesDimensions({
  dimensions,
  principale,
}: {
  dimensions: readonly string[];
  principale: string | null;
}) {
  const codes = [...dimensions];
  if (principale && !codes.includes(principale)) codes.push(principale);
  if (codes.length === 0) return null;
  const ordre = new Map<string, number>(DIMENSIONS.map((dimension, index) => [dimension.code, index]));
  const tries = [...codes].sort((a, b) => {
    if (a === principale) return -1;
    if (b === principale) return 1;
    return (ordre.get(a) ?? 99) - (ordre.get(b) ?? 99);
  });
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Dimensions">
      {tries.map((code) => (
        <li
          key={code}
          className={
            code === principale
              ? "rounded-full bg-terre px-2 py-0.5 text-xs font-medium text-white"
              : "rounded-full border border-ligne bg-papier px-2 py-0.5 text-xs text-encre"
          }
        >
          {libelleDimension(code)}
        </li>
      ))}
    </ul>
  );
}

const ICONES_FIABILITE: Record<string, string> = {
  sure: "●",
  incertaine: "◌",
  contestee: "◈",
};

export function MarqueFiabilite({ valeur }: { valeur: string | null }) {
  if (!valeur) return null;
  const libelle = LIBELLES_FIABILITE[valeur] ?? valeur;
  return (
    <p className="mt-1 text-sm text-mute">
      <span aria-hidden="true">{ICONES_FIABILITE[valeur] ?? "●"} </span>
      <span className="sr-only">Fiabilité </span>
      {libelle}
    </p>
  );
}
