import Link from "next/link";

export function EtatVide({
  titre = "Contenu bientôt disponible",
  detail,
}: {
  titre?: string;
  detail?: string;
}) {
  return (
    <section className="mx-auto max-w-[70ch] px-4 py-16">
      <h1 className="font-serif text-3xl text-encre">{titre}</h1>
      <p className="mt-4 text-lg leading-relaxed text-mute">
        {detail ?? "Les épisodes de la semaine ne sont pas encore publiés. La carte du monde, elle, est ouverte."}
      </p>
      <p className="mt-6">
        <Link href="/carte" className="text-brique underline-offset-2 hover:underline">
          Explorer la carte
        </Link>
      </p>
    </section>
  );
}
