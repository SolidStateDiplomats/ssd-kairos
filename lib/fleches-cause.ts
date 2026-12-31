import { ancreDepuisCurseur, type AncreInfobulle } from "./infobulle-scene.ts";
import {
  contenuInfobulle,
  courbeBezier,
  lienDessinable,
  lienHorsTheme,
  pointeFleche,
  styleLien,
  type LienCause,
} from "./liens-cause.ts";

type Point = { lat: number; lng: number };

type EvenementFleche = {
  originalEvent?: { clientX?: number; clientY?: number };
};

type Couche = {
  on: (evenement: string, suite: (event?: EvenementFleche) => void) => Couche;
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
    titresThemes?: Readonly<Record<string, string>>;
    mobile: boolean;
    reduit: boolean;
    evenementActif: string | null;
    onInfobulle?: (ancre: AncreInfobulle | null) => void;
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
    const contenu = contenuInfobulle(lien, options.themeId, options.titresThemes);
    const trait = L.polyline(latlngs, {
      pane: PANE_FLECHES,
      color: style.couleur,
      weight: style.epaisseur * (options.mobile ? 0.7 : 1) * (hors ? 0.85 : 1),
      opacity: opacite,
      dashArray: style.pointille,
      interactive: true,
      bubblingMouseEvents: false,
    }).addTo(groupe);
    const montrer = (event?: EvenementFleche) => {
      const x = event?.originalEvent?.clientX;
      const y = event?.originalEvent?.clientY;
      if (x == null || y == null) {
        const milieu = latlngs[Math.floor(latlngs.length / 2)];
        if (!milieu) return;
        const point = carte.latLngToLayerPoint({ lat: milieu[0], lng: milieu[1] });
        const cadre = carte.getPane(PANE_FLECHES)?.getBoundingClientRect();
        options.onInfobulle?.(
          ancreDepuisCurseur(contenu, {
            x: (cadre?.left ?? 0) + point.x,
            y: (cadre?.top ?? 0) + point.y,
          }),
        );
        return;
      }
      options.onInfobulle?.(ancreDepuisCurseur(contenu, { x, y }));
    };
    trait.on("mouseover", montrer);
    trait.on("click", montrer);
    trait.on("mouseout", () => options.onInfobulle?.(null));
    const elementTrait = trait.getElement?.();
    if (elementTrait instanceof SVGElement) {
      elementTrait.setAttribute("tabindex", "0");
      elementTrait.addEventListener("focus", () => montrer());
      elementTrait.addEventListener("blur", () => options.onInfobulle?.(null));
    }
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
