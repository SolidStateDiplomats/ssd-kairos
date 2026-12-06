import { formaterAnneeEre } from "@/lib/annees";

type Props = {
  url: string | null;
  generee: boolean;
  alt: string;
  saisonNom: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  taille: "grand" | "petit";
};

function periode(debut: number | null, fin: number | null): string | null {
  if (debut == null && fin == null) return null;
  if (debut != null && fin != null && debut !== fin) return `${formaterAnneeEre(debut)} – ${formaterAnneeEre(fin)}`;
  return formaterAnneeEre(debut ?? fin ?? 0);
}

export function BandeauQuestion({ url, generee, alt, saisonNom, debutAnnee, finAnnee, taille }: Props) {
  const hauteur = taille === "grand" ? "h-52 sm:h-72" : "h-28";
  const mention = generee ? <p className="mt-2 text-sm text-mute">Illustration générée</p> : null;
  if (!url) {
    const legende = [saisonNom, periode(debutAnnee, finAnnee)].filter(Boolean).join(" · ");
    return (
      <div className="max-w-full">
        <div className={`flex items-end overflow-hidden rounded-2xl border-2 border-mer bg-gradient-to-br from-mer/25 via-ciel to-olivier-clair px-5 py-4 ${hauteur}`}>
          {legende ? <p className="font-serif text-lg text-encre/80">{legende}</p> : null}
        </div>
        {mention}
      </div>
    );
  }
  return (
    <figure className="max-w-full">
      <div className={`relative overflow-hidden rounded-2xl border-2 border-mer ${hauteur}`}>
        {/* L'adresse Storage n'est connue qu'à la lecture. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      </div>
      {mention}
    </figure>
  );
}
