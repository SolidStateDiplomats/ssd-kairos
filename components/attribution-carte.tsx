export function AttributionCarte({
  sourceLibelle,
  sourceUrl,
  referentiels = [],
}: {
  sourceLibelle?: string | null;
  sourceUrl?: string | null;
  referentiels?: readonly { attribution: string; licence: string | null; url: string | null }[];
}) {
  return (
    <p className="m-0 shrink-0 px-3 py-2 text-[0.72rem] leading-snug text-mute" data-attribution>
      Frontières : Cliopatria v0.2.2, Seshat Global History Databank (CC BY 4.0) — Bennett et al.
      (2025), Scientific Data,{" "}
      <a
        className="text-brique underline-offset-2 hover:underline"
        href="https://doi.org/10.1038/s41597-025-04516-9"
        target="_blank"
        rel="noreferrer"
      >
        doi:10.1038/s41597-025-04516-9
      </a>
      . Les frontières anciennes sont approximatives. Relief : © Esri, USGS, NOAA (World Shaded
      Relief). Océans, fleuves, lacs et côtes : Natural Earth (domaine public).
      {sourceUrl ? (
        <>
          {" "}
          <a className="text-brique underline-offset-2 hover:underline" href={sourceUrl} target="_blank" rel="noreferrer">
            {sourceLibelle || "Source de la coupe"}
          </a>
          .
        </>
      ) : null}
      {referentiels.map((referentiel) => (
        <span key={`${referentiel.attribution}|${referentiel.url ?? ""}`}>
          {" "}
          {referentiel.url ? (
            <a className="text-brique underline-offset-2 hover:underline" href={referentiel.url} target="_blank" rel="noreferrer">
              {referentiel.attribution}
            </a>
          ) : (
            referentiel.attribution
          )}
          {referentiel.licence ? ` (${referentiel.licence})` : ""}.
        </span>
      ))}
    </p>
  );
}
