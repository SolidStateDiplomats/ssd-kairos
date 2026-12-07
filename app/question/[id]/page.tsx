import { cacheLife, cacheTag, unstable_noStore as noStore } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FilsJour } from "@/components/comprendre";
import { AttenteContenu } from "@/components/attente-contenu";
import { BandeauQuestion } from "@/components/bandeau-question";
import { ElementsQuestion } from "@/components/elements-question";
import { EtatVide } from "@/components/etat-vide";
import { TexteLong } from "@/components/texte-long";
import { MESSAGE_CHARGEMENT, MESSAGE_NON_PUBLIE, VERSION_LECTURE } from "@/lib/donnees";
import { lireIdsQuestions, lireQuestion, type QuestionLue } from "@/lib/kairos-data";

const REVALIDATE_S = 60;
const EXPIRE_S = 300;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  try {
    const ids = await lireIdsQuestions();
    return ids.map((id) => ({ id }));
  } catch {
    return [];
  }
}

async function questionEnCache(id: string): Promise<Exclude<QuestionLue, { etat: "erreur" }>> {
  "use cache";
  cacheLife({ stale: REVALIDATE_S, revalidate: REVALIDATE_S, expire: EXPIRE_S });
  cacheTag(`lecture-${VERSION_LECTURE}`);
  const question = await lireQuestion(id);
  if (question.etat === "erreur") throw new Error("chargement");
  return question;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { id } = await params;
    const question = await questionEnCache(id);
    if (question.etat === "ok") return { title: question.intitule, description: question.accroche ?? undefined };
    return { title: MESSAGE_NON_PUBLIE };
  } catch {
    return { title: "Chargement impossible" };
  }
}

export default function PageQuestion({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Question params={params} />
    </Suspense>
  );
}

async function Question({ params }: Props) {
  const { id } = await params;
  let question: Exclude<QuestionLue, { etat: "erreur" }>;
  try {
    question = await questionEnCache(id);
  } catch {
    noStore();
    return <EtatVide titre="Chargement impossible" detail={MESSAGE_CHARGEMENT} />;
  }
  if (question.etat === "vide") {
    return <EtatVide titre={MESSAGE_NON_PUBLIE} detail={MESSAGE_NON_PUBLIE} />;
  }
  return (
    <article className="mx-auto w-full max-w-3xl self-center px-4 py-8 sm:px-6">
      <p>
        <Link href="/" className="text-sm text-mer underline-offset-2 hover:underline">
          Toutes les questions
        </Link>
      </p>
      <div className="mt-4 max-w-xs">
        <BandeauQuestion
          taille="petit"
          url={question.illustrationUrl}
          generee={question.illustrationGeneree}
          alt={question.intitule}
          saisonNom={question.saisonNom}
          debutAnnee={question.debutAnnee}
          finAnnee={question.finAnnee}
        />
      </div>
      <h1 className="mt-6 max-w-[70ch] font-serif text-4xl leading-tight">{question.intitule}</h1>
      {question.presentation ? (
        <div className="mt-6 max-w-[70ch]">
          <TexteLong texte={question.presentation} />
        </div>
      ) : null}
      <section className="mt-10 rounded-2xl bg-ciel px-4 py-6 sm:px-6" aria-labelledby="elements-titre">
        <h2 id="elements-titre" className="mb-4 font-serif text-2xl">
          Les sept jours
        </h2>
        <ElementsQuestion elements={question.elements} />
        {question.mentionSuite ? (
          <p className="mt-4 text-mute">{question.mentionSuite}</p>
        ) : question.elements.every((element) => element.etat !== "ouvert") ? (
          <p className="text-mute">Contenu bientôt disponible.</p>
        ) : null}
      </section>
      <FilsJour noeuds={question.noeuds} titre="Les fils de la semaine" id="fils-semaine" />
    </article>
  );
}
