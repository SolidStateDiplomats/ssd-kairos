"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { COULEUR_ENTITE, COULEUR_EVENEMENT, pointDepuis, type MarqueurCarte } from "@/lib/affichage";
import { chargerLeaflet } from "@/components/leaflet-chargeur";
import { ControleCouches } from "@/components/controle-couches";
import { htmlApercuCarte } from "@/lib/carte-apercu";
import {
  anneeReferenceSujet,
  anneeSnapshotSujet,
  complementVille,
  nomVilleAffiche,
  villesSansDoublon,
} from "@/lib/carte-couches";
import { attribuerCouleurs, type Boite } from "@/lib/couleurs";
import { PANES_CARTE, poserPanesCarte } from "@/lib/panes-carte";
import { chargerCouche, chargerVilles } from "@/lib/donnees";
import { cleCouleur, proprietes } from "@/lib/egypte";
import { boiteGeometrie } from "@/lib/geometrie";
import { htmlInterp } from "@/lib/interp";

export type { MarqueurCarte };

export function CarteGeo({
  annee,
  features,
  sujet,
}: {
  annee: number | null;
  features: readonly MarqueurCarte[];
  sujet?: { debut: number | null; fin: number | null; dates: readonly number[] } | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [frontieres, setFrontieres] = useState(true);
  const [villes, setVilles] = useState(true);
  const [sujetVisible, setSujetVisible] = useState(true);
  const anneeSnapshot = sujet ? anneeSnapshotSujet(sujet.debut ?? sujet.fin ?? 0, sujet.fin ?? sujet.debut ?? 0, sujet.dates) : null;
  const anneeVilles = sujet ? anneeReferenceSujet(sujet.debut, sujet.fin, sujet.dates) : null;
  const cle = JSON.stringify({ annee, features, sujet, frontieres, villes, sujetVisible, anneeSnapshot, anneeVilles });

  const couches = useMemo(
    () => [
      {
        id: "frontieres",
        libelle: anneeSnapshot != null ? `Frontières (${anneeSnapshot})` : "Frontières",
        active: frontieres,
      },
      { id: "villes", libelle: "Villes", active: villes },
      { id: "sujet", libelle: "Entités et événements du sujet", active: sujetVisible },
    ],
    [anneeSnapshot, frontieres, villes, sujetVisible],
  );

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!sujet && features.length === 0) return;
    let detruit = false;
    let carte: { remove: () => void; invalidateSize: () => void } | null = null;
    void (async () => {
      const L = await chargerLeaflet();
      if (detruit || !element.isConnected) return;
      const vue = L.map(element, { attributionControl: true, scrollWheelZoom: false });
      vue.attributionControl?.setPrefix(false);
      poserPanesCarte(vue);
      carte = vue;
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: 13,
      }).addTo(vue);

      const groupe = L.featureGroup();
      const groupeSujet = L.featureGroup();
      const survol = window.matchMedia("(hover: hover)").matches;

      if (sujet && frontieres && anneeSnapshot != null) {
        try {
          const couche = await chargerCouche(anneeSnapshot);
          if (!detruit) {
            const entrees = couche.features.map((feature) => ({
              cle: cleCouleur(proprietes(feature)),
              boite: boiteGeometrie(feature.geometry) as Boite | null,
            }));
            const couleurs = attribuerCouleurs(entrees);
            L.geoJSON(couche, {
              pane: PANES_CARTE.snapshots.nom,
              interactive: false,
              style: (feature) => {
                const props = proprietes(feature as never);
                const couleur = couleurs.get(cleCouleur(props));
                return {
                  color: couleur?.contour ?? "#5c4a3a",
                  weight: 1.1,
                  fillColor: couleur?.remplissage ?? "#e7c9a4",
                  fillOpacity: 0.38,
                };
              },
            }).addTo(vue);
          }
        } catch {
          /* Le fond reste lisible si les frontières manquent. */
        }
      } else if (!sujet && annee != null) {
        try {
          const reponse = await fetch(`/api/couche/${annee}`);
          if (reponse.ok && !detruit) {
            const couche = await reponse.json();
            L.geoJSON(couche, {
              pane: PANES_CARTE.snapshots.nom,
              interactive: false,
              style: { color: "#7c6f64", weight: 1, fillOpacity: 0.12 },
            }).addTo(vue);
          }
        } catch {
          /* Le relief reste lisible si la couche d'époque manque. */
        }
      }

      if (sujet && villes && anneeVilles != null) {
        try {
          const liste = villesSansDoublon(await chargerVilles(anneeVilles), features);
          if (!detruit) {
            for (const ville of liste) {
              const marqueur = L.circleMarker([ville.latitude, ville.longitude], {
                pane: PANES_CARTE.villes.nom,
                radius: 3.5,
                color: "#ffffff",
                weight: 1,
                fillColor: "#4A5568",
                fillOpacity: 0.9,
              });
              const apercu = {
                geojson: null,
                titre: nomVilleAffiche(ville),
                nomComplement: complementVille(ville),
                href: `/entites/${ville.id}`,
                cle: false,
                genre: "entite" as const,
                sousType: "lieu",
                date: ville.dateLibelle,
                resume: ville.descriptionCourte,
              };
              if (survol) marqueur.bindTooltip(htmlInterp(nomVilleAffiche(ville)), { direction: "top", opacity: 0.95 });
              marqueur.bindPopup(htmlApercuCarte(apercu), { closeButton: true, maxWidth: 280 });
              marqueur.on("click", () => marqueur.closeTooltip());
              marqueur.addTo(groupe);
            }
          }
        } catch {
          /* Les points du sujet restent visibles si les villes manquent. */
        }
      }

      if (!sujet || sujetVisible) {
        for (const feature of features) {
          const geo = geometrie(feature);
          if (!geo) continue;
          const couleur = feature.genre === "evenement" ? COULEUR_EVENEMENT : COULEUR_ENTITE;
          const couche = L.geoJSON(geo as never, {
            pane: PANES_CARTE.elements.nom,
            style: {
              color: couleur,
              weight: feature.cle ? 5 : 3,
              fillColor: couleur,
              fillOpacity: 0.28,
            },
            pointToLayer: (_geo, latlng) =>
              L.circleMarker(latlng, {
                pane: PANES_CARTE.elements.nom,
                radius: feature.cle ? 11 : 7,
                color: "#ffffff",
                weight: 2,
                fillColor: couleur,
                fillOpacity: 0.95,
              }),
          });
          if (survol) couche.bindTooltip(htmlInterp(feature.titre), { sticky: true, direction: "top", opacity: 0.95 });
          couche.bindPopup(htmlApercuCarte(feature), { closeButton: true, maxWidth: 280 });
          couche.on("click", () => {
            couche.closeTooltip();
          });
          couche.addTo(groupe);
          couche.addTo(groupeSujet);
        }
      }

      if (detruit) return;
      groupe.addTo(vue);
      const ajuster = () => {
        vue.invalidateSize();
        const cadre = groupeSujet.getLayers().length > 0 ? groupeSujet : groupe;
        if (cadre.getLayers().length === 0) {
          vue.setView([48, 90], 3);
          return;
        }
        const bornes = cadre.getBounds();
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
  }, [cle, annee, features, sujet, frontieres, villes, sujetVisible, anneeSnapshot, anneeVilles]);

  if (!sujet && features.length === 0) return null;
  return (
    <div>
      <div
        ref={ref}
        className="h-80 w-full overflow-hidden rounded-2xl border border-ligne"
        style={{ height: "20rem", minHeight: "20rem" }}
        role="application"
        aria-label="Carte"
      />
      {sujet ? (
        <ControleCouches
          couches={couches}
          onChange={(id, active) => {
            if (id === "frontieres") setFrontieres(active);
            if (id === "villes") setVilles(active);
            if (id === "sujet") setSujetVisible(active);
          }}
        />
      ) : null}
    </div>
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
