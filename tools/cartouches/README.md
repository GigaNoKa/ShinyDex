# Cartouches 3D

Images des 20 cartouches (vue de 3/4), rangées dans `docs/c/<jeu>.webp`.
Fabriquées à partir des photos de `photos/` (vue de face) :

1. `build.py` : redresse chaque photo à plat (coins relevés à la main dans `Q`, sur la photo réduite à 800 px)
   et calcule les contours types (Game Boy, Game Boy Color, GBA, DS) dans `templates.json`.
2. `finalize.py` : applique le contour, efface le fond, écrit `work/r_<jeu>/face.png` et `shape.json`.
   La couleur du plastique et la translucidité de chaque cartouche sont dans `couleurs.json`.
3. Rendu 3D (three.js dans Chromium) : `python3 -m http.server 8090` dans ce dossier, puis
   `node batch.js rouge,bleu "yaw=22&pitch=16&s=1100&dist=18"` → `work/out/<jeu>.png`.
   Garder ces réglages pour que toutes les cartouches soient homogènes.
4. Recadrer et réduire à 40 %, enregistrer en WebP dans `docs/c/`.

Dépendances : Python (opencv-python-headless, numpy, Pillow), Node + Playwright.
Pour changer une photo : remplacer `photos/<jeu>.jpg`, relever ses 4 coins dans `Q` (build.py), relancer.
