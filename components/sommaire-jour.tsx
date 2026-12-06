export function SommaireJour({ entrees }: { entrees: readonly { id: string; libelle: string }[] }) {
  if (entrees.length === 0) return null;
  return (
    <nav
      aria-label="Sommaire"
      className="mb-6 flex min-w-0 gap-2 overflow-x-auto bg-papier/95 py-1 lg:sticky lg:top-[4.75rem] lg:z-20 lg:overflow-x-visible"
    >
      {entrees.map((entree) => (
        <a
          key={entree.id}
          href={`#${entree.id}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-ligne bg-ciel px-3 text-sm text-encre"
        >
          {entree.libelle}
        </a>
      ))}
    </nav>
  );
}
