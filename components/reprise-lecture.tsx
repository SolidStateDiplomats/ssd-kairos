"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lireDernierSujet, type DernierSujet } from "@/lib/suivi-lecture";
import { sansInterp } from "@/lib/interp";

export function RepriseLecture() {
  const [dernier, setDernier] = useState<DernierSujet | null>(null);
  useEffect(() => {
    setDernier(lireDernierSujet(localStorage));
  }, []);
  if (!dernier) return null;
  return (
    <p className="mt-4 text-sm">
      <Link href={`/sujets/${dernier.id}`} className="text-mer underline-offset-2 hover:underline">
        Reprendre la lecture
      </Link>
      <span className="text-mute"> · {sansInterp(dernier.titre)}</span>
    </p>
  );
}
