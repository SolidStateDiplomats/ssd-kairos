"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { formaterAnnee } from "@/lib/annees";
import { COULEUR_CAUSE, COULEUR_ENTITE, COULEUR_EVENEMENT, graduations, type ElementPose } from "@/lib/affichage";
import { largeurAffichee, periodeAvecMarge, poserBarres, poserPoints, roleEntite, xDepuis } from "@/lib/frise-placement";

const OR = "#C4A35A";

export type LienFrise = { id: string; de: number; vers: number; titre: string; href: string };

export type FriseProps = {
  debut: number;
  fin: number;
  /** Barres déjà classées (sujets, thèmes, règnes). */
  barres?: readonly ElementPose[];
  /** Points déjà classés. */
  points?: readonly ElementPose[];
  /** Entités d'un sujet : la frise les répartit en barres, puces ou marges. */
  entites?: readonly ElementPose[];
  /** Événements d'un sujet : dans la piste, ou en marge s'ils sont hors période. */
  evenements?: readonly ElementPose[];
  liens?: readonly LienFrise[];
  titreBarres?: string;
  titrePoints?: string;
  couleurBarres?: string;
};

/** Seule frise du site. L'échelle est celle des données, calée sur la largeur du conteneur. */
export function Frise({
  debut,
  fin,
  barres = [],
  points = [],
  entites = [],
  evenements = [],
  liens = [],
  titreBarres = "Périodes",
  titrePoints = "Événements",
  couleurBarres = COULEUR_ENTITE,
}: FriseProps) {
  const barresPosees = [...barres, ...entites.filter((element) => roleEntite(element, debut, fin) === "barre")];
  const puces = entites.filter((element) => roleEntite(element, debut, fin) === "puce");
  const marges = [
    ...entites.filter((element) => roleEntite(element, debut, fin) === "marge"),
    ...evenements.filter((element) => element.hors),
    ...points.filter((element) => element.hors),
  ];
  const pointsPoses = [...points.filter((element) => !element.hors), ...evenements.filter((element) => !element.hors)];
  const echelle = periodeAvecMarge(debut, fin);
  return (
    <div className="mt-4" data-frise>
      <p className="text-sm text-mute">
        {formaterAnnee(debut)} – {formaterAnnee(fin)}
      </p>
      {puces.length > 0 ? (
        <div className="mt-3">
          <p className="text-sm text-entite">Présents tout au long de la période</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {puces.map((element) => (
              <li key={element.id}>
                <Link href={element.href} title={element.date || element.titre} className="inline-flex items-center gap-1 rounded-full bg-entite-fond px-3 py-1 text-sm text-entite">
                  {element.cle ? <Etoile /> : null}
                  {element.titre}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <Marges elements={marges.filter((element) => element.debut < debut)} cote="avant" />
      <Piste debut={echelle.debut} fin={echelle.fin}>
        {(largeur) => (
          <>
            <CouloirBarres titre={titreBarres} couleur={couleurBarres} elements={barresPosees} debut={echelle.debut} fin={echelle.fin} largeur={largeur} />
            {pointsPoses.length > 0 ? (
              <CouloirPoints elements={pointsPoses} debut={echelle.debut} fin={echelle.fin} largeur={largeur} titre={titrePoints} />
            ) : null}
            {liens.length > 0 ? <CouloirCauses largeur={largeur} debut={echelle.debut} fin={echelle.fin} liens={liens} /> : null}
          </>
        )}
      </Piste>
      <Marges elements={marges.filter((element) => element.debut >= debut)} cote="apres" />
    </div>
  );
}

function Piste({
  debut,
  fin,
  children,
}: {
  debut: number;
  fin: number;
  children: (largeur: number) => ReactNode;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const [etat, setEtat] = useState({ largeur: 0, mobile: false });
  const [x, setX] = useState<number | null>(null);
  useEffect(() => {
    const element = cadre.current;
    if (!element) return;
    const lire = () => {
      const mobile = window.matchMedia("(max-width: 700px)").matches;
      setEtat({ largeur: largeurAffichee(element.clientWidth, mobile), mobile });
    };
    lire();
    const observateur = new ResizeObserver(lire);
    observateur.observe(element);
    const media = window.matchMedia("(max-width: 700px)");
    media.addEventListener("change", lire);
    return () => {
      observateur.disconnect();
      media.removeEventListener("change", lire);
    };
  }, []);
  const largeur = etat.largeur;
  const ticks = graduations(debut, fin);
  return (
    <div ref={cadre} className={`mt-3 pb-3 ${etat.mobile ? "overflow-x-auto" : "overflow-x-hidden"}`} data-piste={etat.mobile ? "mobile" : "bureau"}>
      {largeur > 0 ? (
        <div
          className="relative"
          style={{ width: largeur }}
          onMouseMove={(event) => {
            const boite = event.currentTarget.getBoundingClientRect();
            setX(event.clientX - boite.left);
          }}
          onMouseLeave={() => setX(null)}
        >
          <div className="relative h-7 border-b border-ardoise/40">
            {ticks.map((annee, index) => {
              const gauche = xDepuis(annee, debut, fin, largeur);
              return (
                <span
                  key={`${annee}-${index}`}
                  className="absolute top-0 whitespace-nowrap text-[11px] text-ardoise"
                  style={{
                    left: gauche,
                    transform: index === 0 ? "none" : index === ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
                  }}
                >
                  <span className="mx-auto block h-2 w-px bg-ardoise" />
                  {formaterAnnee(annee)}
                </span>
              );
            })}
          </div>
          {children(largeur)}
          {x != null ? (
            <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-ardoise/70" style={{ left: x }} data-repere>
              <span className="absolute top-0 -translate-x-1/2 rounded bg-papier px-1 text-[10px] text-ardoise">
                {formaterAnnee(debut + ((fin - debut) * x) / largeur)}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="h-24" />
      )}
      {etat.mobile ? <p className="mt-1 text-xs text-mute sm:hidden">Faites défiler la frise horizontalement.</p> : null}
    </div>
  );
}

function CouloirBarres({
  titre,
  couleur,
  elements,
  debut,
  fin,
  largeur,
}: {
  titre: string;
  couleur: string;
  elements: readonly ElementPose[];
  debut: number;
  fin: number;
  largeur: number;
}) {
  if (elements.length === 0) return null;
  const poses = poserBarres(elements, debut, fin, largeur);
  const lignes = Math.max(1, ...poses.map((pose) => pose.ligne + 1));
  return (
    <div className="relative mt-2 rounded-2xl border border-ligne" style={{ background: "var(--color-entite-fond)", height: `${1.8 + lignes * 2.05}rem` }} data-couloir={titre}>
      <p className="absolute left-2 top-1 text-[11px] font-medium" style={{ color: couleur }}>
        {titre}
      </p>
      {elements.map((element, index) => {
        const pose = poses[index];
        const info = [element.titre, element.date, element.description].filter(Boolean).join(" — ");
        return (
          <Link
            key={element.id}
            href={element.href}
            title={info}
            data-libelle={element.titre}
            className="absolute flex h-6 items-center overflow-hidden rounded-full px-2 text-[11px] text-white"
            style={{
              left: pose.x,
              width: pose.w,
              top: `${1.45 + pose.ligne * 2.05}rem`,
              background: couleur,
              boxShadow: element.cle ? `0 0 0 2px ${OR}` : undefined,
            }}
          >
            {element.cle ? <Etoile /> : null}
            <span className="truncate">{pose.libelle}</span>
          </Link>
        );
      })}
    </div>
  );
}

function CouloirPoints({
  elements,
  debut,
  fin,
  largeur,
  titre,
}: {
  elements: readonly ElementPose[];
  debut: number;
  fin: number;
  largeur: number;
  titre: string;
}) {
  const poses = poserPoints(
    elements.map((element) => ({ annee: element.debut, titre: element.titre })),
    debut,
    fin,
    largeur,
  );
  const lignes = Math.max(1, ...poses.map((pose) => (pose.ligne < 0 ? 0 : pose.ligne + 1)));
  return (
    <div className="relative mt-2 rounded-2xl border border-ligne bg-evenement-fond" style={{ height: `${1.8 + lignes * 2.05}rem` }} data-couloir={titre}>
      <p className="absolute left-2 top-1 text-[11px] font-medium text-evenement">{titre}</p>
      {elements.map((element, index) => (
        <PointNom key={element.id} element={element} pose={poses[index]} voisins={elements} />
      ))}
    </div>
  );
}

function PointNom({
  element,
  pose,
  voisins,
}: {
  element: ElementPose;
  pose: { ligne: number; x: number; libelle: string; grappe: number[] | null };
  voisins: readonly ElementPose[];
}) {
  const [ouvert, setOuvert] = useState(false);
  if (pose.ligne < 0) return null;
  const info = [element.titre, element.date, element.description].filter(Boolean).join(" — ");
  if (pose.grappe && pose.grappe.length > 1) {
    return (
      <div className="absolute" style={{ left: pose.x, top: `${1.35 + pose.ligne * 2.05}rem` }} data-libelle={pose.libelle}>
        <button type="button" className="rounded-full bg-evenement px-2 py-0.5 text-[11px] text-white" onClick={() => setOuvert((valeur) => !valeur)} aria-expanded={ouvert}>
          {pose.libelle}
        </button>
        {ouvert ? (
          <ul className="absolute z-30 mt-1 w-64 rounded-xl border border-ligne bg-papier p-2 text-xs shadow-md">
            {pose.grappe.map((index) => (
              <li key={voisins[index].id}>
                <Link href={voisins[index].href} title={voisins[index].description ?? voisins[index].titre} className="text-evenement underline-offset-2 hover:underline">
                  {voisins[index].titre}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  return (
    <Link
      href={element.href}
      title={info}
      data-libelle={pose.libelle}
      className="absolute flex max-w-full items-center gap-1 text-[11px] text-encre"
      style={{ left: pose.x, top: `${1.45 + pose.ligne * 2.05}rem` }}
    >
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COULEUR_EVENEMENT, boxShadow: element.cle ? `0 0 0 2px ${OR}` : undefined }} />
      {element.cle ? <Etoile /> : null}
      <span className="truncate">{pose.libelle}</span>
    </Link>
  );
}

function CouloirCauses({ largeur, debut, fin, liens }: { largeur: number; debut: number; fin: number; liens: readonly LienFrise[] }) {
  return (
    <div className="relative mt-2 h-24 rounded-2xl border border-ligne bg-cause-fond" data-couloir="Causes">
      <p className="absolute left-2 top-1 text-[11px] font-medium text-cause">Causes</p>
      <svg className="absolute inset-x-0 bottom-1 h-16 w-full" viewBox={`0 0 ${largeur} 64`} role="img" aria-label="Liens de cause à effet">
        {liens.map((lien) => {
          const x1 = xDepuis(lien.de, debut, fin, largeur);
          const x2 = xDepuis(lien.vers, debut, fin, largeur);
          const creux = Math.max(16, Math.min(52, Math.abs(x2 - x1) / 3));
          return (
            <a key={lien.id} href={lien.href}>
              <path d={`M ${x1} 58 Q ${(x1 + x2) / 2} ${58 - creux} ${x2} 58`} fill="none" stroke={COULEUR_CAUSE} strokeWidth="2" vectorEffect="non-scaling-stroke">
                <title>{lien.titre}</title>
              </path>
            </a>
          );
        })}
      </svg>
    </div>
  );
}

function Marges({ elements, cote }: { elements: readonly ElementPose[]; cote: "avant" | "apres" }) {
  if (elements.length === 0) return null;
  return (
    <ul className={`mt-2 flex flex-wrap gap-2 ${cote === "apres" ? "justify-end" : ""}`}>
      {elements.map((element) => (
        <li key={element.id}>
          <Link href={element.href} title={[element.titre, element.description].filter(Boolean).join(" — ")} className="text-xs text-evenement underline-offset-2 hover:underline">
            {cote === "avant" ? "← " : ""}
            {element.titre}
            {element.date ? ` · ${element.date}` : ""}
            {cote === "apres" ? " →" : ""}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Etoile() {
  return (
    <span className="mr-1 shrink-0 text-[11px]" style={{ color: OR }} aria-hidden>
      ★
    </span>
  );
}
