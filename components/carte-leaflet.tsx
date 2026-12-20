"use client";

import type { Feature, FeatureCollection } from "geojson";
import type { Layer, Map as CarteLeaflet, PathOptions, Renderer } from "leaflet";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SAISON_EN_COURS, empriseSaison } from "@/config/saison";
import { anneeChronologiqueLaPlusProche, formaterAnnee, lienWikipedia } from "@/lib/annees";
import { libelleLicence } from "@/lib/licences";
import { AttributionCarte } from "@/components/attribution-carte";
import { ControleCouches } from "@/components/controle-couches";
import { poserLieuxEpisode } from "@/components/dessiner-lieux-episode";
import "./carte.css";
import { SelecteurAnnees } from "@/components/selecteur-annees";
import { attribuerCouleurs, type Boite } from "@/lib/couleurs";
import { htmlApercuCarte } from "@/lib/carte-apercu";
import { sansInterp } from "@/lib/interp";
import { complementVille, nomVilleAffiche, type ElementAnnee, type VilleCarte } from "@/lib/carte-couches";
import { PANES_CARTE, poserPanesCarte } from "@/lib/panes-carte";
import {
  aMettreEnAvant,
  cleCouleur,
  estEntiteEgyptienne,
  libellePrecision,
  libelleType,
  nomAffiche,
  titreFiche,
  proprietes,
  toponymesHistoriques,
  type ProprietesEntite,
} from "@/lib/egypte";
import { boiteGeometrie } from "@/lib/geometrie";
import {
  MESSAGE_COUCHE_INDISPONIBLE,
  chargerCouche,
  chargerDetailZone,
  chargerElements,
  chargerVilles,
  lireDatesCarte,
  messageRaison,
  type DateCarte,
  type DetailZone,
} from "@/lib/donnees";
import { lieuValide, type LieuMisEnAvant } from "@/lib/mises-en-avant";
import { ecrireParametresCarte } from "@/lib/parametres-carte";
import type { PropsCarte } from "@/lib/types-carte";

type Couche = FeatureCollection;

function echapper(texte: string): string {
  return texte
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function htmlInfobulle(props: ProprietesEntite): string {
  const lignes = [
    `<strong>${echapper(nomAffiche(props))}</strong>`,
    `Type : ${echapper(libelleType(props.type_entite))}`,
  ];
  const precision = libellePrecision(props.precision_frontiere);
  if (precision !== "non renseignée") {
    lignes.push(`Précision de la frontière : ${echapper(precision)}`);
  }
  if (props.from_year != null && props.to_year != null) {
    lignes.push(`Intervalle : ${echapper(formaterAnnee(props.from_year))} – ${echapper(formaterAnnee(props.to_year))}`);
  }
  const wiki = lienWikipedia(props.wikipedia);
  if (wiki) {
    lignes.push(`<a href="${echapper(wiki)}" target="_blank" rel="noreferrer">Wikipédia</a>`);
  }
  return lignes.join("<br />");
}

function styleHydro(feature?: Feature): PathOptions {
  const role = (feature?.properties as { role?: string } | null)?.role;
  if (role === "ocean") return { stroke: false, fillColor: "#1f7eb8", fillOpacity: 0.92 };
  if (role === "nil") return { color: "#0c4f86", weight: 3.2, opacity: 1, lineCap: "round", lineJoin: "round" };
  if (role === "fleuve") return { color: "#2f78ad", weight: 1.05, opacity: 0.9, lineCap: "round", lineJoin: "round" };
  if (role === "lac") return { color: "#1a679c", weight: 0.6, fillColor: "#2a86c4", fillOpacity: 0.9 };
  return { color: "#1a5c8a", weight: 0.9, opacity: 0.8 };
}

async function bibliotheque(): Promise<typeof import("leaflet")> {
  const { chargerLeaflet } = await import("@/components/leaflet-chargeur");
  return chargerLeaflet();
}

let hydroPromise: Promise<Couche[]> | null = null;

function chargerHydrographie(): Promise<Couche[]> {
  if (!hydroPromise) {
    hydroPromise = Promise.all(
      ["oceans", "fleuves", "lacs", "cotes"].map(async (nom) => {
        const reponse = await fetch(`/hydrographie/${nom}.geojson`);
        if (!reponse.ok) throw new Error(nom);
        return (await reponse.json()) as Couche;
      }),
    );
  }
  return hydroPromise;
}

/** À l'ouverture d'un jour, on ne zoome pas plus près qu'une échelle régionale. */
const ZOOM_OUVERTURE_JOUR = 6;

/** Le delta reste en haut du cadre. Assouan est le sud habituel ; la Nubie peut descendre jusqu'à 22°N. */
const NORD_DELTA = 31.6;
const SUD_ASSOUAN = 24.1;
const SUD_NUBIE = 22;
const OUEST_NIL = 28;
const EST_NIL = 34;

function publierZoom(carte: CarteLeaflet, centre?: { lat: number; lng: number }) {
  const conteneur = carte.getContainer();
  conteneur.dataset.zoom = String(carte.getZoom());
  if (centre) conteneur.dataset.centre = `${centre.lat.toFixed(2)},${centre.lng.toFixed(2)}`;
}

/**
 * Vue de la vallée, pas de l'empire.
 * Du delta (31,6°N) à Assouan, ou jusqu'à la zone nubienne de l'épisode sans descendre sous 22°N.
 * Longitude 28°E–34°E. Le rectangle en pointillés reste, lui, le cadre d'épisode.
 */
function empriseNil(bbox: PropsCarte["bbox"]): [number, number, number, number] {
  let sud = SUD_ASSOUAN;
  if (bbox && bbox[1] < SUD_ASSOUAN) sud = Math.max(SUD_NUBIE, bbox[1]);
  return [OUEST_NIL, sud, EST_NIL, NORD_DELTA];
}

/** Rectangle d'épisode s'il est déjà dans la vallée. Un empire entier n'est pas dessiné. */
function empriseDuJour(bbox: PropsCarte["bbox"]): [number, number, number, number] {
  if (!bbox) return empriseNil(undefined);
  const [ouest, sud, est, nord] = bbox;
  const largeur = est - ouest;
  const hauteur = nord - sud;
  const centreLng = (ouest + est) / 2;
  const centreLat = (sud + nord) / 2;
  const dansLaVallee =
    largeur > 0 &&
    hauteur > 0 &&
    largeur <= 8 &&
    hauteur <= 12 &&
    ouest >= OUEST_NIL &&
    est <= EST_NIL &&
    centreLng >= 29 &&
    centreLng <= 34 &&
    centreLat >= SUD_NUBIE &&
    centreLat <= NORD_DELTA;
  if (!dansLaVallee) return empriseNil(bbox);
  return [ouest, sud, est, nord];
}

/** Une tuile du relief est vraiment peinte dans le cadre, pas seulement demandée. */
function fondPeint(carte: CarteLeaflet): boolean {
  const zone = carte.getContainer().getBoundingClientRect();
  if (zone.width < 40 || zone.height < 40) return false;
  const tuiles = carte.getContainer().querySelectorAll<HTMLImageElement>("img.leaflet-tile");
  for (const tuile of tuiles) {
    if (!tuile.complete || tuile.naturalWidth === 0) continue;
    const rect = tuile.getBoundingClientRect();
    if (rect.width < 2) continue;
    if (rect.bottom > zone.top && rect.top < zone.bottom && rect.right > zone.left && rect.left < zone.right) return true;
  }
  return false;
}

function fondEncoreEnVol(carte: CarteLeaflet): boolean {
  const tuiles = carte.getContainer().querySelectorAll<HTMLImageElement>("img.leaflet-tile");
  for (const tuile of tuiles) {
    if (!tuile.complete) return true;
  }
  return false;
}

function ouvrirSurJour(carte: CarteLeaflet, bbox: PropsCarte["bbox"]) {
  const conteneur = carte.getContainer();
  if (conteneur.clientWidth < 40 || conteneur.clientHeight < 40) return;
  carte.invalidateSize();
  const [ouest, sud, est, nord] = empriseNil(bbox);
  const centreLng = (ouest + est) / 2;
  carte.fitBounds(
    [
      [sud, ouest],
      [nord, est],
    ],
    { padding: [28, 28], maxZoom: ZOOM_OUVERTURE_JOUR, animate: false },
  );
  let zoom = carte.getZoom();
  if (nordVisible(carte) > NORD_DELTA + 1.2 && zoom < ZOOM_OUVERTURE_JOUR) zoom += 1;
  const demi = demiLatitude(carte, zoom);
  const lat = NORD_DELTA + 0.4 - demi;
  carte.setView([lat, centreLng], zoom, { animate: false });
  publierZoom(carte, { lat, lng: centreLng });
}

function cadrerSurBoite(carte: CarteLeaflet, bbox: NonNullable<PropsCarte["bbox"]>) {
  const conteneur = carte.getContainer();
  if (conteneur.clientWidth < 40 || conteneur.clientHeight < 40) return;
  carte.invalidateSize();
  carte.fitBounds(
    [
      [bbox[1], bbox[0]],
      [bbox[3], bbox[2]],
    ],
    { padding: [24, 24], animate: false },
  );
  publierZoom(carte);
}

function demiLatitude(carte: CarteLeaflet, zoom: number): number {
  const hauteur = carte.getContainer().clientHeight;
  const echelle = 256 * 2 ** zoom;
  const lat = 28;
  const sinus = Math.sin((lat * Math.PI) / 180);
  const yCentre = (0.5 - Math.log((1 + sinus) / (1 - sinus)) / (4 * Math.PI)) * echelle;
  const nord = (180 / Math.PI) * Math.atan(Math.sinh(Math.PI - (2 * Math.PI * (yCentre - hauteur / 2)) / echelle));
  return nord - lat;
}

function nordVisible(carte: CarteLeaflet): number {
  const zoom = carte.getZoom();
  const lat = carte.getCenter().lat;
  const hauteur = carte.getContainer().clientHeight;
  const echelle = 256 * 2 ** zoom;
  const sinus = Math.sin((lat * Math.PI) / 180);
  const yCentre = (0.5 - Math.log((1 + sinus) / (1 - sinus)) / (4 * Math.PI)) * echelle;
  return (180 / Math.PI) * Math.atan(Math.sinh(Math.PI - (2 * Math.PI * (yCentre - hauteur / 2)) / echelle));
}

function appliquerVue(
  carte: CarteLeaflet,
  bbox: PropsCarte["bbox"],
  centre: PropsCarte["centre"],
  zoom: number | undefined,
  initiale: boolean,
  contexteJour = false,
) {
  if (bbox) {
    if (contexteJour) {
      ouvrirSurJour(carte, bbox);
      return;
    }
    carte.fitBounds(
      [
        [bbox[1], bbox[0]],
        [bbox[3], bbox[2]],
      ],
      { padding: [24, 24], animate: false },
    );
    publierZoom(carte);
    return;
  }
  if (centre) {
    carte.setView([centre.lat, centre.lng], zoom ?? 5, { animate: false });
    return;
  }
  if (initiale) {
    const [ouest, sud, est, nord] = empriseSaison();
    carte.fitBounds(
      [
        [sud, ouest],
        [nord, est],
      ],
      { padding: [24, 24], animate: false },
    );
    publierZoom(carte);
  }
}

export default function CarteInterieure({
  annee,
  bbox,
  centre,
  zoom,
  misesEnAvant = [],
  entitesEnAvant = [],
  miseEnAvantUrl = null,
  synchroniserUrl = false,
  datesInitiales,
  curseur = true,
  empriseLieux = null,
  lieuxEpisode = null,
  referentiels = [],
  className = "",
}: PropsCarte) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carteRef = useRef<CarteLeaflet | null>(null);
  const coucheRef = useRef<Layer | null>(null);
  const villesRef = useRef<Layer | null>(null);
  const entitesRef = useRef<Layer | null>(null);
  const evenementsRef = useRef<Layer | null>(null);
  const renduLieuxRef = useRef<Renderer | null>(null);
  const renduVillesRef = useRef<Renderer | null>(null);
  const renduElementsRef = useRef<Renderer | null>(null);
  const cadreRef = useRef<Layer | null>(null);

  function poserCadre(
    L: Awaited<ReturnType<typeof bibliotheque>>,
    carte: CarteLeaflet,
    emprise: PropsCarte["bbox"],
    montrer: boolean,
  ) {
    if (cadreRef.current) {
      carte.removeLayer(cadreRef.current);
      cadreRef.current = null;
    }
    if (!montrer || !emprise) return;
    const [ouest, sud, est, nord] = emprise;
    cadreRef.current = L.rectangle(
      [
        [sud, ouest],
        [nord, est],
      ],
      {
        pane: "cadre",
        interactive: false,
        color: "#6b5344",
        weight: 1.25,
        dashArray: "4 5",
        fill: false,
        opacity: 0.9,
      },
    ).addTo(carte);
  }
  const lieuxRef = useRef<Layer | null>(null);
  const coucheLieuxRef = useRef<Layer | null>(null);
  const toponymesRef = useRef<Layer | null>(null);
  const choisirRef = useRef<(props: ProprietesEntite) => void>(() => {});
  const anneeUrl = useRef(annee ?? SAISON_EN_COURS.anneeParDefaut);
  const vueInitiale = useRef(false);

  const cleVue = `${annee ?? ""}|${bbox?.join(",") ?? ""}|${centre?.lat ?? ""}|${centre?.lng ?? ""}|${zoom ?? ""}`;
  const [cleAppliquee, setCleAppliquee] = useState(cleVue);
  const [anneeChoisie, setAnneeChoisie] = useState(annee ?? SAISON_EN_COURS.anneeParDefaut);
  const [anneeReportee, setAnneeReportee] = useState<number | null>(null);
  if (cleVue !== cleAppliquee) {
    setCleAppliquee(cleVue);
    if (annee != null) setAnneeChoisie(annee);
  }

  const [dates, setDates] = useState<DateCarte[] | null>(
    datesInitiales && datesInitiales.length > 0 ? [...datesInitiales] : null,
  );
  if (dates && dates.length > 0 && !dates.some((date) => date.annee === anneeChoisie)) {
    const demandee = anneeChoisie;
    setAnneeChoisie(
      anneeChronologiqueLaPlusProche(
        demandee,
        dates.map((date) => date.annee),
      ) ?? dates[0].annee,
    );
    setAnneeReportee(demandee);
  }
  const [raisonDates, setRaisonDates] = useState<string | null>(null);
  const [couche, setCouche] = useState<Couche | null>(null);
  const [villesAnnee, setVillesAnnee] = useState<VilleCarte[]>([]);
  const [elementsAnnee, setElementsAnnee] = useState<ElementAnnee[]>([]);
  const [voirFrontieres, setVoirFrontieres] = useState(true);
  const [voirVilles, setVoirVilles] = useState(true);
  const [voirEntites, setVoirEntites] = useState(true);
  const [voirEvenements, setVoirEvenements] = useState(true);
  const [erreurCouche, setErreurCouche] = useState<string | null>(null);
  const [selection, setSelection] = useState<ProprietesEntite | null>(null);
  const [detail, setDetail] = useState<DetailZone | null>(null);
  const [detailPour, setDetailPour] = useState<string | null>(null);
  const [erreurDetail, setErreurDetail] = useState(false);
  const [tentativeDetail, setTentativeDetail] = useState(0);
  const [prete, setPrete] = useState(false);

  useEffect(() => {
    choisirRef.current = (props) => {
      setSelection(props);
      setDetail(null);
      setDetailPour(null);
      setErreurDetail(false);
    };
    anneeUrl.current = anneeChoisie;
  });

  useEffect(() => {
    const element = conteneur.current;
    if (!element || carteRef.current) return;
    let detruite = false;
    let carte: CarteLeaflet | null = null;
    let observateur: ResizeObserver | null = null;
    let visibilite: IntersectionObserver | null = null;
    let attenteFond = 0;

    void bibliotheque().then((L) => {
      if (detruite || !conteneur.current) return;
      const cadreJour = !curseur && Boolean(bbox || empriseLieux);
      const empriseFixe = empriseLieux ?? null;
      const [ouest, sud, est, nord] = empriseFixe ?? (cadreJour && bbox ? bbox : empriseSaison());
      carte = L.map(conteneur.current, {
        preferCanvas: true,
        attributionControl: false,
        center: [(sud + nord) / 2, (ouest + est) / 2],
        zoom: 4,
        minZoom: cadreJour ? 4 : 2,
        maxZoom: 13,
        zoomControl: true,
      });
      carteRef.current = carte;
      carte.createPane("eau");
      const eau = carte.getPane("eau");
      if (eau) {
        eau.style.zIndex = "250";
        eau.style.pointerEvents = "none";
      }
      carte.createPane("hydro");
      const hydro = carte.getPane("hydro");
      if (hydro) {
        hydro.style.zIndex = "450";
        hydro.style.pointerEvents = "none";
      }
      carte.createPane("cadre");
      const cadre = carte.getPane("cadre");
      if (cadre) {
        cadre.style.zIndex = "470";
        cadre.style.pointerEvents = "none";
      }
      carte.createPane("lieux");
      const lieux = carte.getPane("lieux");
      if (lieux) lieux.style.zIndex = "615";
      poserPanesCarte(carte);
      // SVG : seuls les tracés captent le clic, le canvas des frontières reste cliquable ailleurs.
      renduLieuxRef.current = L.svg({ pane: "lieux" }).addTo(carte);
      renduVillesRef.current = L.svg({ pane: PANES_CARTE.villes.nom }).addTo(carte);
      renduElementsRef.current = L.svg({ pane: PANES_CARTE.elements.nom }).addTo(carte);

      if (empriseFixe) cadrerSurBoite(carte, empriseFixe);
      else appliquerVue(carte, bbox, centre, zoom, true, cadreJour);
      poserCadre(L, carte, cadreJour && bbox && !empriseFixe ? empriseDuJour(bbox) : bbox, !curseur && !empriseFixe);
      const fond = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 13, updateWhenIdle: false },
      ).addTo(carte);
      vueInitiale.current = true;
      carte.on("click", () => setSelection(null));

      void chargerHydrographie()
        .then((couches) => {
          if (detruite || !carte) return;
          for (const donnees of couches) {
            const ocean = donnees.features.some((feature) => feature.properties?.role === "ocean");
            if (ocean) {
              L.geoJSON(donnees, { pane: "eau", interactive: false, style: styleHydro }).addTo(carte);
              continue;
            }
            L.geoJSON(donnees, {
              pane: "hydro",
              interactive: false,
              filter: (feature) => feature.properties?.role === "nil",
              style: { color: "#f4efe4", weight: 6.2, opacity: 0.95, lineCap: "round", lineJoin: "round" },
            }).addTo(carte);
            L.geoJSON(donnees, { pane: "hydro", interactive: false, style: styleHydro }).addTo(carte);
          }
        })
        .catch(() => {
          /* Le relief reste lisible si l'hydrographie locale manque. */
        });
      requestAnimationFrame(() => {
        carte?.invalidateSize();
        requestAnimationFrame(() => carte?.invalidateSize());
      });
      setPrete(true);
      let jourCadre = false;
      let tailleVue = "";
      let essaisFond = 0;
      const revelerFond = () => {
        const vue = carteRef.current;
        if (!vue) return;
        vue.invalidateSize();
        window.clearTimeout(attenteFond);
        attenteFond = window.setTimeout(() => {
          const actuelle = carteRef.current;
          if (!actuelle || detruite || essaisFond >= 3) return;
          if (fondEncoreEnVol(actuelle) || fondPeint(actuelle)) return;
          essaisFond += 1;
          fond.redraw();
        }, 600);
      };
      observateur = new ResizeObserver(() => {
        const vue = carteRef.current;
        if (!vue) return;
        vue.invalidateSize();
        const { width, height } = element.getBoundingClientRect();
        if (width < 40 || height < 40) return;
        const taille = `${Math.round(width)}x${Math.round(height)}`;
        if (cadreJour && (bbox || empriseLieux) && taille !== tailleVue) {
          tailleVue = taille;
          if (empriseLieux) cadrerSurBoite(vue, empriseLieux);
          else if (bbox) ouvrirSurJour(vue, bbox);
          if (!jourCadre && bbox && !empriseLieux) {
            jourCadre = true;
            poserCadre(L, vue, empriseDuJour(bbox), true);
          }
        }
        revelerFond();
      });
      observateur.observe(element);
      visibilite = new IntersectionObserver(
        (entrees) => {
          if (entrees.some((entree) => entree.isIntersecting)) revelerFond();
        },
        { threshold: 0.2 },
      );
      visibilite.observe(element);
    });

    return () => {
      detruite = true;
      window.clearTimeout(attenteFond);
      observateur?.disconnect();
      visibilite?.disconnect();
      carte?.remove();
      carteRef.current = null;
      coucheRef.current = null;
      renduLieuxRef.current = null;
      renduVillesRef.current = null;
      renduElementsRef.current = null;
      cadreRef.current = null;
    };
    // Le fond de carte n'est créé qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !vueInitiale.current) return;
    if (empriseLieux) cadrerSurBoite(carte, empriseLieux);
    else {
      const jour = !curseur && Boolean(bbox);
      appliquerVue(carte, bbox, centre, zoom, false, jour);
    }
    let annule = false;
    void bibliotheque().then((L) => {
      if (annule || !carteRef.current || empriseLieux) return;
      const jour = !curseur && Boolean(bbox);
      poserCadre(L, carteRef.current, jour ? empriseDuJour(bbox) : bbox, jour);
    });
    return () => {
      annule = true;
    };
  }, [cleAppliquee, bbox, centre, zoom, curseur, empriseLieux]);

  useEffect(() => {
    if (dates) return;
    let annule = false;
    void lireDatesCarte().then((resultat) => {
      if (annule) return;
      if (!resultat.ok) {
        setRaisonDates(messageRaison(resultat.raison));
        setDates([]);
        return;
      }
      const liste = resultat.donnees;
      setDates(liste);
      if (!liste.some((date) => date.annee === anneeChoisie)) {
        setAnneeReportee(anneeChoisie);
        setAnneeChoisie(
          anneeChronologiqueLaPlusProche(
            anneeChoisie,
            liste.map((date) => date.annee),
          ) ?? liste[0].annee,
        );
      }
    });
    return () => {
      annule = true;
    };
  }, [dates, anneeChoisie]);

  const dateCourante = dates?.find((date) => date.annee === anneeChoisie) ?? null;
  const cleCouche = String(anneeChoisie);
  const [couchePrete, setCouchePrete] = useState<string | null>(null);
  const [coucheEchouee, setCoucheEchouee] = useState<string | null>(null);
  const chargement = couchePrete !== cleCouche && coucheEchouee !== cleCouche;

  const generation = useRef(0);
  useEffect(() => {
    const controleur = new AbortController();
    const ticket = ++generation.current;
    const cle = cleCouche;
    void chargerCouche(anneeChoisie, controleur.signal)
      .then((donnees) => {
        if (controleur.signal.aborted || ticket !== generation.current) return;
        if (donnees.features.length === 0) {
          setCouche(null);
          setCouchePrete(cle);
          setCoucheEchouee(null);
          setErreurCouche(null);
          return;
        }
        setCouche(donnees);
        setCouchePrete(cle);
        setCoucheEchouee(null);
        setErreurCouche(null);
      })
      .catch(() => {
        if (controleur.signal.aborted || ticket !== generation.current) return;
        setCouche(null);
        setCouchePrete(null);
        setCoucheEchouee(cle);
        setErreurCouche(MESSAGE_COUCHE_INDISPONIBLE);
      });
    return () => controleur.abort();
  }, [anneeChoisie, cleCouche]);

  useEffect(() => {
    if (!dates || !dateCourante || couchePrete !== cleCouche) return;
    const controleur = new AbortController();
    const index = dates.findIndex((date) => date.annee === dateCourante.annee);
    for (const decalage of [-1, 1]) {
      const voisine = dates[index + decalage];
      if (voisine) void chargerCouche(voisine.annee, controleur.signal).catch(() => undefined);
    }
    return () => controleur.abort();
  }, [dates, dateCourante, couchePrete, cleCouche]);

  useEffect(() => {
    const carte = carteRef.current;
    if (!prete || !carte) return;
    if (coucheRef.current) {
      carte.removeLayer(coucheRef.current);
      coucheRef.current = null;
    }
    if (toponymesRef.current) {
      carte.removeLayer(toponymesRef.current);
      toponymesRef.current = null;
    }
    if (!couche || !voirFrontieres) return;
    let annule = false;
    void bibliotheque().then((L) => {
      if (annule || !carteRef.current) return;
      const entrees = couche.features.map((feature) => ({
        cle: cleCouleur(proprietes(feature)),
        boite: boiteGeometrie(feature.geometry) as Boite | null,
      }));
      const couleurs = attribuerCouleurs(entrees);
      const features = [...couche.features].sort((a, b) => {
        const avantA = aMettreEnAvant(proprietes(a), entitesEnAvant) ? 1 : 0;
        const avantB = aMettreEnAvant(proprietes(b), entitesEnAvant) ? 1 : 0;
        return avantA - avantB;
      });
      const groupe = L.geoJSON(
        { type: "FeatureCollection", features } as Couche,
        {
          pane: PANES_CARTE.snapshots.nom,
          style: (feature) => {
            const props = proprietes(feature as Feature);
            const couleur = couleurs.get(cleCouleur(props));
            const avant = aMettreEnAvant(props, entitesEnAvant);
            const egypte = Boolean(props.non_distinguee_dans_source) || estEntiteEgyptienne(props);
            return {
              color: egypte ? "#8a3418" : avant ? "#1a4f86" : (couleur?.contour ?? "#5c4a3a"),
              weight: avant || egypte ? 2.2 : 1.25,
              fillColor: couleur?.remplissage ?? "#e7c9a4",
              fillOpacity: 0.55,
            };
          },
          onEachFeature: (feature, layer) => {
            const props = proprietes(feature);
            layer.bindTooltip(htmlInfobulle(props), { sticky: true, className: "infobulle-empire", opacity: 1 });
            layer.on("click", (evenement) => {
              L.DomEvent.stopPropagation(evenement);
              layer.closeTooltip();
              choisirRef.current(props);
            });
          },
        },
      ).addTo(carteRef.current);
      coucheRef.current = groupe;
      requestAnimationFrame(() => {
        const vue = carteRef.current;
        if (!vue) return;
        vue.invalidateSize();
        if (!curseur && empriseLieux) cadrerSurBoite(vue, empriseLieux);
        else if (!curseur && bbox) ouvrirSurJour(vue, bbox);
      });

      const toponymes = toponymesHistoriques(couche.features);
      if (toponymes.length > 0) {
        const calque = L.layerGroup();
        for (const toponyme of toponymes) {
          L.circleMarker([toponyme.latitude, toponyme.longitude], {
            pane: "lieux",
            ...(renduLieuxRef.current ? { renderer: renduLieuxRef.current } : {}),
            radius: 4,
            color: "#44403c",
            weight: 1,
            fillColor: "#fffcf8",
            fillOpacity: 0.9,
          })
            .bindTooltip(echapper(toponyme.nom), { permanent: true, direction: "top", className: "toponyme-historique" })
            .addTo(calque);
        }
        calque.addTo(carteRef.current);
        toponymesRef.current = calque;
      }
    });
    return () => {
      annule = true;
    };
  }, [couche, entitesEnAvant, prete, curseur, bbox, empriseLieux, voirFrontieres]);

  useEffect(() => {
    const controleur = new AbortController();
    void Promise.all([chargerVilles(anneeChoisie, controleur.signal), chargerElements(anneeChoisie, controleur.signal)])
      .then(([villes, elements]) => {
        if (controleur.signal.aborted) return;
        setVillesAnnee(villes);
        setElementsAnnee(elements);
      })
      .catch(() => {
        if (controleur.signal.aborted) return;
        setVillesAnnee([]);
        setElementsAnnee([]);
      });
    return () => controleur.abort();
  }, [anneeChoisie]);

  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !prete) return;
    for (const ref of [villesRef, entitesRef, evenementsRef]) {
      if (ref.current) {
        carte.removeLayer(ref.current);
        ref.current = null;
      }
    }
    let annule = false;
    void bibliotheque().then((L) => {
      if (annule || !carteRef.current) return;
      const survol = window.matchMedia("(hover: hover)").matches;
      const poser = (
        points: readonly {
          latitude: number;
          longitude: number;
          nom: string;
          apercu: Parameters<typeof htmlApercuCarte>[0];
          couleur: string;
          rayon: number;
        }[],
        pane: string,
        renderer: Renderer | null,
      ) => {
        const groupe = L.layerGroup();
        for (const point of points) {
          const marqueur = L.circleMarker([point.latitude, point.longitude], {
            pane,
            ...(renderer ? { renderer } : {}),
            radius: point.rayon,
            color: "#ffffff",
            weight: 1,
            fillColor: point.couleur,
            fillOpacity: 0.92,
          });
          if (survol) marqueur.bindTooltip(sansInterp(point.nom), { direction: "top", opacity: 0.95 });
          marqueur.bindPopup(htmlApercuCarte(point.apercu), { closeButton: true, maxWidth: 280 });
          marqueur.on("click", (evenement) => {
            L.DomEvent.stopPropagation(evenement);
            marqueur.closeTooltip();
          });
          marqueur.addTo(groupe);
        }
        groupe.addTo(carteRef.current!);
        return groupe;
      };
      if (voirVilles) {
        villesRef.current = poser(
          villesAnnee.map((ville) => ({
            latitude: ville.latitude,
            longitude: ville.longitude,
            nom: nomVilleAffiche(ville),
            couleur: "#4A5568",
            rayon: 3.5,
            apercu: {
              geojson: null,
              titre: nomVilleAffiche(ville),
              nomComplement: complementVille(ville),
              href: `/entites/${ville.id}`,
              cle: false,
              genre: "entite" as const,
              sousType: "lieu",
              date: ville.dateLibelle,
              resume: ville.descriptionCourte,
            },
          })),
          PANES_CARTE.villes.nom,
          renduVillesRef.current,
        );
      }
      if (voirEntites) {
        entitesRef.current = poser(
          elementsAnnee
            .filter((element) => element.elementType === "entite")
            .map((element) => ({
              latitude: element.latitude,
              longitude: element.longitude,
              nom: element.titre,
              couleur: "#2F5D8A",
              rayon: 6,
              apercu: {
                geojson: null,
                titre: element.titre,
                href: `/entites/${element.id}`,
                cle: false,
                genre: "entite" as const,
                sousType: element.entiteType,
                date: element.dateLibelle,
                resume: element.descriptionCourte,
              },
            })),
          PANES_CARTE.elements.nom,
          renduElementsRef.current,
        );
      }
      if (voirEvenements) {
        evenementsRef.current = poser(
          elementsAnnee
            .filter((element) => element.elementType === "evenement")
            .map((element) => ({
              latitude: element.latitude,
              longitude: element.longitude,
              nom: element.titre,
              couleur: "#B5523B",
              rayon: 6,
              apercu: {
                geojson: null,
                titre: element.titre,
                href: `/evenements/${element.id}`,
                cle: false,
                genre: "evenement" as const,
                date: element.dateLibelle,
                resume: element.descriptionCourte,
              },
            })),
          PANES_CARTE.elements.nom,
          renduElementsRef.current,
        );
      }
    });
    return () => {
      annule = true;
    };
  }, [prete, villesAnnee, elementsAnnee, voirVilles, voirEntites, voirEvenements]);

  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !prete) return;
    let annule = false;
    void bibliotheque().then((L) => {
      if (annule || !carteRef.current) return;
      if (coucheLieuxRef.current) {
        carteRef.current.removeLayer(coucheLieuxRef.current);
        coucheLieuxRef.current = null;
      }
      if (!lieuxEpisode) return;
      coucheLieuxRef.current = poserLieuxEpisode(L, carteRef.current, lieuxEpisode);
      if (empriseLieux) cadrerSurBoite(carteRef.current, empriseLieux);
    });
    return () => {
      annule = true;
    };
  }, [lieuxEpisode, prete, empriseLieux]);

  useEffect(() => {
    const carte = carteRef.current;
    if (!carte) return;
    let annule = false;
    void bibliotheque().then((L) => {
      if (annule || !carteRef.current) return;
      if (lieuxRef.current) {
        carteRef.current.removeLayer(lieuxRef.current);
        lieuxRef.current = null;
      }
      const lieux = misesEnAvant.filter(lieuValide);
      if (lieux.length === 0) return;
      const calque = L.layerGroup();
      for (const lieu of lieux) dessinerLieu(L, lieu, renduLieuxRef.current).addTo(calque);
      calque.addTo(carteRef.current);
      lieuxRef.current = calque;
    });
    return () => {
      annule = true;
    };
  }, [misesEnAvant]);

  useEffect(() => {
    if (!selection?.id) return;
    let annule = false;
    const identifiant = selection.id;
    const minuteur = window.setTimeout(() => {
      if (!annule) setErreurDetail(true);
    }, 8000);
    void chargerDetailZone(identifiant).then((valeur) => {
      if (annule) return;
      window.clearTimeout(minuteur);
      setDetail(valeur);
      setDetailPour(identifiant);
      setErreurDetail(valeur == null);
    });
    return () => {
      annule = true;
      window.clearTimeout(minuteur);
    };
  }, [selection, tentativeDetail]);

  useEffect(() => {
    if (!synchroniserUrl) return;
    const carte = carteRef.current;
    if (!carte) return;
    const publier = () => {
      const centreCarte = carte.getCenter();
      const requete = ecrireParametresCarte({
        annee: anneeUrl.current,
        lat: centreCarte.lat,
        lng: centreCarte.lng,
        zoom: carte.getZoom(),
        miseEnAvant: miseEnAvantUrl,
      });
      window.history.replaceState(null, "", `/carte?${requete}`);
    };
    carte.on("moveend", publier);
    publier();
    return () => {
      carte.off("moveend", publier);
    };
  }, [synchroniserUrl, miseEnAvantUrl, anneeChoisie, prete]);

  useEffect(() => {
    function surClavier(evenement: KeyboardEvent) {
      const cible = evenement.target;
      if (!(cible instanceof HTMLElement)) return;
      if (cible.closest("input, textarea, select, .leaflet-container, [data-selecteur]")) return;
      if (evenement.key !== "ArrowLeft" && evenement.key !== "ArrowRight") return;
      if (!dates || dates.length === 0) return;
      const index = dates.findIndex((date) => date.annee === anneeChoisie);
      const suivante = dates[index + (evenement.key === "ArrowLeft" ? -1 : 1)];
      if (!suivante) return;
      evenement.preventDefault();
      setAnneeChoisie(suivante.annee);
      setAnneeReportee(null);
      setSelection(null);
    }
    window.addEventListener("keydown", surClavier);
    return () => window.removeEventListener("keydown", surClavier);
  }, [dates, anneeChoisie]);

  const banniere = (coucheEchouee === cleCouche ? erreurCouche : null) || raisonDates;
  const detailEnCours = Boolean(selection?.id && detailPour !== selection.id);
  const detailCourant = detailPour === selection?.id ? detail : null;
  const wiki = lienWikipedia(detailCourant?.wikipedia ?? selection?.wikipedia);
  const fiche = selection ? titreFiche(selection) : null;
  const typeFiche = selection ? libelleType(selection.type_entite) : "";
  const typeAffiche = typeFiche && typeFiche !== "non renseigné" ? typeFiche : "";
  const intervalle =
    detailCourant?.fromYear != null && detailCourant.toYear != null
      ? `${formaterAnnee(detailCourant.fromYear)} – ${formaterAnnee(detailCourant.toYear)}`
      : "";
  const licence = detailCourant?.sourceLicence ? libelleLicence(detailCourant.sourceLicence) : null;
  useEffect(() => {
    conteneur.current?.classList.toggle("fiche-ouverte", Boolean(selection));
  }, [selection]);
  const note = detailCourant?.noteMethode?.trim() ?? "";

  return (
    <div className={`flex min-h-0 max-w-full flex-col overflow-hidden bg-papier ${className}`} data-carte>
      {banniere ? <p className="border-b border-[#fed7aa] bg-[#fff7ed] px-3 py-2 text-sm text-encre">{banniere}</p> : null}
      {anneeReportee != null ? (
        <p className="px-3 py-1 text-xs text-mute" data-annee-proche>
          Frontières de {formaterAnnee(anneeChoisie)}, la plus proche disponible.
        </p>
      ) : null}
      <div className={`relative min-w-0 flex-1 overflow-hidden ${curseur ? "min-h-[20rem]" : "min-h-0"}`}>
        <div ref={conteneur} className="carte-monde absolute inset-0" role="application" aria-label="Carte des empires" />
        <div className="absolute bottom-2 left-2 z-[1000] max-w-[min(22rem,calc(100%-1rem))] rounded-xl border border-ligne bg-papier/95 px-3 py-2 shadow-sm">
          <ControleCouches
            couches={[
              { id: "frontieres", libelle: "Frontières", active: voirFrontieres },
              { id: "villes", libelle: "Villes", active: voirVilles },
              { id: "entites", libelle: "Entités", active: voirEntites },
              { id: "evenements", libelle: "Événements", active: voirEvenements },
            ]}
            onChange={(id, active) => {
              if (id === "frontieres") setVoirFrontieres(active);
              if (id === "villes") setVoirVilles(active);
              if (id === "entites") setVoirEntites(active);
              if (id === "evenements") setVoirEvenements(active);
            }}
          />
        </div>
        {chargement ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[500]" role="status" aria-live="polite">
            <div className="h-0.5 overflow-hidden bg-[#f3d7c4]">
              <div className="h-full w-1/3 animate-pulse bg-brique" />
            </div>
            <p className="ml-auto mt-2 mr-3 w-fit rounded-full bg-carte/90 px-2 py-0.5 text-xs text-mute shadow-sm">
              Chargement des frontières…
            </p>
          </div>
        ) : null}
        {selection && fiche ? (
          <aside
            data-fiche
            className="fiche-zone absolute top-2 right-2 z-[1100] flex w-[min(22rem,calc(100%-1rem))] flex-col overflow-hidden rounded-xl border border-ligne bg-carte shadow-lg"
          >
            <div className="flex items-start gap-2 px-4 pt-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-lg leading-snug">{fiche.titre}</h2>
                {fiche.nomSource ? (
                  <p className="mt-0.5 text-xs leading-snug text-mute">nom dans la source : {fiche.nomSource}</p>
                ) : null}
              </div>
              <button
                type="button"
                className="shrink-0 px-1 text-lg leading-none text-mute"
                aria-label="Fermer"
                onClick={() => setSelection(null)}
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto px-4 pt-2 pb-4">
              <LigneFiche
                type={typeAffiche}
                intervalle={intervalle}
                wiki={wiki}
                sourceLibelle={detailCourant?.sourceLibelle ?? ""}
                sourceUrl={detailCourant?.sourceUrl ?? ""}
                licence={licence ?? ""}
              />
              {note ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs text-mute">Détails techniques</summary>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-mute">{note}</p>
                </details>
              ) : null}
              {detailEnCours && !erreurDetail ? <p data-detail-etat>Chargement du détail…</p> : null}
              {erreurDetail ? (
                <p className="mt-2 text-sm text-mute" data-detail-etat>
                  {"Le détail n'a pas pu être chargé. "}
                  <button
                    type="button"
                    className="text-brique underline-offset-2 hover:underline"
                    onClick={() => {
                      setDetail(null);
                      setDetailPour(null);
                      setErreurDetail(false);
                      setTentativeDetail((valeur) => valeur + 1);
                    }}
                  >
                    Réessayer
                  </button>
                </p>
              ) : null}
            </div>
          </aside>
        ) : null}
      </div>
      {curseur ? (
        <SelecteurAnnees
          annees={(dates ?? []).map((date) => date.annee)}
          annee={anneeChoisie}
          desactive={!dates || dates.length === 0}
        onChoisir={(valeur) => {
          setAnneeChoisie(valeur);
          setAnneeReportee(null);
          setSelection(null);
        }}
        />
      ) : null}
      <AttributionCarte
        sourceLibelle={dateCourante?.sourceLibelle}
        sourceUrl={dateCourante?.sourceUrl}
        referentiels={referentiels}
      />
    </div>
  );
}

function libelleSourceCourt(valeur: string): string {
  const brut = valeur.trim();
  if (!brut) return "";
  if (/cliopatria/i.test(brut)) return "Cliopatria";
  const tete = brut.split(/\s+[—–-]\s+/)[0]?.trim() ?? brut;
  return tete.length > 42 ? `${tete.slice(0, 40).trim()}…` : tete;
}

function LigneFiche({
  type,
  intervalle,
  wiki,
  sourceLibelle,
  sourceUrl,
  licence,
}: {
  type: string;
  intervalle: string;
  wiki: string | null;
  sourceLibelle: string;
  sourceUrl: string;
  licence: string;
}) {
  const morceaux: { cle: string; noeud: ReactNode }[] = [];
  if (type) morceaux.push({ cle: "type", noeud: type });
  if (intervalle) morceaux.push({ cle: "dates", noeud: intervalle });
  if (wiki) {
    morceaux.push({
      cle: "wiki",
      noeud: (
        <a className="text-brique underline-offset-2 hover:underline" href={wiki} target="_blank" rel="noreferrer">
          Wikipédia
        </a>
      ),
    });
  }
  const sourceCourte = libelleSourceCourt(sourceLibelle);
  if (sourceCourte || sourceUrl) {
    morceaux.push({
      cle: "source",
      noeud: sourceUrl ? (
        <a className="text-brique underline-offset-2 hover:underline" href={sourceUrl} target="_blank" rel="noreferrer">
          {sourceCourte || "Source"}
        </a>
      ) : (
        sourceCourte
      ),
    });
  }
  if (licence) morceaux.push({ cle: "licence", noeud: licence });
  if (morceaux.length === 0) return null;
  return (
    <p data-fiche-ligne className="text-sm leading-snug">
      {morceaux.map((morceau, index) => (
        <span key={morceau.cle}>
          {index > 0 ? " · " : null}
          {morceau.noeud}
        </span>
      ))}
    </p>
  );
}

function dessinerLieu(
  L: Awaited<ReturnType<typeof bibliotheque>>,
  lieu: LieuMisEnAvant,
  renderer: Renderer | null,
): Layer {
  const options = {
    pane: "lieux",
    ...(renderer ? { renderer } : {}),
    color: "#9a3412",
    weight: 2.5,
    fillColor: "#fff7ed",
    fillOpacity: 0.35,
  };
  const etiquette = `<strong>${echapper(lieu.nom)}</strong>${
    lieu.lien ? `<br /><a href="${echapper(lieu.lien)}" target="_blank" rel="noreferrer">Ouvrir</a>` : ""
  }`;
  if (lieu.anneau && lieu.anneau.length >= 3) {
    return L.polygon(
      lieu.anneau.map(([longitude, latitude]) => [latitude, longitude]),
      { ...options, dashArray: "5 4" },
    ).bindTooltip(etiquette, { sticky: true, className: "lieu-semaine" });
  }
  return L.circleMarker([lieu.latitude ?? 0, lieu.longitude ?? 0], { ...options, radius: 8 }).bindTooltip(etiquette, {
    permanent: true,
    direction: "top",
    className: "lieu-semaine",
  });
}
