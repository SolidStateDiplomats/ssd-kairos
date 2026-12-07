import Link from "next/link";
import { libelleLienCourt } from "@/lib/licences";
import { fiabiliteASignaler } from "@/lib/modele-simple";
import { DIMENSIONS, libelleDimension } from "@/lib/dimensions";
import {
  FIABILITES,
  TYPES_CONNEXION,
  TYPES_ENTITE,
  libelleConnexion,
  libelleFiabilite,
  libelleRole,
  type ConnexionTheme,
  type EntiteTheme,
  type EvenementTheme,
  type FiltresEntites,
  type FiltresEvenements,
  type Theme,
} from "@/lib/themes";

const champ = "w-full rounded-lg border border-ligne bg-papier px-3 py-2 text-sm";

export function FiltresEntites({ themes, filtres }: { themes: readonly Theme[]; filtres: FiltresEntites }) {
  return (
    <form method="get" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="block text-sm">
        Thème
        <select name="theme" defaultValue={filtres.theme ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.intitule}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Type
        <select name="type" defaultValue={filtres.type ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {TYPES_ENTITE.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Fiabilité
        <select name="fiabilite" defaultValue={filtres.fiabilite ?? ""} className={`${champ} mt-1`}>
          <option value="">Toutes</option>
          {FIABILITES.map((fiabilite) => (
            <option key={fiabilite} value={fiabilite}>
              {libelleFiabilite(fiabilite)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Année de début
        <input name="debut" type="number" defaultValue={filtres.debut ?? ""} className={`${champ} mt-1`} />
      </label>
      <label className="block text-sm">
        Année de fin
        <input name="fin" type="number" defaultValue={filtres.fin ?? ""} className={`${champ} mt-1`} />
      </label>
      <label className="block text-sm">
        Nom
        <input name="q" type="search" defaultValue={filtres.q ?? ""} className={`${champ} mt-1`} />
      </label>
      {filtres.entite ? <input type="hidden" name="entite" value={filtres.entite} /> : null}
      <div className="flex items-end gap-3">
        <button type="submit" className="rounded-full bg-terre px-4 py-2 text-sm font-medium text-white hover:bg-olivier">
          Filtrer
        </button>
        <Link href="/entites" className="text-sm text-mer underline-offset-2 hover:underline">
          Effacer
        </Link>
      </div>
    </form>
  );
}

export function FiltresEvenements({
  themes,
  entites,
  filtres,
}: {
  themes: readonly Theme[];
  entites: readonly EntiteTheme[];
  filtres: FiltresEvenements;
}) {
  return (
    <form method="get" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="block text-sm">
        Thème
        <select name="theme" defaultValue={filtres.theme ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.intitule}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Entité liée
        <select name="entite" defaultValue={filtres.entite ?? ""} className={`${champ} mt-1`}>
          <option value="">Toutes</option>
          {entites.map((entite) => (
            <option key={entite.id} value={entite.id}>
              {entite.nom}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Fiabilité
        <select name="fiabilite" defaultValue={filtres.fiabilite ?? ""} className={`${champ} mt-1`}>
          <option value="">Toutes</option>
          {FIABILITES.map((fiabilite) => (
            <option key={fiabilite} value={fiabilite}>
              {libelleFiabilite(fiabilite)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Année de début
        <input name="debut" type="number" defaultValue={filtres.debut ?? ""} className={`${champ} mt-1`} />
      </label>
      <label className="block text-sm">
        Année de fin
        <input name="fin" type="number" defaultValue={filtres.fin ?? ""} className={`${champ} mt-1`} />
      </label>
      <label className="block text-sm">
        Titre
        <input name="q" type="search" defaultValue={filtres.q ?? ""} className={`${champ} mt-1`} />
      </label>
      <fieldset className="block text-sm sm:col-span-2">
        <legend>Dimension</legend>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {DIMENSIONS.map((dimension) => (
            <label key={dimension.code} className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                name="dimension"
                value={dimension.code}
                defaultChecked={filtres.dimensions.includes(dimension.code)}
              />
              {dimension.libelle}
            </label>
          ))}
        </div>
      </fieldset>
      {filtres.evenement ? <input type="hidden" name="evenement" value={filtres.evenement} /> : null}
      <label className="block text-sm sm:col-span-2">
        Type de connexion
        <select name="connexion" defaultValue={filtres.connexion ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {TYPES_CONNEXION.map((type) => (
            <option key={type} value={type}>
              {libelleConnexion(type)}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-3">
        <button type="submit" className="rounded-full bg-terre px-4 py-2 text-sm font-medium text-white hover:bg-olivier">
          Filtrer
        </button>
        <Link href="/evenements" className="text-sm text-mer underline-offset-2 hover:underline">
          Effacer
        </Link>
      </div>
    </form>
  );
}

export function LigneEntite({ entite }: { entite: EntiteTheme }) {
  const href = `/entites?entite=${encodeURIComponent(entite.id)}#entite-${entite.id}`;
  return (
    <li id={`entite-${entite.id}`} className="ancre-jour min-w-0 rounded-xl border border-ligne bg-ciel px-4 py-3 break-words">
      <p className="font-serif text-lg leading-snug">
        <Link href={href} className="font-bold text-encre underline-offset-2 hover:underline">
          {entite.nom}
        </Link>
        {entite.type ? <span className="font-sans text-sm font-normal text-mute"> · {entite.type}</span> : null}
        {entite.dateLibelle ? <span className="font-sans text-sm font-normal text-mute"> · {entite.dateLibelle}</span> : null}
      </p>
      {entite.themes.length > 0 ? (
        <p className="mt-1 text-sm text-mute">{entite.themes.map((theme) => theme.intitule).join(" · ")}</p>
      ) : null}
      {entite.roleLigne ? <p className="mt-1 text-sm leading-relaxed">{entite.roleLigne}</p> : null}
      <Source libelle={entite.sourceLibelle} url={entite.sourceUrl} />
      <MarqueFiabilite valeur={entite.fiabilite} />
      <p className="mt-2 text-sm">
        <Link
          href={`/connexions?entite=${encodeURIComponent(entite.id)}`}
          className="text-mer underline-offset-2 hover:underline"
        >
          Connexions
        </Link>
      </p>
    </li>
  );
}

export function FiltresConnexions({
  themes,
  entites,
  filtres,
}: {
  themes: readonly Theme[];
  entites: readonly EntiteTheme[];
  filtres: { theme: string | null; connexion: string | null; entite: string | null };
}) {
  return (
    <form method="get" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="block text-sm">
        Thème
        <select name="theme" defaultValue={filtres.theme ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.intitule}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Type
        <select name="connexion" defaultValue={filtres.connexion ?? ""} className={`${champ} mt-1`}>
          <option value="">Tous</option>
          {TYPES_CONNEXION.map((type) => (
            <option key={type} value={type}>
              {libelleConnexion(type)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Entité
        <select name="entite" defaultValue={filtres.entite ?? ""} className={`${champ} mt-1`}>
          <option value="">Toutes</option>
          {entites.map((entite) => (
            <option key={entite.id} value={entite.id}>
              {entite.nom}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-3">
        <button type="submit" className="rounded-full bg-terre px-4 py-2 text-sm font-medium text-white hover:bg-olivier">
          Filtrer
        </button>
        <Link href="/connexions" className="text-sm text-mer underline-offset-2 hover:underline">
          Effacer
        </Link>
      </div>
    </form>
  );
}

export function LigneEvenement({ evenement }: { evenement: EvenementTheme }) {
  return (
    <li className="min-w-0 rounded-xl border border-ligne bg-ciel px-4 py-3 break-words">
      <p className="font-serif text-lg leading-snug">{evenement.titre}</p>
      {evenement.description ? <p className="mt-1 text-sm leading-relaxed">{evenement.description}</p> : null}
      <EtiquettesDimensions dimensions={evenement.dimensions} principale={evenement.dimensionPrincipale} />
      {evenement.dateLibelle ? <p className="mt-1 text-sm text-terre">{evenement.dateLibelle}</p> : null}
      {evenement.themes.length > 0 ? (
        <p className="mt-1 text-sm text-mute">{evenement.themes.map((theme) => theme.intitule).join(" · ")}</p>
      ) : null}
      {evenement.lieuNom ? (
        <p className="mt-1 text-sm">
          Lieu :{" "}
          {evenement.lieuId ? (
            <LienEntite id={evenement.lieuId} nom={evenement.lieuNom} />
          ) : (
            evenement.lieuNom
          )}
        </p>
      ) : null}
      {evenement.entites.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm">
          {evenement.entites.map((entite) => (
            <li key={`${entite.id}-${entite.role ?? ""}`}>
              <LienEntite id={entite.id} nom={entite.nom} />
              {libelleRole(entite.role) ? <span className="text-mute"> · {libelleRole(entite.role)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <Source libelle={evenement.sourceLibelle} url={evenement.sourceUrl} />
      <MarqueFiabilite valeur={evenement.fiabilite} />
    </li>
  );
}

export function LigneConnexion({ connexion }: { connexion: ConnexionTheme }) {
  return (
    <li className="min-w-0 rounded-xl border border-ligne bg-papier px-4 py-3 break-words text-sm leading-relaxed">
      <p>
        <LienEntite id={connexion.deId} nom={connexion.deNom} />
        <span> {libelleConnexion(connexion.type)} </span>
        <LienEntite id={connexion.versId} nom={connexion.versNom} />
      </p>
      {connexion.themes.length > 1 ? (
        <p className="mt-1 text-mute">{connexion.themes.map((theme) => theme.intitule).join(" · ")}</p>
      ) : null}
      <Source libelle={connexion.sourceLibelle} url={null} />
      <MarqueFiabilite valeur={connexion.fiabilite} />
    </li>
  );
}

export function LienEntite({ id, nom }: { id: string; nom: string }) {
  if (!id) return <span className="font-serif">{nom}</span>;
  return (
    <Link href={`/entites?entite=${encodeURIComponent(id)}#entite-${id}`} className="font-serif text-mer underline-offset-2 hover:underline">
      {nom}
    </Link>
  );
}

function Source({ libelle, url }: { libelle: string | null; url: string | null }) {
  if (!libelle && !url) return null;
  const lien = url ? libelleLienCourt(url) : null;
  return (
    <p className="mt-1 text-sm text-mute">
      {lien ? (
        <a className="text-mer underline-offset-2 hover:underline" href={lien.href} target="_blank" rel="noreferrer">
          {libelle || lien.libelle}
        </a>
      ) : (
        libelle
      )}
    </p>
  );
}

export function EtiquettesDimensions({
  dimensions,
  principale,
}: {
  dimensions: readonly string[];
  principale: string | null;
}) {
  const codes = [...dimensions];
  if (principale && !codes.includes(principale)) codes.push(principale);
  if (codes.length === 0) return null;
  const ordre = new Map<string, number>(DIMENSIONS.map((dimension, index) => [dimension.code, index]));
  const tries = [...codes].sort((a, b) => {
    if (a === principale) return -1;
    if (b === principale) return 1;
    return (ordre.get(a) ?? 99) - (ordre.get(b) ?? 99);
  });
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Dimensions">
      {tries.map((code) => (
        <li
          key={code}
          className={
            code === principale
              ? "rounded-full bg-terre px-2 py-0.5 text-xs font-medium text-white"
              : "rounded-full border border-ligne bg-papier px-2 py-0.5 text-xs text-encre"
          }
        >
          {libelleDimension(code)}
        </li>
      ))}
    </ul>
  );
}

function MarqueFiabilite({ valeur }: { valeur: string | null }) {
  const texte = fiabiliteASignaler(valeur);
  if (!texte) return null;
  return <p className="mt-1 text-sm text-mute">Fiabilité : {libelleFiabilite(texte) ?? texte}</p>;
}

export function EtatVide({ texte }: { texte: string }) {
  return <p className="mt-4 rounded-2xl border border-ligne bg-ciel px-4 py-6 text-mute">{texte}</p>;
}

export function Compte({ nombre }: { nombre: number }) {
  return (
    <p className="mt-4 text-sm text-mute">
      {nombre} résultat{nombre > 1 ? "s" : ""}
    </p>
  );
}
