/** Texte alternatif descriptif, à la place d'une légende sous l'image. */
export function altIllustration(intitule: string): string {
  return `Illustration de « ${intitule} »`;
}

/**
 * Cadre 16:9 sur toute la largeur du contenu.
 * `contain` sur un fond de la palette : une source qui n'est pas en 16:9
 * n'est pas recadrée (la pyramide, par exemple, reste entière).
 */
export function BandeauQuestion({ url, alt }: { url: string; alt: string }) {
  return (
    <figure className="w-full max-w-full">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-ciel">
        {/* L'adresse Storage n'est connue qu'à la lecture. Le fichier d'origine est affiché tel quel. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-contain"
        />
      </div>
    </figure>
  );
}
