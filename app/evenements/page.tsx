import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listeEnCache, themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { EtiquettesDimensions } from "@/components/etiquettes-dimensions";
import { DIMENSIONS } from "@/lib/dimensions";
import { dateAffichee } from "@/lib/annees";
import { TexteInterp } from "@/lib/interp";
import { TAILLE_PAGE, lienPage, lireFiltresListe, requeteEvenements } from "@/lib/fiches";

export const metadata: Metadata = { title: "Événements", description: "Événements publiés." };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PageEvenements({ searchParams }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Liste searchParams={searchParams} />
    </Suspense>
  );
}

async function Liste({ searchParams }: Props) {
  const filtres = lireFiltresListe(await searchParams);
  const [themes, page] = await Promise.all([themesEnCache(), listeEnCache(requeteEvenements(filtres))]);
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl">Événements</h1>
      <form method="get" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm">
          Thème
          <select name="theme" defaultValue={filtres.theme ?? ""} className={`${champ} mt-1`}>
            <option value="">Tous</option>
            {themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.titre}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Fiabilité
          <select name="fiabilite" defaultValue={filtres.fiabilite ?? ""} className={`${champ} mt-1`}>
            <option value="">Toutes</option>
            <option value="sure">sûre</option>
            <option value="incertaine">incertaine</option>
            <option value="contestee">contestée</option>
          </select>
        </label>
        <label className="block text-sm">
          Recherche
          <input name="q" type="search" defaultValue={filtres.q ?? ""} className={`${champ} mt-1`} />
        </label>
        <label className="block text-sm">
          De
          <input name="de" type="number" defaultValue={filtres.de ?? ""} className={`${champ} mt-1`} />
        </label>
        <label className="block text-sm">
          À
          <input name="a" type="number" defaultValue={filtres.a ?? ""} className={`${champ} mt-1`} />
        </label>
        <fieldset className="sm:col-span-2 text-sm">
          <legend>Tags</legend>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {DIMENSIONS.map((dimension) => (
              <label key={dimension.code} className="inline-flex items-center gap-1.5">
                <input type="checkbox" name="tags" value={dimension.code} defaultChecked={filtres.tags.includes(dimension.code)} />
                {dimension.libelle}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-end gap-3">
          <button type="submit" className="rounded-full bg-terre px-4 py-2 text-sm text-white">
            Filtrer
          </button>
          <Link href="/evenements" className="text-sm text-mer underline-offset-2 hover:underline">
            Effacer
          </Link>
        </div>
      </form>
      <p className="mt-4 text-sm text-mute">
        {page.total} résultat{page.total > 1 ? "s" : ""}
      </p>
      {page.lignes.length === 0 ? (
        <p className="mt-4 text-mute">Contenu en préparation.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {page.lignes.map((ligne) => {
            const id = String(ligne.evenement_id ?? "");
            const dimensions = Array.isArray(ligne.dimensions) ? ligne.dimensions.filter((v): v is string => typeof v === "string") : [];
            return (
              <li key={id} className="rounded-xl border border-ligne bg-ciel px-4 py-3">
                <Link href={`/evenements/${id}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                  <TexteInterp texte={String(ligne.titre ?? "")} />
                </Link>
                {typeof ligne.date_libelle === "string" ? (
                  <p className="text-sm text-terre">{dateAffichee(ligne.date_libelle, ligne.approximatif === true)}</p>
                ) : null}
                {typeof ligne.description_courte === "string" ? (
                  <p className="mt-1 text-sm leading-relaxed">
                    <TexteInterp texte={ligne.description_courte} />
                  </p>
                ) : null}
                <EtiquettesDimensions
                  dimensions={dimensions}
                  principale={typeof ligne.dimension_principale === "string" ? ligne.dimension_principale : null}
                />
              </li>
            );
          })}
        </ul>
      )}
      {Math.ceil(page.total / TAILLE_PAGE) > 1 ? (
        <p className="mt-6 flex gap-4 text-sm">
          {filtres.page > 1 ? <Link href={lienPage("/evenements", filtres, filtres.page - 1)}>Page précédente</Link> : null}
          {filtres.page * TAILLE_PAGE < page.total ? (
            <Link href={lienPage("/evenements", filtres, filtres.page + 1)}>Page suivante</Link>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}

const champ = "w-full rounded-lg border border-ligne bg-papier px-3 py-2 text-sm";
