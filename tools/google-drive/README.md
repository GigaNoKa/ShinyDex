# Brancher Google Drive sur ShinyDex

ShinyDex peut copier automatiquement les données de chaque utilisateur (captures, shasses, points de restauration, fichiers .sav gardés) dans **son propre** Google Drive, dans un dossier visible et rangé (droit `drive.file` : l'appli ne voit que les fichiers qu'elle a créés, aucun autre fichier du Drive).

Arborescence (noms en français si le navigateur est en français, sinon en anglais : table `DLG`) :

```
📁 ShinyDex
   📄 À lire.txt                      (explique le dossier)
   📄 Mes données ShinyDex.json       (captures, parties, shasses en cours)
   📁 Points de restauration          (10 derniers, « 2026-12-11 18h30 - Avant l’import d’un .sav (Cristal, SACHA).json »)
   📁 Parties
      📁 Cristal – Sacha              (un dossier par partie, renommé avec la partie)
         📄 Pokemon Crystal.sav                   (dernière version importée, nom d’origine)
         📁 Version précédente – 2026-12-08 21h10
            📄 Pokemon Crystal.sav                (la version d’avant)
```
Chaque élément est reconnu par ses `appProperties` (`k` = rôle, `id`), pas par son nom : l'utilisateur peut renommer ou déplacer le dossier. Ce qui est supprimé dans le Drive est recréé à la synchro suivante ; ce que ShinyDex retire part dans la corbeille du Drive (récupérable 30 jours).

Il faut un **identifiant client OAuth** (public, ce n'est pas un secret), à mettre dans `docs/index.html` : `const GCID='…';`. Tant qu'il est vide, l'encadré Google Drive affiche « Bientôt ».

## Créer l'identifiant (une seule fois, gratuit, ~10 min)
1. Aller sur https://console.cloud.google.com et se connecter avec son compte Google.
2. En haut, menu des projets → **Nouveau projet** → nom `ShinyDex` → Créer, puis le sélectionner.
3. Menu ☰ → **API et services** → **Bibliothèque** → chercher **Google Drive API** → **Activer**.
4. Menu ☰ → **Google Auth Platform** (ou « Écran de consentement OAuth ») → **Commencer** :
   - Nom de l'application : `ShinyDex` ; adresse e-mail d'assistance : la sienne.
   - Audience : **Externe**.
   - Coordonnées : son e-mail → accepter le règlement → Créer.
5. **Accès aux données** → **Ajouter ou supprimer des champs d'application** → cocher `.../auth/drive.file` (« Afficher, modifier, créer et supprimer uniquement les fichiers Google Drive que vous utilisez avec cette application ») → Mettre à jour → Enregistrer.
6. **Audience** → **Publier l'application** → Confirmer (sinon seuls les « utilisateurs test » ajoutés à la main peuvent se connecter).
7. **Clients** → **Créer un client** :
   - Type : **Application Web** ; nom : `ShinyDex site`.
   - **Origines JavaScript autorisées** : `https://giganoka.github.io` (adresse GitHub Pages ; ajouter aussi l'adresse Cloudflare Pages si le site y est publié, et `http://localhost:8000` pour les tests).
   - URI de redirection : rien.
   - Créer → copier l'**ID client** (il finit par `.apps.googleusercontent.com`).
8. Le coller dans `docs/index.html` (`const GCID='…';`), augmenter `VERSION` dans `docs/sw.js`, publier.

Tant que Google n'a pas vérifié l'appli, l'écran de connexion peut afficher « Google n'a pas validé cette application » : cliquer sur **Paramètres avancés** → **Accéder à ShinyDex**. Le droit `drive.file` n'est pas « sensible » : pas de vérification obligatoire.

## Fonctionnement (index.html)
- Bibliothèque Google Identity Services chargée à la demande (`gis()`), jeton d'accès de 1 h (`drvAuth()`, toujours depuis un clic : sinon le navigateur bloque la fenêtre Google). Pas de serveur, pas de secret.
- Fichiers : `dRoot()`/`dDir()` (dossiers), `drvPush()`/`drvData()` (données `{v,t,S,SV,HU}`, date aussi dans `appProperties.t`), `drvExtras()` (points et .sav, union des deux côtés puis 10 points / 2 versions de .sav par partie). Lien « Ouvrir le dossier ShinyDex » (`shinydex-droot`).
- `drvSync()` : compare la date du Drive (`t`) à `shinydex-dsync` (dernière synchro) et `shinydex-mt` (dernière modification locale) ; un seul côté a changé → copie ; les deux → fenêtre « Quelles données garder ? » (`drvConflict`), avec point de restauration avant de remplacer.
- Chaque enregistrement (`save`/`saveSV`/`saveHU`, points, .sav) relance une synchro 3 s plus tard (`drvSoon`). Sans jeton valide, bouton « ☁ Synchroniser Drive » dans l'en-tête (`#drv`, `drvUI()`).
- Test sans vrai Google : `tools/google-drive/test_drive.js` (faux Google + deux appareils, Playwright).
