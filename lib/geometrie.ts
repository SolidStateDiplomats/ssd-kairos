import type { Geometry, Position } from "geojson";
import type { Boite } from "./couleurs.ts";

function accumuler(coords: Position[] | Position[][] | Position[][][] | Position, boite: Boite): void {
  if (typeof (coords as Position)[0] === "number") {
    const [lon, lat] = coords as Position;
    boite.minLon = Math.min(boite.minLon, lon);
    boite.maxLon = Math.max(boite.maxLon, lon);
    boite.minLat = Math.min(boite.minLat, lat);
    boite.maxLat = Math.max(boite.maxLat, lat);
    return;
  }
  for (const enfant of coords as Position[] | Position[][] | Position[][][]) {
    accumuler(enfant as Position, boite);
  }
}

export function boiteGeometrie(geometrie: Geometry | null | undefined): Boite | null {
  if (!geometrie) return null;
  if (geometrie.type === "GeometryCollection") {
    let boite: Boite | null = null;
    for (const enfant of geometrie.geometries) {
      const suivante = boiteGeometrie(enfant);
      if (!suivante) continue;
      if (!boite) boite = { ...suivante };
      else {
        boite.minLon = Math.min(boite.minLon, suivante.minLon);
        boite.minLat = Math.min(boite.minLat, suivante.minLat);
        boite.maxLon = Math.max(boite.maxLon, suivante.maxLon);
        boite.maxLat = Math.max(boite.maxLat, suivante.maxLat);
      }
    }
    return boite;
  }
  const boite: Boite = {
    minLon: Infinity,
    minLat: Infinity,
    maxLon: -Infinity,
    maxLat: -Infinity,
  };
  accumuler(geometrie.coordinates as Position, boite);
  if (!Number.isFinite(boite.minLon)) return null;
  return boite;
}
