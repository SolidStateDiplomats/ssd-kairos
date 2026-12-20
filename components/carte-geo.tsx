"use client";

import { useEffect, useRef } from "react";
import { COULEUR_ENTITE, COULEUR_EVENEMENT, pointDepuis, type MarqueurCarte } from "@/lib/affichage";
import { chargerLeaflet } from "@/components/leaflet-chargeur";
import { htmlApercuCarte } from "@/lib/carte-apercu";
import { htmlInterp } from "@/lib/interp";

export type { MarqueurCarte };

export function CarteGeo({
  annee,
  features,
}: {
  annee: number | null;
  features: readonly MarqueurCarte[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cle = JSON.stringify({ annee, features });

  useEffect(() => {
    const element = ref.current;
    if (!element || features.length === 0) return;
    let detruit = false;
    let carte: { remove: () => void; invalidateSize: () => void } | null = null;
    void (async () => {
      const L = await chargerLeaflet();
      if (detruit || !element.isConnected) return;
      const vue = L.map(element, { attributionControl: true, scrollWheelZoom: false });
      carte = vue;
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: 13,
      }).addTo(vue);
      if (annee != null) {
        try {
          const reponse = await fetch(`/api/couche/${annee}`);
          if (reponse.ok && !detruit) {
            const couche = await reponse.json();
            L.geoJSON(couche, { interactive: false, style: { color: "#7c6f64", weight: 1, fillOpacity: 0.12 } }).addTo(vue);
          }
        } catch {
          /* Le relief reste lisible si la couche d'époque manque. */
        }
      }
      if (detruit) return;
      const groupe = L.featureGroup();
      for (const feature of features) {
        const geo = geometrie(feature);
        if (!geo) continue;
        const couleur = feature.genre === "evenement" ? COULEUR_EVENEMENT : COULEUR_ENTITE;
        const couche = L.geoJSON(geo as never, {
          style: {
            color: couleur,
            weight: feature.cle ? 5 : 3,
            fillColor: couleur,
            fillOpacity: 0.28,
          },
          pointToLayer: (_geo, latlng) =>
            L.circleMarker(latlng, {
              radius: feature.cle ? 11 : 7,
              color: "#ffffff",
              weight: 2,
              fillColor: couleur,
              fillOpacity: 0.95,
            }),
        });
        if (window.matchMedia("(hover: hover)").matches) {
          couche.bindTooltip(htmlInterp(feature.titre), { sticky: true, direction: "top", opacity: 0.95 });
        }
        couche.bindPopup(htmlApercuCarte(feature), { closeButton: true, maxWidth: 280 });
        couche.on("click", () => {
          couche.closeTooltip();
        });
        couche.addTo(groupe);
      }
      if (detruit) return;
      groupe.addTo(vue);
      const ajuster = () => {
        vue.invalidateSize();
        if (groupe.getLayers().length === 0) {
          vue.setView([48, 90], 3);
          return;
        }
        const bornes = groupe.getBounds();
        if (bornes.isValid()) vue.fitBounds(bornes, { padding: [28, 28], maxZoom: 6 });
      };
      ajuster();
      requestAnimationFrame(ajuster);
      window.setTimeout(ajuster, 200);
    })();
    return () => {
      detruit = true;
      carte?.remove();
    };
  }, [cle, annee, features]);

  if (features.length === 0) return null;
  return (
    <div
      ref={ref}
      className="h-80 w-full overflow-hidden rounded-2xl border border-ligne"
      style={{ height: "20rem", minHeight: "20rem" }}
      role="application"
      aria-label="Carte"
    />
  );
}

function geometrie(feature: MarqueurCarte): unknown {
  const localisation = feature.localisation ?? typeLocalisation(feature.geojson);
  if (localisation !== "region" && localisation !== "chemin" && feature.latitude != null && feature.longitude != null) {
    return pointDepuis(feature.latitude, feature.longitude);
  }
  return normaliser(feature.geojson);
}

function typeLocalisation(geo: unknown): string | null {
  const brut = geo && typeof geo === "object" && "type" in geo ? String((geo as { type: string }).type) : "";
  if (brut === "Polygon" || brut === "MultiPolygon") return "region";
  if (brut === "LineString" || brut === "MultiLineString") return "chemin";
  if (brut === "Point" || brut === "MultiPoint") return "point";
  return null;
}

function normaliser(geo: unknown): unknown {
  if (!geo || typeof geo !== "object" || !("type" in geo)) return null;
  const type = String((geo as { type: string }).type);
  if (type === "Feature" || type === "FeatureCollection") return geo;
  if (["Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon"].includes(type)) {
    return { type: "Feature", geometry: geo, properties: {} };
  }
  return null;
}
