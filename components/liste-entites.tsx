"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import {
  dateCatalogue,
  facettesEpoques,
  facettesTypes,
  filtrerEntites,
  libelleTypeEntite,
  pageDe,
  requeteCatalogue,
  TAILLE_CATALOGUE,
  type EntiteCatalogue,
  type TriEntites,
} from "@/lib/catalogue-fiches";
import { sansInterp } from "@/lib/interp";
import { FiltresRepliables } from "@/components/filtres-repliables";
import { MemoriserListe } from "@/components/retour-liste";

const CHAMP =
  "w-full rounded-xl border border-ligne bg-papier px-3 py-2 text-sm text-encre outline-none focus:border-mer";

export function ListeEntites({
  entites,
  themes,
}: {
  entites: readonly EntiteCatalogue[];
  themes: readonly { id: string; titre: string }[];
}) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const type = params.get("type");
  const epoque = params.get("epoque");
  const theme = params.get("theme");
  const tri = (params.get("tri") as TriEntites | null) ?? "alpha";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
  const filtre = { q, type, epoque, theme, tri, page };
  const visibles = useMemo(() => filtrerEntites(entites, filtre), [entites, q, type, epoque, theme, tri]);
  const pages = Math.max(1, Math.ceil(visibles.length / TAILLE_CATALOGUE));
  const pageSure = Math.min(page, pages);
  const tranche = pageDe(visibles, pageSure);
  const actif = Boolean(q || type || epoque || theme || tri !== "alpha");

  function maj(suite: Record<string, string | null>) {
    const suivant = {
      q: suite.q === undefined ? q : suite.q,
      type: suite.type === undefined ? type : suite.type,
      epoque: suite.epoque === undefined ? epoque : suite.epoque,
      theme: suite.theme === undefined ? theme : suite.theme,
      tri: suite.tri === undefined ? (tri === "alpha" ? null : tri) : suite.tri,
      page: suite.page === undefined ? null : suite.page,
    };
    router.replace(`${chemin}${requeteCatalogue(suivant)}`, { scroll: false });
  }

  return (
    <>
      <MemoriserListe cle="kairos-entites" />
      <FiltresRepliables actifs={[q, type, epoque, theme, tri !== "alpha" ? tri : null].filter(Boolean).length}>
      <div className="rounded-2xl border border-ligne bg-ciel px-3 py-3 sm:px-4">
        <label className="block text-sm text-mute" htmlFor="recherche-entites">
          Recherche
        </label>
        <input
          id="recherche-entites"
          type="search"
          value={q}
          onChange={(event) => maj({ q: event.target.value, page: null })}
          placeholder="Nom, nom ancien ou description"
          className={`${CHAMP} mt-1`}
        />
        <Pastilles titre="Type" valeur={type} options={facettesTypes(entites)} onChange={(valeur) => maj({ type: valeur, page: null })} />
        <Pastilles titre="Époque" valeur={epoque} options={facettesEpoques(entites)} onChange={(valeur) => maj({ epoque: valeur, page: null })} />
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <label className="flex items-center gap-3 text-sm text-mute">
              Thème
              <select value={theme ?? ""} onChange={(event) => maj({ theme: event.target.value || null, page: null })} className={`${CHAMP} sm:w-64`}>
                <option value="">Tous</option>
                {themes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {sansInterp(item.titre)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-3 text-sm text-mute">
              Tri
              <select value={tri} onChange={(event) => maj({ tri: event.target.value === "alpha" ? null : event.target.value, page: null })} className={`${CHAMP} sm:w-56`}>
                <option value="alpha">Alphabétique</option>
                <option value="chrono">Chronologique</option>
                <option value="sujets">Nombre de sujets</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <p aria-live="polite">
              {visibles.length} entité{visibles.length > 1 ? "s" : ""} sur {entites.length}
            </p>
            {actif ? (
              <button type="button" onClick={() => router.replace(chemin)} className="text-mer underline-offset-2 hover:underline">
                Réinitialiser
              </button>
            ) : null}
          </div>
        </div>
      </div>
      </FiltresRepliables>
      {tranche.length === 0 ? (
        <p className="mt-8 text-lg text-mute">Aucune entité ne correspond.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tranche.map((entite) => (
            <CarteEntite key={entite.id} entite={entite} />
          ))}
        </ul>
      )}
      <Pagination page={pageSure} pages={pages} onPage={(valeur) => maj({ page: valeur > 1 ? String(valeur) : null })} />
    </>
  );
}

function CarteEntite({ entite }: { entite: EntiteCatalogue }) {
  const date = dateCatalogue(entite.dateLibelle, entite.debutAnnee, entite.finAnnee, entite.approximatif);
  const bas =
    entite.nbSujets > 0
      ? `${entite.nbSujets} sujet${entite.nbSujets > 1 ? "s" : ""}`
      : entite.themeTitre
        ? sansInterp(entite.themeTitre)
        : null;
  return (
    <li className="h-full">
      <Link href={`/entites/${entite.id}`} className="flex h-full flex-col rounded-2xl border border-ligne bg-ciel px-4 py-3 transition hover:border-mer">
        <span className="text-sm text-mute">
          {[libelleTypeEntite(entite.type), date].filter(Boolean).join(" · ")}
        </span>
        <span className="mt-2 font-serif text-xl leading-snug text-encre">{sansInterp(entite.titre)}</span>
        {bas ? <span className="mt-auto pt-3 text-sm text-terre">{bas}</span> : null}
      </Link>
    </li>
  );
}

export function Pastilles({
  titre,
  valeur,
  options,
  onChange,
}: {
  titre: string;
  valeur: string | null;
  options: readonly { id: string; libelle: string; compte: number }[];
  onChange: (valeur: string | null) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-sm text-mute">{titre}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={valeur == null}
          onClick={() => onChange(null)}
          className={`rounded-full px-3 py-1 text-sm ${valeur == null ? "bg-mer text-white" : "border border-ligne bg-papier text-encre"}`}
        >
          Toutes
        </button>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={valeur === option.id}
            onClick={() => onChange(option.id)}
            className={`rounded-full px-3 py-1 text-sm ${valeur === option.id ? "bg-mer text-white" : "border border-ligne bg-papier text-encre"}`}
          >
            {option.libelle}
            <span className="text-xs opacity-80"> {option.compte}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <p className="mt-6 flex flex-wrap items-center gap-4 text-sm">
      {page > 1 ? (
        <button type="button" onClick={() => onPage(page - 1)} className="text-mer underline-offset-2 hover:underline">
          Page précédente
        </button>
      ) : null}
      <span>
        Page {page} sur {pages}
      </span>
      {page < pages ? (
        <button type="button" onClick={() => onPage(page + 1)} className="text-mer underline-offset-2 hover:underline">
          Page suivante
        </button>
      ) : null}
    </p>
  );
}
