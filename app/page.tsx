import { Suspense } from "react";
import Link from "next/link";
import { themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { Frise } from "@/components/frise";
import { nomVisible } from "@/lib/affichage";
import { altVisuel, libelleEpoque, type ThemeFiche } from "@/lib/fiches";
import { sansInterp, TexteInterp } from "@/lib/interp";

export default function PageAccueil() {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Accueil />
    </Suspense>
  );
}

async function Accueil() {
  const themes = await themesEnCache();
  if (themes.length === 0) {
    return (
      <article className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-4xl">Thèmes</h1>
        <p className="mt-4 text-lg text-mute">Contenu en préparation.</p>
      </article>
    );
  }
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl leading-tight">Thèmes</h1>
      <p className="mt-3 text-mute">La trame des époques et des régions couvertes.</p>
      <FriseAccueil themes={themes} />
      <ul className="mt-8 grid gap-4">
        {themes.map((theme) => (
          <CarteTheme key={theme.id} theme={theme} />
        ))}
      </ul>
    </article>
  );
}

function FriseAccueil({ themes }: { themes: readonly ThemeFiche[] }) {
  const bandes = themes.flatMap((theme) =>
    theme.debutAnnee == null || theme.finAnnee == null
      ? []
      : [
          {
            id: theme.id,
            titre: nomVisible(theme.titre, "Thème"),
            href: `/themes/${theme.id}`,
            debut: theme.debutAnnee,
            fin: theme.finAnnee,
            hors: false,
            date: libelleEpoque(theme.epoqueLibelle, theme.debutAnnee, theme.finAnnee) ?? "",
            description: theme.accroche,
            cle: false,
          },
        ],
  );
  if (bandes.length === 0) return null;
  return (
    <Frise
      debut={Math.min(...bandes.map((bande) => bande.debut))}
      fin={Math.max(...bandes.map((bande) => bande.fin))}
      barres={bandes}
      titreBarres="Thèmes"
    />
  );
}

function CarteTheme({ theme }: { theme: ThemeFiche }) {
  const epoque = libelleEpoque(theme.epoqueLibelle, theme.debutAnnee, theme.finAnnee);
  return (
    <li>
      <Link href={`/themes/${theme.id}`} className="block rounded-2xl border border-ligne bg-ciel px-4 py-4">
        {theme.visuelUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={theme.visuelUrl} alt={sansInterp(altVisuel(theme.visuelAlt, theme.titre))} className="mb-3 aspect-video w-full rounded-xl bg-papier object-contain" />
        ) : null}
        <span className="block font-serif text-2xl leading-snug">
          <TexteInterp texte={theme.titre} />
        </span>
        {theme.accroche ? (
          <span className="mt-2 block text-mute">
            <TexteInterp texte={theme.accroche} />
          </span>
        ) : null}
        <span className="mt-2 block text-sm text-terre">
          {[epoque, theme.regionLibelle, theme.nbSujets != null ? `${theme.nbSujets} sujets` : null].filter(Boolean).join(" · ")}
        </span>
      </Link>
    </li>
  );
}
