# Étiquette de confidentialité App Store (« App Privacy »)

À remplir dans **App Store Connect → ton app → App Privacy**. Ces réponses correspondent au fichier `ios/App/App/PrivacyInfo.xcprivacy` et aux pages `app/legal/confidentialite*.html`. Si l'un change, les trois doivent changer ensemble.

## URL de la politique de confidentialité

`https://raphaelbalaka9-ui.github.io/lifeos/legal/confidentialite.html`

(Avant, remplace dans les 4 pages `app/legal/` les zones jaunes : nom de l'éditrice et e-mail de contact.)

## Question 1 : « Do you or your third-party partners collect data from this app? »

**Yes.** Les données ne quittent l'appareil que si la personne crée un compte, active les notifications ou s'abonne, mais Apple demande de déclarer tout ce qui peut être collecté.

## Les données à cocher

Pour **chaque** donnée ci-dessous, réponds pareil :

- **Usage** : *App Functionality* uniquement (ni publicité, ni analyse, ni personnalisation de pub).
- **Linked to the user's identity?** : **Yes** (tout est rangé sous le compte).
- **Used for tracking?** : **No**.

| Catégorie Apple | Donnée à cocher | Ce que c'est dans LifeOS XP |
|---|---|---|
| Contact Info | **Email Address** | E-mail du compte (connexion par code) |
| Contact Info | **Name** | Le prénom des Paramètres et le pseudo du classement |
| Health & Fitness | **Fitness** | Les séances et le rang Sport |
| User Content | **Other User Content** | Tâches, habitudes, objectifs, notes du check-in, signalements |
| Identifiers | **User ID** | Identifiant du compte (aussi envoyé à RevenueCat) |
| Purchases | **Purchase History** | État de l'abonnement Premium (via RevenueCat) |

## À NE PAS cocher

- Location, Contacts, Photos or Videos, Audio, Browsing History, Search History, Sensitive Info, Financial Info (la carte est chez Apple, jamais chez nous), Health (données médicales), Device ID, Advertising Data, Crash Data, Performance Data, Product Interaction.
- **Tracking : No.** L'appli n'a ni publicité, ni outil de mesure, ni identifiant publicitaire.

## Pourquoi « Purchase History » alors que c'est Apple qui encaisse

RevenueCat (le service qui suit les abonnements Apple) envoie à notre base l'état de l'abonnement relié au compte. RevenueCat recommande de déclarer *Purchase History* pour cette raison.

## Si un jour tu ajoutes…

- un outil de statistiques (ex. PostHog) → ajouter *Product Interaction* (Analytics) et mettre à jour PrivacyInfo + la politique ;
- un outil de crash (ex. Sentry) → ajouter *Crash Data* ;
- de la pub → ne pas le faire sans tout revoir : beaucoup d'utilisateurs sont mineurs.
