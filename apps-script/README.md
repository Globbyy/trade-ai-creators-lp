# Brancher le formulaire sur le Google Sheet (5 min)

Sheet : **Trade AI - Candidatures créateurs**
https://docs.google.com/spreadsheets/d/149ZyKbvpEPItROD1jOgxvntSbORhUYtx8KmuXJX441w/edit

## 1. Coller le script
1. Ouvre le Sheet, puis **Extensions → Apps Script**.
2. Supprime le code par défaut et colle tout le contenu de `Code.gs` (ce dossier).
3. En haut du script, remplis :
   - `NOTIFY_EMAILS` : l'email du head of setting (plusieurs : séparés par des virgules).
   - `SLACK_WEBHOOK_URL` (optionnel) : un webhook Slack entrant, si vous voulez la notif dans un canal.
4. Enregistre (icône disquette).

## 2. Publier le script
1. **Déployer → Nouveau déploiement**, type **Application Web**.
2. Exécuter en tant que : **Moi**. Qui a accès : **Tout le monde**.
3. **Déployer**, accepte les autorisations Google (écran « app non validée » → Paramètres avancés → Accéder).
4. Copie l'**URL de l'application Web** (elle finit par `/exec`) et envoie-la à Claude, ou colle-la dans `index.html` :
   `const FORM_ENDPOINT = "https://script.google.com/macros/s/.../exec";`

## 3. (Recommandé) Relance automatique
Dans l'éditeur Apps Script, choisis la fonction `installReminder` dans la liste en haut, puis **Exécuter**.
Toutes les 5 min, le script renvoie une alerte pour chaque candidat encore « Nouveau » après 5 min.

## Comment ça marche ensuite
- Chaque candidature ajoute une ligne avec le statut **Nouveau** (surligné en jaune) et envoie la notif tout de suite,
  avec un lien `wa.me` pour écrire au candidat sur WhatsApp en un clic.
- Le setter passe le statut à **Contacté** : « Contacté le » se remplit tout seul, et la colonne
  « Minutes avant contact » se calcule (verte si ≤ 5 min, rouge sinon).
- L'onglet **Speed to lead** donne le délai médian et la part des leads contactés en moins de 5 min
  (objectif 85 %, pour le bonus), plus le nombre de candidatures par créateur (lien `?ref=` des stories).

Si tu modifies le script plus tard : **Déployer → Gérer les déploiements → Modifier → Nouvelle version**,
sinon l'URL continue de servir l'ancienne version.
