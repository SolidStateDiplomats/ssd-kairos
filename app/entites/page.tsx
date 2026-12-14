import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { listeEnCache, themesEnCache } from "@/app/fiches-cache";
import { AttenteContenu } from "@/components/attente-contenu";
import { EtiquettesDimensions } from "@/components/etiquettes-dimensions";
import { DIMENSIONS } from "@/lib/dimensions";
import { dateAffichee } from "@/lib/annees";
import { TexteInterp } from "@/lib/interp";
import { TAILLE_PAGE, lienPage, lireFiltresListe, libelleEpoque, requeteEntites } from "@/lib/fiches";

export const metadata: Metadata = { title: "Entités", description: "Personnes, lieux, peuples et organisations." };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function PageEntites({ searchParams }: Props) {
  return (
    <Suspense fallback={<AttenteContenu />}>
      <Liste searchParams={searchParams} />
    </Suspense>
  );
}

async function Liste({ searchParams }: Props) {
  const filtres = lireFiltresListe(await searchParams);
  const [themes, page] = await Promise.all([
    themesEnCache(),
    listeEnCache(requeteEntites(filtres)),
  ]);
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-serif text-4xl">Entités</h1>
      <form method="get" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Champ label="Thème">
          <select name="theme" defaultValue={filtres.theme ?? ""} className={champ}>
            <option value="">Tous</option>
            {themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.titre}
              </option>
            ))}
          </select>
        </Champ>
        <Champ label="Type">
          <select name="type" defaultValue={filtres.types.join(",")} className={champ}>
            <option value="">Tous</option>
            {["personne", "lieu", "peuple", "organisation"].map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Champ>
        <Champ label="Fiabilité">
          <select name="fiabilite" defaultValue={filtres.fiabilite ?? ""} className={champ}>
            <option value="">Toutes</option>
            <option value="sure">sûre</option>
            <option value="incertaine">incertaine</option>
            <option value="contestee">contestée</option>
          </select>
        </Champ>
        <Champ label="De">
          <input name="de" type="number" defaultValue={filtres.de ?? ""} className={champ} />
        </Champ>
        <Champ label="À">
          <input name="a" type="number" defaultValue={filtres.a ?? ""} className={champ} />
        </Champ>
        <Champ label="Recherche">
          <input name="q" type="search" defaultValue={filtres.q ?? ""} className={champ} />
        </Champ>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm">Tags</legend>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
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
          <Link href="/entites" className="text-sm text-mer underline-offset-2 hover:underline">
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
            const id = String(ligne.entite_id ?? "");
            const dimensions = Array.isArray(ligne.dimensions) ? ligne.dimensions.filter((v): v is string => typeof v === "string") : [];
            return (
              <li key={id} className="rounded-xl border border-ligne bg-ciel px-4 py-3">
                <Link href={`/entites/${id}`} className="font-serif text-lg text-mer underline-offset-2 hover:underline">
                  <TexteInterp texte={String(ligne.titre ?? "")} />
                </Link>
                <span className="text-sm text-mute"> · {ligne.type === "institution" ? "organisation" : String(ligne.type ?? "")}</span>
                {typeof ligne.description_courte === "string" ? (
                  <p className="mt-1 text-sm leading-relaxed">
                    <TexteInterp texte={ligne.description_courte} />
                  </p>
                ) : null}
                <span className="text-sm text-mute">
                  {" "}
                  · {dateAffichee(
                    typeof ligne.date_libelle === "string" ? ligne.date_libelle : libelleEpoque(null, nombre(ligne.debut_annee), nombre(ligne.fin_annee)),
                    ligne.approximatif === true,
                  )}
                </span>
                <EtiquettesDimensions
                  dimensions={dimensions}
                  principale={typeof ligne.dimension_principale === "string" ? ligne.dimension_principale : null}
                />
              </li>
            );
          })}
        </ul>
      )}
      <Pagination base="/entites" filtres={filtres} total={page.total} />
    </article>
  );
}

function Pagination({
  base,
  filtres,
  total,
}: {
  base: string;
  filtres: ReturnType<typeof lireFiltresListe>;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / TAILLE_PAGE));
  if (pages <= 1) return null;
  return (
    <p className="mt-6 flex gap-4 text-sm">
      {filtres.page > 1 ? <Link href={lienPage(base, filtres, filtres.page - 1)}>Page précédente</Link> : null}
      {filtres.page < pages ? <Link href={lienPage(base, filtres, filtres.page + 1)}>Page suivante</Link> : null}
    </p>
  );
}

function Champ({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

const champ = "w-full rounded-lg border border-ligne bg-papier px-3 py-2 text-sm";

function nombre(valeur: unknown): number | null {
  return typeof valeur === "number" && Number.isFinite(valeur) ? Math.trunc(valeur) : null;
}
