import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { themeEnCache, themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteAffichee } from "@/components/carte-affichee";
import { Frise } from "@/components/frise";
import { NavigationTheme } from "@/components/navigation-theme";
import { nomVisible, type ElementPose } from "@/lib/affichage";
import { altVisuel, libelleEpoque, paragraphe } from "@/lib/fiches";
import { sansInterp, TexteInterp } from "@/lib/interp";
import { navigationThemes } from "@/lib/navigation-themes-fiche";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return [{ id: "00000000-0000-0000-0000-000000000000" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = await themeEnCache((await params).id);
  return { title: sansInterp(theme?.titre) || "Introuvable" };
}

export default function PageTheme({ params }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Theme params={params} />
    </Suspense>
  );
}

async function Theme({ params }: Props) {
  const [theme, themes] = await Promise.all([themeEnCache((await params).id), themesEnCache()]);
  if (!theme) notFound();
  const epoque = libelleEpoque(theme.epoqueLibelle, theme.debutAnnee, theme.finAnnee);
  const navigation = navigationThemes(
    themes.map((item) => ({ id: item.id, titre: item.titre, ordreTrame: item.ordreTrame })),
    theme.id,
  );
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <NavigationTheme navigation={navigation} />
      {theme.visuelUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={theme.visuelUrl} alt={sansInterp(altVisuel(theme.visuelAlt, theme.titre))} className="mt-6 aspect-video w-full rounded-2xl bg-papier object-contain" />
      ) : null}
      <h1 className="mt-4 font-serif text-4xl leading-tight">
        <TexteInterp texte={theme.titre} />
      </h1>
      {theme.accroche ? (
        <p className="mt-3 text-lg text-mute">
          <TexteInterp texte={theme.accroche} />
        </p>
      ) : null}
      <p className="mt-2 text-sm text-terre">{[epoque, theme.regionLibelle].filter(Boolean).join(" · ")}</p>
      {paragraphe(theme.description).map((bloc, index) => (
        <p key={index} className="mt-4 leading-relaxed">
          <TexteInterp texte={bloc} />
        </p>
      ))}
      <CarteAffichee
        annee={theme.debutAnnee}
        features={
          theme.regionGeometrie
            ? [{ geojson: theme.regionGeometrie, titre: nomVisible(theme.regionLibelle, theme.titre), href: null, cle: true, genre: "entite", localisation: "region" }]
            : []
        }
      />
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <FriseDuTheme theme={theme} />
      <h2 className="mt-10 font-serif text-2xl">Sujets</h2>
      {theme.sujets.length === 0 ? (
        <p className="mt-3 text-mute">Contenu en préparation.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {theme.sujets.map((sujet) => (
            <li key={sujet.id}>
              <Link href={`/sujets/${sujet.id}`} className="block rounded-xl border border-ligne bg-ciel px-4 py-3">
                <span className="text-sm text-terre">{sujet.rang != null ? `Sujet ${sujet.rang}` : "Sujet"}</span>
                <span className="mt-1 block font-serif text-xl">
                  <TexteInterp texte={sujet.titre} />
                </span>
                {sujet.accroche ? (
                  <span className="mt-1 block text-sm text-mute">
                    <TexteInterp texte={sujet.accroche} />
                  </span>
                ) : null}
                <span className="mt-1 block text-sm text-terre">
                  {libelleEpoque(sujet.epoqueLibelle, sujet.debutAnnee, sujet.finAnnee)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-8 flex flex-wrap gap-4 text-sm">
        <Link href={`/entites?theme=${theme.id}`} className="text-mer underline-offset-2 hover:underline">
          Toutes les entités de ce thème
        </Link>
        <Link href={`/evenements?theme=${theme.id}`} className="text-mer underline-offset-2 hover:underline">
          Tous les événements
        </Link>
      </p>
      <div className="mt-10">
        <NavigationTheme navigation={navigation} />
      </div>
    </article>
  );
}

function FriseDuTheme({ theme }: { theme: NonNullable<Awaited<ReturnType<typeof themeEnCache>>> }) {
  const bandes: ElementPose[] = theme.sujets.flatMap((sujet) => {
    if (sujet.debutAnnee == null || sujet.finAnnee == null) return [];
    return [
      {
        id: sujet.id,
        titre: nomVisible(sujet.titre, "Sujet"),
        href: `/sujets/${sujet.id}`,
        debut: sujet.debutAnnee,
        fin: sujet.finAnnee,
        hors: false,
        date: libelleEpoque(sujet.epoqueLibelle, sujet.debutAnnee, sujet.finAnnee) ?? "",
        description: sujet.accroche,
        cle: false,
      },
    ];
  });
  const debuts = [theme.debutAnnee, ...bandes.map((bande) => bande.debut)].filter((annee): annee is number => annee != null);
  const fins = [theme.finAnnee, ...bandes.map((bande) => bande.fin)].filter((annee): annee is number => annee != null);
  if (debuts.length === 0 || fins.length === 0) return <p className="mt-3 text-mute">Contenu en préparation.</p>;
  return <Frise debut={Math.min(...debuts)} fin={Math.max(...fins)} barres={bandes} titreBarres="Sujets" />;
}
