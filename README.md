# Crousty Night 50 — site vitrine

Site one-page statique (HTML/CSS/JS, sans framework), pensé mobile en priorité.

## Lancer en local
```
python3 -m http.server 8000
```
Puis ouvrir http://localhost:8000

## Mettre en ligne
Déposer le dossier tel quel sur n'importe quel hébergeur statique (Netlify, Vercel, GitHub Pages, OVH…).

## À modifier facilement
| Quoi | Où |
|---|---|
| Téléphone | `index.html` (rechercher `0744633620` / `07 44 63 36 20`) et `main.js` (`PHONE`) |
| Snap | `index.html` (rechercher `croustynight50`) |
| Horaires (19h → 01h) | `main.js` (`OPEN`, `CLOSE`) + liste `.week` dans `index.html` |
| Communes livrées | `main.js` (`TOWNS`) |
| Photos | `assets/img/hero-*`, `macro-*`, `sauce-*`, `delivery-*` (WebP, 2 tailles chacune) |
| Couleurs | `styles.css`, variables en haut du fichier |

## Photos
Les 4 photos actuelles sont des visuels générés par IA (Canva), spécifiques au crousty
(poulet pané + riz + sauce) en ambiance néon. Le pied de page indique « Photos non contractuelles ».
Idéalement, les remplacer par de vraies photos pro des box en gardant les mêmes noms et formats.
