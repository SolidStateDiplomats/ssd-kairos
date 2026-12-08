"use client";

import { useEffect, useRef } from "react";

type FeatureAffichee = {
  geojson: unknown;
  titre: string;
  href: string | null;
  cle: boolean;
};

export function CarteGeo({
  annee,
  bbox,
  features,
}: {
  annee: number | null;
  bbox: [number, number, number, number] | null;
  features: readonly FeatureAffichee[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cle = JSON.stringify({ annee, bbox, features });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let detruit = false;
    let carte: { remove: () => void } | null = null;
    void (async () => {
      const L = await import("leaflet");
      if (detruit) return;
      const vue = L.map(element, { attributionControl: true });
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
            L.geoJSON(couche, {
              interactive: false,
              style: { color: "#7c6f64", weight: 1, fillOpacity: 0.12 },
            }).addTo(vue);
          }
        } catch {
          /* Le relief reste lisible si la couche d'époque manque. */
        }
      }
      const groupe = L.featureGroup();
      for (const feature of features) {
        if (!feature.geojson || typeof feature.geojson !== "object") continue;
        const geo = normaliser(feature.geojson);
        if (!geo) continue;
        const couche = L.geoJSON(geo as never, {
          style: {
            color: "#b34e39",
            weight: feature.cle ? 4 : 2,
            fillOpacity: feature.cle ? 0.35 : 0.2,
          },
          pointToLayer: (_geo, latlng) =>
            L.circleMarker(latlng, {
              radius: feature.cle ? 9 : 6,
              color: "#b34e39",
              fillColor: "#b34e39",
              fillOpacity: 0.9,
            }),
        });
        couche.bindTooltip(feature.titre);
        if (feature.href) {
          couche.on("click", () => {
            window.location.assign(feature.href as string);
          });
        }
        couche.addTo(groupe);
      }
      if (detruit) return;
      groupe.addTo(vue);
      if (bbox) {
        vue.fitBounds(
          [
            [bbox[1], bbox[0]],
            [bbox[3], bbox[2]],
          ],
          { padding: [24, 24] },
        );
      } else if (groupe.getLayers().length > 0) {
        const bornes = groupe.getBounds();
        if (bornes.isValid()) vue.fitBounds(bornes, { padding: [24, 24] });
      } else {
        vue.setView([30, 20], 3);
      }
    })();
    return () => {
      detruit = true;
      carte?.remove();
    };
  }, [cle, annee, bbox, features]);

  if (features.length === 0 && !bbox) return null;
  return <div ref={ref} className="mt-4 h-80 w-full rounded-2xl border border-ligne" role="application" aria-label="Carte" />;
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
