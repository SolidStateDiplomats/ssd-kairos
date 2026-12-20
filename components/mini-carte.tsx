"use client";

import { useEffect, useRef } from "react";
import { chargerLeaflet } from "@/components/leaflet-chargeur";

export function MiniCarte({ latitude, longitude, titre }: { latitude: number; longitude: number; titre: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let detruit = false;
    let carte: { remove: () => void } | null = null;
    void chargerLeaflet().then((L) => {
      if (detruit || !element.isConnected) return;
      const vue = L.map(element, { attributionControl: true, scrollWheelZoom: false, zoomControl: true });
      vue.attributionControl?.setPrefix(false);
      carte = vue;
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: 13,
      }).addTo(vue);
      L.circleMarker([latitude, longitude], {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: "#b34e39",
        fillOpacity: 0.95,
      })
        .bindTooltip(titre, { direction: "top" })
        .addTo(vue);
      vue.setView([latitude, longitude], 6);
      requestAnimationFrame(() => vue.invalidateSize());
    });
    return () => {
      detruit = true;
      carte?.remove();
    };
  }, [latitude, longitude, titre]);

  return (
    <div
      ref={ref}
      className="mt-3 w-full overflow-hidden rounded-2xl border border-ligne"
      style={{ height: "14rem", minHeight: "14rem" }}
      role="application"
      aria-label={`Carte de ${titre}`}
    />
  );
}
