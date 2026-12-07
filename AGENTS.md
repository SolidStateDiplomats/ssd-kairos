# Kairos

Contexte permanent du front. Le lire au début de chaque tâche, avant d'explorer le dépôt. Dépôt public : aucun secret, aucune clé, aucune valeur d'environnement dans le code, les commits ou les commentaires.

Production : https://ssd-kairos.vercel.app. Next.js (App Router), lectures Supabase, hébergement Vercel. Pas de workflow GitHub Actions : le déploiement Vercel de `main` est la production.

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

Absents du code de `main` : `kairos_page_jour`, `v_question_noeuds`, `v_element_reperes`. La frise passe par `v_element_frise`, les peuples par `v_element_civilisation`.

`lib/personnages.ts` lit `v_element_personnages` (anon), filtré sur `episode_id`, trié par `ordre`. Champs affichés : `nom`, `role_ligne`, `epoque_libelle`. Sans fiche, la section Qui garde la phrase de `v_element_couches`.

`lib/phrases-marquees.ts` lit `v_episode_phrases` (`phrase`, `nature`) et `v_element_couches.phrases_nature`. Une nature `interpretation` ou `non_sourcee` pose une icône après la phrase trouvée telle quelle dans le récit ou dans une couche. Une phrase absente de la page est ignorée. `fait` ne porte pas d'icône.

`lib/modele-simple.ts` lit `v_episode_quand`, `v_episode_qui`, `v_episode_ou` et `v_episode_cadrage`. Une ligne dans l'une des trois premières bascule l'épisode : Quand, Qui et Où viennent de ces vues, le cadrage de `v_episode_cadrage`, les points de `geometrie` ou de la latitude et de la longitude. Les sources citées (`source_libelle`, lien si `source_url`) s'ajoutent en fin de récit ; la fiabilité n'est écrite que si elle est incertaine ou contestée. Sans ligne, l'affichage actuel reste, y compris `v_episode_position` et `v_element_personnages`.

`lib/lieux.ts` lit `v_element_lieux` et `v_element_trajet` (anon). Le nom affiché est `nom_source`, sauf titre anglais. Pas de lecture de `fait_brut`. La table `cadre_element_lieu` n'est pas lisible en anon : la vue suffit.

`lib/themes.ts` lit `v_theme`, `v_theme_entite`, `v_theme_evenement` et `v_theme_connexion`. Les pages `/entites`, `/evenements` et `/connexions` filtrent ces lignes selon l'URL. Une entité présente dans plusieurs thèmes reste une seule ligne. Ces pages et les pages jour se revalident en 60 s et expirent à 300 s. Le tag `lecture-2` et `POST /api/revalidate` les purgent.

Une page jour qui a déjà un texte publié garde ce texte. Les lignes de `v_episode_qui` et `v_episode_quand` s'ajoutent en bas, avec des liens. Une page sans ce texte, si ces vues ont des lignes, garde l'affichage du modèle simplifié.

## Conventions

- Clé anon seulement (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Aucune clé de rôle service côté client ni dans le dépôt.
- Lecture par des vues et des fonctions, jamais dans les tables.
- Noms de lieux sur la carte du jour : `nom_source` tel qu'en base (Tanais, Etilia, Soldaia). Pas de nom actuel, pas de titre anglais. Ne pas coder de forme ancienne en dur.
- Aucun texte anglais visible.
- La base fait foi, le front n'ajoute aucun filtre de visibilité. Une ligne de vue s'affiche ; sinon, 404 ou absence. Pas de recalcul de date, d'heure, de jour verrouillé, de semaine ouverte, de nœud visible ni de sommet.
- Visuel : grande illustration pleine largeur, sans aucun libellé « Illustration générée » ; époque et région sous le titre, depuis `epoque_libelle` et `region_libelle` (sans valeur, rien, pas même un tiret) ; couleurs méditerranéennes vives (`app/globals.css`) ; nœuds en bas des pages jour, avec un en-tête, et sur la page question seulement le dimanche.
- Avant chaque envoi sur `main` : typecheck, tests unitaires et build local. L'envoi se fait directement sur `main`, sans pull request. Vercel déploie la production. Si `main` refuse l'envoi, ouvrir une PR et le signaler.
- Revalidation du cache (60 s) à chaque bascule de contenu. Mettre à jour « État en cours » après chaque envoi sur `main`.

## État en cours

Encore ouverte :

- #24 `cursor/frise-annee-5682` (`caf08865`) : année de la frise en grand et en gras. Pas caduque.

#25 et #26 sont fermées : leur carte est sur `main` (`v_element_lieux`, `v_element_trajet`, noms `nom_source`, attribution GeoNames).

Le crédit de catalogue « Pleiades contributors » ne s'affiche plus. Le snapshot d'Égypte au J2 (`carte_couche`, `p_annee` -2560) renvoie encore « Période thinite » (`from_year` -2700, `to_year` -2501). « Ancien Empire » n'est renvoyé qu'à -2400. La fonction n'a pas de paramètre snapshot. Le front ne substitue pas l'année.

La section Qui du jour liste les fiches de `v_element_personnages` dès qu'il y en a une. Le bloc de texte de la couche ne s'affiche plus dans ce cas.

Les phrases `interpretation` et `non_sourcee` portent une icône dans le récit et les couches. Au 7 décembre, `v_episode_phrases` et `phrases_nature` sont encore vides.

Le modèle simplifié (`v_episode_quand`, `v_episode_qui`, `v_episode_ou`, `v_episode_cadrage`) est lu. Aucun épisode n'a encore de ligne : Mongols et Égypte restent sur l'affichage actuel.

`/entites` et `/evenements` lisent les vues par thème. Au 7 décembre : 206 entités (104 Égypte, 102 Mongols), aucun événement, aucune connexion.

Prochains lots, envoyés sur `main` :

- Nœuds, depuis `main` à jour. Page jour : en bas, après Sources, sous « Les fils qui relient ce jour aux autres ». La vue décide quels nœuds existent ; le front ne les filtre pas. Page question : seulement le dimanche, lecture exclusive de `v_question_noeuds` (`affichage_rang`, blocs `qui`, `quand`, `fait`). Pas de repli si la vue manque.
- Bascule vers `kairos_page_jour` le 8 décembre vers 14:00. La fonction ne porte ni les points de carte ni les colonnes d'affichage des nœuds. Garder les lectures de vues actuelles en repli. Fichiers probables : `lib/kairos-data.ts`, éventuellement `app/jour/[id]/page.tsx`.
