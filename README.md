# Kairos

Apprendre l'histoire du monde, une question par semaine.

Le dépôt contient le socle Next.js : l'accueil de la semaine, la page d'un jour, et la carte du monde. La production statique déjà en ligne n'est pas modifiée par cette branche.

## Lancer en local

```bash
npm install
cp .env.example .env.local
```

Renseigner dans `.env.local`, sans les committer :

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

La clé est la clé **anon**, publique et en lecture seule. Ne jamais y mettre la clé `service_role`.

```bash
npm test
npm run dev
```

- `/` les questions : celle de la semaine en grand, les précédentes en cartes
- `/question/[id]` présentation, puis les sept jours
- `/jour/[id]` récit d'un élément paru, bloc Comprendre, sources
- `/carte` exploration mondiale (`?annee=-196&lat=…&lng=…&zoom=…` ou `?bbox=ouest,sud,est,nord`)

## Variables sur Vercel

Projet → Settings → Environment Variables. Ajouter les deux variables pour Production, Preview et Development. Les variables `NEXT_PUBLIC_` sont figées au moment du build : un nouveau déploiement est nécessaire après les avoir enregistrées. Ce dépôt ne déclenche pas ce déploiement, et ne change pas les réglages du projet. La carte statique déjà en production doit rester en place tant que cette branche n'est pas fusionnée volontairement.

## Données

Les lectures de la carte passent par `lib/donnees.ts`. Celles des questions et des éléments passent par `lib/kairos-data.ts`.

- Questions : `v_questions`, `v_question_elements`, `v_element_frise`, `v_element_noeuds`, `v_noeud_liens`, `v_element_civilisation`
- Déjà en place : `v_accueil_semaine`, `v_semaine_jours`, `v_episode_publie`, `v_episode_references`, `v_episode_position`
- Carte : `v_carte_dates`, RPC `carte_couche` (`p_leger`) et `carte_zone_detail` (`p_id`)

Si `accroche` est vide, le texte vient de `description` dans `v_accueil_semaine`. Une présentation vide, une frise vide, des nœuds vides ou une civilisation vide ne s'affichent pas. Zéro ligne et une vue absente (404 ou `42P01`) se traitent de la même façon pour les questions et les éléments : on reprend les vues déjà en place. Une couche d'exemple n'existe que dans `lib/mock-kairos.ts` et ne s'affiche que si `NEXT_PUBLIC_KAIROS_MOCK=1` et que la vue est absente. Une vue qui répond zéro ligne reste masquée.

`carte_couche` est appelée avec `p_leger: true`. Le détail (note de méthode, source, licence, années, Wikipédia) est chargé au clic via `carte_zone_detail`, et mis en cache par identifiant. Si la signature allégée est refusée, un appel sans `p_leger` reste possible. Une erreur 500 ne déclenche qu'un seul nouvel essai, puis le message « Couche indisponible pour cette date. » : le fond de carte reste utilisable.

Les pages d'accueil, de question et de jour sont régénérées au plus toutes les 60 secondes. Un jour paraît donc peu après minuit, heure de Paris. Une erreur de chargement n'est pas mise en cache. Une lecture ratée est relancée au plus trois fois, après 1 s, 2 s puis 4 s. Une vue absente n'est pas relancée.

## Parution des jours

Par défaut, un jour est ouvert si `date_publication` est antérieure ou égale à aujourd'hui en heure de Paris. Les jours suivants restent visibles, verrouillés, sans titre, sans résumé et sans lien. Leur texte n'est pas envoyé au navigateur.

Si `ouverture_complete` vaut vrai, les sept éléments sont ouverts. Quand la colonne est vide, la semaine Égypte listée dans `config/semaines-ouvertes.ts` reste ouverte pour le test du 6 décembre 2026.

## Carte

Une seule carte du monde, rendue en canvas. La vue initiale est la saison S1 (Égypte, emprise [[15, 20], [37, 40]], année −2560). Le curseur s'aimante aux dates réellement publiées ; l'échelle est plus courte entre −3000 et 50. Le composant `<Carte annee bbox misesEnAvant />` se réutilise dans une page.

Fond : Esri World Shaded Relief, sans libellés. Fleuves, lacs et côtes : Natural Earth 10m, domaine public, allégés dans `public/hydrographie/` (le Nil est renforcé de Khartoum au delta). Les toponymes historiques et les lieux de la semaine ne s'affichent que s'ils sont fournis. Rien n'est inventé ; un lieu fictif existe seulement dans les tests.

Attribution toujours visible sur chaque carte : Cliopatria v0.2.2 (CC BY 4.0), Bennett et al. (2025), Esri, Natural Earth.

## Limites

- Les nœuds se rangent selon leur couche. Un rôle vide, sans couche, reste dans « Lié à ». Pourquoi montre les liens causaux sous la forme « cause → conséquence ». Une phrase de couche absente est masquée, sans erreur. La frise n'a pas encore de repère de temps long.
- `p_leger` et `carte_zone_detail` ne sont pas encore déployés : les couches complètes sont chargées, et la note de méthode vient de la propriété déjà présente.
- Fusionner cette branche sur le projet Vercel qui sert aujourd'hui le site statique le remplacerait. Ce n'est pas fait ici.
