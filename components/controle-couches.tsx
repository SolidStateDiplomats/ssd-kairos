"use client";

export type CoucheVisible = {
  id: string;
  libelle: string;
  active: boolean;
};

export function ControleCouches({
  couches,
  onChange,
}: {
  couches: readonly CoucheVisible[];
  onChange: (id: string, active: boolean) => void;
}) {
  return (
    <fieldset className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-encre">
      <legend className="sr-only">Couches de la carte</legend>
      {couches.map((couche) => (
        <label key={couche.id} className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={couche.active}
            onChange={(event) => onChange(couche.id, event.target.checked)}
          />
          {couche.libelle}
        </label>
      ))}
    </fieldset>
  );
}
