"use client";

import { useEffect, useRef, useState } from "react";
import { chargerLeaflet } from "@/components/leaflet-chargeur";
import { anneeChronologiqueLaPlusProche } from "@/lib/annees";
import { attribuerCouleurs, type Boite } from "@/lib/couleurs";
import { nomAffiche, proprietes } from "@/lib/egypte";
import { boiteGeometrie } from "@/lib/geometrie";
import { sansInterp } from "@/lib/interp";
import { PANES_CARTE, poserPanesCarte } from "@/lib/panes-carte";
import {
  PADDING_RECIT,
  ZOOM_MAX_RECIT,
  delaiApparitionRecit,
  delaiLectureRecit,
  dureeVolRecit,
  empriseRecit,
  etapeDepuisUrl,
  etapePrecedente,
  etapeSuivante,
  libelleEtape,
  type PointRecit,
} from "@/lib/recit-theme";
import type { ElementAnnee, VilleCarte } from "@/lib/carte-couches";
import { nomVilleAffiche } from "@/lib/carte-couches";

export type EtapeRecit = {
  id: string;
  titre: string;
  accroche: string | null;
  phrases: string[];
  annee: number | null;
  points: Array<PointRecit & { id: string; titre: string; genre: "entite" | "evenement" }>;
};

export function RecitTheme({
  etapes,
  dates,
}: {
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
}) {
  const [ouvert, setOuvert] = useState(false);
  const [etape, setEtape] = useState(1);
  const [lecture, setLecture] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("recit") === "1" && etapes.length > 0) {
      setOuvert(true);
      setEtape(etapeDepuisUrl(params.get("etape"), etapes.length));
    }
  }, [etapes.length]);

  function ecrireUrl(actif: boolean, numero: number) {
    const url = new URL(window.location.href);
    if (actif) {
      url.searchParams.set("recit", "1");
      url.searchParams.set("etape", String(numero));
    } else {
      url.searchParams.delete("recit");
      url.searchParams.delete("etape");
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  function lancer() {
    setOuvert(true);
    setEtape(1);
    setLecture(true);
    ecrireUrl(true, 1);
  }

  function quitter() {
    setOuvert(false);
    setLecture(false);
    ecrireUrl(false, 1);
  }

  function aller(numero: number) {
    setEtape(numero);
    ecrireUrl(true, numero);
  }

  if (etapes.length === 0) return null;

  return (
    <>
      <p className="mt-6">
        <button type="button" className="rounded-full bg-mer px-4 py-2 text-sm font-medium text-white" onClick={lancer}>
          Lancer le récit
        </button>
      </p>
      {ouvert ? (
        <SceneRecit
          etapes={etapes}
          dates={dates}
          etape={etape}
          lecture={lecture}
          onLecture={setLecture}
          onEtape={aller}
          onQuitter={quitter}
        />
      ) : null}
    </>
  );
}

function SceneRecit({
  etapes,
  dates,
  etape,
  lecture,
  onLecture,
  onEtape,
  onQuitter,
}: {
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
  etape: number;
  lecture: boolean;
  onLecture: (valeur: boolean) => void;
  onEtape: (numero: number) => void;
  onQuitter: () => void;
}) {
  const carteRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const couchesRef = useRef<import("leaflet").LayerGroup | null>(null);
  const premierCadrage = useRef(true);
  const [pret, setPret] = useState(false);
  const [reduit, setReduit] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduit(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const courante = etapes[etape - 1] ?? etapes[0]!;
  const total = etapes.length;
  const texteLu = [courante.accroche, ...courante.phrases].filter(Boolean).join(" ");

  useEffect(() => {
    const element = carteRef.current;
    if (!element) return;
    let detruit = false;
    void chargerLeaflet().then((L) => {
      if (detruit || mapRef.current) return;
      const carte = L.map(element, { attributionControl: true, zoomControl: true, preferCanvas: false });
      carte.attributionControl?.setPrefix(false);
      poserPanesCarte(carte);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: 12,
      }).addTo(carte);
      carte.setView([20, 20], 2);
      couchesRef.current = L.layerGroup().addTo(carte);
      mapRef.current = carte;
      setPret(true);
    });
    return () => {
      detruit = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!pret) return;
    const carte = mapRef.current;
    if (!carte) return;
    const annee = courante.annee == null ? null : (anneeChronologiqueLaPlusProche(courante.annee, dates) ?? courante.annee);
    const controleur = new AbortController();
    void Promise.all([
      annee == null ? Promise.resolve(null) : fetch(`/api/couche/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : null)),
      annee == null ? Promise.resolve([]) : fetch(`/api/villes/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])),
      annee == null ? Promise.resolve([]) : fetch(`/api/explorer/elements/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])),
    ]).then(([couche, villes, elements]) => {
      if (controleur.signal.aborted) return;
      void dessiner(couche, Array.isArray(villes) ? villes : [], Array.isArray(elements) ? elements : [], courante, reduit, premierCadrage);
    });
    return () => controleur.abort();
  }, [pret, courante, dates, reduit]);

  useEffect(() => {
    function surTouche(event: KeyboardEvent) {
      if (event.key === "Escape") onQuitter();
      if (event.key === "ArrowRight") onEtape(etapeSuivante(etape, total));
      if (event.key === "ArrowLeft") onEtape(etapePrecedente(etape, total));
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [etape, total, onEtape, onQuitter]);

  useEffect(() => {
    if (!lecture) return;
    if (etape >= total) {
      onLecture(false);
      return;
    }
    const delai = delaiLectureRecit(texteLu);
    const id = window.setTimeout(() => onEtape(etapeSuivante(etape, total)), delai);
    return () => window.clearTimeout(id);
  }, [lecture, etape, total, texteLu, onEtape, onLecture]);

  async function dessiner(
    couche: { features?: unknown[] } | null,
    villes: VilleCarte[],
    elements: ElementAnnee[],
    sujet: EtapeRecit,
    mouvementReduit: boolean,
    cadrageInitial: { current: boolean },
  ) {
    const L = await chargerLeaflet();
    const carte = mapRef.current;
    const groupe = couchesRef.current;
    if (!carte || !groupe) return;
    groupe.clearLayers();
    if (couche?.features) {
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
          return {
            color: couleur?.contour ?? "#5c4a3a",
            weight: 1,
            fillColor: couleur?.remplissage ?? "#e7c9a4",
            fillOpacity: 0.28,
          };
        },
        onEachFeature: (feature, layer) => {
          const props = proprietes(feature);
          layer.bindTooltip(nomAffiche(props), { direction: "top" });
        },
      }).addTo(groupe);
    }
    const idsSujet = new Set(sujet.points.map((point) => point.id));
    let ordre = 0;
    const poser = (
      lat: number,
      lng: number,
      options: { pane: string; radius: number; fillColor: string; fillOpacity: number; sien: boolean },
      titre: string,
    ) => {
      const marqueur = L.circleMarker([lat, lng], {
        pane: options.pane,
        radius: options.radius,
        color: "#ffffff",
        weight: 1,
        fillColor: options.fillColor,
        fillOpacity: options.sien && !mouvementReduit ? 0 : options.fillOpacity,
      })
        .bindTooltip(titre, { direction: "top" })
        .addTo(groupe);
      if (options.sien && !mouvementReduit) {
        const delai = delaiApparitionRecit(ordre, false);
        ordre += 1;
        window.setTimeout(() => marqueur.setStyle({ fillOpacity: options.fillOpacity }), delai);
      }
    };
    for (const ville of villes) {
      const proche = sujet.points.some((point) => Math.hypot(point.latitude - ville.latitude, point.longitude - ville.longitude) < 0.45);
      poser(ville.latitude, ville.longitude, {
        pane: PANES_CARTE.villes.nom,
        radius: proche ? 6 : 4,
        fillColor: "#4A5568",
        fillOpacity: proche ? 0.95 : 0.22,
        sien: proche,
      }, nomVilleAffiche(ville));
    }
    for (const element of elements) {
      const sien = idsSujet.has(element.id);
      poser(element.latitude, element.longitude, {
        pane: PANES_CARTE.elements.nom,
        radius: sien ? 8 : 5,
        fillColor: element.elementType === "evenement" ? "#b5523b" : "#2f5d8a",
        fillOpacity: sien ? 0.95 : 0.18,
        sien,
      }, sansInterp(element.titre));
    }
    for (const point of sujet.points) {
      if (elements.some((element) => element.id === point.id)) continue;
      poser(point.latitude, point.longitude, {
        pane: PANES_CARTE.elements.nom,
        radius: 8,
        fillColor: point.genre === "evenement" ? "#b5523b" : "#2f5d8a",
        fillOpacity: 0.95,
        sien: true,
      }, sansInterp(point.titre));
    }
    const emprise = empriseRecit(sujet.points);
    const duree = dureeVolRecit(mouvementReduit);
    const anime = duree > 0 && !cadrageInitial.current;
    cadrageInitial.current = false;
    if (emprise.genre === "point") {
      if (anime) carte.flyTo([emprise.latitude, emprise.longitude], emprise.zoom, { duration: duree });
      else carte.setView([emprise.latitude, emprise.longitude], emprise.zoom);
    } else if (emprise.genre === "bornes") {
      const bornes: [[number, number], [number, number]] = [
        [emprise.sud, emprise.ouest],
        [emprise.nord, emprise.est],
      ];
      const options = { padding: [PADDING_RECIT, PADDING_RECIT] as [number, number], maxZoom: ZOOM_MAX_RECIT, duration: duree };
      if (anime) carte.flyToBounds(bornes, options);
      else carte.fitBounds(bornes, options);
    }
    window.setTimeout(() => carte.invalidateSize(), 50);
  }

  return (
    <div className="fixed inset-0 z-[2200] flex flex-col bg-encre" role="dialog" aria-modal="true" aria-label="Récit du thème">
      <div className="flex items-center justify-between gap-2 bg-papier px-3 py-2 text-sm text-encre">
        <p className="font-medium">{libelleEtape(etape, total)}</p>
        <button type="button" className="rounded-full border border-ligne px-3 py-1.5" onClick={onQuitter}>
          Quitter le récit
        </button>
      </div>
      <div ref={carteRef} className="min-h-0 flex-1" role="application" aria-label="Carte du récit" />
      <div className="flex shrink-0 flex-col rounded-t-2xl border-t border-ligne bg-papier text-encre">
        <div className="max-h-[40vh] overflow-y-auto p-4 md:max-h-none">
          <a href={`/sujets/${courante.id}`} className="block">
            <h2 className="font-serif text-2xl">{sansInterp(courante.titre)}</h2>
            {courante.accroche ? <p className="mt-2 text-mute">{sansInterp(courante.accroche)}</p> : null}
            {courante.phrases.map((phrase) => (
              <p key={phrase} className="mt-2 leading-relaxed">
                {phrase}
              </p>
            ))}
          </a>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-ligne px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            className="min-h-11 rounded-full border border-ligne px-4 py-2"
            onClick={() => onEtape(etapePrecedente(etape, total))}
          >
            Précédente
          </button>
          <button type="button" className="min-h-11 rounded-full bg-mer px-4 py-2 text-white" onClick={() => onLecture(!lecture)}>
            {lecture ? "Pause" : "Lecture"}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-full border border-ligne px-4 py-2"
            onClick={() => onEtape(etapeSuivante(etape, total))}
          >
            Suivante
          </button>
        </div>
      </div>
    </div>
  );
}
