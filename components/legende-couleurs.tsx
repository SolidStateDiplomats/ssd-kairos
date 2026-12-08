export function LegendeCouleurs() {
  return (
    <ul className="mt-4 flex flex-wrap gap-3 text-sm" aria-label="Code couleur">
      <li className="inline-flex items-center gap-2 rounded-full bg-entite-fond px-3 py-1">
        <span className="h-3 w-3 rounded-full bg-entite" aria-hidden />
        Entités
      </li>
      <li className="inline-flex items-center gap-2 rounded-full bg-evenement-fond px-3 py-1">
        <span className="h-3 w-3 rounded-full bg-evenement" aria-hidden />
        Événements
      </li>
      <li className="inline-flex items-center gap-2 rounded-full bg-cause-fond px-3 py-1">
        <span className="h-3 w-3 rounded-full bg-cause" aria-hidden />
        Causes
      </li>
    </ul>
  );
}
