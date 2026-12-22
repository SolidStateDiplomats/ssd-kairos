"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CLE_PREFERENCES,
  LIBELLE_PARAMETRES_AFFICHAGE,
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
        aria-haspopup="dialog"
        aria-label={LIBELLE_PARAMETRES_AFFICHAGE}
        title={LIBELLE_PARAMETRES_AFFICHAGE}
        onClick={basculer}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 text-ciel hover:bg-white/10 hover:text-white"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.3 3.2h3.4l.4 2.1a6.8 6.8 0 0 1 1.7 1l2-.8 1.7 2.9-1.6 1.4c.1.4.2.8.2 1.2s-.1.8-.2 1.2l1.6 1.4-1.7 2.9-2-.8a6.8 6.8 0 0 1-1.7 1l-.4 2.1h-3.4l-.4-2.1a6.8 6.8 0 0 1-1.7-1l-2 .8L4.5 14l1.6-1.4A6.7 6.7 0 0 1 5.9 12c0-.4.1-.8.2-1.2L4.5 9.4 6.2 6.5l2 .8a6.8 6.8 0 0 1 1.7-1l.4-2.1Z"
          />
          <circle cx="12" cy="12" r="2.4" />
        </svg>
      </button>
      {ouvert && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-label={LIBELLE_PARAMETRES_AFFICHAGE}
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
