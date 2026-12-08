import type { ReactNode } from "react";
import Link from "next/link";
import { formaterAnnee } from "@/lib/annees";
import { COULEUR_CAUSE, COULEUR_ENTITE, COULEUR_EVENEMENT, graduations, placer, rangerLibelles, type ElementPose } from "@/lib/affichage";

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
  liens: readonly { id: string; de: number; vers: number; titre: string; href: string; hors: boolean; date: string }[];
}) {
  const ticks = graduations(debut, fin);
  return (
    <div className="mt-4">
      <p className="text-sm text-mute">
        {formaterAnnee(debut)} – {formaterAnnee(fin)}
      </p>
      <div className="mt-3 overflow-x-auto pb-2">
        <div className="min-w-[44rem]">
          <Graduation ticks={ticks} debut={debut} fin={fin} />
          <Couloir titre="Entités" couleur={COULEUR_ENTITE} fond="var(--color-entite-fond)" lignes={lignesDe(entites, debut, fin)}>
            {placerLignes(entites, debut, fin).map(({ element, ligne }) => (
              <Barre key={element.id} element={element} debut={debut} fin={fin} couleur={COULEUR_ENTITE} ligne={ligne} />
            ))}
          </Couloir>
          <Couloir titre="Événements" couleur={COULEUR_EVENEMENT} fond="var(--color-evenement-fond)" lignes={lignesDe(evenements, debut, fin)}>
            {placerLignes(evenements, debut, fin).map(({ element, ligne }) => (
              <Barre key={element.id} element={element} debut={debut} fin={fin} couleur={COULEUR_EVENEMENT} ligne={ligne} point />
            ))}
          </Couloir>
          <Couloir titre="Causes" couleur={COULEUR_CAUSE} fond="var(--color-cause-fond)">
            <svg className="absolute inset-x-0 top-6 h-10 w-full" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
              {liens.map((lien) => {
                const depart = placer(lien.de, debut, fin, lien.hors && lien.de < debut);
                const arrivee = placer(lien.vers, debut, fin, false);
                return (
                  <line
                    key={lien.id}
                    x1={depart.gauche}
                    y1="8"
                    x2={arrivee.gauche}
                    y2="32"
                    stroke={COULEUR_CAUSE}
                    strokeWidth="1.6"
                    vectorEffect="non-scaling-stroke"
                    markerEnd="url(#fleche-cause)"
                  />
                );
              })}
              <defs>
                <marker id="fleche-cause" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M0 0 L6 3 L0 6 Z" fill={COULEUR_CAUSE} />
                </marker>
              </defs>
            </svg>
            {liens.map((lien) => (
              <Link
                key={`${lien.id}-libelle`}
                href={lien.href}
                title={lien.titre}
                className="absolute top-1 max-w-[8rem] truncate text-[11px] text-cause"
                style={{ left: `${placer(lien.de, debut, fin, lien.hors && lien.de < debut).gauche}%` }}
              >
                {lien.hors ? (lien.de < debut ? "← " : "→ ") : ""}
                {lien.titre}
              </Link>
            ))}
          </Couloir>
        </div>
      </div>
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
  const ticks = graduations(debut, fin);
  return (
    <div className="mt-4 overflow-x-auto">
      <div className="min-w-[44rem]">
        <Graduation ticks={ticks} debut={debut} fin={fin} />
        <div className="relative mt-2 h-36 rounded-2xl border border-ligne bg-entite-fond">
          {bandes.map((bande, index) => {
            const gauche = placer(bande.debut, debut, fin, false).gauche;
            const droite = placer(bande.fin, debut, fin, false).gauche;
            const largeur = Math.max(droite - gauche, 2);
            return (
              <Link
                key={bande.id}
                href={bande.href}
                title={`${bande.titre} · ${bande.date}`}
                className="absolute flex h-7 items-center overflow-hidden rounded-full bg-entite px-2 text-xs text-white"
                style={{ left: `${gauche}%`, width: `${Math.min(largeur, 100 - gauche)}%`, top: `${12 + (index % 3) * 32}px` }}
              >
                <span className="truncate">{bande.titre}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Graduation({ ticks, debut, fin }: { ticks: readonly number[]; debut: number; fin: number }) {
  return (
    <div className="relative h-8 border-b border-ardoise/40">
      {ticks.map((annee, index) => (
        <span
          key={annee}
          className="absolute top-0 text-[11px] text-ardoise"
          style={{
            left: `${placer(annee, debut, fin, false).gauche}%`,
            transform: index === 0 ? "none" : index === ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
          }}
        >
          <span className="block h-2 w-px bg-ardoise" />
          {formaterAnnee(annee)}
        </span>
      ))}
    </div>
  );
}

function lignesDe(elements: readonly ElementPose[], debut: number, fin: number): number {
  return Math.max(1, ...placerLignes(elements, debut, fin).map((pose) => pose.ligne + 1));
}

function placerLignes(elements: readonly ElementPose[], debut: number, fin: number) {
  const gauches = elements.map((element) => placer(element.debut, debut, fin, element.hors && element.debut < debut).gauche);
  const lignes = rangerLibelles(gauches, 16);
  return elements.map((element, index) => ({ element, ligne: lignes[index] ?? 0 }));
}

function Couloir({
  titre,
  couleur,
  fond,
  lignes = 2,
  children,
}: {
  titre: string;
  couleur: string;
  fond: string;
  lignes?: number;
  children: ReactNode;
}) {
  return (
    <div className="relative mt-2 rounded-2xl border border-ligne" style={{ background: fond, height: `${2.2 + lignes * 2.3}rem` }}>
      <p className="absolute left-2 top-1 text-[11px] font-medium" style={{ color: couleur }}>
        {titre}
      </p>
      {children}
    </div>
  );
}

function Barre({
  element,
  debut,
  fin,
  couleur,
  ligne,
  point = false,
}: {
  element: ElementPose;
  debut: number;
  fin: number;
  couleur: string;
  ligne: number;
  point?: boolean;
}) {
  const depart = placer(element.debut, debut, fin, element.hors && element.debut < debut);
  const arrivee = placer(Math.max(element.fin, element.debut), debut, fin, element.hors && element.fin > fin);
  const gauche = depart.bord === "apres" ? 92 : depart.gauche;
  const largeur = element.hors ? 8 : Math.max((point ? Math.max(arrivee.gauche - gauche, 1.4) : arrivee.gauche - gauche), 1.4);
  const info = [element.titre, element.date, element.description].filter(Boolean).join(" — ");
  return (
    <Link
      href={element.href}
      title={info}
      className="group absolute"
      style={{ left: `${gauche}%`, width: `${Math.min(largeur, 100 - gauche)}%`, top: `${1.5 + ligne * 2.3}rem`, minWidth: "0.7rem" }}
    >
      <span
        className="block h-2.5 rounded-full"
        style={{ background: couleur, outline: element.cle ? `2px solid ${couleur}` : undefined, outlineOffset: element.cle ? "2px" : undefined }}
      />
      <span className="absolute left-0 mt-1 block w-36 truncate text-[11px] text-encre">
        {depart.bord === "avant" ? "← " : depart.bord === "apres" ? "→ " : ""}
        {element.cle ? "Clé · " : ""}
        {element.titre}
        {element.hors ? ` · ${element.date}` : ""}
      </span>
      <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden w-52 rounded-lg border border-ligne bg-papier p-2 text-xs leading-snug text-encre shadow-md group-hover:block">
        <span className="block font-medium">{element.titre}</span>
        <span className="block text-mute">{element.date}</span>
        {element.description ? <span className="mt-1 block">{element.description}</span> : null}
      </span>
    </Link>
  );
}
