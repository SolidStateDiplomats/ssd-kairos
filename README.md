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

- `/` accueil de la semaine
- `/jour/[id]` texte d'un jour paru, sources, carte
- `/carte` exploration mondiale (`?annee=-196&lat=…&lng=…&zoom=…` ou `?bbox=ouest,sud,est,nord`)

## Variables sur Vercel

Projet → Settings → Environment Variables. Ajouter les deux variables pour Production, Preview et Development. Les variables `NEXT_PUBLIC_` sont figées au moment du build : un nouveau déploiement est nécessaire après les avoir enregistrées. Ce dépôt ne déclenche pas ce déploiement, et ne change pas les réglages du projet. La carte statique déjà en production doit rester en place tant que cette branche n'est pas fusionnée volontairement.

## Données

Toutes les lectures Supabase passent par `lib/donnees.ts`. Les noms de vues, provisoires, n'y sont écrits qu'une fois :

- `v_accueil_semaine`, `v_semaine_jours`, `v_episode_publie`, `v_episode_references`, `v_episode_position`
- `v_carte_dates` et les RPC `carte_couche` (`p_leger`) et `carte_zone_detail` (`p_id`)

Si une vue ou une RPC n'existe pas encore, la page reste vide (« Contenu bientôt disponible ») ou la carte se replie sur le fond de relief. Aucun épisode n'est inventé.

`carte_couche` est appelée avec `p_leger: true`. Le détail (note de méthode, source, licence, années, Wikipédia) est chargé au clic via `carte_zone_detail`, et mis en cache par identifiant. Si la signature allégée est refusée, un appel sans `p_leger` reste possible. Une erreur 500 ne déclenche qu'un seul nouvel essai, puis le message « Couche indisponible pour cette date. » : le fond de carte reste utilisable.

Les pages d'accueil et de jour sont régénérées au plus toutes les 300 secondes. Un jour paraît donc quelques minutes après minuit, heure de Paris.

## Parution des jours

Par défaut, un jour est ouvert si `date_publication` est antérieure ou égale à aujourd'hui en heure de Paris. Les jours suivants restent visibles, verrouillés, sans titre, sans accroche et sans lien. Leur texte n'est pas envoyé au navigateur.

`config/semaines-ouvertes.ts` liste les semaines entièrement ouvertes. Elle contient pour l'instant la semaine Égypte (S1, semaine 1, « Le fleuve qui fit un État »), le test du 6 décembre 2026.

## Carte

Une seule carte du monde, rendue en canvas. La vue initiale est la saison S1 (Égypte, emprise [[15, 20], [37, 40]], année −2560). Le curseur s'aimante aux dates réellement publiées ; l'échelle est plus courte entre −3000 et 50. Le composant `<Carte annee bbox misesEnAvant />` se réutilise dans une page.

Fond : Esri World Shaded Relief, sans libellés. Fleuves, lacs et côtes : Natural Earth 10m, domaine public, allégés dans `public/hydrographie/` (le Nil est renforcé de Khartoum au delta). Les toponymes historiques et les lieux de la semaine ne s'affichent que s'ils sont fournis. Rien n'est inventé ; un lieu fictif existe seulement dans les tests.

Attribution toujours visible sur chaque carte : Cliopatria v0.2.2 (CC BY 4.0), Bennett et al. (2025), Esri, Natural Earth.

## Limites

- Les vues d'épisodes ne sont pas encore créées : l'accueil affiche l'état vide.
- `p_leger` et `carte_zone_detail` ne sont pas encore déployés : les couches complètes sont chargées, et la note de méthode vient de la propriété déjà présente.
- Fusionner cette branche sur le projet Vercel qui sert aujourd'hui le site statique le remplacerait. Ce n'est pas fait ici.
