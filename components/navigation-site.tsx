"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const LIENS = [
  { href: "/", libelle: "Thèmes", actif: (chemin: string) => chemin === "/" || chemin.startsWith("/themes") || chemin.startsWith("/sujets") },
  { href: "/carte", libelle: "Carte du monde", actif: (chemin: string) => chemin.startsWith("/carte") },
  { href: "/explorer", libelle: "Explorer", actif: (chemin: string) => chemin.startsWith("/explorer") },
  { href: "/entites", libelle: "Entités", actif: (chemin: string) => chemin.startsWith("/entites") },
  { href: "/evenements", libelle: "Événements", actif: (chemin: string) => chemin.startsWith("/evenements") },
];

export function NavigationSite() {
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    setOuvert(false);
  }, [chemin]);

  useEffect(() => {
    if (!ouvert) return;
    function surTouche(event: KeyboardEvent) {
      if (event.key === "Escape") setOuvert(false);
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  return (
    <>
      <nav aria-label="Navigation" className="hidden flex-wrap justify-end gap-1.5 md:flex">
        {LIENS.map((lien) => {
          const actif = lien.actif(chemin);
          return (
            <Link
              key={lien.href}
              href={lien.href}
              aria-current={actif ? "page" : undefined}
              className={
                actif
                  ? "rounded-full bg-terre px-3 py-1.5 text-sm font-medium text-white"
                  : "rounded-full px-3 py-1.5 text-sm text-ciel hover:bg-white/10 hover:text-white"
              }
            >
              {lien.libelle}
            </Link>
          );
        })}
      </nav>
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={ouvert}
        aria-controls="menu-navigation-mobile"
        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 text-ciel hover:bg-white/10 hover:text-white md:hidden"
        onClick={() => setOuvert((valeur) => !valeur)}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path strokeLinecap="round" d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      </button>
      {ouvert && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[3000] md:hidden" onClick={() => setOuvert(false)}>
              <nav
                id="menu-navigation-mobile"
                aria-label="Navigation"
                className="absolute top-12 right-3 w-52 rounded-2xl border border-ligne bg-papier p-2 text-encre shadow-lg"
                onClick={(event) => event.stopPropagation()}
              >
                {LIENS.map((lien) => {
                  const actif = lien.actif(chemin);
                  return (
                    <Link
                      key={lien.href}
                      href={lien.href}
                      aria-current={actif ? "page" : undefined}
                      className={actif ? "block rounded-xl bg-terre px-3 py-2 text-sm font-medium text-white" : "block rounded-xl px-3 py-2 text-sm text-encre hover:bg-ciel"}
                    >
                      {lien.libelle}
                    </Link>
                  );
                })}
              </nav>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
