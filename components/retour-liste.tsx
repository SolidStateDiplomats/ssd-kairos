"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function RetourListe({ href, libelle, cle }: { href: string; libelle: string; cle: string }) {
  const [cible, setCible] = useState(href);
  useEffect(() => {
    const garde = sessionStorage.getItem(cle);
    if (garde?.startsWith(href)) setCible(garde);
  }, [cle, href]);
  return (
    <Link href={cible} className="text-mer underline-offset-2 hover:underline">
      {libelle}
    </Link>
  );
}

export function MemoriserListe({ cle }: { cle: string }) {
  useEffect(() => {
    sessionStorage.setItem(cle, `${window.location.pathname}${window.location.search}`);
  }, [cle]);
  return null;
}
