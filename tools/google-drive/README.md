# Brancher Google Drive sur ShinyDex

ShinyDex peut copier automatiquement les données de chaque utilisateur (captures, shasses, points de restauration, fichiers .sav gardés) dans **son propre** Google Drive, dans le dossier caché réservé à l'appli (`appDataFolder`, droit `drive.appdata` : l'appli ne voit aucun autre fichier).

Il faut un **identifiant client OAuth** (public, ce n'est pas un secret), à mettre dans `docs/index.html` : `const GCID='…';`. Tant qu'il est vide, l'encadré Google Drive affiche « Bientôt ».

## Créer l'identifiant (une seule fois, gratuit, ~10 min)
1. Aller sur https://console.cloud.google.com et se connecter avec son compte Google.
2. En haut, menu des projets → **Nouveau projet** → nom `ShinyDex` → Créer, puis le sélectionner.
3. Menu ☰ → **API et services** → **Bibliothèque** → chercher **Google Drive API** → **Activer**.
4. Menu ☰ → **Google Auth Platform** (ou « Écran de consentement OAuth ») → **Commencer** :
   - Nom de l'application : `ShinyDex` ; adresse e-mail d'assistance : la sienne.
   - Audience : **Externe**.
   - Coordonnées : son e-mail → accepter le règlement → Créer.
5. **Accès aux données** → **Ajouter ou supprimer des champs d'application** → cocher `.../auth/drive.appdata` (« Afficher, créer et supprimer ses propres données de configuration dans Google Drive ») → Mettre à jour → Enregistrer.
6. **Audience** → **Publier l'application** → Confirmer (sinon seuls les « utilisateurs test » ajoutés à la main peuvent se connecter).
7. **Clients** → **Créer un client** :
   - Type : **Application Web** ; nom : `ShinyDex site`.
   - **Origines JavaScript autorisées** : `https://giganoka.github.io` (adresse GitHub Pages ; ajouter aussi l'adresse Cloudflare Pages si le site y est publié, et `http://localhost:8000` pour les tests).
   - URI de redirection : rien.
   - Créer → copier l'**ID client** (il finit par `.apps.googleusercontent.com`).
8. Le coller dans `docs/index.html` (`const GCID='…';`), augmenter `VERSION` dans `docs/sw.js`, publier.

Tant que Google n'a pas vérifié l'appli, l'écran de connexion peut afficher « Google n'a pas validé cette application » : cliquer sur **Paramètres avancés** → **Accéder à ShinyDex**. Le droit `drive.appdata` n'est pas « sensible » : pas de vérification obligatoire.

## Fonctionnement (index.html)
- Bibliothèque Google Identity Services chargée à la demande (`gis()`), jeton d'accès de 1 h (`drvAuth()`, toujours depuis un clic : sinon le navigateur bloque la fenêtre Google). Pas de serveur, pas de secret.
- Fichiers dans le Drive : `shinydex-data.json` (`{v,t,S,SV,HU}`), `shinydex-points.json` (10 points), `shinydex-savs.json` (index) + `sav-<id>.sav` (5 par partie).
- `drvSync()` : compare la date du Drive (`t`) à `shinydex-dsync` (dernière synchro) et `shinydex-mt` (dernière modification locale) ; un seul côté a changé → copie ; les deux → fenêtre « Quelles données garder ? » (`drvConflict`), avec point de restauration avant de remplacer.
- Chaque enregistrement (`save`/`saveSV`/`saveHU`, points, .sav) relance une synchro 3 s plus tard (`drvSoon`). Sans jeton valide, bouton « ☁ Synchroniser Drive » dans l'en-tête (`#drv`, `drvUI()`).
- Test sans vrai Google : `tools/google-drive/test_drive.js` (faux Google + deux appareils, Playwright).
