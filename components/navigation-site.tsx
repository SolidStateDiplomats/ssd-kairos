"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/", libelle: "Thèmes", actif: (chemin: string) => chemin === "/" || chemin.startsWith("/themes") || chemin.startsWith("/sujets") },
  { href: "/carte", libelle: "Carte du monde", actif: (chemin: string) => chemin.startsWith("/carte") },
  { href: "/explorer", libelle: "Explorer", actif: (chemin: string) => chemin.startsWith("/explorer") },
  { href: "/entites", libelle: "Entités", actif: (chemin: string) => chemin.startsWith("/entites") },
  { href: "/evenements", libelle: "Événements", actif: (chemin: string) => chemin.startsWith("/evenements") },
];

export function NavigationSite() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation" className="flex flex-wrap justify-end gap-1.5">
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
  );
}
