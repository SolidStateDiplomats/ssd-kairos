"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/carte", libelle: "Carte du monde" },
  { href: "/entites", libelle: "Entités" },
  { href: "/evenements", libelle: "Événements" },
  { href: "/connexions", libelle: "Connexions" },
];

export function NavigationSite() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation" className="flex flex-wrap justify-end gap-1.5">
      {LIENS.map((lien) => {
        const actif = chemin === lien.href;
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
  );
}
