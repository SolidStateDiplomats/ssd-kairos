"use client";

import { useEffect, useState } from "react";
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
  useEffect(() => {
    setPreferences(lirePreferences(localStorage.getItem(CLE_PREFERENCES)));
  }, []);

  function maj(suite: Partial<PreferencesLecture>) {
    const suivant = { ...preferences, ...suite };
    setPreferences(suivant);
    appliquer(suivant);
  }

  return (
    <details className="relative">
      <summary className="cursor-pointer list-none rounded-full border border-white/30 px-3 py-1.5 text-sm text-ciel hover:bg-white/10 hover:text-white">
        Affichage
      </summary>
      <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-ligne bg-papier p-3 text-sm text-encre shadow-sm">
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
      </div>
    </details>
  );
}
