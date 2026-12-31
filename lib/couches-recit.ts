export function hashIdentifiants(ids: readonly string[]): string {
  return [...ids].filter(Boolean).sort().join("|");
}

export function signatureCouche(opts: {
  annee: number | null;
  idsFrontieres: readonly string[];
  idsVilles: readonly string[];
  idsElements: readonly string[];
  idsSujet: readonly string[];
  tags: readonly string[];
}): string {
  return [
    opts.annee ?? "sans",
    hashIdentifiants(opts.idsFrontieres),
    hashIdentifiants(opts.idsVilles),
    hashIdentifiants(opts.idsElements),
    hashIdentifiants(opts.idsSujet),
    hashIdentifiants(opts.tags),
  ].join("::");
}

export function idsDepuisFeatures(features: readonly { properties?: Record<string, unknown> | null }[] | undefined): string[] {
  if (!features) return [];
  return features.map((feature, index) => {
    const props = feature.properties ?? {};
    const id = props.id ?? props.nom_normalise ?? props.nom_source ?? index;
    return String(id);
  });
}
