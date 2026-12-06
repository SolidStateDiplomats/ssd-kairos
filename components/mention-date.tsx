export function MentionDate({ libelle, repereUsuel }: { libelle: string | null; repereUsuel: boolean }) {
  if (!libelle) return null;
  return (
    <>
      {libelle}
      {repereUsuel ? <span className="ml-2 text-xs text-mute">repère usuel</span> : null}
    </>
  );
}
