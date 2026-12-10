# Cartouches 3D

Images des 20 cartouches (vue de 3/4 : `yaw=22&pitch=16`, sans ombre), rangées dans `docs/c/<jeu>.webp`
(recadrées puis réduites à 40 %, WebP qualité 88). Même angle, même lumière et même échelle réelle pour toutes.

| Jeux | Méthode |
|---|---|
| Rouge, Bleu, Jaune, Or, Argent | modèle 3D Game Boy (`modeles/gb.glb`) + étiquette de la photo |
| Diamant, Perle, Platine, HeartGold, SoulSilver, Noire, Blanche, Noire 2, Blanche 2 | modèle 3D carte DS (`modeles/ds.glb`) + étiquette de la photo |
| Rubis, Saphir, Émeraude, Rouge Feu, Vert Feuille, Cristal | photo redressée mise en volume (contour type), car le modèle GBA trouvé était trop sommaire et Cristal est transparente (Game Boy Color, sans encoche) |

## Refaire les images
Dépendances : Python (opencv-python-headless, numpy, Pillow), Node + Playwright. Les pages de rendu chargent three.js 0.170 depuis unpkg.

1. `python3 build.py` : redresse les photos de `photos/` (coins relevés à la main dans `Q`, sur la photo réduite à 800 px) → `work/flat/`, et calcule les contours types (`templates.json`).
2. `python3 finalize.py` : photos en volume (GBA, Cristal) → `work/r_<jeu>/` ; couleurs et translucidité dans `couleurs.json`.
3. `python3 etiquettes.py` : étiquettes pour les modèles 3D → `work/m3d/`.
4. `python3 -m http.server 8090` dans ce dossier, puis :
   - photo en volume : `node batch.js rubis,cristal "yaw=22&pitch=16&s=1100&dist=18&shadow=0"` → `work/out/`
   - Game Boy : `node shot3.js '[["f=modeles/gb.glb&keep=GBA_Cartridge_Yellow&ry=-90&cm=6.5&yaw=22&pitch=16&s=1100&dist=18&shadow=0&lab=work/m3d/lab_rouge.png&col=c82323&body=GBA_Cartridge","work/out/rouge.png"]]'`
     (Or et Argent : ajouter `&met=0.3` pour l'effet pailleté)
   - DS : `node shot3.js '[["f=modeles/ds.glb&rx=90&cm=3.5&yaw=22&pitch=16&s=1100&dist=18&shadow=0&lab=work/m3d/lab_diamant.png&labmesh=Object_4&col=2d2d2f&body=Object_[67]","work/out/diamant.png"]]'`
5. Recadrer (zone non transparente), réduire à 40 %, enregistrer en WebP dans `docs/c/`.

## Crédits (licence CC-BY 4.0, à citer dans l'appli)
- Cartouche Game Boy : « GameBoy Cartridges (Pokemon, Zelda, Kirby) » par **c4m5ron** — https://sketchfab.com/3d-models/gameboy-cartridges-pokemon-zelda-kirby-80d1aac44e244074a8afec49eb236405
- Carte DS : « Nintendo DS Cartridge » par **Pcwer** — https://sketchfab.com/3d-models/nintendo-ds-cartridge-364e487e31fd4135b6c6941a0ffaba82
Modèles modifiés : couleur du plastique et étiquette remplacées.
