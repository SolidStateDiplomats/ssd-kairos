import Link from "next/link";
import { NavigationSite } from "@/components/navigation-site";
import { PreferencesLectureControle } from "@/components/preferences-lecture";
import { RechercheGlobale } from "@/components/recherche-globale";

export function EnTete() {
  return (
    <header className="sticky top-0 z-[2000] border-b-4 border-olivier bg-mer-profond">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="group shrink-0">
          <span className="font-serif text-xl tracking-tight text-white">Kairos</span>
          <span className="mt-0.5 block text-xs text-ciel group-hover:text-white">
            L'histoire, par thèmes
          </span>
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <RechercheGlobale />
          <PreferencesLectureControle />
          <NavigationSite />
        </div>
      </div>
    </header>
  );
}
