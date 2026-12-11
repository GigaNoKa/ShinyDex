# ShinyDex : mémoire du projet

Pokédex personnel de Pokémon **shiny** (générations 1 à 5, 649 espèces), inspiré d'Encounty **sans détection automatique**.
Page unique en JavaScript pur, sans build, sans serveur ni compte. Les données de chaque utilisateur restent dans son navigateur (localStorage).
En-tête (titre + boutons) **collant** au défilement : classe `body.hsc` (compact : titre 40 px, barre de progression masquée, boutons sur une ligne défilante sur téléphone), hauteur dans `--hh` pour placer le panneau de gauche `.side` juste dessous (script en fin de page).
Nom affiché : **ShinyDex** (titre h1 cliquable `#home` = retour à l'accueil, vue Pokédex en haut de page ; aussi dans `<title>`, le manifeste et les images de partage).
L'utilisateur parle **français** : réponds-lui en français, interface de l'appli en français.

## Préférences de l'utilisateur (à respecter)
- Toujours écrire « **shasse / shasser / Shassé** » avec un **s** (jamais « chasse »), sauf pour la capacité « Chasse-Neige ».
- Toujours des sprites **shiny**.
- Ne pas renvoyer un fichier HTML autonome sauf demande explicite.
- Noms de capacités français **d'avant la génération 8** (ex. « Fléau », pas « Gigotage ») : tables `MVREN` / `migMv` dans index.html.
- Aime que tu montres le rendu (captures) avant de conclure, et des explications courtes en français simple.

## Structure du dépôt
- `docs/` : **le site à publier** (GitHub Pages : branche `main`, dossier `/docs`, ou Cloudflare Pages avec dossier de sortie `docs`).
  - `index.html` : toute l'application (~0,75 Mo). **C'est la source de vérité** : on édite ce fichier directement.
  - `sw.js` : service worker (hors ligne). **Changer `VERSION` à chaque mise en production** pour que les utilisateurs récupèrent la nouvelle version. Requêtes réseau du service worker en `cache:'no-cache'` / `'reload'` (jamais d'ancienne version figée par le cache HTTP de GitHub Pages, 10 min) ; la page vérifie les mises à jour au retour sur l'onglet et se recharge seule une fois quand la nouvelle version prend la main (`controllerchange`). GitHub Pages met 1 à 2 min à publier après un push.
  - `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`, `favicon.png` : installation en PWA.
  - `p/` : lots de sprites animés, chargés à la demande. `s/` : atlas des formes. `k/` : atlas des dos fixes.
  - `c/` : images des 20 cartouches de jeu en 3D (vue de 3/4 choisie par l'utilisateur, **sans ombre**, WebP, ~320 Ko en tout), affichées à côté du nom dans chaque fiche de capture (table `CART` jeu→fichier et `cartImg()` dans index.html : cadre `span.cart`, lueur blanche sur l’image en thème sombre ; Bleu = étiquette américaine). Game Boy et DS : modèles 3D Sketchfab (CC-BY, crédits obligatoires) ; GBA et Cristal : photo mise en volume. Fabrication : `tools/cartouches/README.md`.
  - `fonts/` : police hébergée sur le site (Bricolage Grotesque, licence OFL). **Pour la changer : suivre le mode d'emploi en tête de `fonts/fonts.css`** (variable `--font`). Grands titres (h1, h2) : police pixel **Upheaval TT** (Brian Kent, gratuite, garder `upheaval.txt` à côté et ne pas modifier le `.ttf`), variable `--font-titre`, tailles multiples de 20 px pour rester nette.
- `tools/` : scripts de fabrication des sprites et de test (voir plus bas). `raw/` (ignoré par git) : sprites bruts téléchargés.

## Comment l'appli est faite (index.html)
- État : `localStorage` clés `shinydex-v1` (captures, `S = {espèceOrigine:[entrées]}`), `shinydex-saves-v1`, `shinydex-lastbk`, `shinydex-chg`, `shinydex-snooze`, `shinydex-mode`, `shinydex-hunts-v1` (shasses en cours).
  Champs d'une entrée : id, game, ball, sex, ab, nature, nick, place, dt, enc, lv, s0..s5, ev0..5, iv0..5, mv0..3, evo, pin, imp, ot, sv, tr, hm, og, fm, isp.
- **Pseudo** (`PS`, clé `shinydex-pseudo`, `setPseudo()`, carte « Ton pseudo » de l’onglet Mes données ShinyDex) : affiché dans l’en-tête (`#psh`) et dans le nom par défaut des parties `svDef(i, PS)` → « Cristal – Pseudo (ID 00123) », donc dans les dossiers du Drive ; les parties renommées à la main gardent leur nom. Exporté (`_ps`) et envoyé au Drive (`ps`).
- **Points de restauration** (IndexedDB `shinydex`, magasin `rp`, 10 gardés, `rpTake()`/`rpBack()`) : `snap(lab, rpLab)` en prend un avant chaque action risquée (import .sav, restauration .json, suppression de capture ou de partie, Tout réinitialiser, données remplacées par Drive). Le retour à un point en crée un juste avant. `UNDO` garde aussi `HU`.
- **Historique des .sav** (magasin `sav`) : `loadSave()` garde le fichier (`IMP.buf`, `IMP.fname`), `savKeep()` à l’import (5 par partie, même fichier = même entrée grâce au SHA-256), « Télécharger le .sav » (`savDl()`), supprimés avec leur partie (`savDrop()`).
- **Google Drive** (optionnel) : `GCID` (identifiant client OAuth, vide = désactivé), `drvSync()`, droit `drive.file`, dossier visible « ShinyDex » (À lire.txt, Mes données ShinyDex.json, Points de restauration/, Parties/<nom de la partie>/<date> - fichier.sav ; noms selon la langue du navigateur, table `DLG`). Mode d’emploi complet et création de l’identifiant : `tools/google-drive/README.md` ; test avec faux Google : `tools/google-drive/test_drive.js`. Clés : `shinydex-drive`, `shinydex-dsync`, `shinydex-mt` (dernière modification locale, écrite par `save`/`saveSV`/`saveHU`), `shinydex-dwho`. Rappel d’export masqué quand le Drive est à jour.
- Stockage : au premier enregistrement de la session, `keepData()` demande `navigator.storage.persist()` (protège les données contre l'effacement automatique ; Chrome/Safari décident seuls, Firefox peut afficher une demande). Le bandeau d'export reste la vraie sauvegarde.
- Sprites fixes : tableau `U` (3430 PNG) rempli au démarrage par `loadU()` depuis `p/u.png` (fichier regroupé, offsets dans `UO`), puis transformé en URL `blob:`. `M[jeu]` donne l'index dans `U`, `GS[nomDuJeu]` donne la famille de sprites.
- Formes (Zarbi, Motisma…) : atlas `FAT` (fichiers `s/*.png`), index `FE`/`FX`, classes CSS `.fa-<famille>-f/-b`.
- Sprites animés : table `ANS` (gens 1-3 et 5, lots `p/*.gif` ; ceux de la 5e gén. s'appellent `p/0.gif`…`p/19.gif`, sans préfixe) et `hydrate()` qui remplace les images après coup.
  `getPart()` ne télécharge que le morceau utile d'un lot (requête HTTP « Range ») ; si le serveur ne sait pas découper, il prend le lot entier. Le service worker garde chaque morceau à part (`…?part=début-fin`).
  L'atlas des dos fixes `k/` n'est chargé que si le dos animé manque ou échoue (`data-src`).
  Pause entre deux animations (même règle pour **tous** les sprites, tous jeux, face et dos) : `pauseAnim(buf,code)` au moment de créer le blob (fichiers serveur inchangés). L'animation démarre tout de suite, puis **exactement `ANIM_PAUSE` (7) secondes sur la pose de repos (1re image)**, jamais sur une pose « déformée ». Codes précalculés dans `ANIMFIX[famille+f/b]` (`animFix()`) : `t<N>` = revient au repos à l'image N puis 1 à 3 images parasites → coupé ; `r<ms>` = finit sur une autre pose → copie de la 1re image ajoutée à la fin (pour les GIF, précédée de `gifClear()` qui efface tout le cadre), la dernière image trop longue (ex. 1 s en HGSS) ramenée à `<ms>`. Sans code : la dernière image dure 7 s. Exception : sprites dont la 1re image est un « flash » uni (dos de Pikachu, Lixy… en 4e gén.) → pause sur la dernière image. Outils : `tools/anim/` (`dump_tables.js`, `anim_fix.py`, `verif_pauses.js` qui vérifie les 6541 animations). À refaire si on change des lots de sprites.
- Sprites femelles (Pikachu queue en cœur, Florizarre, Magicarpe…, ~95 espèces, 4e et 5e gén. seulement), clé `n°-f` dans `FRT`/`BRT`/`PK` (attention : `201-f` = Zarbi « F », exclu dans `femKey()`) :
  - 4e gén. **animés** : `FEM4` (`FR`/`BR` par famille qd/qp/qh), lots `p/f4z.png` (faces) et `p/f4b.png` (dos), tirés du zip Bulbagarden complet (fichiers `_f_s.png`), images identiques stockées une seule fois, femelle identique au mâle = pas de clé. Les lots mâles `z*/b*` n'ont pas été refaits (encodage différent de la nouvelle source).
  - Images fixes `p/fs.png` (`FEMS[famille][n°]`) : seulement pour les vignettes (`spr()`, `data-fem` + `femLoad()`), faces dp/pt/hgss/bw. **Jamais de sprite fixe dans la fiche** (choix de l'utilisateur) : sans animé femelle, on garde l'animation du mâle, face et dos (`femKey()` renvoie '' si tout est identique au mâle). 5e gén. animée : `p/fa.gif` (`FEMA`, source PokeAPI/sprites).
  - `spr()`, `hsp()`, `drawSpr()` reçoivent le sexe ; l'aperçu du formulaire (`#fsp`) suit le jeu et le sexe.
  - `build_sprites.py` sait maintenant lire les `_f` (clés `n°-f`) et dédoublonne les images : si on refait un jour tous les lots, supprimer `FEM4` et `p/f4*.png` (sinon doublons).
- Démarrage : le Pokédex s'affiche tout de suite, puis les sprites fixes (`p/u.png`, préchargé) remplacent les images vides (`img[data-u]`).
  **4e génération** (Diamant, Perle, Platine, HeartGold, SoulSilver) : tables `FRT` (faces) et `BRT` (dos) `{famille:{clé:[lot,offset,longueur]}}`, familles `qd` (DP), `qp` (Platine), `qh` (HGSS).
  Lots APNG `p/z{h|p|d}{n}.png` (faces) et `p/b{h|p|d}{n}.png` (dos), en palette sans perte. Affichage ×2 entier (160 px) via `hsp()` (classe `.z4`).
  Clé = numéro d'espèce, ou `numéro-forme` (ex. `201-exclamation`, `479-fan`).
  **Diamant/Perle (`qd`) = vrais sprites DP** (zip Bulbagarden `Diamond_and_Pearl_Shiny_sprites` / `…_back_sprites`, rangés dans `raw/dp/front` et `raw/dp/back`), fabriqués par `tools/build_dp.py` (sans toucher à Platine/HGSS) : sprite DP identique à un sprite Platine/HGSS → réutilisé ; femelle identique au mâle → pas de clé ; lots `zd*`/`bd*`/`f4z`/`f4b` réécrits sans octet inutile. Seules les formes qui n'existent pas en DP (Motisma, Giratina Originel, Shaymin Céleste) gardent le sprite de Platine. Après `build_dp.py` : refaire `ANIMFIX` (`tools/anim/`) et vérifier. **Aucun doublon** dans les lots 4e gén. (vérifié octet par octet et pixel par pixel).
- Import de sauvegardes `.sav` : génération 3 (RSE, RFVF), Cristal (gén. 2), génération 4 HeartGold/SoulSilver (testé sur une vraie sauvegarde : espèce, nature, talent, balle, IV/EV, capacités, date et lieu de rencontre). Diamant/Perle/Platine sont codés mais **non testés** ; génération 5 refusée (message). Or/Argent non faits.
- Choix des jeux d'une shasse (`.hgg`/`.hgc`) : cadres larges, cartouche au-dessus du nom, même largeur pour tous les jeux, toutes générations (celle du cadre le plus large, Vert Feuille ; `hgEq()` via le MutationObserver), retour à la ligne permis sur téléphone.
- Démarrer une shasse : bouton jaune « Démarrer une shasse » en tête de la rangée du haut (`data-act="hnew"`) et bouton « Shasser » sur chaque carte de « À shasser » (sans les abréviations de jeux, la liste des Pokédex régionaux est dans l’infobulle du bouton ; `data-act="hstart"`, ouvre la shasse avec le Pokémon choisi, ou montre celle déjà en cours). Titres de sections du panneau de gauche (`.sh2` : Affichage, Filtrer) en police pixel 20 px.
- « À shasser » : le choix du jeu (Pokédex régional, `MQG`) est la liste « Jeu » `#mqw`/`#mqs` du panneau Filtrer (visible seulement sur cette page, la liste Sauvegarde y est masquée car sans effet) ; plus de puces au-dessus de la grille. `DXL` = Pokédex régionaux **dans leur ordre** (données PokeAPI `pokemon_dex_numbers.csv`, ids 2 à 9). Un jeu choisi : boutons `.mqt` (`data-mqn`, `MQN` : 0 = régional dans son ordre, défaut ; 1 = national n°1 à `DXN[jeu][1]`) au-dessus des cartes. Compteurs (menu et boutons) **par groupe de jeux** (`DXJ`, `hasIn()`, `dxHave()`) : un Pokémon compte s’il a été capturé dans un de ces jeux ; mode Living dex respecté via `IX`. Lueur blanche des cartouches aussi sur `.hgc img` et `.hfp img` en thème sombre.
- En-tête : Démarrer une shasse, Mes statistiques, **Image de ma vitrine** (`data-act="sharevit"`, seul accès à `shareVit()`), Importer un .sav, **Sauvegardes** (`#sb`, fenêtre à 3 onglets `.svt`/`data-act="svtab"` : « Mes données ShinyDex » = `backup()` (encadré Google Drive `drvBox()`, export/restauration .json), « Points de restauration » = `openRP()`, « Mes parties (.sav) » = `openSaves()` ; vocabulaire : **partie** = sauvegarde de jeu `.sav` (`SV`), **données ShinyDex** = tout le reste ; plus d’ajout manuel de partie ; « Voir ses captures » = filtre `svf` + vue Vitrine), bouton `#drv` « ☁ Synchroniser Drive » (visible seulement si besoin), Tout réinitialiser. Page statistiques : bouton retour `.spbk` tout à gauche (grille de `#sp` sur grand écran).
- Pages : Pokédex, Vitrine, « À shasser », « En cours » (shasses en cours : vue `hu`, tableau `HU`, `huView()`/`huCard()`/`openHunt()` ; plusieurs jeux d'une même génération par shasse (`games`, lus via `hG()`, plusieurs consoles en parallèle ; « Je l'ai trouvé ! » demande alors le jeu), compteur +1/−1 et touches Espace/+/−, chrono (démarre seulement avec Play, bouton remise à zéro avec confirmation ; +1 bloqué tant que le chrono est à l'arrêt (bouton grisé, Play qui clignote via `huNudge()`, le − reste actif), icônes SVG `IC`), taux selon méthode et Charme Chroma via `hOdds()`, « Je l'ai trouvé ! » ouvre la fiche de capture pré-remplie puis retire la shasse ; exportées dans le .json sous `_hu`), statistiques (graphiques), images de partage (canvas), export/import `.json`, sauvegardes avec rappel d'export.

## Fabriquer / mettre à jour les sprites de 4e génération
1. Télécharger les 4 catégories de `archives.bulbagarden.net` avec `tools/download-4g.js` (à coller dans la console du navigateur, puis `dl4g("plat_front")`…) ou `tools/download-bulbagarden.js` :
   `Category:HeartGold_and_SoulSilver_Shiny_sprites`, `…_back_sprites`, `Category:Platinum_Shiny_sprites`, `…_back_sprites`.
2. Décompresser dans `raw/hgss_front`, `raw/hgss_back`, `raw/plat_front`, `raw/plat_back` (noms de fichiers `Spr_4h_025_s.png`, `Spr_b_4p_025_s.png`…).
3. `cd tools && python3 build_sprites.py` : recentre, convertit en palette sans perte (`enc.py`), écrit les lots dans `docs/p/` et `tools/tables.json`. Dépendance : Pillow, numpy.
4. `python3 inject_tables.py` : met à jour `BRT` et `FRT` dans `docs/index.html`.
5. Tester, puis augmenter `VERSION` dans `docs/sw.js`.
Règles de repli par jeu : HGSS = h→p→d, Platine = p→d→h (Diamant/Perle : voir `build_dp.py`, à relancer si on refait les lots avec `build_sprites.py`). Formes écartées faute de certitude : Pichu Troizépi, Ceriflor Ensoleillé, Morphéo météo, Fantominus/Branette (variantes `H`/`S` ambiguës).

## Tester
- Serveur local obligatoire (le double-clic sur `index.html` ne charge pas les sprites) : `cd docs && python3 -m http.server 8000`.
- `tools/pwa_test.py` (Playwright) vérifie manifeste, service worker et rechargement hors ligne.
- Vérifier visuellement une carte HeartGold et une Platine (face, puis survol pour le dos), la liste, et la génération d'une image de partage.

## Droits
Noms, données et sprites de Pokémon appartiennent à Nintendo / Game Freak / The Pokémon Company. Projet de fan non officiel, gratuit, non monétisable. Sprites issus de Bulbagarden Archives, Smogon et Poképédia. Modèles 3D des cartouches (CC-BY 4.0, crédités dans le pied de page `footer.cred` de l'appli) : Game Boy par c4m5ron, carte DS par Pcwer (Sketchfab) ; ne pas ajouter de contenu soumis à d'autres restrictions sans vérifier.

## À faire / idées
- Détection automatique des rencontres par image (ordinateur : partage d'écran ou carte d'acquisition, comparaison avec une zone de référence). Ne pas copier le code d'Encounty (licence AGPL-3.0).
- Bandeau d'installation guidé (Android, iPhone, ordinateur).
- Version anglaise.
- Tester l'import Diamant/Perle/Platine avec une vraie sauvegarde ; ajouter Or/Argent et la génération 5.
- Éventuellement appliquer les dos animés aux générations 1 à 3 et 5 si des sources existent.
