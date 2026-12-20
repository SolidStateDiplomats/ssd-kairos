import { formaterAnnee } from "./annees.ts";

export type NomDate = {
  nom: string;
  langue: string | null;
  debutAnnee: number | null;
  finAnnee: number | null;
  approximatif: boolean;
};

const LANGUES: Record<string, string> = {
  akk: "akkadien",
  ar: "arabe",
  el: "grec",
  fr: "français",
  grc: "grec ancien",
  la: "latin",
  non: "vieux norrois",
  orv: "vieux slave oriental",
  ota: "turc ottoman",
  tr: "turc",
  tur: "turc",
  zh: "chinois",
};

export function nomsChronologiques(noms: readonly NomDate[]): NomDate[] {
  return [...noms].sort((a, b) => {
    const debutA = a.debutAnnee ?? Number.POSITIVE_INFINITY;
    const debutB = b.debutAnnee ?? Number.POSITIVE_INFINITY;
    if (debutA !== debutB) return debutA - debutB;
    const finA = a.finAnnee ?? Number.POSITIVE_INFINITY;
    const finB = b.finAnnee ?? Number.POSITIVE_INFINITY;
    if (finA !== finB) return finA - finB;
    return a.nom.localeCompare(b.nom, "fr");
  });
}

export function periodeNom(nom: NomDate): string | null {
  if (nom.debutAnnee == null && nom.finAnnee == null) return null;
  const debut = nom.debutAnnee == null ? null : formaterAnnee(nom.debutAnnee);
  const fin = nom.finAnnee == null ? null : formaterAnnee(nom.finAnnee);
  const marque = nom.approximatif ? "vers " : "";
  if (debut && fin) return debut === fin ? `${marque}${debut}` : `${marque}${debut} – ${fin}`;
  if (debut) return `depuis ${marque}${debut}`;
  return `jusqu'en ${marque}${fin}`;
}

export function libelleLangue(code: string | null): string | null {
  if (!code) return null;
  const propre = code.trim().toLowerCase();
  if (!propre) return null;
  return LANGUES[propre] ?? propre;
}

export function pointDepuisGeojson(geo: unknown): { latitude: number; longitude: number } | null {
  if (!geo || typeof geo !== "object" || !("type" in geo)) return null;
  const objet = geo as { type?: string; coordinates?: unknown; geometry?: unknown };
  if (objet.type === "Feature") return pointDepuisGeojson(objet.geometry);
  if (objet.type === "Point" && Array.isArray(objet.coordinates)) {
    const [lon, lat] = objet.coordinates;
    if (typeof lat === "number" && typeof lon === "number") return { latitude: lat, longitude: lon };
  }
  const anneau = premierAnneau(objet);
  if (!anneau || anneau.length === 0) return null;
  let lat = 0;
  let lon = 0;
  for (const point of anneau) {
    lon += point[0];
    lat += point[1];
  }
  return { latitude: lat / anneau.length, longitude: lon / anneau.length };
}

function premierAnneau(geo: { type?: string; coordinates?: unknown }): [number, number][] | null {
  const coords = geo.coordinates;
  if (!Array.isArray(coords)) return null;
  if (geo.type === "Polygon") return anneau(coords[0]);
  if (geo.type === "MultiPolygon") return anneau(Array.isArray(coords[0]) ? coords[0][0] : null);
  if (geo.type === "LineString") return anneau(coords);
  return null;
}

function anneau(valeur: unknown): [number, number][] | null {
  if (!Array.isArray(valeur)) return null;
  const points = valeur.flatMap((point) =>
    Array.isArray(point) && typeof point[0] === "number" && typeof point[1] === "number" ? [[point[0], point[1]] as [number, number]] : [],
  );
  return points.length > 0 ? points : null;
}
