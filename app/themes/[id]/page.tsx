import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { carteSujetsEnCache, entitesThemesEnCache, fenetreThemeEnCache, sujetsThemeEnCache, themeEnCache, themesEnCache } from "@/app/fiches-cache";
import { RecitTheme, type EtapeRecit } from "@/components/recit-theme";
import { anneePivotRecit, phrasesRecit } from "@/lib/recit-theme";
import { macrosDepuis } from "@/lib/scene-recit";
import { lireDatesCarte } from "@/lib/donnees";
import { AttenteContenu } from "@/components/attente-contenu";
import { CarteAffichee } from "@/components/carte-affichee";
import { Frise } from "@/components/frise";
import { NavigationTheme } from "@/components/navigation-theme";
import { nomVisible, type ElementPose, type MarqueurCarte } from "@/lib/affichage";
import { dateAffichee } from "@/lib/annees";
import { pointsSynthese } from "@/lib/carte-synthese";
import { altVisuel, libelleEpoque, paragraphe, type Ligne } from "@/lib/fiches";
import { ThemesLies } from "@/components/themes-lies";
import { sourcesThemesLies, themesLies } from "@/lib/themes-lies";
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
    themes.map((item) => ({ id: item.id, titre: item.titre, debutAnnee: item.debutAnnee, ordreTrame: item.ordreTrame })),
    theme.id,
  );
  const [lignesCarte, lignesEntites, datesCarte, textesSujets, fenetre] = await Promise.all([
    carteSujetsEnCache(theme.sujets.map((sujet) => sujet.id)),
    entitesThemesEnCache(themes.map((item) => item.id)),
    lireDatesCarte(),
    sujetsThemeEnCache(theme.id),
    fenetreThemeEnCache(theme.id),
  ]);
  if (!datesCarte.ok) throw new Error("Dates de carte indisponibles.");
  const points = marqueursTheme(lignesCarte);
  const lies = themesLies(theme.id, sourcesThemesLies(themes, lignesEntites));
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
      <RecitTheme
        titreTheme={theme.titre}
        etapes={etapesRecit(theme, lignesCarte, textesSujets)}
        dates={datesCarte.donnees.map((date) => date.annee)}
        debutTheme={theme.debutAnnee}
        finTheme={theme.finAnnee}
        anneesEvenements={lignesCarte.flatMap((ligne) =>
          ligne.element_type === "evenement" && typeof ligne.annee === "number" ? [ligne.annee] : [],
        )}
        acteurs={fenetre.acteurs}
        evenements={fenetre.evenements}
        liens={fenetre.liens}
        themeId={theme.id}
        liensCause={fenetre.liensCause}
        titresThemes={Object.fromEntries(themes.map((item) => [item.id, item.titre]))}
      />
      <p className="mt-2 text-sm text-terre">{[epoque, theme.regionLibelle].filter(Boolean).join(" · ")}</p>
      {paragraphe(theme.description).map((bloc, index) => (
        <p key={index} className="mt-4 leading-relaxed">
          <TexteInterp texte={bloc} />
        </p>
      ))}
      {points.length === 0 ? (
        <CarteAffichee
          annee={theme.debutAnnee}
          features={
            theme.regionGeometrie
              ? [{ geojson: theme.regionGeometrie, titre: nomVisible(theme.regionLibelle, theme.titre), href: null, cle: true, genre: "entite", localisation: "region" }]
              : []
          }
        />
      ) : null}
      <h2 className="mt-10 font-serif text-2xl">Frise</h2>
      <FriseDuTheme theme={theme} />
      {points.length > 0 ? (
        <>
          <h2 className="mt-10 font-serif text-2xl">Carte du thème</h2>
          <div className="mt-4">
            <CarteAffichee
              annee={theme.debutAnnee}
              features={points}
              sujet={{ debut: theme.debutAnnee, fin: theme.finAnnee, dates: datesCarte.donnees.map((date) => date.annee) }}
            />
          </div>
        </>
      ) : null}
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
      <ThemesLies themes={lies} />
      <div className="mt-10">
        <NavigationTheme navigation={navigation} />
      </div>
    </article>
  );
}

function etapesRecit(
  theme: NonNullable<Awaited<ReturnType<typeof themeEnCache>>>,
  lignes: readonly Ligne[],
  textes: readonly Ligne[],
): EtapeRecit[] {
  const parSujet = new Map(textes.map((ligne) => [String(ligne.sujet_id ?? ""), ligne]));
  return [...theme.sujets]
    .sort((a, b) => (a.rang ?? 999) - (b.rang ?? 999))
    .map((sujet) => {
      const ligne = parSujet.get(sujet.id);
      const points = lignes.flatMap((item) => {
        if (String(item.sujet_id ?? "") !== sujet.id) return [];
        if (typeof item.latitude !== "number" || typeof item.longitude !== "number") return [];
        const id = typeof item.id === "string" ? item.id : null;
        const titre = nomVisible(item.titre);
        if (!id || !titre) return [];
        return [
          {
            id,
            titre,
            genre: item.element_type === "evenement" ? ("evenement" as const) : ("entite" as const),
            latitude: item.latitude,
            longitude: item.longitude,
            date: typeof item.date_libelle === "string" ? item.date_libelle : null,
          },
        ];
      });
      const annees = lignes.flatMap((item) =>
        String(item.sujet_id ?? "") === sujet.id && typeof item.annee === "number" ? [item.annee] : [],
      );
      const pivot =
        typeof ligne?.periode_debut === "number"
          ? ligne.periode_debut
          : typeof ligne?.debut_annee === "number"
            ? ligne.debut_annee
            : sujet.debutAnnee;
      const texte = typeof ligne?.texte === "string" ? ligne.texte : null;
      return {
        id: sujet.id,
        titre: sujet.titre,
        accroche: sujet.accroche,
        phrases: phrasesRecit(texte),
        texte,
        visuelUrl: typeof ligne?.visuel_url === "string" ? ligne.visuel_url : sujet.visuelUrl,
        visuelAlt: typeof ligne?.visuel_alt === "string" ? ligne.visuel_alt : sujet.visuelAlt,
        causes: macrosDepuis(ligne?.causes_macro),
        consequences: macrosDepuis(ligne?.consequences_macro),
        annee: anneePivotRecit({ pivot, anneesEvenements: annees, debutTheme: theme.debutAnnee }),
        debut: sujet.debutAnnee,
        fin: sujet.finAnnee,
        points,
      };
    });
}

function marqueursTheme(lignes: readonly Ligne[]): MarqueurCarte[] {
  const points = pointsSynthese(
    lignes.flatMap((ligne) => {
      const id = typeof ligne.id === "string" ? ligne.id : null;
      const titre = nomVisible(ligne.titre);
      if (!id || !titre) return [];
      const genre = ligne.element_type === "evenement" ? "evenement" : "entite";
      return [
        {
          id,
          titre,
          genre,
          latitude: typeof ligne.latitude === "number" ? ligne.latitude : null,
          longitude: typeof ligne.longitude === "number" ? ligne.longitude : null,
          geojson: ligne.geojson ?? null,
          cle: ligne.element_cle === true,
          sousType: typeof ligne.entite_type === "string" ? ligne.entite_type : null,
          date: dateAffichee(typeof ligne.date_libelle === "string" ? ligne.date_libelle : null, ligne.approximatif === true),
        },
      ];
    }),
  );
  return points.map((point) => ({
    geojson: point.geojson,
    titre: point.titre,
    href: point.genre === "evenement" ? `/evenements/${point.id}` : `/entites/${point.id}`,
    cle: point.cle,
    genre: point.genre,
    latitude: point.latitude,
    longitude: point.longitude,
    sousType: point.sousType,
    date: point.date,
  }));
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
