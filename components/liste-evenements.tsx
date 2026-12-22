"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { Pagination, Pastilles } from "@/components/liste-entites";
import {
  dateCatalogue,
  facettesEpoques,
  filtrerEvenements,
  pageDe,
  requeteCatalogue,
  TAILLE_CATALOGUE,
  type EvenementCatalogue,
  type TriEvenements,
} from "@/lib/catalogue-fiches";
import { sansInterp } from "@/lib/interp";
import { FiltresRepliables } from "@/components/filtres-repliables";
import { MemoriserListe } from "@/components/retour-liste";

const CHAMP =
  "w-full rounded-xl border border-ligne bg-papier px-3 py-2 text-sm text-encre outline-none focus:border-mer";

export function ListeEvenements({
  evenements,
  themes,
}: {
  evenements: readonly EvenementCatalogue[];
  themes: readonly { id: string; titre: string }[];
}) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const epoque = params.get("epoque");
  const theme = params.get("theme");
  const de = params.get("de") ? Number(params.get("de")) : null;
  const a = params.get("a") ? Number(params.get("a")) : null;
  const tri = (params.get("tri") as TriEvenements | null) ?? "chrono";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
  const filtre = {
    q,
    epoque,
    theme,
    de: Number.isFinite(de) ? de : null,
    a: Number.isFinite(a) ? a : null,
    tri,
    page,
  };
  const visibles = useMemo(() => filtrerEvenements(evenements, filtre), [evenements, q, epoque, theme, de, a, tri]);
  const pages = Math.max(1, Math.ceil(visibles.length / TAILLE_CATALOGUE));
  const pageSure = Math.min(page, pages);
  const tranche = pageDe(visibles, pageSure);
  const actif = Boolean(q || epoque || theme || filtre.de != null || filtre.a != null || tri !== "chrono");

  function maj(suite: Record<string, string | null>) {
    const suivant = {
      q: suite.q === undefined ? q : suite.q,
      epoque: suite.epoque === undefined ? epoque : suite.epoque,
      theme: suite.theme === undefined ? theme : suite.theme,
      de: suite.de === undefined ? (filtre.de == null ? null : String(filtre.de)) : suite.de,
      a: suite.a === undefined ? (filtre.a == null ? null : String(filtre.a)) : suite.a,
      tri: suite.tri === undefined ? (tri === "chrono" ? null : tri) : suite.tri,
      page: suite.page === undefined ? null : suite.page,
    };
    router.replace(`${chemin}${requeteCatalogue(suivant)}`, { scroll: false });
  }

  return (
    <>
      <MemoriserListe cle="kairos-evenements" />
      <FiltresRepliables actifs={[q, epoque, theme, filtre.de != null ? "de" : null, filtre.a != null ? "a" : null, tri !== "chrono" ? tri : null].filter(Boolean).length}>
      <div className="rounded-2xl border border-ligne bg-ciel px-3 py-3 sm:px-4">
        <label className="block text-sm text-mute" htmlFor="recherche-evenements">
          Recherche
        </label>
        <input
          id="recherche-evenements"
          type="search"
          value={q}
          onChange={(event) => maj({ q: event.target.value, page: null })}
          placeholder="Titre ou résumé"
          className={`${CHAMP} mt-1`}
        />
        <Pastilles titre="Époque" valeur={epoque} options={facettesEpoques(evenements)} onChange={(valeur) => maj({ epoque: valeur, page: null })} />
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-3 text-sm text-mute">
            Thème
            <select value={theme ?? ""} onChange={(event) => maj({ theme: event.target.value || null, page: null })} className={CHAMP}>
              <option value="">Tous</option>
              {themes.map((item) => (
                <option key={item.id} value={item.id}>
                  {sansInterp(item.titre)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 text-sm text-mute">
            De
            <input
              type="number"
              value={filtre.de ?? ""}
              onChange={(event) => maj({ de: event.target.value || null, page: null })}
              className={CHAMP}
            />
          </label>
          <label className="flex items-center gap-3 text-sm text-mute">
            À
            <input
              type="number"
              value={filtre.a ?? ""}
              onChange={(event) => maj({ a: event.target.value || null, page: null })}
              className={CHAMP}
            />
          </label>
          <label className="flex items-center gap-3 text-sm text-mute">
            Tri
            <select
              value={tri}
              onChange={(event) => maj({ tri: event.target.value === "chrono" ? null : event.target.value, page: null })}
              className={CHAMP}
            >
              <option value="chrono">Chronologique, du plus ancien</option>
              <option value="chrono-inverse">Chronologique, du plus récent</option>
              <option value="alpha">Alphabétique</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex items-center gap-3 text-sm">
          <p aria-live="polite">
            {visibles.length} événement{visibles.length > 1 ? "s" : ""} sur {evenements.length}
          </p>
          {actif ? (
            <button type="button" onClick={() => router.replace(chemin)} className="text-mer underline-offset-2 hover:underline">
              Réinitialiser
            </button>
          ) : null}
        </div>
      </div>
      </FiltresRepliables>
      {tranche.length === 0 ? (
        <p className="mt-8 text-lg text-mute">Aucun événement ne correspond.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tranche.map((evenement) => (
            <CarteEvenement key={evenement.id} evenement={evenement} />
          ))}
        </ul>
      )}
      <Pagination page={pageSure} pages={pages} onPage={(valeur) => maj({ page: valeur > 1 ? String(valeur) : null })} />
    </>
  );
}

function CarteEvenement({ evenement }: { evenement: EvenementCatalogue }) {
  const date = dateCatalogue(evenement.dateLibelle, evenement.debutAnnee, evenement.finAnnee, evenement.approximatif);
  return (
    <li className="h-full">
      <Link
        href={`/evenements/${evenement.id}`}
        className="flex h-full flex-col rounded-2xl border border-ligne bg-ciel px-4 py-3 transition hover:border-mer"
      >
        <span className="text-sm text-mute">{[date, evenement.lieu ? sansInterp(evenement.lieu) : null].filter(Boolean).join(" · ")}</span>
        <span className="mt-2 font-serif text-xl leading-snug text-encre">{sansInterp(evenement.titre)}</span>
        {evenement.themeTitre ? <span className="mt-auto pt-3 text-sm text-terre">{sansInterp(evenement.themeTitre)}</span> : null}
      </Link>
    </li>
  );
}
