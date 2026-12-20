import Link from "next/link";
import type { NavigationThemes } from "@/lib/navigation-themes-fiche";

export function NavigationTheme({ navigation }: { navigation: NavigationThemes }) {
  if (navigation.total === 0 || navigation.index < 0) return null;
  return (
    <nav
      aria-label="Navigation des thèmes"
      className="flex flex-col gap-3 rounded-2xl border border-ligne bg-ciel px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      {navigation.precedent ? (
        <Link href={`/themes/${navigation.precedent.id}`} className="text-sm text-mer underline-offset-2 hover:underline">
          Thème précédent
        </Link>
      ) : (
        <span className="text-sm text-mute">Thème précédent</span>
      )}
      <div className="text-center">
        <p className="text-sm text-terre">
          Thème {navigation.index + 1} sur {navigation.total}
        </p>
        <Link href="/" className="text-sm text-mer underline-offset-2 hover:underline">
          Retour à la liste des thèmes
        </Link>
      </div>
      {navigation.suivant ? (
        <Link href={`/themes/${navigation.suivant.id}`} className="text-sm text-mer underline-offset-2 hover:underline">
          Thème suivant
        </Link>
      ) : (
        <span className="text-sm text-mute">Thème suivant</span>
      )}
    </nav>
  );
}
