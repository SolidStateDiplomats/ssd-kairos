import Link from "next/link";
import { sansInterp } from "@/lib/interp";
import type { ThemeLie } from "@/lib/themes-lies";

export function ThemesLies({ themes }: { themes: readonly ThemeLie[] }) {
  if (themes.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Thèmes liés</h2>
      <ul className="mt-3 space-y-2">
        {themes.map((theme) => (
          <li key={theme.id}>
            <Link href={`/themes/${theme.id}`} className="text-mer underline-offset-2 hover:underline">
              {sansInterp(theme.titre)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
