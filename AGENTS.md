# Kairos

Contexte permanent du front. Le lire au début de chaque tâche, avant d'explorer le dépôt. Dépôt public : aucun secret, aucune clé, aucune valeur d'environnement dans le code, les commits, les PR ou les commentaires. Ne rien fusionner ici : la fusion suit la vérification de l'aperçu Vercel.

`main` au 7 décembre 2026 : `3d3fef2`. Production : https://ssd-kairos.vercel.app. Next.js (App Router), lectures Supabase, hébergement Vercel. Pas de workflow GitHub Actions : le check visible est le déploiement Vercel.

## Structure

Les pages utiles n'exportent pas `revalidate`. Elles passent par `"use cache"`, `cacheLife` et le tag `lecture-${VERSION_LECTURE}` (`VERSION_LECTURE` vaut `"2"` dans `lib/donnees.ts`). `POST /api/revalidate` purge ce tag.

| Route | Fichier | Fraîcheur |
|---|---|---|
| `/` | `app/page.tsx` | stale et revalidate 60 s, expire 300 s |
| `/question/[id]` | `app/question/[id]/page.tsx` | 60 s / 300 s |
| `/jour/[id]` | `app/jour/[id]/page.tsx` | 60 s / 300 s |
| `/carte` | `app/carte/page.tsx` | pas de `cacheLife` |
| `GET /api/couche/[annee]` | `app/api/couche/[annee]/route.ts` | stale 60 s, revalidate 3600 s, expire 86400 s ; CDN `s-maxage=3600` |
| `POST /api/revalidate` | `app/api/revalidate/route.ts` | purge le tag de lecture et les chemins `/`, `/question`, `/jour` |
| `POST /api/revalider-couche` | `app/api/revalider-couche/route.ts` | purge le tag de couche (`revalidateTag`, `expire: 0`) |

Les deux POST exigent `Authorization: Bearer` égal à `KAIROS_REVALIDATE_SECRET`. Sans secret configuré, elles répondent 503. `NEXT_PUBLIC_KAIROS_MOCK=1` ne sert qu'aux tests et reste vide en production. Concurrence : `CONCURRENCE_LECTURES = 3`, `RELANCES_MAX = 1` (`lib/kairos-data.ts`). `proxy.ts` interroge `v_question_elements` et répond 404 si le jour n'y est pas.

### Composants

- Illustration : `components/bandeau-question.tsx` (page question) et la carte dans `app/page.tsx`. L'URL vient de `illustration_url` (`v_questions`). Sur `main`, le bandeau question est une vignette (`max-w-xs`, `object-cover`) et peut afficher « Illustration générée ».
- Carte du monde : `components/carte.tsx`, `components/carte-leaflet.tsx`, `components/carte.css`, `components/attente-carte.tsx`, `components/attribution-carte.tsx`, `components/selecteur-annees.tsx`. Couches via `GET /api/couche/[annee]`, lectures dans `lib/donnees.ts`. Ne pas modifier `fitBounds` ni la taille du conteneur sans instruction.
- Section Où : `components/comprendre.tsx` (`section#ou`), carte `components/carte-jour.tsx`. Sur `main`, seul le cadrage de `v_episode_position` est dessiné.
- Page question : bandeau, récit `components/texte-long.tsx`, tuiles `components/elements-question.tsx`.
- Nœuds sur `main` : lus dans `v_element_noeuds` et `v_noeud_liens`, affichés dans `comprendre.tsx`, groupés par `couche` (quand, où, pourquoi, qui).

### Objets lus

`lib/kairos-data.ts` (`VUES_KAIROS`) lit uniquement des vues : `v_questions`, `v_question_elements`, `v_accueil_semaine`, `v_semaine_jours`, `v_element_frise`, `v_element_noeuds`, `v_noeud_liens`, `v_element_liens_causaux`, `v_element_couches`, `v_element_civilisation`, `v_episode_publie`, `v_episode_references`, `v_episode_position`.

Le `select` de `v_questions` sur `main` est une liste fixe de 16 colonnes. `epoque_libelle` et `region_libelle` n'y sont pas demandées. La PR #31 les ajoute.

`lib/donnees.ts` relit les vues d'accueil, de jours, d'épisode et de position, plus `v_carte_dates`, et appelle les fonctions `carte_couche` et `carte_zone_detail`. L'accueil public passe par `lireQuestionsPubliees()` (`v_questions`), pas seulement par `v_accueil_semaine`.

Absents du code de `main` : `kairos_page_jour`, `v_question_noeuds`, `v_element_lieux`, `v_element_trajet`, `v_element_reperes`, `v_element_personnages`. La frise passe par `v_element_frise`, les peuples par `v_element_civilisation`.

Sur la branche de la PR #25 seulement, `lib/lieux.ts` lit `v_element_lieux` et `v_element_trajet`. Sa fonction `lireFaits` interroge en plus la table `fait_brut` pour l'infobulle. Dette : la remplacer par une vue avant un retrait des droits sur la table. En cas d'erreur la carte reste, l'infobulle perd les énoncés.

## Conventions

- Clé anon seulement (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Aucune clé de rôle service côté client ni dans le dépôt.
- Lecture par des vues et des fonctions, jamais dans les tables. Seule dette : `fait_brut` dans `lib/lieux.ts` sur la branche de la carte #25.
- Noms de lieux anciens : `COALESCE(nom_normalise, nom_source)`. Le nom actuel ne sert que de repli. Ne pas coder de forme ancienne en dur.
- Aucun texte anglais visible.
- Rien de visible avant 06:00 (Luxembourg). Ce sont les vues qui l'imposent. Le front ne les contourne pas et n'affiche pas une ligne qu'elles taisent.
- Visuel : grande illustration pleine largeur, sans aucun libellé « Illustration générée » ; époque et région sous le titre, depuis `epoque_libelle` et `region_libelle` (sans valeur, rien, pas même un tiret) ; couleurs méditerranéennes vives (`app/globals.css`) ; nœuds en bas des pages jour, avec un en-tête, et sur la page question seulement le dimanche.
- Aperçu Vercel vérifié avant chaque fusion. Revalidation du cache (60 s) à chaque bascule de contenu.
- Une PR par lot. Mettre à jour « État en cours » à chaque fusion.

## État en cours

Ouvertes, non fusionnées :

- #24 `cursor/frise-annee-5682` (`caf08865`) : année de la frise en grand et en gras. Hors lot du jour.
- #25 `cursor/carte-a-venir-3b91` (`6dab05b`) : lieux et trajet du jour. Base encore `d0aa7e1`, un commit derrière `main` (#30). `lib/toponymes.ts` force encore `nom_source` sur une liste de fiches, au lieu du `COALESCE` ci-dessus. L'anachronisme Égypte J2 reste : `lib/egypte.ts` peut montrer un libellé anglais de la source.
- #26 `cursor/lieux-trajets-jour-3b91` (`57ce872`), empilée sur #25 : probablement caduque, dépassée par #25. Ne pas la fusionner telle quelle.
- #31 `cursor/illustration-epoque-d6e0` : illustration pleine largeur, retrait de « Illustration générée », époque et région sous le titre.

Prochains lots, une PR chacun :

- Carte #25 : recaler sur `main`, noms anciens selon le `COALESCE`, anachronisme Égypte J2 (snapshot selon l'année de l'élément, plus de libellé anglais).
- Nœuds, depuis `main` à jour après #25. Page jour : en bas, après Sources, sous « Les fils qui relient ce jour aux autres », seulement si tous les jours liés sont publiés (`kairos_noeud_visible`, et un filtre serveur). Page question : seulement le dimanche, lecture exclusive de `v_question_noeuds` (`affichage_rang`, blocs `qui`, `quand`, `fait`). Pas de repli si la vue manque. Ne pas ressortir l'essai retiré de #25.
- Bascule vers `kairos_page_jour` le 8 décembre vers 14:00. La fonction ne porte ni les points de carte ni les colonnes d'affichage des nœuds. Garder les lectures de vues actuelles en repli. Fichiers probables : `lib/kairos-data.ts`, éventuellement `app/jour/[id]/page.tsx`.
