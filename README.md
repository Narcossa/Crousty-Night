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
| Photo du plat | `assets/img/crousty-box.webp` (carrée, 640×640 conseillé) |
| Couleurs | `styles.css`, variables en haut du fichier |
