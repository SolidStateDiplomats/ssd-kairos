import {
  courbeBezier,
  lienDessinable,
  lienHorsTheme,
  pointeFleche,
  styleLien,
  texteInfobulle,
  type LienCause,
} from "./liens-cause.ts";

type Point = { lat: number; lng: number };

type Couche = {
  bindTooltip: (texte: string, options?: { sticky?: boolean; direction?: string }) => Couche;
  on: (evenement: string, suite: () => void) => Couche;
  addTo: (groupe: Groupe) => Couche;
  getElement?: () => Element | undefined;
};

type Groupe = {
  clearLayers: () => void;
  addTo: (carte: CarteFleches) => Groupe;
};

type CarteFleches = {
  latLngToLayerPoint: (point: Point) => { x: number; y: number };
  layerPointToLatLng: (point: { x: number; y: number }) => Point;
  getPane: (nom: string) => HTMLElement | undefined;
  createPane: (nom: string) => HTMLElement;
};

type LeafletFleches = {
  layerGroup: () => Groupe;
  polyline: (points: Array<[number, number]>, options: Record<string, unknown>) => Couche;
  polygon: (points: Array<[number, number]>, options: Record<string, unknown>) => Couche;
  marker: (point: [number, number], options: Record<string, unknown>) => Couche;
  divIcon: (options: Record<string, unknown>) => unknown;
};

export const PANE_FLECHES = "flechesPane";

export function poserPaneFleches(carte: CarteFleches): void {
  const pane = carte.getPane(PANE_FLECHES) ?? carte.createPane(PANE_FLECHES);
  pane.style.zIndex = "630";
}

export function dessinerFlechesCause(
  L: LeafletFleches,
  carte: CarteFleches,
  groupe: Groupe,
  liens: readonly LienCause[],
  options: {
    themeId: string;
    mobile: boolean;
    reduit: boolean;
    evenementActif: string | null;
    onInfobulle?: (texte: string | null) => void;
  },
): void {
  groupe.clearLayers();
  const dessinables = liens.filter(lienDessinable);
  dessinables.forEach((lien, index) => {
    const depart = carte.latLngToLayerPoint({ lat: lien.sourceLat!, lng: lien.sourceLon! });
    const arrivee = carte.latLngToLayerPoint({ lat: lien.cibleLat!, lng: lien.cibleLon! });
    const decalage = ((index % 5) - 2) * (options.mobile ? 8 : 12);
    const courbe = courbeBezier(depart, arrivee, Math.abs(depart.x - arrivee.x) + Math.abs(depart.y - arrivee.y) < 8 ? 0 : decalage);
    const latlngs = courbe.map((point) => {
      const latlng = carte.layerPointToLatLng(point);
      return [latlng.lat, latlng.lng] as [number, number];
    });
    const style = styleLien(lien.type);
    const hors = lienHorsTheme(lien, options.themeId);
    const touche = options.evenementActif == null || lien.sourceId === options.evenementActif || lien.cibleId === options.evenementActif;
    const opacite = touche ? (hors ? 0.42 : 0.92) : 0.16;
    const trait = L.polyline(latlngs, {
      pane: PANE_FLECHES,
      color: style.couleur,
      weight: style.epaisseur * (options.mobile ? 0.7 : 1),
      opacity: opacite,
      dashArray: style.pointille,
      interactive: true,
    })
      .bindTooltip(texteInfobulle(lien, options.themeId), { sticky: true, direction: "top" })
      .addTo(groupe);
    const montrer = () => options.onInfobulle?.(texteInfobulle(lien, options.themeId));
    trait.on("mouseover", montrer);
    trait.on("click", montrer);
    trait.on("mouseout", () => undefined);
    const pointe = pointeFleche(courbe, options.mobile ? 7 : 9).map((point) => {
      const latlng = carte.layerPointToLatLng(point);
      return [latlng.lat, latlng.lng] as [number, number];
    });
    if (pointe.length === 3) {
      L.polygon(pointe, {
        pane: PANE_FLECHES,
        color: style.couleur,
        weight: 1,
        fillColor: style.couleur,
        fillOpacity: opacite,
        opacity: opacite,
        interactive: false,
      }).addTo(groupe);
    }
    if (hors) {
      const milieu = latlngs[Math.floor(latlngs.length / 2)];
      if (milieu) {
        L.marker(milieu, {
          pane: PANE_FLECHES,
          interactive: false,
          icon: L.divIcon({
            className: "fleche-autre-theme",
            html: "<span>autre thème</span>",
            iconSize: [72, 16],
            iconAnchor: [36, 8],
          }),
        }).addTo(groupe);
      }
    }
    if (!options.reduit) {
      const element = trait.getElement?.();
      if (element instanceof SVGPathElement) {
        const longueur = element.getTotalLength();
        element.style.strokeDasharray = style.pointille ?? `${longueur}`;
        element.style.strokeDashoffset = `${longueur}`;
        element.style.transition = "stroke-dashoffset 700ms ease";
        requestAnimationFrame(() => {
          element.style.strokeDashoffset = "0";
        });
        window.setTimeout(() => {
          element.style.strokeDasharray = style.pointille ?? "";
          element.style.strokeDashoffset = "0";
        }, 740);
      }
    }
  });
}
