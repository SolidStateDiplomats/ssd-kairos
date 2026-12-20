/** Panes Leaflet : les marqueurs restent au-dessus des snapshots, sous les infobulles. */
export const PANES_CARTE = {
  snapshots: { nom: "snapshotsPane", zIndex: 400 },
  villes: { nom: "villesPane", zIndex: 620 },
  elements: { nom: "elementsPane", zIndex: 640 },
} as const;

export const Z_INFOBULLE = 650;
export const Z_POPUP = 700;

type CartePanes = {
  getPane: (nom: string) => HTMLElement | undefined;
  createPane: (nom: string) => HTMLElement;
};

export function poserPanesCarte(carte: CartePanes): void {
  for (const pane of Object.values(PANES_CARTE)) {
    const element = carte.getPane(pane.nom) ?? carte.createPane(pane.nom);
    element.style.zIndex = String(pane.zIndex);
  }
}
