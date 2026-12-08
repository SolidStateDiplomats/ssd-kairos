import type { ReactNode } from "react";
import Link from "next/link";
import { EtiquettesDimensions, MarqueFiabilite } from "@/components/etiquettes-dimensions";
import { IconeType } from "@/components/icones-fiche";
import { nomVisible, TEINTES_TYPE } from "@/lib/affichage";

export function GrilleFiches({ children }: { children: ReactNode }) {
  return <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">{children}</ul>;
}

export function CarteEntiteFiche({
  id,
  titre,
  type,
  date,
  description,
  dimensions,
  principale,
  fiabilite,
  cle,
}: {
  id: string;
  titre: string;
  type: string | null;
  date: string | null;
  description: string | null;
  dimensions: readonly string[];
  principale: string | null;
  fiabilite: string | null;
  cle: boolean;
}) {
  const nom = nomVisible(titre, "Entité");
  return (
    <li className="flex flex-col rounded-2xl border border-ligne bg-entite-fond p-4 shadow-sm" style={{ borderLeftWidth: 4, borderLeftColor: TEINTES_TYPE[type ?? ""] ?? "#2F5D8A" }}>
      <div className="flex items-start gap-3">
        <IconeType type={type} />
        <div className="min-w-0">
          <Link href={`/entites/${id}`} className="font-serif text-lg leading-snug text-entite underline-offset-2 hover:underline">
            {nom}
          </Link>
          {date ? <p className="text-sm text-mute">{date}</p> : null}
        </div>
        {cle ? <span className="ml-auto shrink-0 rounded-full bg-entite px-2 py-0.5 text-xs text-white">Clé</span> : null}
      </div>
      <EtiquettesDimensions dimensions={dimensions} principale={principale} />
      {description ? <p className="mt-2 text-sm leading-relaxed">{description}</p> : null}
      <MarqueFiabilite valeur={fiabilite} />
    </li>
  );
}

export function CarteEvenementFiche({
  id,
  titre,
  date,
  description,
  dimensions,
  principale,
  fiabilite,
  cle,
  participants,
  causes,
}: {
  id: string;
  titre: string;
  date: string | null;
  description: string | null;
  dimensions: readonly string[];
  principale: string | null;
  fiabilite: string | null;
  cle: boolean;
  participants: readonly { id: string; titre: string }[];
  causes: readonly { id: string; titre: string }[];
}) {
  return (
    <li className="flex flex-col rounded-2xl border border-ligne bg-evenement-fond p-4 shadow-sm" style={{ borderLeftWidth: 4, borderLeftColor: "#B5523B" }}>
      <div className="flex items-start gap-3">
        <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-evenement" aria-hidden />
        <div className="min-w-0">
          <Link href={`/evenements/${id}`} className="font-serif text-lg leading-snug text-evenement underline-offset-2 hover:underline">
            {nomVisible(titre, "Événement")}
          </Link>
          {date ? <p className="text-sm text-mute">{date}</p> : null}
        </div>
        {cle ? <span className="ml-auto shrink-0 rounded-full bg-evenement px-2 py-0.5 text-xs text-white">Clé</span> : null}
      </div>
      <EtiquettesDimensions dimensions={dimensions} principale={principale} />
      {description ? <p className="mt-2 text-sm leading-relaxed">{description}</p> : null}
      {participants.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {participants.map((participant) => (
            <li key={participant.id}>
              <Link href={`/entites/${participant.id}`} className="rounded-full bg-white px-2 py-0.5 text-xs text-entite underline-offset-2 hover:underline">
                {nomVisible(participant.titre, "Entité")}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {causes.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm text-cause">
          {causes.map((cause) => (
            <li key={cause.id}>→ {nomVisible(cause.titre, "Cause")}</li>
          ))}
        </ul>
      ) : null}
      <MarqueFiabilite valeur={fiabilite} />
    </li>
  );
}
