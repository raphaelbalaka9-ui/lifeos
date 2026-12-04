# Checklist App Store · LifeOS XP

Tout ce qui reste à faire **à la main** pour publier l'appli iPhone. Le code est prêt. Ces étapes demandent des comptes, des paiements ou des signatures : Claude ne les fait pas à ta place.

Légende : 👩 = ta mère doit le faire (compte à son nom) · 🧑 = toi · 💶 = payant.

---

## Étape 0 · Remplacer les emplacements dans le code (🧑, 10 min)

- [ ] `app/legal/` (4 pages) : remplacer les zones jaunes `[NOM ET PRÉNOM DE L'ÉDITRICE]` / `[PUBLISHER FULL NAME]` et `[ADRESSE E-MAIL DE CONTACT]` / `[CONTACT E-MAIL]`. Utilise une adresse dédiée (ex. une nouvelle boîte Gmail « lifeosxp… »), pas l'adresse perso de ta mère.
- [ ] `docs/app-store.md` : le copyright.
- [ ] Plus tard (étape 6) : `REVENUECAT_IOS_KEY` dans `app/runtime.js`.
- [ ] Plus tard (étape 3) : `APP_STORE_APPLE_ID` dans `codemagic.yaml`.

## Étape 1 · Compte Apple Developer (👩 💶 99 €/an)

- [ ] Ta mère crée (ou utilise) son **identifiant Apple** avec la double authentification activée sur son iPhone.
- [ ] Elle s'inscrit sur **developer.apple.com/programs** en **Individual** (particulier), avec sa pièce d'identité. Coût : 99 €/an. Vérification : de quelques heures à quelques jours.
- [ ] Elle accepte les contrats dans **App Store Connect → Agreements, Tax, and Banking** : le contrat **Paid Apps** (obligatoire pour vendre un abonnement), les infos fiscales et son **compte bancaire** pour recevoir l'argent.
- [ ] **Statut de commerçant (UE, Digital Services Act)** : comme l'appli vend un abonnement, Apple demande de se déclarer « trader ». Son **adresse, son téléphone et son e-mail seront affichés publiquement** sur la page App Store dans l'UE. À savoir avant de valider. Une adresse e-mail dédiée et, si possible, une adresse professionnelle limitent l'exposition.
- [ ] **App Store Small Business Program** (developer.apple.com/app-store/small-business-program) : s'inscrire **dès que possible**. Apple prend alors **15 %** au lieu de 30 % (moins de 1 M$ de revenus par an).
- [ ] Pour t'aider sans lui demander son mot de passe : elle t'invite dans **App Store Connect → Users and Access** avec le rôle **App Manager** (ou Developer). Tu te connectes avec ton propre identifiant Apple.

## Étape 2 · Identifiant de l'app et clés (👩 ou 🧑 si invité)

Sur **developer.apple.com → Certificates, Identifiers & Profiles** :

- [ ] **Identifiers → +** → App IDs → App : description `LifeOS XP`, Bundle ID explicite `com.lifeosxp.app`. Cocher les capacités **Push Notifications** et **In-App Purchase**.
- [ ] **Keys → +** → nom `LifeOS XP APNs`, cocher **Apple Push Notifications service (APNs)**. Télécharger le fichier `AuthKey_XXXXXXXXXX.p8` (**une seule fois possible** : le ranger en lieu sûr, jamais dans Git). Noter le **Key ID** (10 caractères) et le **Team ID** (en haut à droite, 10 caractères).

Sur **App Store Connect → Users and Access → Integrations** :

- [ ] **App Store Connect API → Team Keys → +** : nom `Codemagic`, rôle **App Manager**. Télécharger le `.p8`, noter **Issuer ID** et **Key ID**. (Pour Codemagic.)
- [ ] **In-App Purchase → +** : nom `RevenueCat`. Télécharger le `.p8`, noter le **Key ID**. (Pour RevenueCat.)

## Étape 3 · Créer l'app dans App Store Connect (👩 ou 🧑)

- [ ] **Apps → + → New App** : plateforme iOS, nom `LifeOS XP`, langue Français, bundle `com.lifeosxp.app`, SKU `lifeosxp-ios`.
- [ ] Copier l'**Apple ID** de l'app (App Information, un nombre à 10 chiffres) dans `codemagic.yaml` à la place de `"0000000000"`.
- [ ] Remplir la fiche avec `docs/app-store.md` (description, mots-clés, catégories, URL).
- [ ] Remplir **App Privacy** avec `docs/app-store-confidentialite.md`.
- [ ] Remplir le questionnaire d'âge (voir `docs/app-store.md`).

## Étape 4 · Les abonnements (👩 ou 🧑)

**App Store Connect → ton app → Monetization → Subscriptions** :

- [ ] Créer un groupe d'abonnements : `LifeOS XP Premium`.
- [ ] Abonnement 1 : nom de référence `Premium mensuel`, Product ID **`lifeosxp_premium_mois`**, durée **1 mois**, prix **5,99 €** (Apple calcule les autres pays ; vérifier Maurice).
- [ ] Abonnement 2 : nom de référence `Premium annuel`, Product ID **`lifeosxp_premium_an`**, durée **1 an**, prix **59,99 €**.
- [ ] Sur chacun : **Introductory Offer → Free → 1 week** (essai de 7 jours), pour tous les pays.
- [ ] Sur chacun : nom affiché et description (FR + EN), par ex. « Premium · Tout LifeOS XP débloqué ».
- [ ] Capture d'écran de l'écran Premium pour la vérification (obligatoire pour le premier abonnement).
- [ ] Les Product IDs doivent être **exactement** ceux-là : l'appli les attend.

## Étape 5 · Codes d'offre Apple (après l'étape 4)

Les codes maison (Supabase) **ne marchent pas sur iPhone** : il faut les recréer côté Apple. **Subscriptions → ton abonnement → Offer Codes → +**, type **Custom code** :

| Code Apple | Sur quel abonnement | Offre | Limite |
|---|---|---|---|
| `POTES30` | mensuel | **Free**, 1 mois | 50 |
| `BIENVENUE365` | annuel | **Free**, 1 an | 5 |
| `LANCEMENT50` | mensuel | **Pay as you go**, 2,99 €/mois pendant 3 mois (≈ -50 %) | 100 |

- [ ] Clientèle : nouveaux abonnés (et anciens si tu veux).
- [ ] ⚠️ Différence importante avec le web : à la fin d'un code Apple gratuit, **l'abonnement continue au prix normal** si la personne ne l'arrête pas. Préviens tes potes.
- [ ] Dans l'appli : Paramètres → « 🎟️ Échanger un code » ouvre la feuille officielle d'Apple.

## Étape 6 · RevenueCat (🧑, gratuit jusqu'à 2 500 $ de revenus/mois)

- [ ] Créer un compte sur **revenuecat.com** et un projet `LifeOS XP`.
- [ ] **Apps → + App Store** : bundle `com.lifeosxp.app`, importer la clé **In-App Purchase** (.p8, Key ID, Issuer ID) de l'étape 2.
- [ ] **Product catalog → Products** : importer `lifeosxp_premium_mois` et `lifeosxp_premium_an`.
- [ ] **Entitlements → +** : identifiant **`premium`**, y attacher les 2 produits.
- [ ] **Offerings** : l'offering **`default`** (marquée *Current*) avec les packages **Monthly** → mensuel et **Annual** → annuel.
- [ ] **API keys** : copier la clé publique Apple (`appl_…`) dans `app/runtime.js` : `var REVENUECAT_IOS_KEY = 'appl_…';`. Cette clé-là est publique, elle peut aller dans Git. Puis `node tools/build.mjs` et incrémenter le cache de `app/sw.js`.
- [ ] Copier la **clé secrète** (`sk_…`) : elle ne va **que** dans les secrets Supabase (étape 7), **jamais** dans le code.
- [ ] **Integrations → Webhooks → +** : URL `https://huipwdtnpdntwulqzjhc.supabase.co/functions/v1/lifeos-revenuecat`, Authorization header = une longue phrase secrète inventée (la même que `REVENUECAT_WEBHOOK_AUTH`).
- [ ] Recommandé : dans App Store Connect → App Information → **App Store Server Notifications**, coller l'URL fournie par RevenueCat (Production et Sandbox).

## Étape 7 · Supabase (🧑, à faire avec Claude : demande avant chaque action en production)

- [ ] **SQL Editor** : lancer `supabase/v4-app-store.sql` (une fois ; il peut être relancé sans risque). Il crée le classement s'il n'existe pas, les blocages, signalements, filtre de pseudos, iPhone pour les notifications et les abonnements Apple.
- [ ] **Edge Functions → Secrets** : ajouter
  - `APNS_KEY_P8` = tout le contenu du fichier `AuthKey_….p8` (lignes BEGIN/END comprises)
  - `APNS_KEY_ID`, `APNS_TEAM_ID`
  - `APNS_BUNDLE_ID` = `com.lifeosxp.app`
  - `APNS_ENV` = `production`
  - `REVENUECAT_SECRET_KEY` = `sk_…`
  - `REVENUECAT_WEBHOOK_AUTH` = la phrase secrète du webhook
- [ ] **Déployer les fonctions** (Edge Functions → Deploy a new function → Via Editor, coller le fichier) :
  - `lifeos-push` (mise à jour) · **Verify JWT : désactivé**
  - `lifeos-revenuecat` (nouvelle) · **Verify JWT : désactivé**
  - `lifeos-delete-account` (nouvelle) · **Verify JWT : activé**
- [ ] Dans `app/runtime.js`, mettre `var SERVER_V4 = true;` (affiche « Supprimer mon compte » et Signaler/Bloquer), puis build + cache + envoi.
- [ ] Vérifier que la tâche **Cron** qui appelle `lifeos-push` chaque heure tourne toujours.
- [ ] Modération : de temps en temps, **Table Editor → `lifeos_reports`** (signalements). Pour rendre visible un profil masqué à tort : `lifeos_profiles` → `hidden_by_mod` = false, et `handled` = true sur ses signalements.

## Étape 8 · Codemagic : fabriquer l'appli sans Mac (🧑)

- [ ] Créer un compte sur **codemagic.io** avec GitHub, ajouter le dépôt `lifeos`.
- [ ] **Teams → Integrations → Developer Portal** : ajouter la clé **App Store Connect API** de l'étape 2 sous le nom exact **`LifeOS XP ASC`**.
- [ ] **Code signing identities** : laisser Codemagic créer le certificat de distribution et le profil `com.lifeosxp.app` (signature automatique).
- [ ] Envoyer le code sur GitHub (Claude te demandera avant le `git push`), puis lancer le workflow **ios-testflight**.
- [ ] Coût : la formule gratuite donne **500 minutes de build par mois** sur Mac M2. Un build prend environ 10-15 min, soit ~30 builds gratuits par mois. Au-delà : environ 0,10 $ la minute, à payer seulement si tu l'actives.

## Étape 9 · TestFlight : tester sur un vrai iPhone (🧑 + l'iPhone de test)

- [ ] Quand le build est traité (≈ 15-30 min), **App Store Connect → TestFlight** : ajouter ton e-mail en testeur interne, installer l'app **TestFlight** sur l'iPhone.
- [ ] À tester (tout doit marcher) :
  - [ ] Premier lancement, écran de démarrage, icône, haut de l'écran pas caché par l'encoche ou l'heure.
  - [ ] Thème clair et sombre (vérifier que l'heure et la batterie restent lisibles).
  - [ ] Vibrations (cocher une tâche, finir le check-in).
  - [ ] Notifications : activer, bouton « Tester », recevoir le rappel du soir.
  - [ ] Achat avec un **compte Sandbox** (App Store Connect → Users and Access → Sandbox → Testers) : essai, achat mensuel, achat annuel, « Restaurer mes achats », Premium reconnu aussi sur le site web avec le même compte.
  - [ ] Échanger un code d'offre.
  - [ ] Connexion par code e-mail, sauvegarde, classement : signaler, bloquer, débloquer, pseudo interdit refusé.
  - [ ] Supprimer mon compte.
  - [ ] Liens Conditions et Confidentialité depuis l'écran Premium.

## Étape 10 · Envoyer à la vérification d'Apple (👩 ou 🧑)

- [ ] Captures d'écran (iPhone 6,9 pouces), fiche complète, **App Review Information** avec les notes de `docs/app-store.md` et les coordonnées de ta mère.
- [ ] Attacher les 2 abonnements à la version (section *In-App Purchases and Subscriptions* de la version).
- [ ] **Add for Review → Submit**. Délai habituel : 1 à 3 jours.
- [ ] En cas de refus : lire le message dans le **Resolution Center**, me le coller, on corrige ensemble.

## Après la publication

- [ ] Mettre à jour les notes Obsidian (version, statut, prix).
- [ ] Surveiller les signalements chaque semaine.
- [ ] À chaque nouvelle version : `node tools/build.mjs`, incrémenter le cache, `CFBundleShortVersionString` si besoin, relancer Codemagic.
