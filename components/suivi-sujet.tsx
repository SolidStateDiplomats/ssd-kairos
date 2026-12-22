"use client";

import { useEffect, useState } from "react";
import { definirSujetLu, enregistrerDernierSujet, sujetEstLu } from "@/lib/suivi-lecture";

export function SuiviSujet({
  id,
  titre,
  themeId,
  themeTitre,
}: {
  id: string;
  titre: string;
  themeId: string;
  themeTitre: string;
}) {
  const [lu, setLu] = useState(false);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    enregistrerDernierSujet(localStorage, { id, titre, themeId, themeTitre });
    setLu(sujetEstLu(localStorage, id));
    setPret(true);
    const sentinelle = document.getElementById("fin-lecture-sujet");
    if (!sentinelle) return;
    const observateur = new IntersectionObserver((entrees) => {
      if (entrees.some((entree) => entree.isIntersecting)) {
        definirSujetLu(localStorage, id, true);
        setLu(true);
      }
    });
    observateur.observe(sentinelle);
    return () => observateur.disconnect();
  }, [id, titre, themeId, themeTitre]);

  return (
    <p className="mt-3 text-sm">
      <button
        type="button"
        className="text-mer underline-offset-2 hover:underline"
        onClick={() => {
          const suivant = !lu;
          definirSujetLu(localStorage, id, suivant);
          setLu(suivant);
        }}
      >
        {pret && lu ? "Marquer comme non lu" : "Marquer comme lu"}
      </button>
    </p>
  );
}
