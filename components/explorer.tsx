"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { chargerLeaflet } from "@/components/leaflet-chargeur";
import { SuiviSujet } from "@/components/suivi-sujet";
import { anneeChronologiqueLaPlusProche, formaterAnnee } from "@/lib/annees";
import { attribuerCouleurs, type Boite } from "@/lib/couleurs";
import { nomAffiche, proprietes } from "@/lib/egypte";
import { boiteGeometrie } from "@/lib/geometrie";
import { sansInterp } from "@/lib/interp";
import { PANES_CARTE, poserPanesCarte } from "@/lib/panes-carte";
import {
  COUCHES_DEFAUT,
  PERIODES_RAPIDES,
  POSITION_ATTRIBUTION_EXPLORER,
  TAGS_EVENEMENT,
  TYPES_ENTITE,
  ONGLET_POINT_MOBILE,
  Z_INDEX_MENU_COUCHES_EXPLORER,
  Z_INDEX_PANNEAU_EXPLORER,
  ciblePanneauExplorer,
  cleGroupe,
  compteursExplorer,
  elementGroupeDepuis,
  elementsVisibles,
  decalerAnnee,
  fenetreTemporelle,
  libelleRetourGroupe,
  lireEtatExplorer,
  nombreCouchesActives,
  ongletsMobileExplorer,
  pasTemporel,
  snapshotVoisin,
  serialiserEtatExplorer,
  type CouchesExplorer,
  type ElementGroupeExplorer,
  type VueElementExplorer,
  type VueExplorer,
  type VueLectureExplorer,
} from "@/lib/explorer";
import type { ElementAnnee, VilleCarte } from "@/lib/carte-couches";
import { nomVilleAffiche } from "@/lib/carte-couches";

type ThemeExplorer = {
  id: string;
  titre: string;
  debutAnnee: number | null;
  finAnnee: number | null;
  sujets: { id: string; titre: string; rang: number | null }[];
};

const COULEURS_TAG: Record<string, string> = {
  politique: "#1f6fa8",
  militaire: "#b5523b",
  economie: "#3f7d58",
  sciences: "#6b4c9a",
  culture: "#b34e39",
  societe: "#5a6e2e",
  nature: "#2f7f8a",
};

export function Explorer({ annees, themes }: { annees: readonly number[]; themes: readonly ThemeExplorer[] }) {
  const carteRef = useRef<HTMLDivElement>(null);
  const menuCouchesRef = useRef<HTMLDivElement>(null);
  const epoquesRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const couchesRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [pret, setPret] = useState(false);
  const defaut = annees.includes(1250) ? 1250 : (annees[Math.floor(annees.length / 2)] ?? 1250);
  const [annee, setAnnee] = useState(defaut);
  const [couches, setCouches] = useState<CouchesExplorer>(COUCHES_DEFAUT);
  const [villes, setVilles] = useState<VilleCarte[]>([]);
  const [elements, setElements] = useState<ElementAnnee[]>([]);
  const [lecture, setLecture] = useState<VueLectureExplorer | null>(null);
  const [elementInspecte, setElementInspecte] = useState<VueElementExplorer | null>(null);
  const [groupeOrigine, setGroupeOrigine] = useState<ElementGroupeExplorer[] | null>(null);
  const [menuCouchesOuvert, setMenuCouchesOuvert] = useState(false);
  const [ongletMobile, setOngletMobile] = useState<"sujet" | "element">("sujet");
  const [etroit, setEtroit] = useState(false);
  const [monte, setMonte] = useState(false);
  const [epoquesOuvert, setEpoquesOuvert] = useState(false);
  const [feuilleGrande, setFeuilleGrande] = useState(false);

  useEffect(() => {
    const etat = lireEtatExplorer(new URLSearchParams(window.location.search), defaut);
    setAnnee(etat.annee);
    setCouches(etat.couches);
  }, [defaut]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const maj = () => setEtroit(media.matches);
    maj();
    setMonte(true);
    media.addEventListener("change", maj);
    return () => media.removeEventListener("change", maj);
  }, []);

  useEffect(() => {
    const element = carteRef.current;
    if (!element) return;
    let detruit = false;
    void chargerLeaflet().then((L) => {
      if (detruit || mapRef.current) return;
      const carte = L.map(element, { attributionControl: false, zoomControl: false, preferCanvas: false });
      L.control.zoom({ position: "bottomleft" }).addTo(carte);
      L.control.attribution({ position: POSITION_ATTRIBUTION_EXPLORER, prefix: false }).addTo(carte);
      poserPanesCarte(carte);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: 12,
      }).addTo(carte);
      const etat = lireEtatExplorer(new URLSearchParams(window.location.search), defaut);
      if (etat.lat != null && etat.lng != null && etat.zoom != null) carte.setView([etat.lat, etat.lng], etat.zoom);
      else carte.setView([30, 20], 3);
      couchesRef.current = L.layerGroup().addTo(carte);
      mapRef.current = carte;
      setPret(true);
    });
    return () => {
      detruit = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [defaut]);

  useEffect(() => {
    if (!pret) return;
    const controleur = new AbortController();
    const attente = window.setTimeout(() => {
      const snapshot = anneeChronologiqueLaPlusProche(annee, annees) ?? annee;
      void Promise.all([
        couches.frontieres ? fetch(`/api/couche/${snapshot}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : null)) : Promise.resolve(null),
        couches.villes ? fetch(`/api/villes/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])) : Promise.resolve([]),
        fetch(`/api/explorer/elements/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])),
      ])
        .then(([couche, listeVilles, listeElements]) => {
          if (controleur.signal.aborted) return;
          setVilles(Array.isArray(listeVilles) ? listeVilles : []);
          setElements(Array.isArray(listeElements) ? listeElements : []);
          void dessiner(couche, Array.isArray(listeVilles) ? listeVilles : [], Array.isArray(listeElements) ? listeElements : []);
        })
        .catch(() => undefined);
    }, 280);
    return () => {
      controleur.abort();
      window.clearTimeout(attente);
    };
  }, [annee, couches, pret, annees]);

  useEffect(() => {
    const carte = mapRef.current;
    if (!carte) return;
    const sauver = () => {
      const centre = carte.getCenter();
      const texte = serialiserEtatExplorer({
        annee,
        couches,
        lat: centre.lat,
        lng: centre.lng,
        zoom: carte.getZoom(),
      });
      window.history.replaceState(null, "", `/explorer?${texte}`);
    };
    carte.on("moveend", sauver);
    sauver();
    return () => {
      carte.off("moveend", sauver);
    };
  }, [annee, couches, pret]);

  useEffect(() => {
    function surTouche(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (menuCouchesOuvert) {
        setMenuCouchesOuvert(false);
        return;
      }
      if (epoquesOuvert) {
        setEpoquesOuvert(false);
        return;
      }
      if (elementInspecte) {
        setElementInspecte(null);
        return;
      }
      if (lecture) setLecture(null);
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [menuCouchesOuvert, epoquesOuvert, elementInspecte, lecture]);

  useEffect(() => {
    if (!menuCouchesOuvert) return;
    function surClic(event: MouseEvent) {
      const cible = event.target as Node;
      if (menuCouchesRef.current?.contains(cible)) return;
      if (cible instanceof Element && cible.closest("#menu-couches-explorateur")) return;
      setMenuCouchesOuvert(false);
    }
    document.addEventListener("mousedown", surClic);
    return () => document.removeEventListener("mousedown", surClic);
  }, [menuCouchesOuvert]);

  useEffect(() => {
    if (!epoquesOuvert) return;
    function surClic(event: MouseEvent) {
      if (!epoquesRef.current?.contains(event.target as Node)) setEpoquesOuvert(false);
    }
    document.addEventListener("mousedown", surClic);
    return () => document.removeEventListener("mousedown", surClic);
  }, [epoquesOuvert]);

  useEffect(() => {
    mapRef.current?.invalidateSize();
  }, [etroit, feuilleGrande, lecture, elementInspecte, pret]);

  const compteurs = useMemo(() => compteursExplorer(elements), [elements]);
  const fenetre = fenetreTemporelle(annee);
  const indexAnnee = Math.max(0, annees.indexOf(anneeChronologiqueLaPlusProche(annee, annees) ?? annee));
  const couchesActives = nombreCouchesActives(couches);
  const ongletsVisibles = ongletsMobileExplorer(lecture != null, elementInspecte != null);

  async function dessiner(couche: { features?: unknown[] } | null, listeVilles: VilleCarte[], listeElements: ElementAnnee[]) {
    const L = await chargerLeaflet();
    const carte = mapRef.current;
    const groupe = couchesRef.current;
    if (!carte || !groupe) return;
    groupe.clearLayers();
    if (couches.frontieres && couche?.features) {
      const features = couche.features as { properties?: Record<string, unknown>; geometry?: unknown }[];
      const couleurs = attribuerCouleurs(
        features.map((feature) => ({
          cle: String(feature.properties?.nom_normalise ?? feature.properties?.nom_source ?? feature.properties?.id ?? ""),
          boite: boiteGeometrie(feature.geometry as never) as Boite | null,
        })),
      );
      L.geoJSON(couche as never, {
        pane: PANES_CARTE.snapshots.nom,
        style: (feature) => {
          const props = proprietes(feature as never);
          const couleur = couleurs.get(String(props.nom_normalise ?? props.nom_source ?? props.id ?? ""));
          return { color: couleur?.contour ?? "#5c4a3a", weight: 1, fillColor: couleur?.remplissage ?? "#e7c9a4", fillOpacity: 0.45 };
        },
        onEachFeature: (feature, layer) => {
          const props = proprietes(feature);
          layer.on("click", (event) => {
            L.DomEvent.stopPropagation(event);
            ouvrirElement({ genre: "zone", id: String(props.id ?? ""), nom: nomAffiche(props), annee });
          });
        },
      }).addTo(groupe);
    }
    const zoom = carte.getZoom();
    const points: {
      lat: number;
      lng: number;
      couleur: string;
      titre: string;
      fiche: ElementGroupeExplorer;
      ouvrir: () => void;
    }[] = [];
    if (couches.villes) {
      for (const ville of listeVilles) {
        points.push({
          lat: ville.latitude,
          lng: ville.longitude,
          couleur: "#4A5568",
          titre: nomVilleAffiche(ville),
          fiche: { id: ville.id, genre: "entite", nom: nomVilleAffiche(ville), typeOuTags: "Lieu", date: ville.dateLibelle },
          ouvrir: () => {
            setGroupeOrigine(null);
            ouvrirFiche({ genre: "entite", id: ville.id });
          },
        });
      }
    }
    for (const element of elementsVisibles(listeElements, couches)) {
      points.push({
        lat: element.latitude,
        lng: element.longitude,
        couleur: element.elementType === "evenement" ? (COULEURS_TAG[element.tags[0] ?? ""] ?? "#b5523b") : "#2f5d8a",
        titre: element.titre,
        fiche: elementGroupeDepuis(element),
        ouvrir: () => {
          setGroupeOrigine(null);
          ouvrirFiche({ genre: element.elementType === "evenement" ? "evenement" : "entite", id: element.id });
        },
      });
    }
    const groupes = new Map<string, typeof points>();
    if (points.length > 40) {
      for (const point of points) {
        const cle = cleGroupe(point.lat, point.lng, zoom);
        const liste = groupes.get(cle) ?? [];
        liste.push(point);
        groupes.set(cle, liste);
      }
    }
    const aDessiner = points.length > 40 ? [...groupes.values()] : points.map((point) => [point]);
    for (const paquet of aDessiner) {
      const premier = paquet[0]!;
      const marqueur = L.circleMarker([premier.lat, premier.lng], {
        pane: premier.titre && couches.villes && paquet.length === 1 && listeVilles.some((ville) => ville.latitude === premier.lat) ? PANES_CARTE.villes.nom : PANES_CARTE.elements.nom,
        radius: paquet.length > 1 ? 11 : 6,
        color: "#ffffff",
        weight: 1,
        fillColor: premier.couleur,
        fillOpacity: 0.92,
        bubblingMouseEvents: false,
      });
      const tactile = window.matchMedia("(pointer: coarse)").matches;
      if (!tactile) {
        marqueur.bindTooltip(paquet.length > 1 ? `${paquet.length} éléments` : sansInterp(premier.titre), { direction: "top", interactive: false });
      }
      const bloquer = (event: import("leaflet").LeafletEvent) => {
        L.DomEvent.stopPropagation(event);
      };
      marqueur.on("mousedown", bloquer);
      marqueur.on("touchstart", bloquer);
      marqueur.on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        if (paquet.length > 1) {
          ouvrirElement({ genre: "groupe", elements: paquet.map((point) => point.fiche) });
        } else premier.ouvrir();
      });
      marqueur.addTo(groupe);
    }
  }

  function ouvrirElement(vue: VueElementExplorer) {
    setGroupeOrigine(vue.genre === "groupe" ? vue.elements : null);
    setElementInspecte(vue);
    setOngletMobile("element");
  }

  function ouvrirFiche(vue: VueElementExplorer) {
    setElementInspecte(vue);
    setOngletMobile("element");
  }

  function ouvrirLecture(vue: VueLectureExplorer) {
    setLecture(vue);
    setOngletMobile("sujet");
    if (vue.genre === "sujet") void explorerContexte(vue.id);
  }

  function ouvrir(vueSuivante: VueExplorer) {
    if (ciblePanneauExplorer(vueSuivante.genre) === "lecture") ouvrirLecture(vueSuivante as VueLectureExplorer);
    else ouvrirElement(vueSuivante as VueElementExplorer);
  }

  function basculerThemes() {
    if (lecture?.genre === "parcours") {
      setLecture(null);
      return;
    }
    setLecture({ genre: "parcours" });
    setOngletMobile("sujet");
  }

  async function explorerContexte(id: string) {
    const reponse = await fetch(`/api/explorer/sujet/${id}`);
    if (!reponse.ok) return;
    const sujet = (await reponse.json()) as { debut?: number; fin?: number; points?: { latitude: number; longitude: number }[] };
    const milieu = typeof sujet.debut === "number" ? sujet.debut : annee;
    setAnnee(anneeChronologiqueLaPlusProche(milieu, annees) ?? milieu);
    setCouches((actuel) => ({ ...actuel, frontieres: true, types: actuel.types.length ? actuel.types : ["lieu", "personne", "peuple", "organisation"], tags: actuel.tags.length ? actuel.tags : TAGS_EVENEMENT.map((tag) => tag.id) }));
    const carte = mapRef.current;
    const L = await chargerLeaflet();
    if (carte && sujet.points && sujet.points.length > 0) {
      const bornes = L.latLngBounds(sujet.points.map((point) => [point.latitude, point.longitude]));
      if (bornes.isValid()) carte.fitBounds(bornes, { padding: [36, 36], maxZoom: 6 });
    }
  }

  const panneauLecture = lecture ? (
    <Panneau
      vue={lecture}
      themes={themes}
      onOuvrir={ouvrir}
      onExplorer={explorerContexte}
      onRemplacer={(suivante) => {
        if (suivante.genre === "sujet") ouvrirLecture(suivante);
      }}
    />
  ) : null;
  const panneauElement = elementInspecte ? (
    <Panneau
      vue={elementInspecte}
      themes={themes}
      onOuvrir={ouvrir}
      onExplorer={explorerContexte}
      onRemplacer={() => undefined}
      groupeOrigine={groupeOrigine}
      onRetourGroupe={() => {
        if (groupeOrigine) ouvrirElement({ genre: "groupe", elements: groupeOrigine });
      }}
      onOuvrirDepuisGroupe={(vue) => ouvrirFiche(vue)}
    />
  ) : null;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        className="carte-explorateur relative min-h-0 flex-1"
        data-lecture={!etroit && lecture ? "ouverte" : undefined}
        data-fiche={!etroit && elementInspecte ? "ouverte" : undefined}
        data-feuille={etroit && (lecture || elementInspecte) ? "ouverte" : undefined}
        data-feuille-grande={etroit && feuilleGrande && (lecture || elementInspecte) ? "oui" : undefined}
      >
        <div ref={carteRef} className="absolute inset-0" role="application" aria-label="Carte de l'explorateur" />
        <div
          ref={menuCouchesRef}
          className={`absolute top-2 z-[2000] flex flex-col items-start gap-2 ${!etroit && lecture ? "left-[26.75rem]" : "left-2"}`}
          style={{ zIndex: Z_INDEX_MENU_COUCHES_EXPLORER }}
        >
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-full border border-ligne bg-papier/95 px-3 py-1 text-sm text-encre shadow-sm"
              aria-expanded={menuCouchesOuvert}
              aria-controls="menu-couches-explorateur"
              onClick={() => setMenuCouchesOuvert((ouvert) => !ouvert)}
            >
              Couches ({couchesActives})
            </button>
            <button
              type="button"
              className="rounded-full border border-ligne bg-papier/95 px-3 py-1 text-sm text-encre shadow-sm"
              aria-pressed={lecture != null}
              onClick={basculerThemes}
            >
              Thèmes
            </button>
          </div>
          {menuCouchesOuvert && !etroit ? (
            <div
              id="menu-couches-explorateur"
              className="max-h-[min(60vh,28rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-ligne bg-papier p-3 text-sm text-encre shadow-lg"
            >
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={couches.frontieres} onChange={(e) => setCouches({ ...couches, frontieres: e.target.checked })} />
                  Frontières
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={couches.villes} onChange={(e) => setCouches({ ...couches, villes: e.target.checked })} />
                  Villes <span className="text-mute">{villes.length}</span>
                </label>
                {TAGS_EVENEMENT.map((tag) => (
                  <label key={tag.id} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={couches.tags.includes(tag.id)}
                      onChange={(e) =>
                        setCouches({
                          ...couches,
                          tags: e.target.checked ? [...couches.tags, tag.id] : couches.tags.filter((id) => id !== tag.id),
                        })
                      }
                    />
                    {tag.libelle} <span className="text-mute">{compteurs.tags[tag.id] ?? 0}</span>
                  </label>
                ))}
                {TYPES_ENTITE.map((type) => (
                  <label key={type.id} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={couches.types.includes(type.id)}
                      onChange={(e) =>
                        setCouches({
                          ...couches,
                          types: e.target.checked ? [...couches.types, type.id] : couches.types.filter((id) => id !== type.id),
                        })
                      }
                    />
                    {type.libelle} <span className="text-mute">{compteurs.types[type.id] ?? 0}</span>
                  </label>
                ))}
              </div>
              {compteurs.evenementsSansTag > 0 && TAGS_EVENEMENT.every((tag) => (compteurs.tags[tag.id] ?? 0) === 0) ? (
                <p className="mt-2 text-xs text-mute">Les tags thématiques des événements arrivent progressivement.</p>
              ) : null}
            </div>
          ) : null}
        </div>
        {monte && !etroit && lecture ? (
          <aside
            className="absolute inset-y-0 left-0 z-[1200] w-[26rem] overflow-y-auto border-r border-ligne bg-papier p-4 text-encre shadow-lg"
            style={{ zIndex: Z_INDEX_PANNEAU_EXPLORER }}
          >
            <div className="mb-3 flex items-center justify-end">
              <button type="button" aria-label="Fermer le sujet" className="text-lg" onClick={() => setLecture(null)}>
                ×
              </button>
            </div>
            {panneauLecture}
          </aside>
        ) : null}
        {monte && !etroit && elementInspecte ? (
          <aside
            className="absolute top-14 right-2 bottom-2 z-[1200] w-[22rem] max-w-[calc(100%-1rem)] overflow-y-auto rounded-2xl border border-ligne bg-papier p-4 text-encre shadow-lg"
            style={{ zIndex: Z_INDEX_PANNEAU_EXPLORER }}
          >
            <div className="mb-3 flex items-center justify-end">
              <button type="button" aria-label="Fermer l'élément" className="text-lg" onClick={() => setElementInspecte(null)}>
                ×
              </button>
            </div>
            {panneauElement}
          </aside>
        ) : null}
        {monte && etroit && (lecture || elementInspecte) ? (
          <aside
            className={`absolute inset-x-0 bottom-0 overflow-y-auto rounded-t-2xl border border-ligne bg-papier p-4 text-encre shadow-lg ${feuilleGrande ? "top-2 z-[2000]" : "top-[46%] z-[1200]"}`}
            style={{ zIndex: feuilleGrande ? Z_INDEX_MENU_COUCHES_EXPLORER : Z_INDEX_PANNEAU_EXPLORER }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              {ongletsVisibles ? (
                <div className="flex gap-1" role="tablist" aria-label="Sujet ou point">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={ongletMobile === "sujet"}
                    className={`rounded-full px-3 py-1 text-sm ${ongletMobile === "sujet" ? "bg-mer text-white" : "border border-ligne"}`}
                    onClick={() => setOngletMobile("sujet")}
                  >
                    Sujet
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={ongletMobile === "element"}
                    className={`rounded-full px-3 py-1 text-sm ${ongletMobile === "element" ? "bg-mer text-white" : "border border-ligne"}`}
                    onClick={() => setOngletMobile("element")}
                  >
                    {ONGLET_POINT_MOBILE}
                  </button>
                </div>
              ) : (
                <p className="truncate font-medium">
                  {lecture?.genre === "parcours" ? "Parcours & Thèmes" : lecture ? "Sujet" : elementInspecte?.genre === "zone" ? elementInspecte.nom : "Point"}
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={feuilleGrande ? "Réduire" : "Agrandir"}
                  className="rounded-full border border-ligne px-2 py-0.5 text-sm"
                  onClick={() => setFeuilleGrande((valeur) => !valeur)}
                >
                  {feuilleGrande ? "Réduire" : "Agrandir"}
                </button>
                <button
                  type="button"
                  aria-label={ongletsVisibles && ongletMobile === "element" ? "Fermer le point" : "Fermer"}
                  className="text-lg"
                  onClick={() => {
                    if (ongletsVisibles && ongletMobile === "element") setElementInspecte(null);
                    else if (ongletsVisibles) setLecture(null);
                    else if (elementInspecte) setElementInspecte(null);
                    else setLecture(null);
                  }}
                >
                  ×
                </button>
              </div>
            </div>
            <div className={ongletsVisibles && ongletMobile !== "sujet" ? "hidden" : undefined}>{panneauLecture}</div>
            <div className={ongletsVisibles && ongletMobile !== "element" ? "hidden" : undefined}>{panneauElement}</div>
          </aside>
        ) : null}
        {monte && etroit && menuCouchesOuvert ? (
          <div className="fixed inset-0 z-[2100] bg-encre/35" onClick={() => setMenuCouchesOuvert(false)}>
            <div
              id="menu-couches-explorateur"
              className="absolute inset-x-3 top-16 bottom-24 overflow-y-auto rounded-2xl border border-ligne bg-papier p-4 text-sm text-encre shadow-lg"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="font-medium">Couches ({couchesActives})</p>
                <button type="button" aria-label="Fermer les couches" className="text-lg" onClick={() => setMenuCouchesOuvert(false)}>
                  ×
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={couches.frontieres} onChange={(e) => setCouches({ ...couches, frontieres: e.target.checked })} />
                  Frontières
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={couches.villes} onChange={(e) => setCouches({ ...couches, villes: e.target.checked })} />
                  Villes <span className="text-mute">{villes.length}</span>
                </label>
                {TAGS_EVENEMENT.map((tag) => (
                  <label key={tag.id} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={couches.tags.includes(tag.id)}
                      onChange={(e) =>
                        setCouches({
                          ...couches,
                          tags: e.target.checked ? [...couches.tags, tag.id] : couches.tags.filter((id) => id !== tag.id),
                        })
                      }
                    />
                    {tag.libelle} <span className="text-mute">{compteurs.tags[tag.id] ?? 0}</span>
                  </label>
                ))}
                {TYPES_ENTITE.map((type) => (
                  <label key={type.id} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={couches.types.includes(type.id)}
                      onChange={(e) =>
                        setCouches({
                          ...couches,
                          types: e.target.checked ? [...couches.types, type.id] : couches.types.filter((id) => id !== type.id),
                        })
                      }
                    />
                    {type.libelle} <span className="text-mute">{compteurs.types[type.id] ?? 0}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <div className="z-[500] hidden shrink-0 border-t border-ligne bg-papier px-3 py-2 text-sm text-encre md:block">
        <div className="flex flex-wrap gap-2">
          {PERIODES_RAPIDES.map((periode) => (
            <button key={periode.id} type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(anneeChronologiqueLaPlusProche(periode.annee, annees) ?? periode.annee)}>
              {periode.libelle}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(snapshotVoisin(annees, annee, -1))}>
            Snapshot précédent
          </button>
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, -pasTemporel(annee).grand))}>
            −{pasTemporel(annee).grand}
          </button>
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, -pasTemporel(annee).petit))}>
            −{pasTemporel(annee).petit}
          </button>
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, pasTemporel(annee).petit))}>
            +{pasTemporel(annee).petit}
          </button>
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, pasTemporel(annee).grand))}>
            +{pasTemporel(annee).grand}
          </button>
          <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(snapshotVoisin(annees, annee, 1))}>
            Snapshot suivant
          </button>
        </div>
        <label className="mt-2 block">
          {formaterAnnee(annee)} · fenêtre ±{fenetre} ans
          <input
            className="curseur-annees mt-1"
            type="range"
            min={0}
            max={Math.max(0, annees.length - 1)}
            value={indexAnnee}
            onChange={(event) => setAnnee(annees[Number(event.target.value)] ?? annee)}
          />
        </label>
      </div>
      <div ref={epoquesRef} className="relative z-[500] shrink-0 border-t border-ligne bg-papier px-3 py-1.5 text-sm text-encre md:hidden">
        {epoquesOuvert ? (
          <div className="absolute right-2 bottom-full z-[2000] mb-1 w-[min(20rem,calc(100vw-1rem))] rounded-2xl border border-ligne bg-papier p-3 shadow-lg">
            <div className="flex flex-wrap gap-2">
              {PERIODES_RAPIDES.map((periode) => (
                <button
                  key={periode.id}
                  type="button"
                  className="rounded-full border border-ligne px-2 py-0.5"
                  onClick={() => {
                    setAnnee(anneeChronologiqueLaPlusProche(periode.annee, annees) ?? periode.annee);
                    setEpoquesOuvert(false);
                  }}
                >
                  {periode.libelle}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, -pasTemporel(annee).grand))}>
                −{pasTemporel(annee).grand}
              </button>
              <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, -pasTemporel(annee).petit))}>
                −{pasTemporel(annee).petit}
              </button>
              <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, pasTemporel(annee).petit))}>
                +{pasTemporel(annee).petit}
              </button>
              <button type="button" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(decalerAnnee(annees, annee, pasTemporel(annee).grand))}>
                +{pasTemporel(annee).grand}
              </button>
            </div>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Snapshot précédent" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(snapshotVoisin(annees, annee, -1))}>
            ‹
          </button>
          <p className="min-w-0 flex-1 text-center font-medium">{formaterAnnee(annee)}</p>
          <button type="button" aria-label="Snapshot suivant" className="rounded-full border border-ligne px-2 py-0.5" onClick={() => setAnnee(snapshotVoisin(annees, annee, 1))}>
            ›
          </button>
          <button
            type="button"
            className="rounded-full border border-ligne px-2 py-0.5"
            aria-expanded={epoquesOuvert}
            onClick={() => setEpoquesOuvert((valeur) => !valeur)}
          >
            Époques
          </button>
        </div>
        <input
          className="curseur-annees-mobile mt-1"
          type="range"
          min={0}
          max={Math.max(0, annees.length - 1)}
          value={indexAnnee}
          aria-label="Année"
          onChange={(event) => setAnnee(annees[Number(event.target.value)] ?? annee)}
        />
      </div>
    </div>
  );
}

function Panneau({
  vue,
  themes,
  onOuvrir,
  onExplorer,
  onRemplacer,
  groupeOrigine,
  onRetourGroupe,
  onOuvrirDepuisGroupe,
}: {
  vue: VueExplorer;
  themes: readonly ThemeExplorer[];
  onOuvrir: (vue: VueExplorer) => void;
  onExplorer: (id: string) => void;
  onRemplacer: (vue: VueLectureExplorer) => void;
  groupeOrigine?: ElementGroupeExplorer[] | null;
  onRetourGroupe?: () => void;
  onOuvrirDepuisGroupe?: (vue: VueElementExplorer) => void;
}) {
  const [donnees, setDonnees] = useState<Record<string, unknown> | null>(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    if (vue.genre === "parcours" || vue.genre === "zone" || vue.genre === "groupe") {
      setDonnees(null);
      return;
    }
    setErreur(false);
    setDonnees(null);
    const chemin = vue.genre === "sujet" ? `/api/explorer/sujet/${vue.id}` : `/api/explorer/${vue.genre}/${vue.id}`;
    void fetch(chemin)
      .then(async (reponse) => {
        if (!reponse.ok) throw new Error("fiche");
        setDonnees((await reponse.json()) as Record<string, unknown>);
      })
      .catch(() => setErreur(true));
  }, [vue]);

  if (vue.genre === "parcours") {
    return (
      <div>
        <h2 className="font-serif text-2xl">Parcours & Thèmes</h2>
        <ul className="mt-3 space-y-3">
          {themes.map((theme) => {
            const sujets = [...theme.sujets].sort((a, b) => (a.rang ?? 999) - (b.rang ?? 999));
            const premier = sujets[0];
            return (
              <li key={theme.id} className="rounded-xl border border-ligne px-3 py-2">
                <p className="font-medium">{sansInterp(theme.titre)}</p>
                <p className="text-sm text-mute">{plageTheme(theme.debutAnnee, theme.finAnnee)}</p>
                {premier ? (
                  <button type="button" className="mt-2 rounded-full bg-mer px-3 py-1 text-sm text-white" onClick={() => onOuvrir({ genre: "sujet", id: premier.id })}>
                    Explorer
                  </button>
                ) : null}
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-mer">Sujets ({sujets.length})</summary>
                  <ul className="mt-1 space-y-1 text-sm">
                    {sujets.map((sujet) => (
                      <li key={sujet.id}>
                        <button type="button" className="text-left text-mer underline-offset-2 hover:underline" onClick={() => onOuvrir({ genre: "sujet", id: sujet.id })}>
                          {sujet.rang != null ? `Sujet ${sujet.rang} · ` : ""}
                          {sansInterp(sujet.titre)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  if (vue.genre === "zone") {
    return (
      <div>
        <h2 className="font-serif text-2xl">{vue.nom}</h2>
        <p className="mt-2 text-sm text-mute">Frontière en {formaterAnnee(vue.annee)}</p>
      </div>
    );
  }
  if (vue.genre === "groupe") {
    return (
      <div>
        <h2 className="font-serif text-2xl">{vue.elements.length} éléments</h2>
        <ul className="mt-3 space-y-2">
          {vue.elements.map((element) => (
            <li key={`${element.genre}-${element.id}`}>
              <button
                type="button"
                className="w-full rounded-xl border border-ligne px-3 py-2 text-left"
                onClick={() => (onOuvrirDepuisGroupe ?? onOuvrir)({ genre: element.genre, id: element.id })}
              >
                <span className="block font-medium text-mer">{sansInterp(element.nom)}</span>
                <span className="mt-0.5 block text-sm text-mute">
                  {[element.typeOuTags, element.date].filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const retourGroupe =
    groupeOrigine && groupeOrigine.length > 1 ? (
      <button type="button" className="mb-3 text-sm text-mer" onClick={() => onRetourGroupe?.()}>
        {libelleRetourGroupe(groupeOrigine.length)}
      </button>
    ) : null;
  if (erreur) {
    return (
      <div>
        {retourGroupe}
        <p>Fiche indisponible.</p>
      </div>
    );
  }
  if (!donnees) {
    return (
      <div>
        {retourGroupe}
        <p className="text-mute">Chargement…</p>
      </div>
    );
  }
  if (vue.genre === "sujet") {
    const entites = Array.isArray(donnees.entites) ? (donnees.entites as { id: string; titre: string }[]) : [];
    const evenements = Array.isArray(donnees.evenements) ? (donnees.evenements as { id: string; titre: string }[]) : [];
    const theme = themes.find((item) => item.sujets.some((sujet) => sujet.id === vue.id));
    const sujets = [...(theme?.sujets ?? [])].sort((a, b) => (a.rang ?? 999) - (b.rang ?? 999));
    const index = sujets.findIndex((sujet) => sujet.id === vue.id);
    return (
      <div>
        <NavigationSujetExplorer index={index} total={sujets.length} precedent={sujets[index - 1]?.id} suivant={sujets[index + 1]?.id} onAller={(id) => onRemplacer({ genre: "sujet", id })} />
        {typeof donnees.visuel === "string" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={donnees.visuel} alt="" className="aspect-video w-full rounded-xl object-cover" />
        ) : null}
        <h2 className="mt-3 font-serif text-2xl">{sansInterp(String(donnees.titre ?? ""))}</h2>
        <SuiviSujet
          id={vue.id}
          titre={String(donnees.titre ?? "")}
          themeId={typeof donnees.themeId === "string" ? donnees.themeId : ""}
          themeTitre={typeof donnees.themeTitre === "string" ? donnees.themeTitre : ""}
        />
        {typeof donnees.texte === "string" ? <p className="mt-3 whitespace-pre-line leading-relaxed">{sansInterp(donnees.texte)}</p> : null}
        <Macros titre="Causes" valeur={donnees.causes} />
        <Macros titre="Conséquences" valeur={donnees.consequences} />
        <details className="mt-4 rounded-xl border border-ligne px-3 py-2">
          <summary>Entités liées ({entites.length})</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {entites.map((item) => (
              <li key={item.id}>
                <button type="button" className="text-mer" onClick={() => onOuvrir({ genre: "entite", id: item.id })}>
                  {sansInterp(item.titre)}
                </button>
              </li>
            ))}
          </ul>
        </details>
        <details className="mt-2 rounded-xl border border-ligne px-3 py-2">
          <summary>Événements liés ({evenements.length})</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {evenements.map((item) => (
              <li key={item.id}>
                <button type="button" className="text-mer" onClick={() => onOuvrir({ genre: "evenement", id: item.id })}>
                  {sansInterp(item.titre)}
                </button>
              </li>
            ))}
          </ul>
        </details>
        <button type="button" className="mt-4 rounded-full bg-mer px-3 py-1.5 text-sm text-white" onClick={() => onExplorer(vue.id)}>
          Explorer ce contexte sur la carte
        </button>
        <div className="mt-4">
          <NavigationSujetExplorer index={index} total={sujets.length} precedent={sujets[index - 1]?.id} suivant={sujets[index + 1]?.id} onAller={(id) => onRemplacer({ genre: "sujet", id })} />
        </div>
      </div>
    );
  }
  const sujets = Array.isArray(donnees.sujets) ? (donnees.sujets as { id: string; titre: string }[]) : [];
  return (
    <div>
      {retourGroupe}
      <h2 className="font-serif text-2xl">{sansInterp(String(donnees.titre ?? ""))}</h2>
      {typeof donnees.type === "string" ? <p className="text-sm text-terre">{donnees.type}</p> : null}
      {typeof donnees.date === "string" ? <p className="text-sm text-mute">{donnees.date}</p> : null}
      {Array.isArray(donnees.tags) && donnees.tags.length > 0 ? (
        <p className="mt-1 text-sm">{(donnees.tags as string[]).map((tag) => TAGS_EVENEMENT.find((item) => item.id === tag)?.libelle ?? tag).join(" · ")}</p>
      ) : null}
      {typeof donnees.lieu === "string" ? <p className="text-sm text-mute">{donnees.lieu}</p> : null}
      {typeof donnees.description === "string" ? <p className="mt-3 leading-relaxed">{sansInterp(donnees.description)}</p> : null}
      {Array.isArray(donnees.noms) && donnees.noms.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {(donnees.noms as { nom: string; periode: string | null; langue: string | null }[]).map((nom) => (
            <li key={nom.nom}>
              {nom.nom}
              {nom.periode || nom.langue ? <span className="text-mute"> · {[nom.periode, nom.langue].filter(Boolean).join(" · ")}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {typeof donnees.wikidata === "string" ? (
        <p className="mt-2 text-sm">
          <a className="text-mer" href={`https://www.wikidata.org/wiki/${donnees.wikidata}`}>
            Wikidata
          </a>
        </p>
      ) : null}
      {sujets.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {sujets.map((sujet) => (
            <li key={sujet.id}>
              <button type="button" className="text-mer" onClick={() => onOuvrir({ genre: "sujet", id: sujet.id })}>
                {sansInterp(sujet.titre)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function plageTheme(debut: number | null, fin: number | null): string {
  if (debut == null && fin == null) return "";
  if (debut != null && fin != null) return `${formaterAnnee(debut)} à ${formaterAnnee(fin)}`;
  return formaterAnnee(debut ?? fin ?? 0);
}

function NavigationSujetExplorer({
  index,
  total,
  precedent,
  suivant,
  onAller,
}: {
  index: number;
  total: number;
  precedent?: string;
  suivant?: string;
  onAller: (id: string) => void;
}) {
  if (total === 0 || index < 0) return null;
  return (
    <div className="mb-3 flex items-center justify-between gap-2 text-sm">
      {precedent ? (
        <button type="button" className="text-mer" onClick={() => onAller(precedent)}>
          Sujet précédent
        </button>
      ) : (
        <span className="text-mute">Sujet précédent</span>
      )}
      <span>
        Sujet {index + 1} / {total}
      </span>
      {suivant ? (
        <button type="button" className="text-mer" onClick={() => onAller(suivant)}>
          Sujet suivant
        </button>
      ) : (
        <span className="text-mute">Sujet suivant</span>
      )}
    </div>
  );
}

function Macros({ titre, valeur }: { titre: string; valeur: unknown }) {
  if (!Array.isArray(valeur) || valeur.length === 0) return null;
  return (
    <section className="mt-3">
      <h3 className="font-serif text-lg">{titre}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {valeur.map((item, index) => {
          const ligne = item && typeof item === "object" ? (item as { titre?: unknown; texte?: unknown }) : null;
          const texte = typeof item === "string" ? item : typeof ligne?.titre === "string" ? ligne.titre : null;
          if (!texte) return null;
          return <li key={`${texte}-${index}`}>{sansInterp(texte)}</li>;
        })}
      </ul>
    </section>
  );
}
