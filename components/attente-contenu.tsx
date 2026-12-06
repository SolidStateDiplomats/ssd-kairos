"use client";

import { useEffect, useState } from "react";
import { MESSAGE_CHARGEMENT } from "@/lib/donnees";

/** Trois relances, après 1 s, 2 s puis 4 s. Ensuite, un message clair. */
const DELAIS_MS = [1000, 2000, 4000] as const;

export function AttenteContenu() {
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    if (essai >= DELAIS_MS.length) return;
    const minuteur = setTimeout(() => setEssai((valeur) => valeur + 1), DELAIS_MS[essai]);
    return () => clearTimeout(minuteur);
  }, [essai]);
  if (essai >= DELAIS_MS.length) {
    return <p className="px-4 py-10 text-mute">{MESSAGE_CHARGEMENT}</p>;
  }
  return <p className="px-4 py-10 text-mute">Chargement…</p>;
}
