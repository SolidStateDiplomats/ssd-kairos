"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CLE_PREFERENCES,
  classesPreferences,
  lirePreferences,
  type PreferencesLecture,
  type TailleLecture,
  type ThemeLecture,
} from "@/lib/preferences-lecture";

function appliquer(preferences: PreferencesLecture) {
  const racine = document.documentElement;
  racine.classList.remove("lecture-sepia", "lecture-sombre", "texte-grand", "texte-tres-grand");
  for (const classe of classesPreferences(preferences)) racine.classList.add(classe);
  localStorage.setItem(CLE_PREFERENCES, JSON.stringify(preferences));
}

export function PreferencesLectureControle() {
  const [preferences, setPreferences] = useState<PreferencesLecture>({ theme: "clair", taille: "normal" });
  const [ouvert, setOuvert] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setPreferences(lirePreferences(localStorage.getItem(CLE_PREFERENCES)));
  }, []);

  function maj(suite: Partial<PreferencesLecture>) {
    const suivant = { ...preferences, ...suite };
    setPreferences(suivant);
    appliquer(suivant);
  }

  function basculer() {
    const rect = bouton.current?.getBoundingClientRect();
    if (rect) setPosition({ top: rect.bottom + 8, left: Math.max(8, rect.right - 208) });
    setOuvert((valeur) => !valeur);
  }

  return (
    <>
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        onClick={basculer}
        className="rounded-full border border-white/30 px-3 py-1.5 text-sm text-ciel hover:bg-white/10 hover:text-white"
      >
        Affichage
      </button>
      {ouvert && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed z-[3000] w-52 rounded-xl border border-ligne bg-papier p-3 text-sm text-encre shadow-sm"
              style={{ top: position.top, left: position.left }}
            >
              <p className="text-mute">Thème</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {(
                  [
                    ["clair", "Clair"],
                    ["sepia", "Sépia"],
                    ["sombre", "Sombre"],
                  ] as const
                ).map(([id, libelle]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={preferences.theme === id}
                    onClick={() => maj({ theme: id as ThemeLecture })}
                    className={`rounded-full px-2 py-1 ${preferences.theme === id ? "bg-mer text-white" : "border border-ligne"}`}
                  >
                    {libelle}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-mute">Texte</p>
              <div className="mt-1 flex gap-1">
                {(
                  [
                    ["normal", "A"],
                    ["grand", "A+"],
                    ["tres-grand", "A++"],
                  ] as const
                ).map(([id, libelle]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={preferences.taille === id}
                    onClick={() => maj({ taille: id as TailleLecture })}
                    className={`rounded-full px-2 py-1 ${preferences.taille === id ? "bg-mer text-white" : "border border-ligne"}`}
                  >
                    {libelle}
                  </button>
                ))}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
