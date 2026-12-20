import type { Geometry, Position } from "geojson";
import type { Layer, Map as CarteLeaflet } from "leaflet";
import type { CoucheLieux, LieuEpisode, TrajetEpisode } from "@/lib/lieux";

type Leaflet = typeof import("leaflet");

export function poserLieuxEpisode(L: Leaflet, carte: CarteLeaflet, couche: CoucheLieux): Layer | null {
  const calque = L.layerGroup();
  const renderer = L.svg({ pane: "lieux" }).addTo(carte);
  let nombre = 0;
  for (const lieu of couche.lieux) {
    const trace = dessinerLieu(L, lieu, renderer);
    if (!trace) continue;
    trace.addTo(calque);
    nombre += 1;
  }
  for (const trajet of couche.trajets) {
    const trace = dessinerTrajet(L, trajet, renderer);
    if (!trace) continue;
    trace.addTo(calque);
    nombre += 1;
  }
  if (nombre === 0) return null;
  calque.addTo(carte);
  return calque;
}

function dessinerLieu(L: Leaflet, lieu: LieuEpisode, renderer: ReturnType<Leaflet["svg"]>): Layer | null {
  if (lieu.typeGeo === "non_localisable" || !lieu.geometrie) return null;
  const options = {
    pane: "lieux",
    renderer,
    className: "lieu-episode",
    color: "#8a3418",
    weight: lieu.typeGeo === "ligne" ? 3 : 1.5,
    fillColor: "#e7c9a4",
    fillOpacity: lieu.approximatif || lieu.typeGeo === "ligne" ? 0 : 0.28,
    dashArray: lieu.approximatif ? "6 4" : undefined,
  };
  const trace = geometrieVersCouche(L, lieu.geometrie, options);
  if (!trace) return null;
  if (lieu.typeGeo !== "ligne") {
    const etiquette = lieu.approximatif ? `${echapper(lieu.nom)}<br>emplacement approximatif` : echapper(lieu.nom);
    trace.bindTooltip(etiquette, { permanent: true, direction: "top", className: "lieu-episode-label" });
  }
  const lignes = [`<strong>${echapper(lieu.nom)}</strong>`];
  if (lieu.approximatif) lignes.push("<p>emplacement approximatif</p>");
  trace.bindPopup(lignes.join(""), { className: "infobulle-lieu" });
  return trace;
}

function dessinerTrajet(L: Leaflet, trajet: TrajetEpisode, renderer: ReturnType<Leaflet["svg"]>): Layer | null {
  const points = trajet.etapes.flatMap((etape) => (etape.point ? [etape.point] : []));
  if (points.length < 2) return null;
  const groupe = L.layerGroup();
  L.polyline(
    points.map((point) => [point.latitude, point.longitude] as [number, number]),
    { pane: "lieux", renderer, className: "trajet-episode", color: "#3f6b4a", weight: 3 },
  ).addTo(groupe);
  return groupe;
}

function geometrieVersCouche(L: Leaflet, geometrie: Geometry, options: Record<string, unknown>): Layer | null {
  if (geometrie.type === "Point") {
    const [lng, lat] = geometrie.coordinates;
    return L.circleMarker([lat, lng], { ...options, radius: 7 });
  }
  if (geometrie.type === "LineString") return L.polyline(versLatLng(geometrie.coordinates), options);
  if (geometrie.type === "Polygon") return L.polygon(geometrie.coordinates.map((anneau) => versLatLng(anneau)), options);
  if (geometrie.type === "MultiLineString") return L.polyline(geometrie.coordinates.map((ligne) => versLatLng(ligne)), options);
  if (geometrie.type === "MultiPolygon") {
    return L.polygon(
      geometrie.coordinates.map((polygone) => polygone.map((anneau) => versLatLng(anneau))),
      options,
    );
  }
  return null;
}

function versLatLng(coords: Position[]): [number, number][] {
  return coords.map(([lng, lat]) => [lat, lng]);
}

function echapper(texte: string): string {
  return texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
