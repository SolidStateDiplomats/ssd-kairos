import assert from "node:assert/strict";
import test from "node:test";
import {
  CONCURRENCE_LECTURES,
  DELAI_RELANCE_COURTE_MS,
  ESSAIS_MAX,
  classerRole,
  creerLimiteur,
  lireAccueilQuestions,
  lireElement,
  lireQuestion,
  lireQuestionsPubliees,
  preparerJalons,
  projeterElements,
  lireNoeuds,
  rangsCites,
  type ReponseTransport,
  type Transport,
} from "./kairos-data.ts";

const MAINTENANT = new Date("2026-12-06T12:00:00+01:00");

type Table = { statut: number; corps: unknown };

function json(statut: number, corps: unknown): ReponseTransport {
  return { ok: statut >= 200 && statut < 300, status: statut, json: async () => corps };
}

function transportDe(
  tables: Record<string, Table | ((url: string) => Table)>,
  options?: { mock?: boolean },
) {
  const appels: string[] = [];
  const attentes: number[] = [];
  const transport: Transport = {
    env: { url: "https://exemple.test", cle: "cle-test" },
    mock: options?.mock ?? false,
    vols: new Map(),
    attendre: async (ms) => {
      attentes.push(ms);
    },
    fetch: async (url) => {
      appels.push(url);
      const vue = /\/rest\/v1\/([^?]+)/.exec(url)?.[1] ?? "";
      const definition = tables[vue];
      const table = typeof definition === "function" ? definition(url) : definition;
      if (!table) return json(404, { code: "PGRST205", message: "absent" });
      return json(table.statut, table.corps);
    },
  };
  return { transport, appels, attentes };
}

function question(partiel: Record<string, unknown> = {}) {
  return {
    question_id: "question-a",
    saison_code: "autre",
    saison_nom: "Autre saison",
    semaine: 2,
    intitule: "Une question",
    accroche: null,
    presentation: null,
    illustration_url: null,
    illustration_generee: false,
    debut_annee: -3000,
    fin_annee: null,
    date_debut: "2026-12-06",
    est_courante: true,
    ouverture_complete: false,
    ...partiel,
  };
}

function element(rang: number, jour: string, partiel: Record<string, unknown> = {}) {
  return {
    question_id: "question-a",
    episode_id: `element-${rang}`,
    rang,
    titre: `Titre ${rang}`,
    resume: `Résumé ${rang}`,
    annee: -1000 + rang,
    date_publication: jour,
    ...partiel,
  };
}

test("une accroche vide reprend la description déjà publiée", async () => {
  const { transport } = transportDe({
    v_questions: { statut: 200, corps: [question()] },
    v_accueil_semaine: {
      statut: 200,
      corps: [{ question_id: "question-a", description: "Le Nil raconté simplement.", intitule: "Une question" }],
    },
  });
  const accueil = await lireAccueilQuestions(transport);
  assert.equal(accueil.etat, "ok");
  if (accueil.etat !== "ok") return;
  assert.equal(accueil.courante.accroche, "Le Nil raconté simplement.");
  assert.equal(accueil.courante.illustrationUrl, null);
  assert.equal(accueil.courante.illustrationGeneree, false);
  assert.deepEqual(accueil.precedentes, []);
  const page = await lireQuestion("question-a", transport, MAINTENANT);
  assert.equal(page.etat, "ok");
  if (page.etat !== "ok") return;
  assert.equal(page.presentation, null);
});

test("une seule question suffit, et une vue vide se replie sur l'accueil", async () => {
  const { transport, appels } = transportDe({
    v_questions: { statut: 200, corps: [] },
    v_accueil_semaine: {
      statut: 200,
      corps: [
        {
          question_id: "question-a",
          saison_code: "autre",
          saison_nom: "Autre saison",
          semaine: 2,
          intitule: "Une question",
          description: "Accroche de repli",
          debut_annee: -100,
          fin_annee: 100,
        },
      ],
    },
  });
  const accueil = await lireAccueilQuestions(transport);
  assert.equal(accueil.etat, "ok");
  if (accueil.etat !== "ok") return;
  assert.equal(accueil.courante.intitule, "Une question");
  assert.equal(accueil.courante.accroche, "Accroche de repli");
  assert.equal(accueil.precedentes.length, 0);
  assert.equal(appels.filter((url) => url.includes("v_questions")).length, 1);
});

test("une vue absente n'est pas relancée, un 503 n'a qu'un essai court", async () => {
  const absente = transportDe({ v_questions: { statut: 404, corps: { code: "42P01" } }, v_accueil_semaine: { statut: 200, corps: [] } });
  await lireAccueilQuestions(absente.transport);
  assert.equal(absente.appels.filter((url) => url.includes("v_questions")).length, 1);
  assert.deepEqual(absente.attentes, []);

  let essais = 0;
  const panne = transportDe({
    v_questions: () => {
      essais += 1;
      return { statut: 503, corps: { message: "panne" } };
    },
  });
  const resultat = await lireAccueilQuestions(panne.transport);
  assert.equal(resultat.etat, "erreur");
  assert.equal(essais, ESSAIS_MAX);
  assert.deepEqual(panne.attentes, [DELAI_RELANCE_COURTE_MS]);
});

test("au plus trois lectures Supabase avancent ensemble", async () => {
  const limiter = creerLimiteur(CONCURRENCE_LECTURES);
  let enVol = 0;
  let max = 0;
  let ouvrir: () => void = () => {};
  const porte = new Promise<void>((resoudre) => {
    ouvrir = resoudre;
  });
  const taches = Array.from({ length: 6 }, () =>
    limiter(async () => {
      enVol += 1;
      max = Math.max(max, enVol);
      await porte;
      enVol -= 1;
    }),
  );
  await new Promise((resoudre) => setTimeout(resoudre, 20));
  assert.equal(max, CONCURRENCE_LECTURES);
  assert.equal(enVol, CONCURRENCE_LECTURES);
  ouvrir();
  await Promise.all(taches);
  assert.equal(enVol, 0);
});

test("deux lectures simultanées de la même ressource n'ouvrent qu'une requête", async () => {
  let depart: () => void = () => {};
  const porte = new Promise<void>((resoudre) => {
    depart = resoudre;
  });
  let requetes = 0;
  const transport: Transport = {
    env: { url: "https://exemple.test", cle: "cle-test" },
    mock: false,
    vols: new Map(),
    attendre: async () => {},
    fetch: async (url) => {
      requetes += 1;
      if (url.includes("v_questions")) await porte;
      if (url.includes("v_questions")) {
        return json(200, [question({ accroche: "Déjà écrite" })]);
      }
      return json(200, []);
    },
  };
  const lectures = Promise.all([lireAccueilQuestions(transport), lireAccueilQuestions(transport)]);
  await Promise.resolve();
  assert.equal(requetes, 1);
  depart();
  const [gauche, droite] = await lectures;
  assert.equal(gauche.etat, "ok");
  assert.equal(droite.etat, "ok");
  assert.equal(requetes, 1);
});

test("un jour à venir reste fermé, même si la semaine est marquée ouverte", () => {
  const sources = [1, 2].map((rang) => ({
    id: `element-${rang}`,
    questionId: "question-a",
    rang,
    titre: `Titre ${rang}`,
    resume: `Résumé ${rang}`,
    annee: -1000 + rang,
    libelleDate: null,
    repereUsuel: false,
    datePublication: rang === 1 ? "2026-12-06" : "2026-12-20",
    publieLe: null,
  }));
  const ouverts = projeterElements(sources, MAINTENANT);
  assert.equal(ouverts[1].etat, "verrouille");
  const fermes = projeterElements(sources, MAINTENANT);
  assert.equal(fermes[1].etat, "verrouille");
  assert.deepEqual(Object.keys(fermes[1]).sort(), ["datePublication", "etat", "rang"]);
});

test("une question sans jour visible n'entre pas dans l'accueil", async () => {
  const { transport } = transportDe({
    v_questions: {
      statut: 200,
      corps: [
        question({
          question_id: "question-vide",
          intitule: "Sans jour",
          visible_depuis: null,
          prochaine_publication: "2026-12-07T05:00:00.000Z",
        }),
        question({
          question_id: "question-a",
          intitule: "Avec un jour",
          visible_depuis: "2026-12-06T05:00:00.000Z",
          prochaine_publication: null,
        }),
      ],
    },
    v_question_elements: (url: string) =>
      url.includes("question-vide")
        ? { statut: 200, corps: [] }
        : { statut: 200, corps: [element(1, "2026-12-06")] },
  });
  const accueil = await lireQuestionsPubliees(transport, MAINTENANT);
  assert.equal(accueil.etat, "ok");
  if (accueil.etat !== "ok") return;
  assert.deepEqual(accueil.questions.map((question) => question.intitule), ["Avec un jour"]);
});

test("un jour verrouillé ne déclenche pas la lecture du récit", async () => {
  const { transport, appels } = transportDe({
    v_question_elements: {
      statut: 200,
      corps: [element(1, "2026-12-06"), element(2, "2099-01-01")],
    },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: false, accroche: "Accroche" })] },
  });
  const elementLu = await lireElement("element-2", transport, MAINTENANT);
  assert.equal(elementLu.etat, "verrouille");
  if (elementLu.etat === "verrouille") {
    assert.equal("corps" in elementLu, false);
    assert.equal("titre" in elementLu, false);
  }
  assert.equal(appels.some((url) => url.includes("v_episode_publie")), false);
});

test("un timeout de vue masque la section et n'est relancé qu'une fois", async () => {
  const { transport, appels } = transportDe({
    v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 200, corps: [{ id: "element-1", titre: "Titre 1", resume: "Résumé 1", corps: "Récit." }] },
    v_episode_references: {
      statut: 500,
      corps: { code: "57014", message: "canceling statement due to statement timeout" },
    },
    v_episode_position: { statut: 200, corps: [] },
    v_element_frise: { statut: 500, corps: { code: "57014", message: "canceling statement due to statement timeout" } },
    v_element_noeuds: { statut: 200, corps: [] },
    v_element_civilisation: { statut: 200, corps: [] },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.equal(elementLu.corps, "Récit.");
  assert.deepEqual(elementLu.references, []);
  assert.deepEqual(elementLu.jalons, []);
  assert.equal(appels.filter((url) => url.includes("v_episode_references")).length, ESSAIS_MAX);
  assert.equal(appels.filter((url) => url.includes("v_element_frise")).length, ESSAIS_MAX);
  assert.ok(appels.filter((url) => url.includes("v_episode_publie")).length <= ESSAIS_MAX);
});

test("l'épisode illisible est la seule erreur de page", async () => {
  const { transport, appels } = transportDe({
    v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 500, corps: { code: "57014", message: "canceling statement due to statement timeout" } },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "erreur");
  assert.equal(appels.filter((url) => url.includes("v_episode_publie")).length, ESSAIS_MAX);
});

test("une situation illisible laisse le récit quand l'épisode se lit", async () => {
  const { transport } = transportDe({
    v_question_elements: { statut: 503, corps: { message: "panne" } },
    v_episode_publie: { statut: 200, corps: [{ id: "element-1", titre: "Titre sauvé", resume: "Résumé", corps: "Récit." }] },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.equal(elementLu.titre, "Titre sauvé");
  assert.equal(elementLu.corps, "Récit.");
  assert.deepEqual(elementLu.references, []);
  assert.equal(elementLu.questionId, "");
});

test("zéro ligne masque la couche, même si les exemples sont autorisés", async () => {
  const { transport } = transportDe(
    {
      v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
      v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
      v_episode_publie: { statut: 200, corps: [{ id: "element-1", titre: "Titre 1", resume: "Résumé 1", corps: "Récit." }] },
      v_episode_references: { statut: 200, corps: [] },
      v_episode_position: { statut: 200, corps: [] },
      v_element_frise: { statut: 200, corps: [] },
      v_element_noeuds: { statut: 200, corps: [] },
      v_element_civilisation: { statut: 200, corps: [] },
    },
    { mock: true },
  );
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.deepEqual(elementLu.jalons, []);
  assert.deepEqual(elementLu.noeuds, []);
  assert.deepEqual(elementLu.civilisations, []);
  assert.equal(elementLu.cadrage, null);
  assert.deepEqual(elementLu.phrases, []);
  assert.deepEqual(elementLu.liensCausaux, []);
});

test("une vue absente peut montrer un exemple, et un rôle vide va dans Lié à", async () => {
  assert.equal(classerRole(null), "lie");
  assert.equal(classerRole("cause"), "cause");
  assert.equal(classerRole("consequence"), "consequence");
  const { transport } = transportDe(
    {
      v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
      v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
      v_episode_publie: { statut: 200, corps: [{ titre: "Titre 1", resume: "Résumé 1", corps: "Récit." }] },
      v_episode_references: { statut: 200, corps: [] },
      v_episode_position: { statut: 404, corps: { code: "42P01" } },
      v_element_frise: { statut: 404, corps: { code: "PGRST205" } },
      v_element_noeuds: {
        statut: 200,
        corps: [{ episode_id: "element-1", noeud_id: "noeud-a", libelle: "Ebsambal", role: null, description_courte: null, ordre: 1 }],
      },
      v_noeud_liens: { statut: 200, corps: [] },
      v_element_civilisation: { statut: 404, corps: { code: "42P01" } },
    },
    { mock: true },
  );
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.equal(elementLu.jalons.some((jalon) => jalon.fictif), true);
  assert.equal(elementLu.civilisations[0]?.fictif, true);
  assert.equal(elementLu.noeuds[0]?.libelle, "Ebsambal");
  assert.equal(elementLu.noeuds[0]?.groupe, "lie");
});

test("les nœuds suivent leur couche, une phrase vide disparaît, un lien causal se lit en flèche", async () => {
  const { transport } = transportDe({
    v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 200, corps: [{ corps: "Récit." }] },
    v_episode_references: { statut: 200, corps: [] },
    v_episode_position: { statut: 200, corps: [] },
    v_element_frise: { statut: 200, corps: [] },
    v_element_noeuds: {
      statut: 200,
      corps: [
        {
          episode_id: "element-1",
          noeud_id: "noeud-a",
          libelle: "Ebsambal",
          role: null,
          role_brut: "associe",
          description_courte: null,
          ordre: 1,
          couche: "quand",
        },
      ],
    },
    v_noeud_liens: { statut: 200, corps: [] },
    v_element_civilisation: { statut: 200, corps: [] },
    v_element_couches: {
      statut: 200,
      corps: [
        { couche: "quand", phrase: "Une phrase pour situer le jour.", ordre: 1 },
        { couche: "qui", phrase: null, ordre: 2 },
        { couche: "pourquoi", phrase: "   ", ordre: 3 },
      ],
    },
    v_element_liens_causaux: {
      statut: 200,
      corps: [
        { relation: "permet", source_enonce: "La crue", cible_enonce: "la récolte", ordre: 1 },
        { relation: null, source_enonce: null, cible_enonce: "sans cause", ordre: 2 },
      ],
    },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.equal(elementLu.noeuds[0]?.couche, "quand");
  assert.equal(elementLu.noeuds[0]?.groupe, "lie");
  assert.equal(elementLu.noeuds[0]?.libelle, "Ebsambal");
  assert.deepEqual(
    elementLu.phrases.map((phrase) => phrase.couche),
    ["quand"],
  );
  assert.equal(elementLu.liensCausaux.length, 1);
  assert.equal(elementLu.liensCausaux[0]?.relation, "permet");
  assert.equal(elementLu.liensCausaux[0]?.source, "La crue");
  assert.equal(elementLu.liensCausaux[0]?.cible, "la récolte");
  assert.deepEqual(elementLu.civilisations, []);
});

test("sans l'interrupteur, une vue absente reste masquée", async () => {
  const { transport } = transportDe({
    v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 200, corps: [{ corps: "Récit." }] },
    v_episode_references: { statut: 200, corps: [] },
    v_episode_position: { statut: 200, corps: [] },
    v_element_frise: { statut: 404, corps: { code: "42P01" } },
    v_element_noeuds: { statut: 404, corps: { code: "42P01" } },
    v_element_civilisation: { statut: 404, corps: { code: "42P01" } },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.deepEqual(elementLu.jalons, []);
  assert.deepEqual(elementLu.noeuds, []);
  assert.deepEqual(elementLu.civilisations, []);
});

test("la frise prend le numéro de jour dans la question, pas l'ordre de la ligne", async () => {
  const { transport } = transportDe({
    v_question_elements: {
      statut: 200,
      corps: [element(1, "2026-12-06", { annee: -3000 }), element(2, "2026-12-06", { annee: -2560 })],
    },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 200, corps: [{ corps: "Récit." }] },
    v_episode_references: { statut: 200, corps: [] },
    v_episode_position: { statut: 200, corps: [] },
    v_element_frise: {
      statut: 200,
      corps: [
        {
          jalon_type: "repere_long",
          libelle: "Repère ancien",
          annee: -3400,
          cible_episode_id: null,
          ordre: 1,
        },
        {
          jalon_type: "element_question",
          libelle: "Premier jour",
          annee: -3000,
          cible_episode_id: "element-1",
          ordre: 3,
        },
        {
          jalon_type: "element_question",
          libelle: "Deuxième jour",
          annee: -2560,
          cible_episode_id: "element-2",
          ordre: 16,
        },
        {
          jalon_type: "element_question",
          libelle: "Sans jour connu",
          annee: -100,
          cible_episode_id: "element-inconnu",
          ordre: 9,
        },
      ],
    },
    v_element_noeuds: { statut: 200, corps: [] },
    v_element_civilisation: { statut: 200, corps: [] },
  });
  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  const parLibelle = new Map(elementLu.jalons.map((jalon) => [jalon.libelle, jalon.jour]));
  assert.equal(parLibelle.get("Repère ancien"), null);
  assert.equal(parLibelle.get("Premier jour"), 1);
  assert.equal(parLibelle.get("Deuxième jour"), 2);
  assert.equal(parLibelle.get("Sans jour connu"), null);
  const prepares = preparerJalons(
    [{ jalon_type: "element_question", libelle: "Seul", annee: -3000, cible_episode_id: "element-1", ordre: 8 }],
    "element-1",
    new Set(),
    false,
    new Map([["element-1", 1]]),
  );
  assert.equal(prepares[0]?.jour, 1);
  assert.notEqual(prepares[0]?.jour, prepares[0]?.ordre);
});

test("le libellé de date s'affiche tel quel, et un libellé vide ne montre pas l'année", async () => {
  const { transport } = transportDe({
    v_question_elements: {
      statut: 200,
      corps: [
        element(1, "2026-12-06", {
          annee: -3000,
          libelle_date: "vers 3000 av. J.-C.",
          libelle_date_nature: "repere_usuel",
        }),
        element(6, "2026-12-06", {
          annee: 50,
          libelle_date: "Ier siècle apr. J.-C.",
          libelle_date_nature: "repere_usuel",
        }),
        element(7, "2026-12-06", {
          annee: 1960,
          annee_sourcee: 1960,
          libelle_date: "1960",
          libelle_date_nature: "sourcee",
        }),
        element(2, "2026-12-06", { annee: -2560, libelle_date: null, libelle_date_nature: null }),
      ],
    },
    v_questions: { statut: 200, corps: [question({ ouverture_complete: true, accroche: "Accroche" })] },
    v_episode_publie: { statut: 200, corps: [{ corps: "Récit." }] },
    v_episode_references: { statut: 200, corps: [] },
    v_episode_position: { statut: 200, corps: [] },
    v_element_frise: {
      statut: 200,
      corps: [
        {
          jalon_type: "repere_long",
          libelle: "Sommet",
          annee: -3000,
          libelle_date: null,
          cible_episode_id: null,
          ordre: 1,
        },
        {
          jalon_type: "element_question",
          libelle: "Premier jour",
          annee: -3000,
          libelle_date: "vers 3000 av. J.-C.",
          cible_episode_id: "element-1",
          ordre: 3,
        },
        {
          jalon_type: "repere_long",
          libelle: "Estimation",
          annee: -3400,
          libelle_date: "3400 av. J.-C.",
          cible_episode_id: null,
          ordre: 2,
        },
      ],
    },
    v_element_noeuds: { statut: 200, corps: [] },
    v_element_civilisation: { statut: 200, corps: [] },
  });
  const page = await lireQuestion("question-a", transport, MAINTENANT);
  assert.equal(page.etat, "ok");
  if (page.etat !== "ok") return;
  const premier = page.elements.find((entree) => entree.etat === "ouvert" && entree.rang === 1);
  const siecle = page.elements.find((entree) => entree.etat === "ouvert" && entree.rang === 6);
  const sans = page.elements.find((entree) => entree.etat === "ouvert" && entree.rang === 2);
  const source = page.elements.find((entree) => entree.etat === "ouvert" && entree.rang === 7);
  assert.equal(premier?.etat, "ouvert");
  assert.equal(siecle?.etat, "ouvert");
  assert.equal(sans?.etat, "ouvert");
  assert.equal(source?.etat, "ouvert");
  if (premier?.etat !== "ouvert" || siecle?.etat !== "ouvert" || sans?.etat !== "ouvert" || source?.etat !== "ouvert") return;
  assert.equal(premier.libelleDate, "vers 3000 av. J.-C.");
  assert.equal(premier.repereUsuel, true);
  assert.equal(premier.annee, -3000);
  assert.equal(siecle.libelleDate, "Ier siècle apr. J.-C.");
  assert.equal(siecle.repereUsuel, true);
  assert.equal(source.libelleDate, "1960");
  assert.equal(source.repereUsuel, false);
  assert.equal(sans.libelleDate, null);
  assert.equal(sans.annee, -2560);

  const elementLu = await lireElement("element-1", transport, MAINTENANT);
  assert.equal(elementLu.etat, "ouvert");
  if (elementLu.etat !== "ouvert") return;
  assert.equal(elementLu.libelleDate, "vers 3000 av. J.-C.");
  assert.equal(elementLu.repereUsuel, true);
  const sommet = elementLu.jalons.find((jalon) => jalon.libelle === "Sommet");
  const jour = elementLu.jalons.find((jalon) => jalon.libelle === "Premier jour");
  const estimation = elementLu.jalons.find((jalon) => jalon.libelle === "Estimation");
  assert.equal(sommet?.libelleDate, null);
  assert.equal(sommet?.repereUsuel, false);
  assert.equal(sommet?.annee, -3000);
  assert.equal(jour?.libelleDate, "vers 3000 av. J.-C.");
  assert.equal(jour?.repereUsuel, true);
  assert.equal(estimation?.libelleDate, "3400 av. J.-C.");
  assert.equal(estimation?.repereUsuel, false);
});

test("un identifiant inconnu ne devient un jour sans carte que dans les exemples", async () => {
  const nom = ["NEXT_PUBLIC", "KAIROS_MOCK"].join("_");
  const precedent = process.env[nom];
  delete process.env[nom];
  const { transport } = transportDe({
    v_question_elements: { statut: 200, corps: [] },
    v_questions: { statut: 200, corps: [] },
  });
  const sansExemple = await lireElement("fictif-sans-carte", transport, MAINTENANT);
  assert.equal(sansExemple.etat, "vide");
  process.env[nom] = "1";
  try {
    const exemple = await lireElement("fictif-sans-carte", transport, MAINTENANT);
    assert.equal(exemple.etat, "ouvert");
    if (exemple.etat !== "ouvert") return;
    assert.equal(exemple.titre, "Jour fictif sans carte");
    assert.equal(exemple.cadrage, null);
    assert.equal(exemple.saisonCode, "autre");
  } finally {
    if (precedent == null) delete process.env[nom];
    else process.env[nom] = precedent;
  }
});

test("la synthèse lit v_question_noeuds seulement quand les sept jours sont visibles", async () => {
  const jours = [1, 2, 3, 4, 5, 6, 7].map((rang) => element(rang, "2026-12-06"));
  const commun = {
    v_questions: { statut: 200, corps: [question({ accroche: "Déjà écrite" })] },
    v_element_noeuds: { statut: 200, corps: [{ libelle: "Ne pas utiliser" }] },
  };
  const incomplet = transportDe({
    ...commun,
    v_question_elements: { statut: 200, corps: [element(1, "2026-12-06")] },
    v_question_noeuds: { statut: 200, corps: [{ noeud_id: "n", libelle: "Trop tôt", affichage_rang: 1 }] },
  });
  const sansSept = await lireQuestion("question-a", incomplet.transport, MAINTENANT);
  assert.equal(sansSept.etat, "ok");
  if (sansSept.etat !== "ok") return;
  assert.deepEqual(sansSept.noeuds, []);
  assert.equal(incomplet.appels.some((url) => url.includes("v_question_noeuds")), false);
  assert.equal(incomplet.appels.some((url) => url.includes("v_element_noeuds")), false);

  const absente = transportDe({
    ...commun,
    v_question_elements: { statut: 200, corps: jours },
    v_question_noeuds: { statut: 404, corps: { code: "42P01" } },
  });
  const sansVue = await lireQuestion("question-a", absente.transport, MAINTENANT);
  assert.equal(sansVue.etat, "ok");
  if (sansVue.etat !== "ok") return;
  assert.deepEqual(sansVue.noeuds, []);
  assert.equal(absente.appels.some((url) => url.includes("v_element_noeuds")), false);

  const presente = transportDe({
    ...commun,
    v_question_elements: { statut: 200, corps: jours },
    v_question_noeuds: {
      statut: 200,
      corps: [
        { noeud_id: "b", libelle: "Ensuite", affichage_rang: 12, affichage_groupe: "quand", couche: "quand" },
        { noeud_id: "a", libelle: "D'abord", affichage_rang: 2, affichage_groupe: "qui", couche: "fait" },
        { noeud_id: "vide", libelle: "Sans rang", affichage_rang: null, affichage_groupe: "fait" },
      ],
    },
    v_element_noeuds: {
      statut: 200,
      corps: [
        { noeud_id: "b", description_courte: "Texte de B" },
        { noeud_id: "a", description_courte: "Texte de A" },
        { noeud_id: "a", description_courte: "Doublon ignoré" },
      ],
    },
  });
  const avecVue = await lireQuestion("question-a", presente.transport, MAINTENANT);
  assert.equal(avecVue.etat, "ok");
  if (avecVue.etat !== "ok") return;
  assert.deepEqual(
    avecVue.noeuds.map((noeud) => [noeud.ordre, noeud.libelle, noeud.bloc, noeud.description]),
    [
      [2, "D'abord", "qui", "Texte de A"],
      [12, "Ensuite", "quand", "Texte de B"],
    ],
  );
  const lecturesDescriptions = presente.appels.filter((url) => url.includes("v_element_noeuds"));
  assert.equal(lecturesDescriptions.length, 1);
  assert.equal(lecturesDescriptions[0]?.includes("noeud_id=in."), true);
});

test("un nœud qui cite un jour fermé est entièrement masqué", async () => {
  assert.deepEqual(rangsCites("des jours 1 à 4"), [1, 2, 3, 4]);
  assert.deepEqual(rangsCites("trois jours de la Volga"), []);
  const { transport } = transportDe({
    v_element_noeuds: {
      statut: 200,
      corps: [
        {
          episode_id: "element-1",
          noeud_id: "mixte",
          libelle: "Deux temps",
          description_courte: "Au jour 1, il part. Au jour 4, il arrive.",
          ordre: 1,
          role: null,
        },
        {
          episode_id: "element-1",
          noeud_id: "seul",
          libelle: "Le camp",
          description_courte: "Au jour 1, le camp est une ville.",
          ordre: 2,
          role: null,
        },
      ],
    },
    v_noeud_liens: { statut: 200, corps: [] },
  });
  const lus = await lireNoeuds("element-1", transport, new Set(), new Set([1]));
  assert.equal(lus.etat, "ok");
  if (lus.etat !== "ok") return;
  assert.deepEqual(lus.noeuds.map((noeud) => noeud.id), ["seul"]);
  assert.equal(lus.noeuds[0]?.description, "Au jour 1, le camp est une ville.");
});
