import type { Geometry, Position } from "geojson";
import type { Layer, Map as CarteLeaflet } from "leaflet";
import type { CoucheLieux, LieuEpisode, TrajetEpisode } from "@/lib/lieux";

type Leaflet = typeof import("leaflet");

/** Ajoute lieux et trajets sans changer la vue. */
export function poserLieuxEpisode(L: Leaflet, carte: CarteLeaflet, couche: CoucheLieux): Layer | null {
  const calque = L.layerGroup();
  let nombre = 0;
  for (const lieu of couche.lieux) {
    const trace = dessinerLieu(L, lieu);
    if (!trace) continue;
    trace.addTo(calque);
    nombre += 1;
  }
  for (const trajet of couche.trajets) {
    const trace = dessinerTrajet(L, trajet);
    if (!trace) continue;
    trace.addTo(calque);
    nombre += 1;
  }
  if (nombre === 0) return null;
  calque.addTo(carte);
  return calque;
}

function dessinerLieu(L: Leaflet, lieu: LieuEpisode): Layer | null {
  if (lieu.typeGeo === "non_localisable" || !lieu.geometrie) return null;
  const options = {
    pane: "lieux",
    className: "lieu-episode",
    color: "#8a3418",
    weight: lieu.typeGeo === "ligne" ? 3 : 1.5,
    fillColor: "#e7c9a4",
    fillOpacity: lieu.approximatif || lieu.typeGeo === "ligne" ? 0 : 0.28,
    dashArray: lieu.approximatif ? "6 4" : undefined,
  };
  const couche = geometrieVersCouche(L, lieu.geometrie, options);
  if (!couche) return null;
  const etiquette = lieu.typeGeo === "ligne" ? undefined : lieu.nom;
  if (etiquette) {
    couche.bindTooltip(echapper(etiquette), { permanent: true, direction: "top", className: "lieu-episode-label" });
  }
  couche.bindPopup(htmlPopup(lieu.nom, lieu.approximatif, lieu.methodeApprox, lieu.faits), { className: "infobulle-lieu" });
  return couche;
}

function dessinerTrajet(L: Leaflet, trajet: TrajetEpisode): Layer | null {
  const points = trajet.etapes.flatMap((etape) => (etape.point ? [etape.point] : []));
  if (points.length < 2) return null;
  const groupe = L.layerGroup();
  const latLngs = points.map((point) => [point.latitude, point.longitude] as [number, number]);
  L.polyline(latLngs, { pane: "lieux", className: "trajet-episode", color: "#3f6b4a", weight: 3 }).addTo(groupe);
  for (let i = 1; i < points.length; i += 1) {
    fleche(L, points[i - 1], points[i]).addTo(groupe);
  }
  return groupe;
}

function fleche(
  L: Leaflet,
  de: { latitude: number; longitude: number },
  vers: { latitude: number; longitude: number },
): Layer {
  const y = Math.sin(((vers.longitude - de.longitude) * Math.PI) / 180) * Math.cos((vers.latitude * Math.PI) / 180);
  const x =
    Math.cos((de.latitude * Math.PI) / 180) * Math.sin((vers.latitude * Math.PI) / 180) -
    Math.sin((de.latitude * Math.PI) / 180) *
      Math.cos((vers.latitude * Math.PI) / 180) *
      Math.cos(((vers.longitude - de.longitude) * Math.PI) / 180);
  const angle = (Math.atan2(y, x) * 180) / Math.PI;
  return L.marker([vers.latitude, vers.longitude], {
    pane: "lieux",
    interactive: false,
    icon: L.divIcon({
      className: "fleche-trajet",
      html: `<span style="display:block;transform:rotate(${angle}deg);color:#3f6b4a;font-size:14px;line-height:14px">▲</span>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    }),
  });
}

function geometrieVersCouche(L: Leaflet, geometrie: Geometry, options: Record<string, unknown>): Layer | null {
  if (geometrie.type === "Point") {
    const [lng, lat] = geometrie.coordinates;
    return L.circleMarker([lat, lng], { ...options, radius: 7 });
  }
  if (geometrie.type === "LineString") return L.polyline(latLngs(geometrie.coordinates), options);
  if (geometrie.type === "Polygon") return L.polygon(geometrie.coordinates.map((anneau) => latLngs(anneau)), options);
  if (geometrie.type === "MultiLineString") return L.polyline(geometrie.coordinates.map((ligne) => latLngs(ligne)), options);
  if (geometrie.type === "MultiPolygon") {
    return L.polygon(
      geometrie.coordinates.map((polygone) => polygone.map((anneau) => latLngs(anneau))),
      options,
    );
  }
  return null;
}

function latLngs(coords: Position[]): [number, number][] {
  return coords.map(([lng, lat]) => [lat, lng]);
}

function htmlPopup(
  nom: string,
  approximatif: boolean,
  methode: string | null,
  faits: readonly { enonce: string; sourceLibelle: string | null }[],
): string {
  const lignes = [`<strong>${echapper(nom)}</strong>`];
  if (approximatif) {
    lignes.push(`<p>Approximatif${methode ? `. ${echapper(methode)}` : ""}</p>`);
  }
  if (faits.length > 0) {
    lignes.push(
      `<ul>${faits
        .map((fait) => `<li>${echapper(fait.enonce)}${fait.sourceLibelle ? ` — ${echapper(fait.sourceLibelle)}` : ""}</li>`)
        .join("")}</ul>`,
    );
  }
  return lignes.join("");
}

function echapper(texte: string): string {
  return texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
