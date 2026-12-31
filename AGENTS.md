# Kairos

Contexte permanent du front. Le lire au début de chaque tâche, avant d'explorer le dépôt. Dépôt public : aucun secret, aucune clé, aucune valeur d'environnement dans le code, les commits ou les commentaires.

Production : https://ssd-kairos.vercel.app. Next.js (App Router), lectures Supabase, hébergement Vercel. Pas de workflow GitHub Actions : le déploiement Vercel de `main` est la production.

## Structure

Les pages utiles n'exportent pas `revalidate`. Elles passent par `"use cache"`, `cacheLife` et le tag `lecture-${VERSION_LECTURE}` (`VERSION_LECTURE` vaut `"2"` dans `lib/donnees.ts`). `POST /api/revalidate` purge ce tag.

| Route | Fichier | Fraîcheur |
|---|---|---|
| `/` | `app/page.tsx` | trame des thèmes, stale 300 s, revalidate 3600 s, expire 86400 s |
| `/themes/[id]` | `app/themes/[id]/page.tsx` | stale 300 s, revalidate 3600 s, expire 86400 s |
| `/sujets/[id]` | `app/sujets/[id]/page.tsx` | stale 300 s, revalidate 3600 s, expire 86400 s |
| `/entites`, `/entites/[id]` | `app/entites/` | stale 300 s, revalidate 3600 s, expire 86400 s |
| `/evenements`, `/evenements/[id]` | `app/evenements/` | stale 300 s, revalidate 3600 s, expire 86400 s |
| `/jour/:id`, `/question/:id` | redirection vers `/` | — |
| `/connexions` | redirection vers `/evenements` | hors navigation |
| `/carte` | `app/carte/page.tsx` | pas de `cacheLife` sur la page |
| `/explorer` | `app/explorer/page.tsx` | espace exploratoire ; l'accueil `/` reste la trame |
| `GET /api/couche/[annee]` | `app/api/couche/[annee]/route.ts` | stale 60 s, revalidate 3600 s, expire 86400 s ; CDN `s-maxage=3600` |
| `GET /api/recherche` | `app/api/recherche/route.ts` | index chargé à l'ouverture ; CDN `s-maxage=3600`, `stale-while-revalidate=86400` |
| `POST /api/revalidate` | `app/api/revalidate/route.ts` | purge le tag de lecture et les chemins `/`, `/themes`, `/sujets`, `/entites`, `/evenements`, `/carte` |
| `POST /api/revalider-couche` | `app/api/revalider-couche/route.ts` | purge le tag de couche (`revalidateTag`, `expire: 0`) |

Les deux POST exigent `Authorization: Bearer` égal à `KAIROS_REVALIDATE_SECRET`. Sans secret configuré, elles répondent 503. `NEXT_PUBLIC_KAIROS_MOCK=1` ne sert qu'aux tests et reste vide en production. `proxy.ts` redirige `/jour/:id` et `/question/:id` vers `/`. À l'écran : « thème » et « sujet », jamais « jour » ni « question ». Navigation : Thèmes, Carte du monde, Explorer, Entités, Événements. Le tag `backup-v1-trame` conserve la v1 avant `/explorer`.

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

Les pages lisent `v_theme_fiche`, `v_sujet`, `v_sujet_entite`, `v_sujet_evenement`, `v_entite_fiche`, `v_evenement_fiche` et `v_evenement_cause` (`lib/lecture-fiches.ts`, `lib/fiches.ts`). Elles ne lisent plus `v_theme`, `v_theme_entite`, `v_theme_evenement`, `v_theme_connexion` ni `v_episode_*` : ces vues renvoient 0 ligne. La table `connexion` reste lue pour le bloc repliable d'un sujet. Les listes filtrent dans PostgREST (`theme_ids=cs`, `dimensions=ov`, période, fiabilité, `ilike`), 50 lignes par page, `Prefer: count=exact`. La carte d'une fiche dessine le GeoJSON (point, chemin, région). `lib/themes.ts` et `lib/modele-simple.ts` restent pour les tests, aucune page ne les appelle.

## Conventions

- Clé anon seulement (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Aucune clé de rôle service côté client ni dans le dépôt.
- Lecture par des vues et des fonctions. Seule exception : la table `connexion`, pour le bloc repliable d'un sujet.
- Noms de lieux sur la carte du jour : `nom_source` tel qu'en base (Tanais, Etilia, Soldaia). Pas de nom actuel, pas de titre anglais. Ne pas coder de forme ancienne en dur.
- Aucun texte anglais visible.
- La base fait foi, le front n'ajoute aucun filtre de visibilité. Une ligne de vue s'affiche ; sinon, 404 ou absence. Pas de recalcul de date, d'heure, de jour verrouillé, de semaine ouverte, de nœud visible ni de sommet.
- Visuel : grande illustration pleine largeur, sans aucun libellé « Illustration générée » ; époque et région sous le titre, depuis `epoque_libelle` et `region_libelle` (sans valeur, rien, pas même un tiret) ; couleurs méditerranéennes vives (`app/globals.css`) ; nœuds en bas des pages jour, avec un en-tête, et sur la page question seulement le dimanche.
- Avant chaque envoi sur `main` : typecheck, tests unitaires et build local. L'envoi se fait directement sur `main`, sans pull request. Vercel déploie la production. Si `main` refuse l'envoi, ouvrir une PR et le signaler.
- Revalidation du cache (60 s) à chaque bascule de contenu. Mettre à jour « État en cours » après chaque envoi sur `main`.

## État en cours

Le site suit le schéma HEP-57, complété par les vues HEP-58 : `v_sujet_carte`, `v_sujet_frise`, `v_sujet_cause`, `v_sujet_connexion`. La carte d'un sujet charge Leaflet côté client (`default` de l'export) et cadre les points. La frise se cale sur la période du sujet. Les noms viennent de la vue connexion ; un uuid ne s'affiche pas.

Encore ouverte :

- #24 `cursor/frise-annee-5682` (`caf08865`) : année de la frise en grand et en gras. Pas caduque. Elle réintroduit « À venir » et n'est pas sur `main`.

`/explorer` replie les couches dans « Couches (N) », place le panneau Thème / Sujet à gauche et la fiche d'un élément cliqué à droite, et garde le menu Couches au-dessus des panneaux. L'attribution Leaflet et le zoom restent dans la zone carte libre. Le bandeau ouvre les préférences d'affichage par l'icône « Paramètres d'affichage ». Sur mobile, le bandeau tient sur une ligne avec un menu « Menu », et `/explorer` garde une frise compacte plus un tiroir bas. Un tap sur un marqueur groupé ouvre la liste des éléments, sans sélectionner la frontière dessous. Les fiches restent en cache 1 h (stale 5 min, expire 1 jour) et `POST /api/revalidate` purge toujours `lecture-${VERSION_LECTURE}`. `/robots.txt` bloque `meta-webindexer`, `meta-externalagent` et `ReflectionBot`. `Prefer: count=exact` ne part que pour `lireListe`. La carte du monde garde `v_carte_dates` et `carte_couche`, plus les couches villes (`carte_villes`) et éléments datés (`carte_elements_annee`). Le préfixe Leaflet est retiré. Les balises `{interp}` s'affichent en texte normal. Les pages `/entites` et `/evenements` sont des grilles filtrables ; la recherche, les pastilles, le tri et la page restent dans l'URL. Les frontières sont dans `snapshotsPane` (400), les villes dans `villesPane` (620), les entités et événements dans `elementsPane` (640), sous les infobulles. Le bandeau ouvre une recherche globale (`/` et Ctrl+K). Les fiches d'entité montrent les noms datés et une mini-carte ; un événement sans coordonnées reprend celles de son lieu. Les listes de thèmes et la navigation précédent / suivant suivent `debut_annee`, puis `ordre_trame` à dates égales. Le menu de tri garde l'ordre de la trame en option. Une lecture Supabase en échec (réseau, 408, 429, 5xx) est relancée puis lève une erreur : elle ne devient ni un 404 ni une page vide mise en cache. Un identifiant invalide ou une réponse 200 sans ligne reste un 404. L'accueil reprend le dernier sujet lu depuis `localStorage`. Les pages sujet replient les entités et les événements. Les pages thème montrent une carte de synthèse et des thèmes liés, lus en une requête groupée. Le bandeau Égypte n'est pas revenu. Le snapshot à -2560 reste « Période thinite ». Le front ne substitue pas l'année. Les pages thème proposent « Lancer le récit » : une étape par sujet, carte Leaflet, URL `?recit=1&etape=`. L'année du récit prend `periode_debut` du sujet, sinon la médiane des événements datés, sinon le début du thème. Sur mobile, le texte de l'étape défile dans 40 % de la hauteur d'écran ; Précédente, Lecture et Suivante restent fixés en bas du tiroir, au-dessus de la zone sûre. La frise de l'accueil défile à 100 px par siècle, s'arrête à l'année en cours, et s'ouvre sur l'année où le plus de thèmes se croisent. Une infobulle donne le titre complet et la période. Le récit s'ouvre en scène plein écran (`100dvh`, page sans défilement) : la carte domine, le bandeau lit l'accroche, `causes_macro` et `consequences_macro`. Le panneau de droite descend jusqu'à la frise ; Épingler, Agrandir et Fermer sont des icônes sur la ligne des onglets. Le réseau Causes tient dans la largeur du panneau, libellés sur deux lignes. Le survol d'un acteur, d'un événement, d'un nom du texte ou d'un point affiche le résumé dans l'infobulle unique, à côté de l'élément, et allume le point. Un clic recentre la carte seulement si la position est précise ; sinon la carte ne bouge pas. « Fiche complète » ouvre `/entites/[id]` ou `/evenements/[id]` dans un nouvel onglet. Sur mobile, le premier appui affiche ce résumé dans la zone carte, au-dessus du tiroir, sans recouvrir la frise ni les onglets ; un appui ailleurs le ferme. Le zoom Leaflet reste au-dessus du bandeau. Le bandeau reste replié : titres en puces, texte au survol, au clic ou par « Détails », au plus 30 % de la hauteur sur bureau. Une frise When sous le bandeau montre la densité des événements et un repère par sujet ; un clic, un glisser ou les flèches déplacent l'étape et l'année de la carte. Un dégradé sombre couvre le bas de la scène bureau. Les boutons Acteurs et Événements ouvrent un panneau à droite : cartes d'entités groupées par type, événements filtrables par tag, fenêtre de l'année et de l'emprise. Sur mobile, le tiroir a les onglets Récit, Texte, Acteurs, Événements et Causes. Quand le panneau de droite est ouvert, le bandeau, la frise, le zoom et l'attribution restent dans la carte libre, et `fitBounds` ajoute un padding droit égal au panneau. Le panneau Texte à gauche lit `v_sujet.texte` ; ouvert, l'avance automatique attend Suivante. Les liens de `v_evenement_liens` se lisent par thème ; à chaque étape, les flèches du sujet se dessinent sur la carte, et l'onglet Causes montre le réseau et les phrases. Un lien d'un autre thème se distingue par un trait plus discret ; le titre du thème n'apparaît qu'au survol ou au clic, dans l'infobulle partagée de la scène. L'interrupteur Flèches est actif par défaut. Les lectures Supabase sont limitées à 4 en parallèle, avec un backoff et un budget de temps ; une erreur de revalidation ne remplace pas le cache.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
