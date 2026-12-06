import Link from "next/link";

export function EnTete() {
  return (
    <header className="sticky top-0 z-30 border-b-4 border-olivier bg-mer-profond">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="group">
          <span className="font-serif text-xl tracking-tight text-white">Kairos</span>
          <span className="mt-0.5 block text-xs text-ciel group-hover:text-white">
            Une question par semaine
          </span>
        </Link>
        <nav aria-label="Navigation">
          <Link
            href="/carte"
            className="rounded-full bg-terre px-4 py-2 text-sm font-medium text-white hover:bg-olivier"
          >
            Carte du monde
          </Link>
        </nav>
      </div>
    </header>
  );
}
