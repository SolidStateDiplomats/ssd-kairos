"use client";

import { useState, type ReactNode } from "react";

export function FiltresRepliables({ actifs, children }: { actifs: number; children: ReactNode }) {
  const [ouverts, setOuverts] = useState(false);
  return (
    <div className="mt-6">
      <button
        type="button"
        className="mb-2 rounded-full border border-ligne bg-ciel px-3 py-1.5 text-sm text-encre md:hidden"
        aria-expanded={ouverts}
        onClick={() => setOuverts((valeur) => !valeur)}
      >
        Filtres{actifs > 0 ? ` (${actifs})` : ""}
      </button>
      <div className={ouverts ? "block" : "hidden md:block"}>{children}</div>
    </div>
  );
}
