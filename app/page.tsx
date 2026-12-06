import { cacheLife, unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";
import { EtatVide } from "@/components/etat-vide";
import { JoursSemaine } from "@/components/jours-semaine";
import { TexteLong } from "@/components/texte-long";
import { filtrerCorps } from "@/lib/corps";
import { FRAICHEUR_PAGES_S, MESSAGE_CHARGEMENT, MESSAGE_NON_PUBLIE, lireAccueil } from "@/lib/donnees";

export default function PageAccueil() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-mute">Chargement…</p>}>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  try {
    return await AccueilCache();
  } catch {
    noStore();
    return <EtatVide titre="Chargement impossible" detail={MESSAGE_CHARGEMENT} />;
  }
}

async function AccueilCache() {
  "use cache";
  cacheLife({ stale: FRAICHEUR_PAGES_S, revalidate: FRAICHEUR_PAGES_S, expire: FRAICHEUR_PAGES_S * 4 });
  const resultat = await lireAccueil();
  if (!resultat.ok) {
    if (resultat.raison === "indisponible") return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
    throw new Error("chargement");
  }
  if (!resultat.donnees.intitule) {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
  }
  const { intitule, description, sommet, jours } = resultat.donnees;
  const accroche = description && description.trim() !== intitule.trim() ? description : null;
  const intro = sommet.corps ? filtrerCorps(sommet.corps, intitule) : "";
  const recit = intro && intro !== accroche ? intro : "";
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-[70ch]">
      <p className="text-sm tracking-wide text-brique uppercase">La question de la semaine</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-encre sm:text-5xl">{intitule}</h1>
      {accroche ? <p className="mt-4 text-lg leading-relaxed text-mute">{accroche}</p> : null}
      {recit ? (
        <div className="mt-6">
          <TexteLong texte={recit} />
        </div>
      ) : null}
      </div>
      <section className="mx-auto mt-10 max-w-[70ch]" aria-labelledby="jours-titre">
        <h2 id="jours-titre" className="mb-4 font-serif text-2xl">
          Les sept jours
        </h2>
        <JoursSemaine jours={jours} />
      </section>
    </article>
  );
}
