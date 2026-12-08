/** Leaflet en ESM expose `default`. Sans ce repli, `L.map` est absent et la carte reste vide. */
export async function chargerLeaflet(): Promise<typeof import("leaflet")> {
  const moduleLeaflet = await import("leaflet");
  return moduleLeaflet.default ?? moduleLeaflet;
}
