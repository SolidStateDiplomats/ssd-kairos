"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
  ZOOM_NATIF_RELIEF,
  delaiApparitionRecit,
  delaiLectureRecit,
  dureeVolRecit,
  empriseRecit,
  etapeDepuisUrl,
  etapeSuivante,
  libelleEtape,
  zoomRecentrageEvenement,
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
import { FriseWhen } from "@/components/frise-when";
import {
  ListeActeurs,
  ListeEvenements,
  OngletsMobile,
  PanneauWhoWhat,
  type OngletPanneau,
  type PlanMobile,
} from "@/components/panneaux-recit";
import { anneeLectureEtape, periodeThemeWhen, type PeriodeWhen, type RepereSujet } from "@/lib/frise-when";
import {
  acteursFenetre,
  evenementAttenue,
  evenementsFenetre,
  positionPrecise,
  type ActeurRecit,
  type EmpriseFenetre,
  type EvenementFenetre,
  type LienFenetre,
} from "@/lib/fenetre-recit";
import { dessinerFlechesCause, poserPaneFleches } from "@/lib/fleches-cause";
import {
  completerCoordonnees,
  liensDuSujet,
  type LienCause,
  type NoeudCause,
} from "@/lib/liens-cause";
import { ListeCauses } from "@/components/reseau-causes";
import { idsDepuisFeatures, signatureCouche } from "@/lib/couches-recit";
import { InfobulleScene, ancreDepuisElement, type AncreInfobulle } from "@/components/infobulle-scene";
import { PanneauTexteRecit } from "@/components/panneau-texte-recit";
import type { NomCitable } from "@/lib/noms-dans-texte";
import { contenuResume } from "@/lib/resume-scene";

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
  debut: number | null;
  fin: number | null;
  points: Array<PointRecit & { id: string; titre: string; genre: "entite" | "evenement"; date: string | null }>;
};

type ResumeScene = {
  id?: string;
  titre: string;
  type: string | null;
  date: string | null;
  description: string | null;
  href: string | null;
  latitude: number | null;
  longitude: number | null;
  approximatif: boolean;
};

export function RecitTheme({
  titreTheme,
  etapes,
  dates,
  debutTheme,
  finTheme,
  anneesEvenements,
  acteurs,
  evenements,
  liens,
  themeId,
  liensCause,
  titresThemes,
}: {
  titreTheme: string;
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
  debutTheme: number | null;
  finTheme: number | null;
  anneesEvenements: readonly number[];
  acteurs: readonly ActeurRecit[];
  evenements: readonly EvenementFenetre[];
  liens: readonly LienFenetre[];
  themeId: string;
  liensCause: readonly LienCause[];
  titresThemes: Readonly<Record<string, string>>;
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
          periode={periodeThemeWhen(
            debutTheme,
            finTheme,
            etapes.flatMap((etape) => (etape.debut != null && etape.fin != null ? [{ debut: etape.debut, fin: etape.fin }] : [])),
          )}
          anneesEvenements={anneesEvenements}
          acteurs={acteurs}
          evenements={evenements}
          liens={liens}
          themeId={themeId}
          liensCause={liensCause}
          titresThemes={titresThemes}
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
  periode,
  anneesEvenements,
  acteurs,
  evenements,
  liens,
  themeId,
  liensCause,
  titresThemes,
  etat,
  onEtat,
  onEtape,
  onQuitter,
}: {
  titreTheme: string;
  etapes: readonly EtapeRecit[];
  dates: readonly number[];
  periode: PeriodeWhen | null;
  anneesEvenements: readonly number[];
  acteurs: readonly ActeurRecit[];
  evenements: readonly EvenementFenetre[];
  liens: readonly LienFenetre[];
  themeId: string;
  liensCause: readonly LienCause[];
  titresThemes: Readonly<Record<string, string>>;
  etat: EtatScene;
  onEtat: (valeur: EtatScene | ((courant: EtatScene) => EtatScene)) => void;
  onEtape: (numero: number) => void;
  onQuitter: () => void;
}) {
  const carteRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const couchesRef = useRef<import("leaflet").LayerGroup | null>(null);
  const flechesRef = useRef<import("leaflet").LayerGroup | null>(null);
  const marqueursRef = useRef(new Map<string, import("leaflet").CircleMarker>());
  const stylesRef = useRef(new Map<string, { radius: number; fillOpacity: number }>());
  const signatureCouches = useRef<string | null>(null);
  const idsPointsConnus = useRef(new Set<string>());
  const majCouches = useRef(0);
  const premierCadrage = useRef(true);
  const [pret, setPret] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [detail, setDetail] = useState(false);
  const [appuiResume, setAppuiResume] = useState<string | null>(null);
  const infobulleTenue = useRef(false);
  const [reprise, setReprise] = useState(0);
  const [detailsMacro, setDetailsMacro] = useState(false);
  const [puceOuverte, setPuceOuverte] = useState<string | null>(null);
  const horlogeAnnee = useRef(creerHorlogeAnnee(Number.NaN)).current;
  const anneeLectureRef = useRef<number | null>(null);
  const anneeFenetreRef = useRef<number | null>(null);
  const [anneeFenetreEtat, setAnneeFenetreEtat] = useState<number | null>(null);
  const [glisseFrise, setGlisseFrise] = useState(false);
  const [anneeCarte, setAnneeCarte] = useState<number | null>(null);
  const [empriseVisible, setEmpriseVisible] = useState<EmpriseFenetre | null>(null);
  const [onglet, setOnglet] = useState<OngletPanneau | null>(null);
  const [epingle, setEpingle] = useState(false);
  const [elargi, setElargi] = useState(false);
  const [planMobile, setPlanMobile] = useState<PlanMobile>("recit");
  const [tagsFiltre, setTagsFiltre] = useState<string[]>([]);
  const [survolId, setSurvolId] = useState<string | null>(null);
  const [flechesVisibles, setFlechesVisibles] = useState(true);
  const [evenementActif, setEvenementActif] = useState<string | null>(null);
  const [largeurPanneau, setLargeurPanneau] = useState(0);
  const [largeurTexte, setLargeurTexte] = useState(0);
  const [texteOuvert, setTexteOuvert] = useState(true);
  const [mobile, setMobile] = useState(false);
  const mobileRef = useRef(false);
  const [infobulle, setInfobulle] = useState<AncreInfobulle | null>(null);
  const [basInfobulle, setBasInfobulle] = useState(8);
  const garderAnnee = useRef(false);
  const etapeCadree = useRef<number | null>(null);
  const panneauCadre = useRef(-1);
  const panneauTexteCadre = useRef(-1);
  const repriseCadree = useRef(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduit(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const overflowHtml = html.style.overflow;
    const overflowBody = body.style.overflow;
    html.classList.add("scene-recit-ouverte");
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.classList.remove("scene-recit-ouverte");
      html.style.overflow = overflowHtml;
      body.style.overflow = overflowBody;
    };
  }, []);

  const courante = etapes[etat.etape - 1] ?? etapes[0]!;
  const total = etapes.length;

  useEffect(() => {
    setDetailsMacro(false);
    setPuceOuverte(null);
    setEvenementActif(null);
  }, [etat.etape]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      mobileRef.current = media.matches;
      setMobile(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mobile) {
      setBasInfobulle(8);
      return;
    }
    const mesurer = () => {
      const tiroir = document.querySelector("[data-tiroir-mobile]");
      if (!tiroir) {
        setBasInfobulle(8);
        return;
      }
      const haut = tiroir.getBoundingClientRect().top;
      setBasInfobulle(Math.max(8, Math.round(window.innerHeight - haut + 8)));
    };
    mesurer();
    window.addEventListener("resize", mesurer);
    return () => window.removeEventListener("resize", mesurer);
  }, [mobile, planMobile]);

  useEffect(() => {
    if (!mobile || !infobulle) return;
    function fermerAilleurs(event: PointerEvent) {
      const cible = event.target;
      if (!(cible instanceof Element)) return;
      if (cible.closest("[data-infobulle-scene]")) return;
      setSurvolId(null);
      setInfobulle(null);
    }
    document.addEventListener("pointerdown", fermerAilleurs, true);
    return () => document.removeEventListener("pointerdown", fermerAilleurs, true);
  }, [mobile, infobulle]);

  useEffect(() => {
    const panneau = document.querySelector("[data-panneau-recit]");
    setLargeurPanneau(panneau ? Math.round(panneau.getBoundingClientRect().width) : 0);
  }, [onglet, elargi]);
  useEffect(() => {
    const stocke = window.sessionStorage.getItem("kairos-texte-recit");
    if (stocke === "0") setTexteOuvert(false);
  }, []);
  useEffect(() => {
    window.sessionStorage.setItem("kairos-texte-recit", texteOuvert ? "1" : "0");
    const panneau = document.querySelector("[data-panneau-texte-cadre]");
    setLargeurTexte(!mobile && texteOuvert && panneau ? Math.round(panneau.getBoundingClientRect().width) : 0);
  }, [texteOuvert, mobile]);
  useEffect(() => {
    const carte = mapRef.current;
    if (!pret || !carte) return;
    const id = window.setTimeout(() => carte.invalidateSize(), 50);
    return () => window.clearTimeout(id);
  }, [pret, largeurPanneau, largeurTexte, planMobile, mobile]);
  const texteLu = [courante.accroche, ...courante.causes.map((item) => item.titre), ...courante.consequences.map((item) => item.titre)]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    const element = carteRef.current;
    if (!element) return;
    let detruit = false;
    void chargerLeaflet().then((L) => {
      if (detruit || mapRef.current) return;
      const carte = L.map(element, { attributionControl: true, zoomControl: false, preferCanvas: false, maxZoom: ZOOM_NATIF_RELIEF });
      L.control.zoom({ position: "bottomright" }).addTo(carte);
      carte.attributionControl?.setPrefix(false);
      poserPanesCarte(carte);
      poserPaneFleches(carte as never);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
        attribution: "© Esri, USGS, NOAA",
        maxZoom: ZOOM_NATIF_RELIEF,
        maxNativeZoom: ZOOM_NATIF_RELIEF,
      }).addTo(carte);
      carte.setView([20, 20], 2);
      couchesRef.current = L.layerGroup().addTo(carte);
      flechesRef.current = L.layerGroup().addTo(carte);
      mapRef.current = carte;
      window.setTimeout(() => carte.invalidateSize(), 80);
      window.setTimeout(() => carte.invalidateSize(), 400);
      setPret(true);
    });
    return () => {
      detruit = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const anneeSnapshot =
    (anneeCarte ?? etat.annee ?? courante.annee) == null
      ? null
      : (anneeChronologiqueLaPlusProche(anneeCarte ?? etat.annee ?? courante.annee ?? 0, dates) ??
        anneeCarte ??
        etat.annee ??
        courante.annee);

  useEffect(() => {
    if (!pret) return;
    const annee = anneeSnapshot;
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
        annee,
      );
    });
    return () => controleur.abort();
  }, [pret, courante, dates, reduit, etat.vitesse, anneeSnapshot, reprise, etat.etape, tagsFiltre, largeurPanneau, largeurTexte]);

  useEffect(() => {
    const source = etat.annee ?? courante.annee;
    const delai = glisseFrise ? 90 : 0;
    const id = window.setTimeout(() => setAnneeCarte(source), delai);
    return () => window.clearTimeout(id);
  }, [etat.annee, courante.annee, glisseFrise]);

  useEffect(() => {
    const carte = mapRef.current;
    if (!pret || !carte) return;
    const lire = () => {
      const bornes = carte.getBounds();
      setEmpriseVisible({
        sud: bornes.getSouth(),
        ouest: bornes.getWest(),
        nord: bornes.getNorth(),
        est: bornes.getEast(),
      });
    };
    lire();
    carte.on("moveend", lire);
    carte.on("zoomend", lire);
    return () => {
      carte.off("moveend", lire);
      carte.off("zoomend", lire);
    };
  }, [pret]);

  const etapePanneau = useRef(etat.etape);
  useEffect(() => {
    if (etapePanneau.current === etat.etape) return;
    etapePanneau.current = etat.etape;
    if (!epingle) setOnglet(null);
  }, [etat.etape, epingle]);

  useEffect(() => {
    for (const [id, marqueur] of marqueursRef.current) {
      const base = stylesRef.current.get(id);
      if (!base) continue;
      const actif = survolId === id;
      marqueur.setStyle({
        radius: actif ? base.radius + 4 : base.radius,
        fillOpacity: actif ? 1 : base.fillOpacity,
        weight: actif ? 3 : 1,
      });
      if (actif) marqueur.bringToFront();
    }
  }, [survolId]);

  function poserInfobulle(ancre: AncreInfobulle | null) {
    if (mobileRef.current && ancre == null) return;
    setInfobulle(ancre);
  }

  function montrerResume(element: Element, resume: ResumeScene, curseur?: { x: number; y: number }) {
    if (resume.id) setSurvolId(resume.id);
    setInfobulle(
      ancreDepuisElement(
        element,
        resume.titre,
        curseur,
        contenuResume({
          titre: resume.titre,
          type: resume.type,
          date: resume.date,
          phrase: resume.description,
          href: resume.href,
        }),
      ),
    );
  }

  function recentrerSiPrecis(latitude: number | null, longitude: number | null, approximatif: boolean) {
    const precise = positionPrecise(latitude, longitude, approximatif);
    if (!precise) return;
    recentrerEvenement(precise.latitude, precise.longitude);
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
        if (detail) setDetail(false);
        else onQuitter();
        return;
      }
      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        onEtat((courant) => ({ ...courant, lecture: !courant.lecture }));
      }
      if (event.target instanceof HTMLElement && event.target.closest("[data-frise-when]")) return;
      if (event.key === "ArrowRight") allerEtape(etapeSuivante(etat.etape, total));
      if (event.key === "ArrowLeft") {
        garderAnnee.current = false;
        retourArriere();
      }
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [etat.etape, etat.debutEtapeMs, total, detail, onEtape, onQuitter, onEtat]);

  const lectureEnAttente = etat.lecture && (mobile ? planMobile === "texte" : texteOuvert);
  useEffect(() => {
    if (!etat.lecture || detail || glisseFrise || lectureEnAttente) return;
    if (etat.etape >= total) {
      onEtat((courant) => ({ ...courant, lecture: false }));
      return;
    }
    const delai = delaiSelonVitesse(delaiLectureRecit(texteLu), etat.vitesse);
    const id = window.setTimeout(() => allerEtape(etapeSuivante(etat.etape, total)), delai);
    return () => window.clearTimeout(id);
  }, [etat.lecture, etat.etape, etat.vitesse, etat.debutEtapeMs, total, texteLu, detail, glisseFrise, lectureEnAttente, onEtape, onEtat, reprise]);

  function allerEtape(numero: number) {
    garderAnnee.current = false;
    onEtape(numero);
  }

  useEffect(() => {
    const debut = courante.debut ?? courante.annee;
    const fin = courante.fin ?? courante.annee;
    if (debut == null || fin == null) return;
    if (glisseFrise) return;
    if (!etat.lecture || reduit) {
      if (garderAnnee.current) return;
      poserAnneeLecture(debut, true);
      onEtat((courant) => (courant.annee === debut ? courant : { ...courant, annee: debut }));
      return;
    }
    const anneeTenue = anneeLectureRef.current;
    const dansEtape =
      garderAnnee.current && anneeTenue != null && anneeTenue >= Math.min(debut, fin) && anneeTenue <= Math.max(debut, fin);
    const origine = dansEtape ? anneeTenue : debut;
    const duree = delaiSelonVitesse(delaiLectureRecit(texteLu), etat.vitesse);
    const depart = Date.now();
    let cadre = 0;
    const tick = () => {
      const progression = Math.min(1, (Date.now() - depart) / duree);
      const annee = anneeLectureEtape(origine, fin, progression);
      poserAnneeLecture(annee, false);
      const snapshot = anneeChronologiqueLaPlusProche(annee, dates) ?? annee;
      onEtat((courant) => (courant.annee === snapshot ? courant : { ...courant, annee: snapshot }));
      if (progression < 1) cadre = window.requestAnimationFrame(tick);
    };
    cadre = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(cadre);
  }, [etat.etape, courante.debut, courante.fin, courante.annee, etat.lecture, etat.vitesse, etat.debutEtapeMs, glisseFrise, reduit, texteLu, dates, onEtat, reprise]);

  async function dessiner(
    couche: { features?: unknown[] } | null,
    villes: VilleCarte[],
    elements: ElementAnnee[],
    sujet: EtapeRecit,
    mouvementReduit: boolean,
    vitesse: VitesseRecit,
    cadrageInitial: { current: boolean },
    anneeSnapshotDessin: number | null,
  ) {
    const L = await chargerLeaflet();
    const carte = mapRef.current;
    const groupe = couchesRef.current;
    if (!carte || !groupe) return;
    const features = (couche?.features ?? []) as { properties?: Record<string, unknown>; geometry?: unknown }[];
    const signature = signatureCouche({
      annee: anneeSnapshotDessin,
      idsFrontieres: idsDepuisFeatures(features),
      idsVilles: villes.map((ville) => ville.id),
      idsElements: elements.map((element) => element.id),
      idsSujet: sujet.points.map((point) => point.id),
      tags: tagsFiltre,
    });
    if (signature === signatureCouches.current) {
      recadrerCarte(carte, sujet, mouvementReduit, vitesse, cadrageInitial);
      return;
    }
    const prochain = L.layerGroup();
    const marqueursSuivants = new Map<string, import("leaflet").CircleMarker>();
    const stylesSuivants = new Map<string, { radius: number; fillOpacity: number }>();
    if (couche?.features) {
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
          const nom = nomAffiche(props);
          layer.on("mouseover", (event: { originalEvent?: MouseEvent }) => {
            if (mobileRef.current) return;
            const souris = event.originalEvent;
            const cible = ("getElement" in layer ? (layer as { getElement?: () => Element | undefined }).getElement?.() : null) ?? carteRef.current;
            if (!cible) return;
            setInfobulle(
              ancreDepuisElement(cible, nom, souris ? { x: souris.clientX, y: souris.clientY } : undefined),
            );
          });
          layer.on("mouseout", () => {
            if (mobileRef.current) return;
            setInfobulle(null);
          });
        },
      }).addTo(prochain);
    }
    const idsSujet = new Set(sujet.points.map((point) => point.id));
    let ordre = 0;
    const poser = (
      lat: number,
      lng: number,
      options: { pane: string; radius: number; fillColor: string; fillOpacity: number; sien: boolean; id?: string },
      fichePoint: ResumeScene,
    ) => {
      const nouveau = Boolean(options.id && !idsPointsConnus.current.has(options.id));
      const marqueur = L.circleMarker([lat, lng], {
        pane: options.pane,
        radius: options.radius,
        color: "#ffffff",
        weight: 1,
        fillColor: options.fillColor,
        fillOpacity: options.sien && nouveau && !mouvementReduit ? 0 : options.fillOpacity,
      })
        .addTo(prochain);
      marqueur.on("mouseover", (event: { originalEvent?: MouseEvent }) => {
        if (mobileRef.current) return;
        const souris = event.originalEvent;
        const cible = marqueur.getElement?.() ?? carteRef.current;
        if (!cible) return;
        montrerResume(cible, fichePoint, souris ? { x: souris.clientX, y: souris.clientY } : undefined);
      });
      marqueur.on("mouseout", () => {
        if (mobileRef.current || infobulleTenue.current) return;
        setSurvolId(null);
        setInfobulle(null);
      });
      marqueur.on("click", (event: { originalEvent?: MouseEvent }) => {
        const souris = event.originalEvent;
        const cible = marqueur.getElement?.() ?? carteRef.current;
        setEvenementActif(fichePoint.href?.startsWith("/evenements/") ? (options.id ?? null) : null);
        recentrerSiPrecis(fichePoint.latitude, fichePoint.longitude, fichePoint.approximatif);
        if (cible) montrerResume(cible, fichePoint, souris ? { x: souris.clientX, y: souris.clientY } : undefined);
        if (fichePoint.id) setAppuiResume(fichePoint.id);
        onEtat((courant) => ({ ...courant, lecture: false }));
      });
      if (options.id) {
        marqueursSuivants.set(options.id, marqueur);
        stylesSuivants.set(options.id, { radius: options.radius, fillOpacity: options.fillOpacity });
      }
      if (options.sien && nouveau && !mouvementReduit) {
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
          id: ville.id,
        },
        {
          id: ville.id,
          titre: nomVilleAffiche(ville),
          type: "lieu",
          date: ville.dateLibelle,
          description: ville.descriptionCourte,
          href: `/entites/${ville.id}`,
          latitude: ville.latitude,
          longitude: ville.longitude,
          approximatif: false,
        },
      );
    }
    const approximatifDe = (id: string) =>
      acteurs.find((acteur) => acteur.id === id)?.approximatif === true ||
      evenements.find((evenement) => evenement.id === id)?.approximatif === true;
    for (const element of elements) {
      const sien = idsSujet.has(element.id);
      const attenue = element.elementType === "evenement" && evenementAttenue(element.tags, tagsFiltre);
      poser(
        element.latitude,
        element.longitude,
        {
          pane: PANES_CARTE.elements.nom,
          radius: sien ? 8 : 5,
          fillColor: element.elementType === "evenement" ? "#b5523b" : "#2f5d8a",
          fillOpacity: attenue ? 0.08 : sien ? 0.95 : 0.18,
          sien: attenue ? false : sien,
          id: element.id,
        },
        {
          id: element.id,
          titre: sansInterp(element.titre),
          type: element.elementType === "evenement" ? "evenement" : (element.entiteType ?? "entite"),
          date: element.dateLibelle,
          description: element.descriptionCourte,
          href: element.elementType === "evenement" ? `/evenements/${element.id}` : `/entites/${element.id}`,
          latitude: element.latitude,
          longitude: element.longitude,
          approximatif: approximatifDe(element.id),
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
          id: point.id,
        },
        {
          id: point.id,
          titre: sansInterp(point.titre),
          type: point.genre,
          date: point.date,
          description: null,
          href: point.genre === "evenement" ? `/evenements/${point.id}` : `/entites/${point.id}`,
          latitude: point.latitude,
          longitude: point.longitude,
          approximatif: approximatifDe(point.id),
        },
      );
    }
    prochain.addTo(carte);
    carte.removeLayer(groupe);
    couchesRef.current = prochain;
    marqueursRef.current = marqueursSuivants;
    stylesRef.current = stylesSuivants;
    idsPointsConnus.current = new Set(marqueursSuivants.keys());
    signatureCouches.current = signature;
    majCouches.current += 1;
    carteRef.current?.setAttribute("data-maj-couches", String(majCouches.current));
    recadrerCarte(carte, sujet, mouvementReduit, vitesse, cadrageInitial);
  }

  function recadrerCarte(
    carte: import("leaflet").Map,
    sujet: EtapeRecit,
    mouvementReduit: boolean,
    vitesse: VitesseRecit,
    cadrageInitial: { current: boolean },
  ) {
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
    const recadrer =
      etapeCadree.current !== etat.etape ||
      repriseCadree.current !== reprise ||
      panneauCadre.current !== largeurPanneau ||
      panneauTexteCadre.current !== largeurTexte;
    panneauCadre.current = largeurPanneau;
    panneauTexteCadre.current = largeurTexte;
    etapeCadree.current = etat.etape;
    repriseCadree.current = reprise;
    if (!recadrer) return;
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
      const options = {
        paddingTopLeft: [PADDING_RECIT + largeurTexte, PADDING_RECIT] as [number, number],
        paddingBottomRight: [PADDING_RECIT + largeurPanneau, PADDING_RECIT] as [number, number],
        maxZoom: ZOOM_MAX_RECIT,
        duration: duree,
      };
      if (anime) carte.flyToBounds(bornes, options);
      else carte.fitBounds(bornes, options);
    }
  }

  const controles = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="min-h-11 rounded-full border border-white/40 px-4 py-2"
        onClick={() => {
          garderAnnee.current = false;
          retourArriere();
        }}
      >
        Retour
      </button>
      <button
        type="button"
        className="min-h-11 rounded-full bg-white px-4 py-2 text-encre"
        onClick={() => onEtat((courant) => ({ ...courant, lecture: !courant.lecture }))}
      >
        {etat.lecture ? "Pause" : "Lecture"}
      </button>
      <button type="button" className="min-h-11 rounded-full border border-white/40 px-4 py-2" onClick={() => allerEtape(etapeSuivante(etat.etape, total))}>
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

  const macros = [
    ...courante.causes.map((item) => ({ ...item, genre: "cause" as const })),
    ...courante.consequences.map((item) => ({ ...item, genre: "consequence" as const })),
  ];
  const puceActive = macros.find((item) => `${item.genre}-${item.titre}` === puceOuverte) ?? null;
  const bandeau = (
    <div className="text-white" data-bandeau-recit>
      {courante.accroche ? <p className="text-base leading-snug md:text-lg">{sansInterp(courante.accroche)}</p> : null}
      {macros.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {macros.map((item) => {
            const cle = `${item.genre}-${item.titre}`;
            return (
              <button
                key={cle}
                type="button"
                className={`max-w-full rounded-full border px-2.5 py-1 text-left text-xs ${puceOuverte === cle ? "border-white bg-white/20" : "border-white/30 bg-white/10"}`}
                onMouseEnter={(event) => {
                  setPuceOuverte(cle);
                  if (item.texte) setInfobulle(ancreDepuisElement(event.currentTarget, item.texte, { x: event.clientX, y: event.clientY }));
                }}
                onMouseLeave={() => {
                  setPuceOuverte((actuel) => (actuel === cle ? null : actuel));
                  if (!mobileRef.current) setInfobulle(null);
                }}
                onClick={() => setPuceOuverte((actuel) => (actuel === cle ? null : cle))}
              >
                {item.titre}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="mt-2 min-h-[2.75rem] text-sm leading-snug text-white/90" data-zone-puce>
        {puceActive?.texte && !detailsMacro ? puceActive.texte : null}
      </div>
      {detailsMacro
        ? macros.map((item) =>
            item.texte ? (
              <p key={`${item.genre}-${item.titre}-detail`} className="mt-2 text-sm leading-snug text-white/90">
                <span className="font-medium">{item.titre}. </span>
                {item.texte}
              </p>
            ) : null,
          )
        : null}
    </div>
  );

  const reperes = etapes.flatMap((etape, index) =>
    etape.debut != null && etape.fin != null ? [{ etape: index + 1, titre: etape.titre, debut: etape.debut, fin: etape.fin }] : [],
  );
  const anneeFrise = anneeFenetreEtat ?? courante.debut ?? courante.annee ?? periode?.debut ?? 0;
  const anneeFenetre = anneeFenetreEtat ?? etat.annee ?? courante.annee;

  function poserAnneeLecture(annee: number, fenetre: boolean) {
    anneeLectureRef.current = annee;
    horlogeAnnee.set(annee);
    if (fenetre || anneeFenetreRef.current !== annee) {
      anneeFenetreRef.current = annee;
      setAnneeFenetreEtat(annee);
    }
  }
  const acteursVisibles = acteursFenetre(acteurs, courante.id, anneeFenetre, empriseVisible);
  const evenementsVisibles = evenementsFenetre(evenements, courante.id, anneeFenetre, empriseVisible, tagsFiltre);
  const nomsSujet = useMemo<NomCitable[]>(() => {
    const noms: NomCitable[] = [];
    for (const acteur of acteurs) {
      if (!acteur.sujetIds.includes(courante.id)) continue;
      noms.push({
        id: acteur.id,
        titre: acteur.titre,
        genre: "entite",
        latitude: acteur.latitude,
        longitude: acteur.longitude,
        date: acteur.date,
        description: acteur.role,
        type: acteur.type,
        approximatif: acteur.approximatif,
      });
    }
    for (const evenement of evenements) {
      if (!evenement.sujetIds.includes(courante.id)) continue;
      noms.push({
        id: evenement.id,
        titre: evenement.titre,
        genre: "evenement",
        latitude: evenement.latitude,
        longitude: evenement.longitude,
        date: evenement.date,
        description: evenement.description,
        type: "evenement",
        approximatif: evenement.approximatif,
      });
    }
    return noms;
  }, [acteurs, evenements, courante.id]);

  function ouvrirNom(nom: NomCitable, element: Element) {
    recentrerSiPrecis(nom.latitude, nom.longitude, nom.approximatif === true);
    if (nom.genre === "evenement") setEvenementActif(nom.id);
    setSurvolId(nom.id);
    setAppuiResume(nom.id);
    montrerResume(element, {
      id: nom.id,
      titre: nom.titre,
      type: nom.type ?? nom.genre,
      date: nom.date ?? null,
      description: nom.description ?? null,
      href: nom.genre === "evenement" ? `/evenements/${nom.id}` : `/entites/${nom.id}`,
      latitude: nom.latitude,
      longitude: nom.longitude,
      approximatif: nom.approximatif === true,
    });
    onEtat((courant) => ({ ...courant, lecture: false }));
  }

  const liensSujet = useMemo(() => {
    const points = new Map<string, { latitude: number; longitude: number }>();
    for (const evenement of evenements) {
      if (evenement.latitude != null && evenement.longitude != null) {
        points.set(evenement.id, { latitude: evenement.latitude, longitude: evenement.longitude });
      }
    }
    return completerCoordonnees(liensDuSujet(liensCause, courante.id), points);
  }, [evenements, liensCause, courante.id]);

  useEffect(() => {
    if (!pret) return;
    const carte = mapRef.current;
    const groupe = flechesRef.current;
    if (!carte || !groupe) return;
    let annule = false;
    const tracer = () => {
      void chargerLeaflet().then((L) => {
        if (annule || !flechesRef.current) return;
        if (!flechesVisibles) {
          flechesRef.current.clearLayers();
          return;
        }
        dessinerFlechesCause(L as never, carte as never, flechesRef.current as never, liensSujet, {
          themeId,
          titresThemes,
          mobile,
          reduit,
          evenementActif,
          onInfobulle: poserInfobulle,
        });
      });
    };
    tracer();
    carte.on("moveend", tracer);
    carte.on("zoomend", tracer);
    return () => {
      annule = true;
      carte.off("moveend", tracer);
      carte.off("zoomend", tracer);
    };
  }, [pret, flechesVisibles, liensSujet, themeId, titresThemes, mobile, reduit, evenementActif, etat.etape]);

  function ouvrirActeur(acteur: ActeurRecit) {
    recentrerSiPrecis(acteur.latitude, acteur.longitude, acteur.approximatif);
    setSurvolId(acteur.id);
    setAppuiResume(acteur.id);
    const cible = document.querySelector(`[data-acteur="${acteur.id}"]`);
    if (cible) {
      montrerResume(cible, {
        id: acteur.id,
        titre: sansInterp(acteur.titre),
        type: acteur.type,
        date: acteur.date,
        description: acteur.role,
        href: `/entites/${acteur.id}`,
        latitude: acteur.latitude,
        longitude: acteur.longitude,
        approximatif: acteur.approximatif,
      });
    }
    onEtat((courant) => ({ ...courant, lecture: false }));
  }

  function recentrerEvenement(latitude: number, longitude: number) {
    const carte = mapRef.current;
    if (!carte) return;
    carte.setView([latitude, longitude], zoomRecentrageEvenement(), { animate: false });
  }

  function ouvrirEvenement(evenement: EvenementFenetre) {
    recentrerSiPrecis(evenement.latitude, evenement.longitude, evenement.approximatif);
    setEvenementActif(evenement.id);
    setSurvolId(evenement.id);
    setAppuiResume(evenement.id);
    const cible = document.querySelector(`[data-evenement="${evenement.id}"]`);
    if (cible) {
      montrerResume(cible, {
        id: evenement.id,
        titre: sansInterp(evenement.titre),
        type: "evenement",
        date: evenement.date,
        description: evenement.description,
        href: `/evenements/${evenement.id}`,
        latitude: evenement.latitude,
        longitude: evenement.longitude,
        approximatif: evenement.approximatif,
      });
    }
    onEtat((courant) => ({ ...courant, lecture: false }));
  }

  function ouvrirNoeudCause(noeud: NoeudCause) {
    recentrerSiPrecis(
      noeud.latitude,
      noeud.longitude,
      evenements.find((evenement) => evenement.id === noeud.id)?.approximatif === true,
    );
    setEvenementActif(noeud.id);
    setSurvolId(noeud.id);
    setAppuiResume(noeud.id);
    const cible = document.querySelector(`[data-noeud-cause="${noeud.id}"]`);
    if (cible) {
      montrerResume(cible, {
        id: noeud.id,
        titre: sansInterp(noeud.titre),
        type: "evenement",
        date: noeud.annee != null ? String(noeud.annee) : null,
        description: null,
        href: `/evenements/${noeud.id}`,
        latitude: noeud.latitude,
        longitude: noeud.longitude,
        approximatif: evenements.find((evenement) => evenement.id === noeud.id)?.approximatif === true,
      });
    }
    onEtat((courant) => ({ ...courant, lecture: false }));
  }
  function friseWhen(compacte: boolean) {
    if (!periode || reperes.length === 0) return null;
    return (
      <FriseWhenTete
        horloge={horlogeAnnee}
        periode={periode}
        anneesEvenements={anneesEvenements}
        reperes={reperes}
        anneeRepli={anneeFrise}
        compacte={compacte}
        onGlisse={(actif) => {
          setGlisseFrise(actif);
          if (actif) {
            garderAnnee.current = true;
            onEtat((courant) => ({ ...courant, lecture: false }));
          }
        }}
        onApercu={(annee) => {
          garderAnnee.current = true;
          poserAnneeLecture(annee, true);
          const snapshot = anneeChronologiqueLaPlusProche(annee, dates) ?? annee;
          onEtat((courant) => ({ ...courant, annee: snapshot, lecture: false }));
        }}
        onChoisir={(numero, annee) => {
          garderAnnee.current = true;
          poserAnneeLecture(annee, true);
          const snapshot = anneeChronologiqueLaPlusProche(annee, dates) ?? annee;
          onEtape(numero);
          onEtat((courant) => ({ ...courant, etape: numero, annee: snapshot, lecture: false, debutEtapeMs: Date.now() }));
        }}
        onInfobulle={poserInfobulle}
      />
    );
  }

  const friseBureau = friseWhen(false);

  return (
    <div
      className="fixed inset-0 z-[2200] flex h-[100dvh] flex-col overflow-hidden bg-encre text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Récit du thème"
      data-scene-recit
      data-appui-resume={appuiResume ?? ""}
    >
      <div className="relative min-h-0 flex-1">
      <div
        ref={carteRef}
        className="scene-recit-carte absolute inset-0 h-full max-md:h-[54dvh]"
        data-panneau={onglet ? (elargi ? "elargi" : "ouvert") : undefined}
        data-texte={!mobile && texteOuvert ? "ouvert" : undefined}
        data-tiroir={mobile ? planMobile : undefined}
        role="application"
        aria-label="Carte du récit"
      />
      <style>{`
        .scene-recit-carte { height: 100%; }
        .scene-recit-carte .leaflet-bottom { bottom: 0.35rem; }
        @media (min-width: 768px) {
          .scene-recit-carte .leaflet-bottom { bottom: 17rem; }
        }
        @media (max-width: 767px) {
          .scene-recit-carte { height: 54dvh !important; }
          .scene-recit-carte[data-tiroir="texte"] { height: 28dvh !important; }
        }
        .scene-recit-carte .leaflet-bottom.leaflet-right { right: 0.35rem; }
        @media (min-width: 768px) {
          .scene-recit-carte[data-panneau="ouvert"] .leaflet-bottom.leaflet-right { right: calc(20rem + 0.85rem); }
          .scene-recit-carte[data-panneau="elargi"] .leaflet-bottom.leaflet-right { right: calc(28rem + 0.85rem); }
          .scene-recit-carte[data-texte="ouvert"] .leaflet-bottom.leaflet-left { left: calc(25rem + 0.35rem); }
        }
        .scene-recit-carte .leaflet-tooltip { display: none; }
        .scene-recit-carte path.leaflet-interactive:focus { outline: none; }
        .scene-recit-carte path.leaflet-interactive:focus-visible { outline: none; stroke-width: 4; }
      `}</style>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[2300] flex items-center justify-between gap-3 bg-gradient-to-b from-black/55 to-transparent px-3 py-2 text-sm">
        <p className="pointer-events-auto min-w-0 truncate font-medium">{sansInterp(titreTheme)}</p>
        <div className="pointer-events-auto hidden items-center gap-2 md:flex">
          <button
            type="button"
            className={`rounded-full border px-3 py-1.5 ${texteOuvert ? "border-white bg-white text-encre" : "border-white/40"}`}
            aria-pressed={texteOuvert}
            onClick={() => setTexteOuvert((valeur) => !valeur)}
          >
            Texte
          </button>
          <button
            type="button"
            className={`rounded-full border px-3 py-1.5 ${onglet === "acteurs" ? "border-white bg-white text-encre" : "border-white/40"}`}
            onClick={() => setOnglet((actuel) => (actuel === "acteurs" ? null : "acteurs"))}
          >
            Acteurs
          </button>
          <button
            type="button"
            className={`rounded-full border px-3 py-1.5 ${onglet === "evenements" ? "border-white bg-white text-encre" : "border-white/40"}`}
            onClick={() => setOnglet((actuel) => (actuel === "evenements" ? null : "evenements"))}
          >
            Événements
          </button>
          <button
            type="button"
            className={`rounded-full border px-3 py-1.5 ${flechesVisibles ? "border-white bg-white text-encre" : "border-white/40"}`}
            aria-pressed={flechesVisibles}
            onClick={() => setFlechesVisibles((valeur) => !valeur)}
          >
            Flèches
          </button>
        </div>
        <p className="pointer-events-auto shrink-0">{libelleEtape(etat.etape, total)}</p>
        <button type="button" className="pointer-events-auto shrink-0 rounded-full border border-white/40 px-3 py-1.5" onClick={onQuitter}>
          Quitter
        </button>
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2290] hidden h-[42%] bg-gradient-to-t from-black/70 via-black/40 to-transparent md:block"
        style={{ left: largeurTexte, right: largeurPanneau }}
        data-degrade-scene
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2300] hidden px-6 pb-3 pt-6 md:block"
        style={{ left: largeurTexte, right: largeurPanneau }}
        data-zone-bandeau
      >
        <div className="pointer-events-auto mx-auto max-w-4xl">
          <div className="max-h-[22vh] overflow-y-auto">{bandeau}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {liensSujet.length > 0 ? (
              <button
                type="button"
                className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-xs"
                onClick={() => setOnglet("causes")}
              >
                {liensSujet.length} lien{liensSujet.length > 1 ? "s" : ""} de cause à effet
              </button>
            ) : null}
          </div>
          {macros.length > 0 ? (
            <button type="button" className="mt-1 text-xs underline underline-offset-2" onClick={() => setDetailsMacro((valeur) => !valeur)}>
              {detailsMacro ? "Masquer les détails" : "Détails"}
            </button>
          ) : null}
        </div>
      </div>
      {texteOuvert ? (
        <aside
          className="absolute bottom-0 left-0 top-12 z-[2350] hidden min-h-0 w-[25rem] flex-col border-r border-white/15 bg-black/80 text-white shadow-xl md:flex"
          data-panneau-texte-cadre
        >
          <PanneauTexteRecit
            titre={courante.titre}
            debut={courante.debut}
            fin={courante.fin}
            texte={courante.texte}
            visuelUrl={courante.visuelUrl}
            visuelAlt={courante.visuelAlt}
            noms={nomsSujet}
            onSurvol={setSurvolId}
            onNom={ouvrirNom}
            onInfobulle={poserInfobulle}
          />
        </aside>
      ) : (
        <button
          type="button"
          className="absolute left-0 top-1/2 z-[2350] hidden -translate-y-1/2 rounded-r-xl border border-white/20 bg-black/70 px-1.5 py-6 text-xs md:block"
          onClick={() => setTexteOuvert(true)}
          aria-label="Ouvrir le texte"
        >
          Texte
        </button>
      )}
      {texteOuvert ? (
        <button
          type="button"
          className="absolute top-1/2 z-[2351] hidden -translate-y-1/2 rounded-r-xl border border-white/20 bg-black/70 px-1 py-6 text-xs md:block"
          style={{ left: "25rem" }}
          onClick={() => setTexteOuvert(false)}
          aria-label="Replier le texte"
        >
          ‹
        </button>
      ) : null}
      {onglet ? (
        <div
          className={`absolute right-0 top-12 z-[2350] hidden md:block ${elargi ? "w-[min(28rem,92vw)]" : "w-[min(20rem,88vw)]"} ${friseBureau ? "bottom-0" : "bottom-0"}`}
          data-panneau-cadre
        >
          <PanneauWhoWhat
            onglet={onglet}
            elargi={elargi}
            epingle={epingle}
            acteurs={acteursVisibles}
            evenements={evenementsVisibles}
            liens={liens}
            liensCause={liensSujet}
            sujetId={courante.id}
            noeudActif={evenementActif}
            tags={tagsFiltre}
            onOnglet={setOnglet}
            onElargir={() => setElargi((valeur) => !valeur)}
            onEpingler={() => setEpingle((valeur) => !valeur)}
            onFermer={() => {
              setOnglet(null);
              setEpingle(false);
            }}
            onTags={setTagsFiltre}
            onSurvol={setSurvolId}
            onActeur={ouvrirActeur}
            onEvenement={ouvrirEvenement}
            onNoeudCause={ouvrirNoeudCause}
            onInfobulle={poserInfobulle}
          />
        </div>
      ) : null}
      </div>
      <div
        className="relative z-[2300] hidden shrink-0 px-6 pb-3 pt-2 md:block"
        style={{ paddingLeft: largeurTexte ? largeurTexte + 24 : undefined, paddingRight: largeurPanneau ? largeurPanneau + 24 : undefined }}
        data-zone-frise
      >
        <div className="mx-auto max-w-4xl">{friseBureau}</div>
        <div className="mx-auto mt-2 flex max-w-4xl flex-wrap items-center gap-3">
          <button type="button" className="text-sm underline underline-offset-2" onClick={() => setDetail(true)}>
            En savoir plus
          </button>
          {lectureEnAttente ? (
            <p className="mt-1 text-xs text-white/70" data-lecture-attente>
              Lecture en attente, Suivante pour continuer
            </p>
          ) : null}
          {controles}
        </div>
      </div>
      <div
        className={`absolute inset-x-0 bottom-0 z-[2300] flex min-h-0 flex-col overflow-hidden rounded-t-2xl bg-black/80 md:hidden ${
          planMobile === "texte" ? "h-[72dvh]" : "h-[46dvh]"
        }`}
        data-tiroir-mobile={planMobile}
      >
        <OngletsMobile plan={planMobile} onPlan={setPlanMobile} />
        {planMobile === "texte" ? null : <div className="shrink-0 px-3 pt-2">{friseWhen(true)}</div>}
        {planMobile === "recit" ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2">
            {bandeau}
            {macros.length > 0 ? (
              <button type="button" className="mt-2 text-xs underline underline-offset-2" onClick={() => setDetailsMacro((valeur) => !valeur)}>
                {detailsMacro ? "Masquer les détails" : "Détails"}
              </button>
            ) : null}
          </div>
        ) : planMobile === "texte" ? (
          <PanneauTexteRecit
            titre={courante.titre}
            debut={courante.debut}
            fin={courante.fin}
            texte={courante.texte}
            visuelUrl={courante.visuelUrl}
            visuelAlt={courante.visuelAlt}
            noms={nomsSujet}
            onSurvol={setSurvolId}
            onNom={ouvrirNom}
            onInfobulle={poserInfobulle}
            compact
          />
        ) : planMobile === "acteurs" ? (
          <ListeActeurs acteurs={acteursVisibles} liens={liens} sujetId={courante.id} onSurvol={setSurvolId} onActeur={ouvrirActeur} onInfobulle={poserInfobulle} />
        ) : planMobile === "evenements" ? (
          <ListeEvenements evenements={evenementsVisibles} tags={tagsFiltre} onTags={setTagsFiltre} onEvenement={ouvrirEvenement} onSurvol={setSurvolId} onInfobulle={poserInfobulle} />
        ) : (
          <ListeCauses liens={liensSujet} sujetId={courante.id} noeudActif={evenementActif} onNoeud={ouvrirNoeudCause} onSurvol={setSurvolId} onInfobulle={poserInfobulle} />
        )}
        <div className="shrink-0 border-t border-white/15 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" className="mb-2 text-sm underline underline-offset-2" onClick={() => setDetail(true)}>
            En savoir plus
          </button>
          {lectureEnAttente ? (
            <p className="mb-2 text-xs text-white/70" data-lecture-attente>
              Lecture en attente, Suivante pour continuer
            </p>
          ) : null}
          {controles}
        </div>
      </div>
      <InfobulleScene
        ancre={infobulle}
        bornes={{
          gauche: largeurTexte,
          droite: largeurPanneau,
          haut: mobile ? 48 : 8,
          bas: mobile ? basInfobulle : 8,
        }}
        onGarder={() => {
          infobulleTenue.current = true;
        }}
        onQuitter={() => {
          infobulleTenue.current = false;
          setInfobulle(null);
        }}
      />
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

type HorlogeAnnee = {
  get: () => number;
  set: (annee: number) => void;
  subscribe: (abonne: () => void) => () => void;
};

function creerHorlogeAnnee(initiale: number): HorlogeAnnee {
  let annee = initiale;
  const abonnes = new Set<() => void>();
  return {
    get: () => annee,
    set: (valeur) => {
      if (valeur === annee) return;
      annee = valeur;
      for (const abonne of abonnes) abonne();
    },
    subscribe: (abonne) => {
      abonnes.add(abonne);
      return () => {
        abonnes.delete(abonne);
      };
    },
  };
}

function FriseWhenTete({
  horloge,
  anneeRepli,
  ...props
}: {
  horloge: HorlogeAnnee;
  anneeRepli: number;
  periode: PeriodeWhen;
  anneesEvenements: readonly number[];
  reperes: readonly RepereSujet[];
  compacte?: boolean;
  onApercu: (annee: number) => void;
  onChoisir: (etape: number, annee: number) => void;
  onGlisse: (actif: boolean) => void;
  onInfobulle?: (ancre: AncreInfobulle | null) => void;
}) {
  const annee = useSyncExternalStore(horloge.subscribe, horloge.get, () => anneeRepli);
  return <FriseWhen {...props} annee={Number.isFinite(annee) ? annee : anneeRepli} />;
}

