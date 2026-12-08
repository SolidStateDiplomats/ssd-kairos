"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { formaterAnnee } from "@/lib/annees";
import { COULEUR_CAUSE, COULEUR_ENTITE, COULEUR_EVENEMENT, graduations, type ElementPose } from "@/lib/affichage";
import {
  largeurPiste,
  poserBarres,
  poserPoints,
  roleEntite,
  xDepuis,
} from "@/lib/frise-placement";

const OR = "#C4A35A";

type LienCause = { id: string; de: number; vers: number; titre: string; href: string };

export function FriseSujet({
  debut,
  fin,
  entites,
  evenements,
  liens,
}: {
  debut: number;
  fin: number;
  entites: readonly ElementPose[];
  evenements: readonly ElementPose[];
  liens: readonly LienCause[];
}) {
  const largeur = largeurPiste(debut, fin);
  const puces = entites.filter((element) => roleEntite(element, debut, fin) === "puce");
  const barres = entites.filter((element) => roleEntite(element, debut, fin) === "barre");
  const margesEntites = entites.filter((element) => roleEntite(element, debut, fin) === "marge");
  const marges = [...evenements.filter((element) => element.hors), ...margesEntites];
  const points = evenements.filter((element) => !element.hors);
  const posesBarres = poserBarres(barres, debut, fin, largeur);
  const posesPoints = poserPoints(
    points.map((element) => ({ annee: element.debut, titre: element.titre })),
    debut,
    fin,
    largeur,
  );
  const lignesBarres = Math.max(1, ...posesBarres.map((pose) => pose.ligne + 1));
  const lignesPoints = Math.max(1, ...posesPoints.map((pose) => (pose.ligne < 0 ? 0 : pose.ligne + 1)));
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
      <Piste debut={debut} fin={fin} largeur={largeur}>
        <Couloir titre="Entités" couleur={COULEUR_ENTITE} fond="var(--color-entite-fond)" lignes={lignesBarres}>
          {barres.map((element, index) => (
            <BarreNom key={element.id} element={element} pose={posesBarres[index]} couleur={COULEUR_ENTITE} />
          ))}
        </Couloir>
        <Couloir titre="Événements" couleur={COULEUR_EVENEMENT} fond="var(--color-evenement-fond)" lignes={lignesPoints}>
          {points.map((element, index) => (
            <PointNom key={element.id} element={element} pose={posesPoints[index]} voisins={points} />
          ))}
        </Couloir>
        <CouloirCauses largeur={largeur} debut={debut} fin={fin} liens={liens} />
      </Piste>
      <Marges elements={marges.filter((element) => element.debut >= debut)} cote="apres" />
      <p className="mt-1 text-xs text-mute sm:hidden">Faites défiler la frise horizontalement.</p>
    </div>
  );
}

export function FriseBandes({
  debut,
  fin,
  bandes,
}: {
  debut: number;
  fin: number;
  bandes: readonly ElementPose[];
}) {
  const largeur = largeurPiste(debut, fin);
  const poses = poserBarres(bandes, debut, fin, largeur);
  const lignes = Math.max(1, ...poses.map((pose) => pose.ligne + 1));
  return (
    <div className="mt-4" data-frise>
      <Piste debut={debut} fin={fin} largeur={largeur}>
        <Couloir titre="Sujets" couleur={COULEUR_ENTITE} fond="var(--color-entite-fond)" lignes={lignes}>
          {bandes.map((element, index) => (
            <BarreNom key={element.id} element={element} pose={poses[index]} couleur={COULEUR_ENTITE} />
          ))}
        </Couloir>
      </Piste>
    </div>
  );
}

function Piste({
  debut,
  fin,
  largeur,
  children,
}: {
  debut: number;
  fin: number;
  largeur: number;
  children: ReactNode;
}) {
  const [x, setX] = useState<number | null>(null);
  const ticks = graduations(debut, fin);
  return (
    <div className="mt-3 overflow-x-auto pb-3">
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
                className="absolute top-0 text-[11px] text-ardoise"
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
        {children}
        {x != null ? (
          <div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-ardoise/70" style={{ left: x }} data-repere>
            <span className="absolute top-0 -translate-x-1/2 rounded bg-papier px-1 text-[10px] text-ardoise">
              {formaterAnnee(debut + ((fin - debut) * x) / largeur)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Couloir({
  titre,
  couleur,
  fond,
  lignes,
  children,
}: {
  titre: string;
  couleur: string;
  fond: string;
  lignes: number;
  children: ReactNode;
}) {
  return (
    <div className="relative mt-2 rounded-2xl border border-ligne" style={{ background: fond, height: `${1.8 + lignes * 2.05}rem` }} data-couloir={titre}>
      <p className="absolute left-2 top-1 text-[11px] font-medium" style={{ color: couleur }}>
        {titre}
      </p>
      {children}
    </div>
  );
}

function BarreNom({ element, pose, couleur }: { element: ElementPose; pose: { ligne: number; x: number; w: number; libelle: string; nomDedans: boolean }; couleur: string }) {
  const info = [element.titre, element.date, element.description].filter(Boolean).join(" — ");
  return (
    <Link
      href={element.href}
      title={info}
      data-libelle={element.titre}
      className="absolute flex items-center"
      style={{ left: pose.nomDedans ? pose.x : pose.x, top: `${1.45 + pose.ligne * 2.05}rem`, width: pose.nomDedans ? pose.w : undefined }}
    >
      {!pose.nomDedans ? <span className="mr-1 shrink-0 whitespace-nowrap text-[11px] text-encre">{pose.libelle}</span> : null}
      <span
        className="flex h-6 min-w-2 items-center overflow-hidden rounded-full px-2 text-[11px] text-white"
        style={{ width: pose.nomDedans ? "100%" : pose.w, background: couleur, boxShadow: element.cle ? `0 0 0 2px ${OR}` : undefined }}
      >
        {element.cle ? <Etoile /> : null}
        {pose.nomDedans ? <span className="truncate">{pose.libelle}</span> : null}
      </span>
    </Link>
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
                <Link href={voisins[index].href} className="text-evenement underline-offset-2 hover:underline">
                  {voisins[index].titre}
                </Link>
                <span className="text-mute"> · {voisins[index].date}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  return (
    <Link href={element.href} title={info} data-libelle={pose.libelle} className="absolute flex items-center gap-1 whitespace-nowrap text-[11px] text-encre" style={{ left: pose.x, top: `${1.45 + pose.ligne * 2.05}rem` }}>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COULEUR_EVENEMENT, boxShadow: element.cle ? `0 0 0 2px ${OR}` : undefined }} />
      {element.cle ? <Etoile /> : null}
      {pose.libelle}
    </Link>
  );
}

function CouloirCauses({ largeur, debut, fin, liens }: { largeur: number; debut: number; fin: number; liens: readonly LienCause[] }) {
  return (
    <div className="relative mt-2 h-24 rounded-2xl border border-ligne bg-cause-fond" data-couloir="Causes">
      <p className="absolute left-2 top-1 text-[11px] font-medium text-cause">Causes</p>
      <svg className="absolute inset-x-0 bottom-1 h-16 w-full" viewBox={`0 0 ${largeur} 64`} role="img" aria-label="Liens de cause à effet">
        {liens.map((lien) => {
          const x1 = xDepuis(lien.de, debut, fin, largeur);
          const x2 = xDepuis(lien.vers, debut, fin, largeur);
          const creux = Math.max(18, Math.min(56, Math.abs(x2 - x1) / 3));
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
    <span className="mr-1 text-[11px]" style={{ color: OR }} aria-hidden>
      ★
    </span>
  );
}
