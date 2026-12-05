# LifeOS XP · mémoire du projet

Ce fichier est lu automatiquement par Claude Code. Il contient tout le contexte du projet et de son créateur.

## Qui je suis

- Raphaël, en terminale STMG à l'île Maurice. Je veux devenir entrepreneur dans l'IA.
- LifeOS XP est mon projet principal : je veux en faire un SaaS rentable.
- Mes paliers de revenus en ligne : 100 € → 1 000 €/mois → 5 000 €/mois avant 2028 → passer à l'échelle. Aujourd'hui : 0 €.
- Mon plus gros blocage, c'est l'organisation. J'ai un planning (semaines A/B au lycée) et des blocs LifeOS d'environ 10 h par semaine.

## Comment travailler avec moi

- Tutoie-moi. Réponses courtes, directes, en français.
- Avant une tâche importante, pose-moi les questions nécessaires. Ne devine pas.
- Sois honnête même si ça pique. Si une idée est mauvaise, dis-le, explique pourquoi et propose mieux.
- Concret et actionnable : étapes, chiffres, plans.
- Montre-moi d'abord une maquette (Claude Design ou capture) avant une grosse refonte visuelle.
- Recadre-moi si je m'éparpille. Règle du projet : **toute nouvelle fonction doit en remplacer une autre ou être invisible**. Le but est de ne pas perdre l'utilisateur.
- Je débute en code : explique simplement ce que tu fais, sans jargon inutile.

## Règles de sécurité (non négociables)

- Ne jamais afficher, demander ni écrire dans le code la clé `service_role` / secret de Supabase. Seule la clé publique (`sb_publishable_…`) est autorisée côté app.
- Ne jamais taper mes mots de passe, codes 2FA ou données bancaires. Ne rien acheter, ne rien payer à ma place.
- Ne jamais pousser de secrets dans Git (`.env` est ignoré).
- Demande-moi avant toute action irréversible : suppression, `git push --force`, publication, migration SQL en production.
- Pas de faux avis, faux utilisateurs ou fausses preuves sociales. Les rivaux du classement sont des bots **clairement marqués 🤖**.
- Beaucoup d'utilisateurs seront mineurs : pseudo plutôt que vrai nom, option pour ne pas apparaître au classement mondial, pas de notation du physique.

## Le produit

LifeOS XP est une app de discipline gamifiée (PWA + app PC Electron). On progresse dans la vie comme dans un jeu :
niveaux de 1 à 100, XP, Boss d'argent, rangs Sport façon Liftoff, classement entre amis.
**Niche (décidée le 22/11) : les 18-25 ans qui lancent un business à côté des études, en France et en Europe** (précisé le 04/12 : Maurice n'est pas la cible, même si j'y habite). Promesse : « faire avancer ton business sans sacrifier tes études ». L'avantage : les Boss d'argent. Inspirations : Cal AI (onboarding), Liftoff (rangs), Hevy (séances), Finch (attachement, pas de culpabilité), Duolingo (séries).

**Nom :** « LifeOS XP » est choisi. Le domaine `lifeosxp.com` était libre, mais il n'est pas encore acheté. La marque n'a pas encore été vérifiée sur INPI/EUIPO. Dans l'app, le nom affiché est encore « LifeOS » : le renommage est à faire.

### Organisation de la V3 (en cours de mise en ligne)

Barre du bas (mobile) : **Accueil · Planning · Focus · Objectifs · Plus**. Sport est passé dans Plus (1re carte).

| Onglet | Fichier source | Contenu |
|---|---|---|
| Accueil | `src/Main.dc.html` | Centré sur le Boss : niveau, carte Boss (barre de vie, « J'ai encaissé de l'argent » = coup + animation), bannière Boss vaincu / niveau, Kill list du jour (3 tâches, +100 XP), check-in, créneau en cours |
| Planning | `src/Planning.dc.html` | Semaine type, semaines A/B (`state:Main.week`) |
| Focus | `src/Productivity.dc.html` | Minuteur + tâches |
| Objectifs | `src/Objectifs.dc.html` | « Tes Boss » (Boss avant `bossStart` = « déjà dépassé », sans XP), kill list long terme, objectifs |
| Plus | menu dans `app/runtime.js` | Sport, Habitudes, Classement, Paramètres |
| Check-in | `src/CheckIn.dc.html` | Énergie, argent (aperçu du coup porté au Boss), habitudes, priorités, victoire, dimanche poids + semaine |

Nouveautés V3 dans `app/runtime.js` :
- **Onboarding** (`Onboarding`, 7 écrans) : prénom, type de business, revenu mensuel → `bossStart`, 3 tâches de kill list, heure du check-in. Affiché seulement si aucune donnée n'existait au démarrage (`BOOT_HAS_DATA`) ; `?skipOnboarding` le saute ; un reset le relance.
- **Cartes de partage** : `LifeOS.share({...})` → `shareCard()` dessine une image 1080×1920 noir et blanc → `ShareSheet` (Partager via `navigator.share`, sinon téléchargement). CSP `img-src` contient `blob:`.
- Animations (principes Emil Kowalski) : `.lifeos-press`, `lifeos-hit`, `lifeos-shake`, `.lifeos-dmg`, `prefers-reduced-motion` respecté.

Nouveautés V3.1 (après la simulation /marche du 22/11) :
- **Boss 0 « Le Démarrage »** (`LifeOS.xp.launch()` / `toggleLaunch()`, clé `launch`) : pour ceux qui partent de 0 € ou « Pas encore lancé ». 4 étapes adaptées au type de business (+200 XP chacune) + la 1re vente (auto). Vaincu au 1er euro : +5 000 XP, bannière, carte de partage. Visible sur l'Accueil et au check-in.
- **Rappel du soir sans serveur** (`LifeOS.reminder`) : événement d'agenda quotidien (.ics sur iPhone/PC, Google Agenda sur Android), proposé à la fin de l'onboarding, sur l'Accueil (bandeau) et dans Paramètres.
- Onboarding : plus de « 100 000 € » au 1er écran, 8 types de business avec tâches adaptées, « Gratuit pendant la bêta ».
- Correctif : l'Accueil mobile débordait en largeur (grille `minmax(0, 1fr)`).

Nouveautés V3.2 (après la 2e simulation /marche) :
- **Flamme qui pardonne** (`flameAt` / `LifeOS.flame`) : 1 joker par semaine (un soir raté ne casse pas la série) + mode pause 7 ou 14 jours (clé `pauses`), dans Paramètres. Utilisé partout (XP, check-in, accueil).
- **Le Boss bouge aussi grâce aux actions** : chaque tâche de kill list cochée (3 max/jour) enlève 1 % des PV du Boss d'argent actuel, plafonné à 15 % ; le reste se gagne avec de l'argent. Moteur `bosses()` réécrit en simulation jour par jour (pas de stockage en plus).
- **Trophées et look des Boss** (`lookOf`) : chaque Boss a son emoji et sa couleur ; battu, il devient un trophée (rangée « Trophées » sur l'Accueil, emoji dans « Tes Boss »).
- Adresse officielle : GitHub Pages https://raphaelbalaka9-ui.github.io/lifeos/ (pages.dev abandonné, resté en V2).

Nouveautés V3.3 : **notifications du soir (Web Push)**.
- Client : `LifeOS.push` (state / enable / disable / test) dans `app/runtime.js` ; handlers `push` et `notificationclick` dans `app/sw.js` (le clic ouvre le check-in via `?ci=1`). Sur iPhone, il faut que l'appli soit ajoutée à l'écran d'accueil (iOS 16.4+).
- Serveur : `supabase/push.sql` (table `lifeos_push` fermée + RPC `lifeos_push_subscribe` / `lifeos_push_unsubscribe` / `lifeos_push_public_key`) et Edge Function `supabase/functions/lifeos-push` (Verify JWT désactivé), appelée chaque heure par Supabase Cron. Les clés VAPID sont générées par la fonction et restent dans `lifeos_push_config`.
- Repli : rappel agenda si les notifications ne sont pas possibles.

Nouveautés V3.4 : **offre Gratuit / Premium + bouton jour/nuit**.
- Après l'onboarding : écran `Paywall` (runtime.js) « Essaie Premium 7 jours gratuits » (5 €/mois ou 49 €/an). Deux choix : lancer l'essai (clé `trial` = {start, choice:'trial'}) ou « Continuer avec la version gratuite » ({choice:'free'}, essai encore disponible plus tard depuis Paramètres → `LifeOS.showPaywall()`).
- `LifeOS.plan()` : jours restants, `canTrial`, `locked`. `PAYWALL_ACTIVE = false` : rien n'est bloqué tant que le paiement (Gumroad) n'est pas ouvert. Gratuit visé : Boss 0 + check-in ; Premium : tout.
- `themeBtn()` : bouton soleil/lune sur l'onboarding et le paywall.

Nouveautés V3.5 : **« J'ai un code »** (Paramètres + lien sur l'écran Premium).
- Serveur : `supabase/codes.sql` → tables `lifeos_codes` (code, kind `premium_days` | `discount_pct`, value, max_uses, uses, expires_at, note) et `lifeos_code_uses` (une utilisation par appareil), RPC `lifeos_redeem_code(code_in, device_in)`.
- Client : `LifeOS.codes.redeem()` ; `premium_days` → clé `premiumUntil` (Premium offert, prolongeable) ; `discount_pct` → clé `discount` (prix barré sur l'écran Premium, à appliquer au paiement Polar plus tard). `deviceId` aléatoire stocké en local.
- Créer un code : Supabase → Table Editor → `lifeos_codes` → Insert row (code en MAJUSCULES).

Nouveautés V3.6 : **paiement Polar préparé** (compte au nom d'un parent).
- `BILLING = { month, year, portal }` dans runtime.js : coller les Checkout Links Polar (vides = paiement fermé). `LifeOS.billing.checkout(yearly)` ouvre Polar avec `customer_email` = e-mail du compte LifeOS (+ `discount_code` si code de réduction) ; `refresh()` lit `lifeos_my_premium()` → clé `paid`.
- Serveur : `supabase/billing.sql` (table `lifeos_subscriptions`, RPC `lifeos_my_premium()` pour l'utilisateur connecté) + Edge Function `supabase/functions/lifeos-polar` (webhook Polar, Verify JWT désactivé, signature Standard Webhooks vérifiée, secret `POLAR_WEBHOOK_SECRET`).
- Ensuite seulement : `PAYWALL_ACTIVE = true`.

Nouveautés V3.7 (26/11) : **version PC alignée sur le mobile** (maquettes : https://claude.ai/artifact/VNw6ZMut6b9ZFGNL35Am4p, artboards « PC · … »).
- `tools/build.mjs` recréé (il avait disparu) : il redonne exactement le même `app/screens.js`. Les 10 écrans sont maintenant tous dans `src/` (Habitudes, Developpement, Sport, Planning, Classement extraits de `screens.js`).
- `app/` est complet (vendor, polices, icônes, manifest, pwa.js et i18n-en.js copiés depuis LifeOS-PWA-V3.5).
- **Menu PC commun** `DeskNav` (runtime.js) : Accueil · Planning · Focus · Objectifs, puis Plus : Sport, Habitudes, Classement, Paramètres, et la carte Niveau/flamme en bas. Il remplace les `<aside aria-label="Navigation">` des écrans (cachés en CSS, toujours dans les fichiers). Planning et Classement ont enfin un menu sur PC.
- Accueil PC : le bloc mobile (`.acc-home`) est affiché en grille 2 colonnes sur PC (CSS dans `src/Main.dc.html`), l'ancien tableau de bord est caché. Objectifs PC : route des 9 Boss + objectifs en cartes (`.obj-desk` / `.obj-mob`).
- À faire : Planning en calendrier semaine, Focus en grand (voir maquettes).

Nouveautés V3.8 (27/11) : **module Sport, après le retour d'une testeuse** (« pas assez de fessiers, routines pénibles, création de séance pas claire »).
- « Routine » renommé « séance type » partout (texte seulement, les clés `routines` / `rd` ne changent pas).
- Éditeur de séance type simplifié : 3 compteurs par exercice (Séries, Kg, Reps) qui règlent toutes les séries d'un coup ; le détail série par série reste derrière « Détail par série » (`rdDetail`).
- Séances prêtes en 1 clic (`preset()` / `presets`) : Fessiers, Fessiers maison, Push, Pull, Jambes, Full body.
- +5 exercices fessiers en salle (pont fessier barre, kickback machine, fentes arrière, step-up, pull-through) et +8 au poids du corps (catégorie Fessiers). Adduction déplacée dans Jambes.
- **Chrono de séance façon Chronomètre Apple** (maquettes « Sport : le chrono de séance » sur le canvas LifeOS XP) : centièmes, « Série ✓ » = tour + repos, Pause / Reprendre / Réinit., anneau de repos, bouton ⏱ repos par exercice (enregistré dans la séance type), liste « Tes séries » (plus courte / plus longue), pastille avec chrono quand la séance est réduite. Champs dans `live` : `pausedAt`, `pausedMs`, `lapAt`, `laps` ; état `restTotal`, `chPop`. Rafraîchi 10 fois/s seulement pendant la séance affichée.
- **Écran Sport réorganisé** (maquettes « Sport réorganisé » sur le canvas) : 3 blocs seulement — Ton rang (ouvre la vue `prog` « Ta progression » : 30 jours, Gym/Poids du corps, poids du corps, kg/lbs, rangs, records, historique), Démarrer ta prochaine séance, Mes séances (▶). Tiroir unique « Quelle séance ? » (`pickSeance`) : mes séances, séances prêtes, séance libre, créer. Supprimés de l'écran : « Séance du jour » rapide (règles + minuteur de repos), bloc mobile stats/rang/30 jours.



Nouveautés V3.9 (28/11) : **paywall déplacé, après la simulation /marche** (« paywall trop tôt, laisser un temps d'adaptation »).
- Plus de paywall juste après l'onboarding. `paywallDue()` (runtime.js) le déclenche sur l'Accueil : au Boss 0 vaincu (1er euro, après 6 s pour laisser voir la victoire), ou après 3 check-ins pour ceux qui n'ont pas de Boss 0. Jamais par-dessus une carte de partage (`window.__lifeosShareOpen`). Une seule fois (`paywallSeen`).
- Écran Premium : étiquette selon le contexte (« 🏆 Boss 0 vaincu » / « 🔥 3 check-ins tenus »), croix ✕ en haut à droite + « Continuer avec la version gratuite » juste sous le gros bouton (les deux = version gratuite). Pastille « Sans carte ».
- Toujours `PAYWALL_ACTIVE = false` : rien n'est bloqué tant que Polar n'est pas prêt. Cache SW : `lifeos-v18`.
- 28/11 (suite) : déclenchement par vérification chaque seconde sur l'Accueil (avant, le Boss 0 battu via « J'ai encaissé » ne déclenchait rien).
- **Blocage activé** (`PAYWALL_ACTIVE = true`) : `planInfo().locked` = paywall déjà vu + pas Premium (essai, code ou paiement). Gratuit : Accueil, check-in, Paramètres. `PREMIUM_SCREENS` (Planning, Focus, Objectifs, Sport, Habitudes, Classement, Bilan) affichent `LockScreen` (essai 7 jours, ou paiement si Polar prêt, sinon message « bientôt » + « J'ai un code »). Sur l'Accueil, la carte Boss est floutée avec un cadenas (`body[data-locked="1"] .acc-boss`), un clic ouvre le paywall.
- **Animation** : le paywall est un calque (`PaywallLayer`) qui monte du bas (0,46 s, courbe iOS) et redescend à la fermeture (0,28 s), au-dessus de l'app (plus de remplacement brutal de l'écran). Cache SW : `lifeos-v19`.

Nouveautés V3.10 (04/12) : **paywall au Boss des 100 €**, après la simulation /marche du 04/12 (« le paywall arrive trop tôt et bloque les Boss »). Remplace les déclencheurs de la V3.9.
- `paywallDue()` / `paywallRule()` (runtime.js) : ceux qui partent du Boss 0 ou du Boss « 100 € au total » (`bossStart` = 0) ont le Boss 0 et le Boss des 100 € gratuits. Premium apparaît quand le Boss des 100 € tombe (`boss100`), ou au plus tard 14 jours après la fin de l'onboarding (`days14`). Ceux qui gagnent déjà plus de 100 € en arrivant (`bossStart` ≥ 1) : 7 jours après l'onboarding (`days7`). Date de départ : `profile.at` (sinon `pwSince`).
- Anciens déclencheurs supprimés (Boss 0 vaincu, 2e revenu noté `hit2`). Gardés : essai 7 jours, une seule apparition (`paywallSeen`), jamais par-dessus une carte de partage, attente après la victoire (bannière fermée, 20 s au plus), croix et « Continuer avec la version gratuite ».
- Étiquette de l'écran Premium : « 💰 Boss des 100 € vaincu », « 📅 2 semaines avec LifeOS XP » ou « 📅 1 semaine avec LifeOS XP ».
- Migration unique `paywallV310` : ceux qui avaient déjà vu l'ancien paywall (ni en essai, ni Premium) sont débloqués, sauf si les nouvelles règles sont déjà atteintes pour eux (ils restent bloqués, sans revoir l'écran).
- **Devise** : `autoCurrency()` choisit €, £ (téléphone en-GB) ou CHF (*-CH) pour les nouveaux utilisateurs. Le petit sélecteur déjà rempli sur l'écran du revenu de l'onboarding reste (pas d'écran en plus). Rs, $, ¥, FCFA restent dans Paramètres. Ordre : €, £, CHF, $, Rs, ¥, FCFA. Les prix Premium ne changent pas.
- **Source de pub** : `?src=xxx` dans l'URL → clé locale `src` = {v, at} (la 1re source gagne), envoyée avec la sauvegarde `lifeos_sync` (pas de migration, pas visible par les autres joueurs). Gardée par « Tout remettre à zéro » et par la synchro. Seuls les utilisateurs avec un compte remontent. Compter dans Supabase (SQL Editor) :
  `select coalesce((data->>'lifeos:src')::jsonb->>'v', '(aucune)') as source, count(*) as utilisateurs from lifeos_sync group by 1 order by 2 desc;`
- Tests : Playwright avec Chrome installé, dates simulées via `profile.at` (0 €, 50 €, 5 000 €/mois, anciens utilisateurs, devise selon la langue du téléphone). Cache SW : `lifeos-v36`.

Le module « Bilan » (`src/Developpement.dc.html`) est caché : le check-in du dimanche y écrit encore l'historique. Les anciens modules Prospects et Agents sont supprimés.

### Système d'XP (dans `app/runtime.js`, `window.LifeOS.xp`)

Les XP sont **calculés à partir des vraies données** (rien n'est stocké à part) :

- Check-in 300 · séance (au moins une série ce jour-là) 500 · habitude cochée 150 (3 max par jour) · toutes les habitudes du jour +300 · Focus de 25 min 200 (4 max par jour) · tâche de kill list cochée 100 (3 max par jour, `state:Main.killLog`).
- Multiplicateur de série de check-in : +10 % par semaine tenue, maximum +50 %.
- Bonus : Boss battus (10 000 → 300 000), rang Sport général (somme de `SPORT_XP`), objectif à 100 % (+10 000).
- Niveau N : il faut N × 1 000 XP de plus pour y passer. Niveau 100 = 5 050 000 XP, soit environ 4 ans de vie quasi parfaite. C'est voulu : doit être très dur à grind.
- Les 9 Boss (`BOSS`) : 100 € au total, 500 € au total, puis meilleur mois à 1 000 / 2 000 / 5 000 / 10 000 / 25 000 / 50 000 / 100 000 €. On les bat dans l'ordre.

### Rangs Sport (façon Liftoff, `window.LifeOS.sport` + `Sport.dc.html`)

- 9 rangs : Bois, Bronze, Argent, Or, Platine, Diamant, Champion, Titan, Olympien. Note de 1 à 1000, 100 LP par rang.
- Max estimé avec Epley (30 reps max), ramené au poids de corps avec une courbe continue, courbes homme et femme.
- Rang général = moyenne des 6 groupes (pecs, dos, jambes, épaules, bras, abdos). Un groupe jamais travaillé compte 0.
- Seuils par exercice : champ `th` du catalogue (`catalog()` dans `Sport.dc.html`). Les exercices au poids du corps ont leur propre catalogue (`pdc`).

## Architecture technique

- **Pas de framework de build.** Les écrans sont des templates « x-dc » (format Claude Design) dans `src/*.dc.html` : du HTML avec `{{trous}}`, `<sc-for list=…>`, `<sc-if value=…>`, plus un `class Component extends DCLogic` dont `renderVals()` renvoie les valeurs.
- `node tools/build.mjs` regroupe les écrans dans `app/screens.js` et vérifie la syntaxe. **À lancer après chaque modification de `src/`.**
- `app/runtime.js` : moteur maison (React 18 sans JSX) qui lit les templates, gère la navigation, la persistance, la synchro cloud, la TabBar, et les composants `x-select`, `x-ruler` (molette façon Liftoff) et `x-account` (compte).
- **Persistance :** `localStorage` avec le préfixe `lifeos:`.
  - `state:<Écran>` : état propre à chaque écran.
  - `shared:<clé>` : données communes (`SHARED` : habits, revenus, tasks, focusLog, checkins, paliers, focusRun…).
  - Les clés `TRANSIENT` ne sont jamais sauvegardées.
  - `LifeOS.peek(écran)` / `LifeOS.poke(écran, patch)` : lire ou écrire l'état d'un écran qui n'est pas affiché.
- **Migrations uniques :** `dataVersion`, `cleanV9` (supprime les traces de mes anciens projets). `planV8` (mon planning perso) a été retiré en V4.0.
- **Mobile :** CSS injecté dans `runtime.js` pour une largeur ≤ 760 px. Classes `lifeos-mobile-only`, `lifeos-desk-only`, `lifeos-hide`. Champs en 16 px (anti-zoom iPhone).
- **Design :** noir et blanc, polices Urbanist (titres) et Manrope (texte), cartes arrondies, une grande carte noire par écran, barre du bas en pilule. Orange (#ff6b2c) seulement dans le check-in. Thème clair et sombre (bouton sur l'Accueil).
- **PWA :** `app/manifest.webmanifest`, `app/sw.js` (réseau d'abord ; incrémenter `CACHE = 'lifeos-vN'` à chaque mise en ligne), `app/pwa.js`.
- **Électron (app PC) :** `app/main.js` et `app/package.json`. Les fichiers de `app/` sont copiés dans `C:\Users\rapha\Desktop\LifeOS\Logiciel LifeOS\resources\app\`.

## Backend Supabase

- Projet : `https://huipwdtnpdntwulqzjhc.supabase.co`, clé publique `sb_publishable_JaiXKTAEO-3XN-djLxCmbA_pKd55AM1` (déjà dans `runtime.js`, c'est normal).
- Connexion par **code à 6 chiffres par e-mail** (OTP), parce que les liens magiques cassent dans une PWA iOS.
- Sauvegarde : table `lifeos_sync` (une copie de tout le localStorage par compte, la dernière écriture gagne). Déjà créée.
- Classement : tables `lifeos_profiles` et `lifeos_friends`, plus la fonction `lifeos_add_friend`. **Pas encore créées en production** : `supabase/v4-app-store.sql` les crée (avec blocages, signalements, filtre de pseudos). C'est lui qu'il faut lancer, pas `schema.sql`.
- « Tout remettre à zéro » (Paramètres) vide aussi la sauvegarde en ligne (`Cloud.wipe`).

## Mise en ligne (automatique depuis le 29/11/2026)

- **Ce dossier est le dépôt Git** `raphaelbalaka9-ui/lifeos` (branche `main`, envoi par `git push`). Il contient la source complète : `app/`, `src/`, `supabase/`, `tools/`, `docs/`.
- **GitHub Pages** (adresse officielle) → https://raphaelbalaka9-ui.github.io/lifeos/. Réglage Pages : Source = **GitHub Actions** (ne pas remettre « Deploy from a branch » : le site afficherait le README).
- `.github/workflows/deploy.yml` (« Mise en ligne ») : à chaque envoi sur `main`, relance `node tools/build.mjs`, s'arrête si `app/screens.js` n'est pas à jour, puis publie **uniquement `app/`**. Suivi : onglet Actions du dépôt.
- Avant chaque envoi qui change l'app : lancer `node tools/build.mjs` et incrémenter `CACHE = 'lifeos-vN'` dans `app/sw.js` (v21 au 29/11/2026, v36 au 04/12/2026, v37 au 05/12/2026).
- Le serveur garde les pages en cache 10 min (`max-age=600`) : une mise en ligne peut mettre jusqu'à 10 min à apparaître chez quelqu'un qui avait déjà ouvert le site.
- Ne plus déposer de fichiers à la main sur GitHub (« Add files via upload ») : la version en ligne et la source divergeraient.
- **Cloudflare Pages** (`lifeos-raphael.pages.dev`) n'est pas branché sur cette mise en ligne : abandonné, resté sur une ancienne version. Certains opérateurs mobiles à Maurice bloquent `*.pages.dev`.
- Le travail sur le paywall après le Boss 0 (fait sur le PC avant la v21) est gardé dans le commit `c62a4bb`, pas dans la version actuelle.

## Tests

- Il n'y a pas encore de tests dans le dépôt. Jusqu'ici, on testait avec Playwright : ouvrir `app/index.html` (en `file://` ou via un petit serveur), viewport iPhone 14, captures d'écran, vérifier qu'il n'y a pas de `pageerror`.
- Chaque changement doit être vérifié sur mobile **et** sur PC, en thème clair et sombre.

## V4.0 : App Store (préparée le 04/12/2026, pas encore publiée)

L'appli iPhone est la même appli web, emballée avec **Capacitor 8**. La version web (GitHub Pages) ne change pas.

- **Compte Apple** : Individual, au nom de ma mère (je suis mineur). Bundle `com.lifeosxp.app`. Prix iOS **5,99 €/mois, 59,99 €/an**, essai 7 jours. Web inchangé : Polar 4,99 €/mois, 49 €/an. Apple prend 15 % avec le Small Business Program.
- **Ce qui reste à faire à la main** : `docs/checklist-app-store.md` (ordre exact). Fiche : `docs/app-store.md`. Étiquette de confidentialité : `docs/app-store-confidentialite.md`.
- **Fichiers natifs** : `capacitor.config.json` (webDir = `app`), `ios/` (projet Xcode généré, SPM), `package.json` (Capacitor 8 + `@revenuecat/purchases-capacitor` 15.1, qui exige Capacitor 8 : ne pas passer en 9), `codemagic.yaml` (build sans Mac, envoi TestFlight), `tools/make-icon.mjs` + `npm run ios:assets` (icônes et écran de démarrage), `ios/App/App/PrivacyInfo.xcprivacy`.
- **Après un changement dans `app/`** : `node tools/build.mjs`, puis `npx cap sync ios` (Codemagic le fait tout seul).
- **`app/native.js`** : détecte l'appli iPhone (`window.LIFEOS_NATIVE`, attribut `data-native` sur `<html>`) et remplace `navigator.vibrate` par le retour haptique natif. Pas de service worker dans l'appli native (`pwa.js`).
- **Notifications** : sur iPhone, `@capacitor/push-notifications` → RPC `lifeos_push_subscribe_ios` (endpoint `apns:<jeton>`). `lifeos-push` envoie en Web Push ou en APNs (secrets `APNS_*`, la clé .p8 n'existe que dans les secrets Supabase).
- **Achats Apple** : module `IAP` dans `runtime.js` (RevenueCat, entitlement `premium`, offering `default`, produits `lifeosxp_premium_mois` / `lifeosxp_premium_an`, identifiant RevenueCat = id du compte Supabase). `REVENUECAT_IOS_KEY` (clé publique `appl_…`) est **vide** tant que RevenueCat n'est pas créé : achats affichés « indisponibles ». Serveur : Edge Function `lifeos-revenuecat` (webhook + synchro, Verify JWT désactivé, secrets `REVENUECAT_SECRET_KEY` et `REVENUECAT_WEBHOOK_AUTH`) → table `lifeos_apple_subs`. `lifeos_my_premium()` réunit Polar + Apple.
- **Règles iPhone** (sinon refus d'Apple) : jamais de lien ni de mention de Polar ou d'un paiement web sur iPhone ; les codes maison ne débloquent rien sur iPhone (feuille de codes d'offre Apple à la place) ; l'écran Premium affiche prix, durée, essai, renouvellement automatique, « Restaurer mes achats », Conditions et Confidentialité.
- **Supprimer mon compte** : Paramètres → Zone sensible → Edge Function `lifeos-delete-account` (Verify JWT activé). La clé service_role reste dans Supabase. Supprimer le compte n'arrête pas un abonnement (l'appli le dit).
- **Classement** : bouton ⋯ sur chaque joueur (signaler pseudo/triche, bloquer), liste « Joueurs bloqués » avec Débloquer, pseudo interdit refusé avant l'envoi (`lifeos_pseudo_bad`) et remplacé par « Joueur » côté serveur. 3 signaleurs différents → profil masqué (`hidden_by_mod`). Signalements dans la table `lifeos_reports`.
- **Pages légales** : `app/legal/confidentialite(-en).html` et `conditions(-en).html`, publiées avec le site. Zones jaunes à remplacer (nom de ma mère, e-mail de contact). Le service worker les laisse passer (sinon il afficherait l'appli à leur place).
- **Tests** : SQL testé en local avec PGlite (46 tests). L'iPhone a été simulé dans le navigateur ; le vrai test se fait sur TestFlight (checklist étape 9).

## Feuille de route

1. **Maintenant :** ~~passer le projet sur Git, automatiser la mise en ligne~~ (fait le 29/11/2026), créer les tables du classement, acheter `lifeosxp.com` (c'est moi qui paie) et le brancher.
2. **5 testeurs étudiants entrepreneurs** pendant 7 jours. Leur demander : combien de fois ils ont ouvert l'app, ce qui les a perdus, combien ils paieraient.
3. ✅ Onboarding court fait en V3. Plus tard, version longue façon Cal AI (≈15 écrans, sans clavier) : valeur → questions (objectif, blocage, sport, 3 habitudes, heure du check-in) → pacte (appui long) → plan perso (« AHA ») → mini check-in → preuve sociale honnête (créé par un élève, pas de faux avis) → projection sur 30 jours → « 2 min par jour » → compte → écran « gratuit pendant la bêta ».
4. ✅ Renommé en LifeOS XP partout, `planV8` retiré (V4.0). Reste : anglais complet.
5. **App Store (V4.0)** : code prêt. Suivre `docs/checklist-app-store.md` : compte Apple de ma mère → App Store Connect → abonnements → RevenueCat → SQL + fonctions Supabase → Codemagic → TestFlight → vérification Apple.
6. Plus tard : compagnon (avatar noir et blanc, maquettes sur Claude Design, mis en pause), connexion Google/Apple, Play Store (25 $, même base Capacitor), bloqueur d'apps (possible maintenant qu'il y a une app native), connexion Stripe pour les revenus, couleur de la barre d'état iPhone selon le thème.

## Maquettes

Toutes les maquettes sont sur Claude Design : https://claude.ai/artifact/WNAx7H3iWkgZHrxbrDF9Yn (V2, Planning, compagnon, logos).

---

# LifeOS XP — contexte du projet

## Qui je suis
Raphaël, 17 ans, terminale STMG à l'île Maurice. Je veux devenir entrepreneur dans l'IA. Paliers : premiers 100 € en ligne → 1 000 €/mois → 5 000 €/mois avant 2028 → passer à l'échelle.
Façon de travailler avec moi : tutoiement, réponses courtes et directes, honnêteté même si ça pique, du concret (étapes, chiffres). Pose-moi les questions nécessaires avant une grosse tâche, ne devine pas.

## Le produit
LifeOS XP est une PWA (mobile + PC) et une app PC Electron de discipline gamifiée : niveaux 1 à 100, XP, Boss d'argent, rangs Sport, classement entre amis.
- En ligne : https://raphaelbalaka9-ui.github.io/lifeos/
- Cible : les 18-25 ans en France et en Europe qui lancent un business à côté des études. Promesse : « faire avancer ton business sans sacrifier tes études ».
- **Le cœur, ce sont les Boss d'argent.** Le sport est secondaire, vraiment secondaire.
- Règle du projet : toute nouvelle fonction doit en remplacer une autre ou rester invisible. On ne doit pas perdre l'utilisateur.

## Design
- Noir et blanc, fond #edeef0, cartes blanches très arrondies (26 à 30 px), une grande carte noire par écran, barre du bas en pilule.
- Polices : Urbanist pour les titres, Manrope pour le texte.
- L'orange #ff6b2c est réservé au check-in.
- Thèmes clair et sombre. Animations sobres (pression 0.97, ease-out), avec respect de prefers-reduced-motion.

## Navigation et écrans (état décrit par Raphaël le 27/11/2026)
- Mobile : Accueil · Planning · Focus · Objectifs · Plus (Plus contient Sport, Habitudes, Classement, Paramètres). Sur PC, un menu latéral avec les mêmes entrées.
- Onboarding (7 écrans) : prénom, type de business (8 types), revenu mensuel actuel (fixe le Boss de départ), 3 tâches de kill list, heure du check-in, rappel du soir.
- Premium quand le Boss des 100 € tombe, ou au plus tard 14 jours après l'onboarding (7 jours pour ceux qui gagnent déjà plus de 100 €) : 7 jours gratuits, 5 €/mois ou 49 €/an, version gratuite possible, lien « J'ai un code » (V3.10).
- Accueil : niveau et XP, carte Boss avec barre de vie, bouton « J'ai encaissé de l'argent » qui porte un coup au Boss, kill list du jour, check-in, trophées.
- Boss 0 « Le Démarrage » (pour ceux qui partent de 0 €) : 4 étapes adaptées au business, vaincu au 1er euro encaissé.
- Check-in du soir : énergie, argent gagné, habitudes, priorités, victoire du jour. Le dimanche : poids et bilan de la semaine.

## Simulation du 04/12/2026 : attention au panel
La moitié du panel vivait à Maurice : ce n'est pas la cible. Ses remarques sur les roupies et les prix mauriciens ne comptent pas. La prochaine simulation se fait avec des acheteurs en France et en Europe. Ce qui reste valable : le paywall tombait trop tôt et bloquait les Boss (corrigé en V3.10).

## Ce qu'on a appris (2 simulations de marché, 27/11/2026)
Ce sont des acheteurs simulés par IA : des hypothèses à vérifier avec de vraies personnes, pas des preuves. Attention : les tests supposaient 9,99 €/mois sans essai gratuit, ce qui ne correspond plus au Premium actuel.
- Version « boss d'argent » : 7 acheteurs sur 10 s'arrêtent sur la pub (contre 5 sur 10 pour la version muscu). Ce qui a le plus plu : la barre de vie du boss qui baisse quand on gagne de l'argent.
- Blocage n°1 : le paiement demandé avant d'avoir joué (9 sur 10). Personne n'a payé dans les deux tests.
- Prix : seuil « trop cher » médian à 4 €/mois. Beaucoup de mineurs n'ont pas de carte bancaire.
- Les paliers jusqu'à 100 000 €/mois et les pubs d'influenceurs payés font « gourou » : l'influenceur argent n'a arrêté personne.
- Question qui revient : comment on entre l'argent gagné ? Si c'est à la main, un tableur fait déjà pareil.
- Meilleures pubs : la vidéo qui montre l'écran du boss (« Mon boss du mois : 1 000 €, il lui reste 640 PV »), puis l'histoire de Raphaël (17 ans, vend des cookies au lycée).

## Décisions en cours
- **Paywall (fait en V3.10) :** Boss 0 et Boss des 100 € gratuits, Premium quand le Boss des 100 € tombe (filet : 14 jours ; 7 jours pour ceux qui gagnent déjà plus de 100 €). Prix inchangés en attendant les réponses des vrais testeurs.
- N'afficher que le boss suivant, pas toute la kill list jusqu'à 100 000 €/mois.
- Une saisie de l'argent gagné en 2 secondes, dans la devise du téléphone (€, £ ou CHF par défaut).
- Prochaine étape business : poster les vidéos du boss sur TikTok et faire tester l'app à de vrais jeunes de la cible.

## Outils
- Graphify (github.com/safishamsi/graphify, paquet `graphifyy`) est prévu pour cartographier le code et économiser des tokens. S'il est installé, utiliser le graphe avant de fouiller les fichiers.
- Obsidian : coffre « Cerveau Raphael » sur le Bureau (notes perso et business). Ne pas le remplir de notes techniques : un coffre séparé « LifeOS-Graphe » pour Graphify.

## Références

- `docs/simulations-marche.zip` : résultats des 2 simulations de marché du 27/11/2026.
- `docs/prototype-spotter-sport.html` : ancien prototype du module sport (« Spotter »).

Ce sont des archives, pas du code à mettre en ligne. Ne pas les copier dans `app/` ni les publier.