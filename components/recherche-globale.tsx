"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { filtrerRecherche, type EntreeRecherche, type IndexRecherche } from "@/lib/recherche";

let indexPromesse: Promise<IndexRecherche> | null = null;

function chargerIndex(): Promise<IndexRecherche> {
  if (!indexPromesse) {
    indexPromesse = fetch("/api/recherche").then(async (reponse) => {
      if (!reponse.ok) throw new Error("recherche");
      return (await reponse.json()) as IndexRecherche;
    });
  }
  return indexPromesse;
}

function champSaisie(cible: EventTarget | null): boolean {
  if (!(cible instanceof HTMLElement)) return false;
  const nom = cible.tagName;
  return nom === "INPUT" || nom === "TEXTAREA" || nom === "SELECT" || cible.isContentEditable;
}

export function RechercheGlobale() {
  const router = useRouter();
  const [ouverte, setOuverte] = useState(false);
  const [requete, setRequete] = useState("");
  const [index, setIndex] = useState<IndexRecherche | null>(null);
  const [erreur, setErreur] = useState(false);
  const [actif, setActif] = useState(0);
  const champ = useRef<HTMLInputElement>(null);

  const groupes = useMemo(() => (index ? filtrerRecherche(index, requete) : []), [index, requete]);
  const plats = useMemo(() => groupes.flatMap((groupe) => groupe.entrees), [groupes]);

  useEffect(() => {
    function surTouche(event: KeyboardEvent) {
      const meta = event.metaKey || event.ctrlKey;
      if ((meta && event.key.toLowerCase() === "k") || (event.key === "/" && !champSaisie(event.target) && !event.metaKey && !event.ctrlKey)) {
        event.preventDefault();
        setOuverte(true);
      }
      if (event.key === "Escape") setOuverte(false);
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, []);

  useEffect(() => {
    if (!ouverte) return;
    setErreur(false);
    void chargerIndex()
      .then(setIndex)
      .catch(() => {
        indexPromesse = null;
        setErreur(true);
      });
    const id = window.setTimeout(() => champ.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [ouverte]);

  useEffect(() => {
    setActif(0);
  }, [requete]);

  function fermer() {
    setOuverte(false);
    setRequete("");
  }

  function ouvrir(entree: EntreeRecherche) {
    fermer();
    router.push(entree.href);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Recherche"
        onClick={() => setOuverte(true)}
        className="inline-flex h-8 items-center justify-center rounded-full border border-white/30 px-2 text-ciel hover:bg-white/10 hover:text-white md:h-auto md:px-3 md:py-1.5 md:text-sm"
      >
        <svg className="md:hidden" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="6.5" />
          <path strokeLinecap="round" d="M16 16.5 20 20.5" />
        </svg>
        <span className="hidden md:inline">Recherche</span>
      </button>
      {ouverte && typeof document !== "undefined" ? createPortal(
        <div className="fixed inset-0 z-[3000] flex items-start justify-center bg-encre/40 px-4 pt-24" onClick={fermer}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Recherche"
            className="w-full max-w-xl rounded-2xl border border-ligne bg-papier p-4 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <label className="sr-only" htmlFor="recherche-globale">
              Recherche
            </label>
            <input
              ref={champ}
              id="recherche-globale"
              type="search"
              value={requete}
              placeholder="Thème, sujet, entité ou événement"
              className="w-full rounded-xl border border-ligne bg-ciel px-3 py-2 text-encre outline-none focus:border-mer"
              onChange={(event) => setRequete(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActif((valeur) => Math.min(plats.length - 1, valeur + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActif((valeur) => Math.max(0, valeur - 1));
                } else if (event.key === "Enter" && plats[actif]) {
                  event.preventDefault();
                  ouvrir(plats[actif]!);
                } else if (event.key === "Escape") {
                  fermer();
                }
              }}
            />
            <div className="mt-3 max-h-80 overflow-y-auto">
              {erreur ? <p className="text-sm text-mute">La recherche est indisponible.</p> : null}
              {!erreur && !index ? <p className="text-sm text-mute">Chargement…</p> : null}
              {index && requete.trim().length < 2 ? (
                <p className="text-sm text-mute">Saisissez au moins deux lettres. Flèches et Entrée pour choisir.</p>
              ) : null}
              {index && requete.trim().length >= 2 && groupes.length === 0 ? (
                <p className="text-sm text-mute">Aucun résultat.</p>
              ) : null}
              {groupes.map((groupe) => (
                <section key={groupe.titre} className="mt-3 first:mt-0">
                  <h2 className="text-xs font-medium uppercase tracking-wide text-terre">{groupe.titre}</h2>
                  <ul className="mt-1">
                    {groupe.entrees.map((entree) => {
                      const rang = plats.findIndex((item) => item.genre === entree.genre && item.id === entree.id);
                      return (
                        <li key={`${entree.genre}-${entree.id}`}>
                          <Link
                            href={entree.href}
                            onClick={fermer}
                            className={`block rounded-lg px-2 py-1.5 ${rang === actif ? "bg-ciel" : "hover:bg-ciel"}`}
                          >
                            <span className="font-serif text-encre">{entree.titre}</span>
                            {entree.detail ? <span className="mt-0.5 block text-xs text-mute">{entree.detail}</span> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
