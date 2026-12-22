export type PointSynthese = {
  id: string;
  titre: string;
  genre: "entite" | "evenement";
  latitude: number | null;
  longitude: number | null;
  geojson: unknown;
  cle: boolean;
  sousType: string | null;
  date: string | null;
};

export function pointsSynthese(points: readonly PointSynthese[]): PointSynthese[] {
  const parId = new Map<string, PointSynthese>();
  for (const point of points) {
    if (!point.id || !point.titre) continue;
    if (point.latitude == null && point.longitude == null && point.geojson == null) continue;
    const cle = `${point.genre}:${point.id}`;
    const existant = parId.get(cle);
    if (!existant || (!existant.cle && point.cle)) parId.set(cle, point);
  }
  return [...parId.values()];
}
