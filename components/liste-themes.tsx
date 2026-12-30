"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { lireSujetsLus, progressionTheme } from "@/lib/suivi-lecture";
import { FiltresRepliables } from "@/components/filtres-repliables";
import { Frise } from "@/components/frise";
import { nomVisible } from "@/lib/affichage";
import { dateAffichee } from "@/lib/annees";
import { altVisuel, libelleEpoque } from "@/lib/fiches";
import { sansInterp } from "@/lib/interp";
import {
  facettesThemes,
  filtreActif,
  filtrerThemes,
  type ThemeListe,
  type TriThemes,
} from "@/lib/navigation-themes";

const CHAMP =
  "w-full rounded-xl border border-ligne bg-papier px-3 py-2 text-sm text-encre outline-none focus:border-mer";

export function ListeThemes({ themes }: { themes: readonly ThemeListe[] }) {
  const [q, setQ] = useState("");
  const [epoque, setEpoque] = useState<string | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [tri, setTri] = useState<TriThemes>("chrono");
  const facettes = useMemo(() => facettesThemes(themes), [themes]);
  const filtre = { q, epoque, region, tri };
  const visibles = useMemo(() => filtrerThemes(themes, filtre), [themes, q, epoque, region, tri]);
  const actif = filtreActif(filtre);
  const [lus, setLus] = useState<string[]>([]);
  useEffect(() => {
    setLus(lireSujetsLus(localStorage));
  }, []);
  const nbFiltres = [q, epoque, region, tri !== "chrono" ? tri : null].filter(Boolean).length;

  function reinitialiser() {
    setQ("");
    setEpoque(null);
    setRegion(null);
    setTri("chrono");
  }

  return (
    <>
      <FiltresRepliables actifs={nbFiltres}>
      <div className="rounded-2xl border border-ligne bg-ciel px-3 py-3 sm:px-4">
        <label className="block text-sm text-mute" htmlFor="recherche-themes">
          Recherche
        </label>
        <input
          id="recherche-themes"
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Titre, accroche, région ou époque"
          className={`${CHAMP} mt-1`}
        />
        <Facettes
          titre="Époque"
          toutes="Toutes"
          valeur={epoque}
          options={facettes.epoques}
          onChange={setEpoque}
        />
        <Facettes
          titre="Région"
          toutes="Toutes"
          valeur={region}
          options={facettes.regions}
          onChange={setRegion}
        />
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <label htmlFor="tri-themes" className="shrink-0 text-sm text-mute">
              Tri
            </label>
            <select
              id="tri-themes"
              value={tri}
              onChange={(event) => setTri(event.target.value as TriThemes)}
              className="min-w-0 flex-1 rounded-xl border border-ligne bg-papier px-3 py-2 text-sm text-encre outline-none focus:border-mer sm:w-64 sm:flex-none"
            >
              <option value="chrono">Chronologique, du plus ancien</option>
              <option value="trame">Ordre de la trame</option>
              <option value="chrono-inverse">Chronologique, du plus récent</option>
            </select>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <p aria-live="polite">
              {visibles.length} thème{visibles.length > 1 ? "s" : ""} sur {themes.length}
            </p>
            {actif ? (
              <button type="button" onClick={reinitialiser} className="text-mer underline-offset-2 hover:underline">
                Réinitialiser
              </button>
            ) : null}
          </div>
        </div>
      </div>
      </FiltresRepliables>
      {visibles.length === 0 ? (
        <p className="mt-8 text-lg text-mute">Aucun thème ne correspond.</p>
      ) : (
        <>
          <FriseAccueil themes={visibles} />
          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((theme) => (
              <CarteTheme key={theme.id} theme={theme} lus={lus} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Facettes({
  titre,
  toutes,
  valeur,
  options,
  onChange,
}: {
  titre: string;
  toutes: string;
  valeur: string | null;
  options: readonly { id: string; libelle: string; compte: number }[];
  onChange: (valeur: string | null) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-sm text-mute">{titre}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <Pastille actif={valeur == null} onClick={() => onChange(null)}>
          {toutes}
        </Pastille>
        {options.map((option) => (
          <Pastille key={option.id} actif={valeur === option.id} onClick={() => onChange(option.id)}>
            {option.libelle}
            <span className="text-xs opacity-80"> {option.compte}</span>
          </Pastille>
        ))}
      </div>
    </div>
  );
}

function Pastille({
  actif,
  onClick,
  children,
}: {
  actif: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-sm ${actif ? "bg-mer text-white" : "border border-ligne bg-papier text-encre"}`}
    >
      {children}
    </button>
  );
}

function FriseAccueil({ themes }: { themes: readonly ThemeListe[] }) {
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
    <div className="mt-6">
      <Frise
        debut={Math.min(...bandes.map((bande) => bande.debut))}
        fin={Math.max(...bandes.map((bande) => bande.fin))}
        barres={bandes}
        titreBarres="Thèmes"
      />
    </div>
  );
}

function CarteTheme({ theme, lus }: { theme: ThemeListe; lus: readonly string[] }) {
  const progression = progressionTheme(theme.sujetIds, lus);
  const epoque = dateAffichee(libelleEpoque(theme.epoqueLibelle, theme.debutAnnee, theme.finAnnee), theme.approximatif);
  const contexte = [epoque, theme.regionLibelle].filter(Boolean).join(" · ");
  const titre = sansInterp(theme.titre);
  return (
    <li className="h-full">
      <Link
        href={`/themes/${theme.id}`}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-ligne bg-ciel transition hover:border-mer"
      >
        {theme.visuelUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={theme.visuelUrl}
            alt={sansInterp(altVisuel(theme.visuelAlt, theme.titre))}
            loading="lazy"
            className="aspect-video w-full bg-carte object-cover"
          />
        ) : (
          <span className="block aspect-video w-full bg-carte" aria-hidden />
        )}
        <span className="flex flex-1 flex-col px-4 pt-3 pb-4">
          {contexte ? <span className="line-clamp-2 text-sm text-mute">{contexte}</span> : null}
          <span className="mt-2 font-serif text-xl leading-snug text-encre">{titre}</span>
          {progression.lus > 0 && progression.total > 0 ? (
            <span className="mt-3 block">
              <span className="text-xs text-mute">
                {progression.lus}/{progression.total} lus
              </span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ligne">
                <span className="block h-full bg-mer" style={{ width: `${Math.round((progression.lus / progression.total) * 100)}%` }} />
              </span>
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
