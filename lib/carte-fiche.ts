export type GeoFiche = {
  geojson: unknown;
  latitude: number | null;
  longitude: number | null;
};

/** Une fiche n'affiche qu'une carte : la géométrie de l'événement, sinon celle du lieu. */
export function geoEvenement(evenement: GeoFiche, lieu: GeoFiche | null): unknown {
  if (evenement.geojson) return evenement.geojson;
  if (evenement.latitude != null && evenement.longitude != null) {
    return { type: "Point", coordinates: [evenement.longitude, evenement.latitude] };
  }
  if (!lieu) return null;
  if (lieu.geojson) return lieu.geojson;
  if (lieu.latitude != null && lieu.longitude != null) {
    return { type: "Point", coordinates: [lieu.longitude, lieu.latitude] };
  }
  return null;
}
