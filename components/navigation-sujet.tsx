import Link from "next/link";
import { sansInterp } from "@/lib/interp";
import type { NavigationSujets, SujetNav } from "@/lib/navigation-sujets";

export function NavigationSujetHaut({
  themeId,
  themeTitre,
  navigation,
}: {
  themeId: string;
  themeTitre: string;
  navigation: NavigationSujets;
}) {
  const titre = sansInterp(themeTitre) || "Thème";
  const rang = navigation.courant?.rang;
  const position =
    rang != null && navigation.total > 0 ? `Sujet ${rang} sur ${navigation.total}` : navigation.total > 0 ? `Sujet sur ${navigation.total}` : "Sujet";
  return (
    <nav
      aria-label="Navigation du sujet"
      className="flex flex-col gap-3 rounded-2xl border border-ligne bg-ciel px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <Link href={`/themes/${themeId}`} className="font-medium text-mer underline-offset-2 hover:underline">
        ← {titre}
      </Link>
      <p className="text-sm text-terre">{position}</p>
      <div className="flex gap-4 text-sm">
        {navigation.precedent ? (
          <Link href={`/sujets/${navigation.precedent.id}`} className="text-mer underline-offset-2 hover:underline">
            Précédent
          </Link>
        ) : (
          <span className="text-mute">Précédent</span>
        )}
        {navigation.suivant ? (
          <Link href={`/sujets/${navigation.suivant.id}`} className="text-mer underline-offset-2 hover:underline">
            Suivant
          </Link>
        ) : (
          <span className="text-mute">Suivant</span>
        )}
      </div>
    </nav>
  );
}

export function NavigationSujetBas({
  themeId,
  themeTitre,
  navigation,
}: {
  themeId: string;
  themeTitre: string;
  navigation: NavigationSujets;
}) {
  const titre = sansInterp(themeTitre) || "Thème";
  return (
    <nav aria-label="Suite du thème" className="mt-12 grid grid-cols-1 gap-3 md:grid-cols-3">
      {navigation.precedent ? <CarteVoisin sens="Sujet précédent" sujet={navigation.precedent} /> : <div className="hidden md:block" />}
      <Link
        href={`/themes/${themeId}`}
        className="flex min-h-24 flex-col items-center justify-center rounded-2xl border border-mer bg-papier px-4 py-4 text-center"
      >
        <span className="text-sm text-mute">Retour au thème</span>
        <span className="mt-1 font-serif text-lg text-mer">{titre}</span>
      </Link>
      {navigation.suivant ? <CarteVoisin sens="Sujet suivant" sujet={navigation.suivant} /> : <div className="hidden md:block" />}
    </nav>
  );
}

function CarteVoisin({ sens, sujet }: { sens: string; sujet: SujetNav }) {
  return (
    <Link href={`/sujets/${sujet.id}`} className="flex min-h-24 flex-col justify-center rounded-2xl border border-ligne bg-ciel px-4 py-4">
      <span className="text-sm text-terre">
        {sens}
        {sujet.rang != null ? ` · ${sujet.rang}` : ""}
      </span>
      <span className="mt-1 font-serif text-lg leading-snug">{sansInterp(sujet.titre)}</span>
    </Link>
  );
}
