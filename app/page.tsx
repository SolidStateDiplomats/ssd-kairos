import { cacheLife, cacheTag, unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AttenteContenu } from "@/components/attente-contenu";
import { BandeauQuestion } from "@/components/bandeau-question";
import { ElementsQuestion } from "@/components/elements-question";
import { EtatVide } from "@/components/etat-vide";
import { FRAICHEUR_PAGES_S, MESSAGE_CHARGEMENT, MESSAGE_NON_PUBLIE, VERSION_LECTURE } from "@/lib/donnees";
import { lireAccueilQuestions, lireQuestion, type AccueilLu, type ElementCarte, type QuestionCarte } from "@/lib/kairos-data";

export default function PageAccueil() {
  return (
    <Suspense fallback={<AttenteContenu />}>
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
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const resultat = await lireAccueilQuestions();
  if (resultat.etat === "erreur") throw new Error("chargement");
  if (resultat.etat === "vide") return <AccueilAffiche resultat={resultat} elements={[]} />;
  const question = await lireQuestion(resultat.courante.id);
  if (question.etat === "erreur") throw new Error("chargement");
  return <AccueilAffiche resultat={resultat} elements={question.etat === "ok" ? question.elements : []} />;
}

function AccueilAffiche({
  resultat,
  elements,
}: {
  resultat: Exclude<AccueilLu, { etat: "erreur" }>;
  elements: readonly ElementCarte[];
}) {
  if (resultat.etat === "vide") {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
  }
  const { courante, precedentes } = resultat;
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      <p className="text-sm tracking-wide text-mer uppercase">La question de la semaine</p>
      {contexte(courante) ? <p className="mt-2 text-sm text-mute">{contexte(courante)}</p> : null}
      <div className="mt-4">
        <BandeauQuestion
          taille="grand"
          url={courante.illustrationUrl}
          generee={courante.illustrationGeneree}
          alt={courante.intitule}
          saisonNom={courante.saisonNom}
          debutAnnee={courante.debutAnnee}
          finAnnee={courante.finAnnee}
        />
      </div>
      <h1 className="mt-6 max-w-[70ch] font-serif text-4xl leading-tight break-words text-encre sm:text-5xl">{courante.intitule}</h1>
      {courante.accroche ? <p className="mt-4 max-w-[70ch] text-lg leading-relaxed text-mute">{courante.accroche}</p> : null}
      <p className="mt-6">
        <Link
          href={`/question/${courante.id}`}
          className="inline-flex rounded-full bg-mer px-5 py-2.5 text-sm font-medium text-white hover:bg-mer-profond"
        >
          Lire la question
        </Link>
      </p>
      <section className="mt-14 rounded-2xl bg-ciel px-4 py-6 sm:px-6" aria-labelledby="jours-titre">
        <h2 id="jours-titre" className="font-serif text-2xl">
          Les sept jours
        </h2>
        <div className="mt-4">
          <ElementsQuestion elements={elements} />
        </div>
        <p className="mt-6">
          <Link
            href="/carte"
            className="inline-flex rounded-full bg-olivier px-5 py-2.5 text-sm font-medium text-white hover:bg-mer-profond"
          >
            Voir la carte
          </Link>
        </p>
      </section>
      {precedentes.length > 0 ? (
        <section className="mt-14" aria-labelledby="precedentes-titre">
          <h2 id="precedentes-titre" className="font-serif text-2xl">
            Questions précédentes
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {precedentes.map((question) => (
              <li key={question.id} className="min-w-0">
                <Link
                  href={`/question/${question.id}`}
                  className="block h-full min-w-0 rounded-2xl border border-ligne bg-ciel p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-mer"
                >
                  <BandeauQuestion
                    taille="petit"
                    url={question.illustrationUrl}
                    generee={question.illustrationGeneree}
                    alt=""
                    saisonNom={question.saisonNom}
                    debutAnnee={question.debutAnnee}
                    finAnnee={question.finAnnee}
                  />
                  {contexte(question) ? <p className="mt-3 text-sm text-mute">{contexte(question)}</p> : null}
                  <h3 className="mt-1 font-serif text-xl leading-snug">{question.intitule}</h3>
                  {question.accroche ? <p className="mt-2 text-sm leading-relaxed text-mute">{question.accroche}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

function contexte(question: QuestionCarte): string | null {
  const morceaux = [question.saisonNom, question.semaine != null ? `Semaine ${question.semaine}` : null].filter(Boolean);
  return morceaux.length > 0 ? morceaux.join(" · ") : null;
}
