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
  etapeSuivante,
  libelleEtape,
  type PointRecit,
} from "@/lib/recit-theme";
import {
  cibleRetourArriere,
  delaiSelonVitesse,
  type EtatScene,
  type MacroRecit,
  type VitesseRecit,
  vitesseSuivante,
} from "@/lib/scene-recit";
import type { ElementAnnee, VilleCarte } from "@/lib/carte-couches";
import { nomVilleAffiche } from "@/lib/carte-couches";

export type EtapeRecit = {
  id: string;
  titre: string;
  accroche: string | null;
  phrases: string[];
  texte: string | null;
  visuelUrl: string | null;
  visuelAlt: string | null;
  causes: MacroRecit[];
  consequences: MacroRecit[];
  annee: number | null;
  points: Array<PointRecit & { id: string; titre: string; genre: "entite" | "evenement"; date: string | null }>;
};

type FicheScene = {
  titre: string;
  date: string | null;
  description: string | null;
  href: string | null;
};

export function RecitTheme({
  titreTheme,
  etapes,
  dates,
}: {
  titreTheme: string;
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
}) {
  const [ouvert, setOuvert] = useState(false);
  const [etat, setEtat] = useState<EtatScene>({
    etape: 1,
    lecture: false,
    vitesse: 1,
    annee: null,
    emprise: null,
    debutEtapeMs: 0,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("recit") === "1" && etapes.length > 0) {
      const numero = etapeDepuisUrl(params.get("etape"), etapes.length);
      setOuvert(true);
      setEtat((courant) => ({ ...courant, etape: numero, annee: etapes[numero - 1]?.annee ?? null, debutEtapeMs: Date.now() }));
    }
  }, [etapes]);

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
    setEtat({
      etape: 1,
      lecture: true,
      vitesse: 1,
      annee: etapes[0]?.annee ?? null,
      emprise: null,
      debutEtapeMs: Date.now(),
    });
    ecrireUrl(true, 1);
    const racine = document.documentElement;
    if (racine.requestFullscreen) void racine.requestFullscreen().catch(() => undefined);
  }

  function quitter() {
    setOuvert(false);
    setEtat((courant) => ({ ...courant, lecture: false }));
    ecrireUrl(false, 1);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }

  function aller(numero: number) {
    setEtat((courant) => ({
      ...courant,
      etape: numero,
      annee: etapes[numero - 1]?.annee ?? null,
      debutEtapeMs: Date.now(),
    }));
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
          titreTheme={titreTheme}
          etapes={etapes}
          dates={dates}
          etat={etat}
          onEtat={setEtat}
          onEtape={aller}
          onQuitter={quitter}
        />
      ) : null}
    </>
  );
}

function SceneRecit({
  titreTheme,
  etapes,
  dates,
  etat,
  onEtat,
  onEtape,
  onQuitter,
}: {
  titreTheme: string;
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
  etat: EtatScene;
  onEtat: (valeur: EtatScene | ((courant: EtatScene) => EtatScene)) => void;
  onEtape: (numero: number) => void;
  onQuitter: () => void;
}) {
  const carteRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const couchesRef = useRef<import("leaflet").LayerGroup | null>(null);
  const premierCadrage = useRef(true);
  const [pret, setPret] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [fiche, setFiche] = useState<FicheScene | null>(null);
  const [detail, setDetail] = useState(false);
  const [reprise, setReprise] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduit(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const courante = etapes[etat.etape - 1] ?? etapes[0]!;
  const total = etapes.length;
  const texteLu = [courante.accroche, ...courante.causes.map((item) => item.titre), ...courante.consequences.map((item) => item.titre)]
    .filter(Boolean)
    .join(" ");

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
    const annee = courante.annee == null ? null : (anneeChronologiqueLaPlusProche(courante.annee, dates) ?? courante.annee);
    const controleur = new AbortController();
    void Promise.all([
      annee == null ? Promise.resolve(null) : fetch(`/api/couche/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : null)),
      annee == null ? Promise.resolve([]) : fetch(`/api/villes/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])),
      annee == null ? Promise.resolve([]) : fetch(`/api/explorer/elements/${annee}`, { signal: controleur.signal }).then((r) => (r.ok ? r.json() : [])),
    ]).then(([couche, villes, elements]) => {
      if (controleur.signal.aborted) return;
      void dessiner(
        couche,
        Array.isArray(villes) ? villes : [],
        Array.isArray(elements) ? elements : [],
        courante,
        reduit,
        etat.vitesse,
        premierCadrage,
      );
    });
    return () => controleur.abort();
  }, [pret, courante, dates, reduit, etat.vitesse, reprise]);

  function ouvrirFiche(suivante: FicheScene) {
    setFiche(suivante);
    onEtat((courant) => ({ ...courant, lecture: false }));
  }

  function retourArriere() {
    const cible = cibleRetourArriere(etat.etape, total, Date.now() - etat.debutEtapeMs);
    if (cible.etape !== etat.etape) onEtape(cible.etape);
    else {
      onEtat((courant) => ({ ...courant, debutEtapeMs: Date.now() }));
      setReprise((n) => n + 1);
    }
  }

  useEffect(() => {
    function surTouche(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (fiche) setFiche(null);
        else if (detail) setDetail(false);
        else onQuitter();
        return;
      }
      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        onEtat((courant) => ({ ...courant, lecture: !courant.lecture }));
      }
      if (event.key === "ArrowRight") onEtape(etapeSuivante(etat.etape, total));
      if (event.key === "ArrowLeft") retourArriere();
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [etat.etape, etat.debutEtapeMs, total, fiche, detail, onEtape, onQuitter, onEtat]);

  useEffect(() => {
    if (!etat.lecture || fiche || detail) return;
    if (etat.etape >= total) {
      onEtat((courant) => ({ ...courant, lecture: false }));
      return;
    }
    const delai = delaiSelonVitesse(delaiLectureRecit(texteLu), etat.vitesse);
    const id = window.setTimeout(() => onEtape(etapeSuivante(etat.etape, total)), delai);
    return () => window.clearTimeout(id);
  }, [etat.lecture, etat.etape, etat.vitesse, etat.debutEtapeMs, total, texteLu, fiche, detail, onEtape, onEtat, reprise]);

  async function dessiner(
    couche: { features?: unknown[] } | null,
    villes: VilleCarte[],
    elements: ElementAnnee[],
    sujet: EtapeRecit,
    mouvementReduit: boolean,
    vitesse: VitesseRecit,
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
      fichePoint: FicheScene,
    ) => {
      const marqueur = L.circleMarker([lat, lng], {
        pane: options.pane,
        radius: options.radius,
        color: "#ffffff",
        weight: 1,
        fillColor: options.fillColor,
        fillOpacity: options.sien && !mouvementReduit ? 0 : options.fillOpacity,
      })
        .bindTooltip(fichePoint.titre, { direction: "top" })
        .addTo(groupe);
      marqueur.on("click", () => ouvrirFiche(fichePoint));
      if (options.sien && !mouvementReduit) {
        const delai = delaiApparitionRecit(ordre, false, vitesse);
        ordre += 1;
        window.setTimeout(() => marqueur.setStyle({ fillOpacity: options.fillOpacity }), delai);
      }
    };
    for (const ville of villes) {
      const proche = sujet.points.some((point) => Math.hypot(point.latitude - ville.latitude, point.longitude - ville.longitude) < 0.45);
      poser(
        ville.latitude,
        ville.longitude,
        {
          pane: PANES_CARTE.villes.nom,
          radius: proche ? 6 : 4,
          fillColor: "#4A5568",
          fillOpacity: proche ? 0.95 : 0.22,
          sien: proche,
        },
        {
          titre: nomVilleAffiche(ville),
          date: ville.dateLibelle,
          description: ville.descriptionCourte,
          href: `/entites/${ville.id}`,
        },
      );
    }
    for (const element of elements) {
      const sien = idsSujet.has(element.id);
      poser(
        element.latitude,
        element.longitude,
        {
          pane: PANES_CARTE.elements.nom,
          radius: sien ? 8 : 5,
          fillColor: element.elementType === "evenement" ? "#b5523b" : "#2f5d8a",
          fillOpacity: sien ? 0.95 : 0.18,
          sien,
        },
        {
          titre: sansInterp(element.titre),
          date: element.dateLibelle,
          description: element.descriptionCourte,
          href: element.elementType === "evenement" ? `/evenements/${element.id}` : `/entites/${element.id}`,
        },
      );
    }
    for (const point of sujet.points) {
      if (elements.some((element) => element.id === point.id)) continue;
      poser(
        point.latitude,
        point.longitude,
        {
          pane: PANES_CARTE.elements.nom,
          radius: 8,
          fillColor: point.genre === "evenement" ? "#b5523b" : "#2f5d8a",
          fillOpacity: 0.95,
          sien: true,
        },
        {
          titre: sansInterp(point.titre),
          date: point.date,
          description: null,
          href: point.genre === "evenement" ? `/evenements/${point.id}` : `/entites/${point.id}`,
        },
      );
    }
    const emprise = empriseRecit(sujet.points);
    if (emprise.genre === "bornes") {
      onEtat((courant) => ({
        ...courant,
        emprise: { sud: emprise.sud, ouest: emprise.ouest, nord: emprise.nord, est: emprise.est },
      }));
    } else if (emprise.genre === "point") {
      onEtat((courant) => ({
        ...courant,
        emprise: { sud: emprise.latitude, ouest: emprise.longitude, nord: emprise.latitude, est: emprise.longitude },
      }));
    }
    const duree = dureeVolRecit(mouvementReduit, vitesse);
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

  const controles = (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="min-h-11 rounded-full border border-white/40 px-4 py-2" onClick={retourArriere}>
        Retour
      </button>
      <button
        type="button"
        className="min-h-11 rounded-full bg-white px-4 py-2 text-encre"
        onClick={() => onEtat((courant) => ({ ...courant, lecture: !courant.lecture }))}
      >
        {etat.lecture ? "Pause" : "Lecture"}
      </button>
      <button type="button" className="min-h-11 rounded-full border border-white/40 px-4 py-2" onClick={() => onEtape(etapeSuivante(etat.etape, total))}>
        Suivante
      </button>
      <button
        type="button"
        className="min-h-11 rounded-full border border-white/40 px-3 py-2"
        onClick={() => onEtat((courant) => ({ ...courant, vitesse: vitesseSuivante(courant.vitesse) }))}
        aria-label="Changer la vitesse"
      >
        ×{String(etat.vitesse).replace(".", ",")}
      </button>
    </div>
  );

  const bandeau = (
    <div className="text-white" data-bandeau-recit>
      {courante.accroche ? <p className="text-base leading-relaxed md:text-lg">{sansInterp(courante.accroche)}</p> : null}
      {courante.causes.length > 0 || courante.consequences.length > 0 ? (
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {courante.causes.length > 0 ? <ColonneMacro titre="Causes" items={courante.causes} /> : null}
          {courante.consequences.length > 0 ? <ColonneMacro titre="Conséquences" items={courante.consequences} /> : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[2200] h-[100dvh] bg-encre text-white" role="dialog" aria-modal="true" aria-label="Récit du thème" data-scene-recit>
      <div ref={carteRef} className="absolute inset-0 max-md:bottom-[42dvh]" role="application" aria-label="Carte du récit" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[2300] flex items-center justify-between gap-3 bg-gradient-to-b from-black/55 to-transparent px-3 py-2 text-sm">
        <p className="pointer-events-auto min-w-0 truncate font-medium">{sansInterp(titreTheme)}</p>
        <p className="pointer-events-auto shrink-0">{libelleEtape(etat.etape, total)}</p>
        <button type="button" className="pointer-events-auto shrink-0 rounded-full border border-white/40 px-3 py-1.5" onClick={onQuitter}>
          Quitter
        </button>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2300] hidden bg-gradient-to-t from-black/75 via-black/45 to-transparent px-6 pb-5 pt-10 md:block">
        <div className="pointer-events-auto mx-auto max-h-[32vh] max-w-4xl overflow-y-auto">
          {bandeau}
        </div>
        <div className="pointer-events-auto mx-auto mt-3 flex max-w-4xl flex-wrap items-center gap-3">
          <button type="button" className="text-sm underline underline-offset-2" onClick={() => setDetail(true)}>
            En savoir plus
          </button>
          {controles}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-[2300] flex max-h-[42dvh] flex-col rounded-t-2xl bg-black/80 md:hidden">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3">{bandeau}</div>
        <div className="shrink-0 border-t border-white/15 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="mb-2 text-sm underline underline-offset-2" onClick={() => setDetail(true)}>
            En savoir plus
          </button>
          {controles}
        </div>
      </div>
      {fiche ? (
        <aside className="absolute right-3 top-14 z-[2400] w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-ligne bg-papier p-4 text-encre shadow-lg" data-fiche-scene>
          <p className="font-serif text-xl">{fiche.titre}</p>
          {fiche.date ? <p className="mt-1 text-sm text-terre">{fiche.date}</p> : null}
          {fiche.description ? <p className="mt-2 text-sm leading-relaxed">{sansInterp(fiche.description)}</p> : null}
          {fiche.href ? (
            <a href={fiche.href} className="mt-3 inline-block text-sm text-mer underline-offset-2 hover:underline">
              Ouvrir la fiche complète
            </a>
          ) : null}
          <button type="button" className="mt-3 block text-sm text-mute" onClick={() => setFiche(null)}>
            Fermer
          </button>
        </aside>
      ) : null}
      {detail ? (
        <div className="absolute inset-y-0 right-0 z-[2400] flex w-full max-w-lg flex-col bg-papier text-encre shadow-xl" data-detail-sujet>
          <div className="flex items-center justify-between border-b border-ligne px-4 py-3">
            <p className="font-serif text-xl">{sansInterp(courante.titre)}</p>
            <button type="button" className="rounded-full border border-ligne px-3 py-1 text-sm" onClick={() => setDetail(false)}>
              Fermer
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {courante.visuelUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={courante.visuelUrl} alt={sansInterp(courante.visuelAlt || courante.titre)} className="mb-4 aspect-video w-full rounded-xl object-contain" />
            ) : null}
            {courante.texte
              ? courante.texte.split(/\n{2,}/).map((bloc) => (
                  <p key={bloc.slice(0, 24)} className="mt-3 leading-relaxed">
                    {sansInterp(bloc)}
                  </p>
                ))
              : null}
            <a href={`/sujets/${courante.id}`} className="mt-4 inline-block text-mer underline-offset-2 hover:underline">
              Ouvrir la fiche complète
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ColonneMacro({ titre, items }: { titre: string; items: readonly MacroRecit[] }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-white/70">{titre}</p>
      <ul className="mt-1 space-y-1">
        {items.map((item) => (
          <li key={item.titre}>
            <p className="text-sm font-medium">{item.titre}</p>
            {item.texte ? <p className="text-sm text-white/85">{item.texte}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
