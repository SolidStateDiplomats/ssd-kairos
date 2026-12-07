import { cacheLife, cacheTag, unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AttenteContenu } from "@/components/attente-contenu";
import { EtatVide } from "@/components/etat-vide";
import { LigneSituation } from "@/components/ligne-situation";
import { MESSAGE_CHARGEMENT, MESSAGE_NON_PUBLIE, VERSION_LECTURE } from "@/lib/donnees";
import { ligneEpoqueRegion } from "@/lib/epoque";
import { lireQuestionsPubliees, type QuestionCarte } from "@/lib/kairos-data";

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

const REVALIDATE_S = 60;
const EXPIRE_S = 300;

async function AccueilCache() {
  "use cache";
  cacheLife({ stale: REVALIDATE_S, revalidate: REVALIDATE_S, expire: EXPIRE_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const resultat = await lireQuestionsPubliees();
  if (resultat.etat === "erreur") throw new Error("chargement");
  return <AccueilAffiche questions={resultat.etat === "ok" ? resultat.questions : []} />;
}

function Situation({ question }: { question: QuestionCarte }) {
  const ligne = ligneEpoqueRegion(question);
  if (!ligne) return null;
  return <LigneSituation texte={ligne} variante="carte" />;
}

function AccueilAffiche({ questions }: { questions: readonly QuestionCarte[] }) {
  if (questions.length === 0) {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
  }
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight text-encre">Questions</h1>
      <ul className="mt-8 grid gap-4">
        {questions.map((question) => (
          <li key={question.id}>
            <Link
              href={`/question/${question.id}`}
              className="block rounded-2xl border border-ligne bg-ciel px-4 pt-4 pb-5 shadow-sm transition hover:-translate-y-0.5 hover:border-mer"
            >
              {question.illustrationUrl ? (
                // L'adresse Storage n'est connue qu'à la lecture.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={question.illustrationUrl} alt={question.intitule} className="mb-3 aspect-video w-full rounded-xl bg-papier object-contain" />
              ) : null}
              <span className="block font-serif text-2xl leading-snug text-encre">{question.intitule}</span>
              <Situation question={question} />
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
