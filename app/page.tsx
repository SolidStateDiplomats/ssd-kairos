import { cacheLife } from "next/cache";
import { EtatVide } from "@/components/etat-vide";
import { JoursSemaine } from "@/components/jours-semaine";
import { TexteLong } from "@/components/texte-long";
import { lireAccueil } from "@/lib/donnees";

export default function PageAccueil() {
  return <Accueil />;
}

async function Accueil() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const resultat = await lireAccueil();
  if (!resultat.ok || !resultat.donnees.intitule) {
    return <EtatVide />;
  }
  const { intitule, description, sommet, jours } = resultat.donnees;
  const intro = sommet.corps && sommet.corps !== description ? sommet.corps : null;
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <p className="text-sm tracking-wide text-brique uppercase">La question de la semaine</p>
      <h1 className="mt-2 max-w-[22ch] font-serif text-4xl leading-tight text-encre sm:text-5xl">{intitule}</h1>
      {description ? <p className="mt-4 max-w-[70ch] text-lg leading-relaxed text-mute">{description}</p> : null}
      {intro ? (
        <div className="mt-6">
          <TexteLong texte={intro} />
        </div>
      ) : null}
      <section className="mt-10" aria-labelledby="jours-titre">
        <h2 id="jours-titre" className="mb-4 font-serif text-2xl">
          Les sept jours
        </h2>
        <JoursSemaine jours={jours} />
      </section>
    </article>
  );
}
