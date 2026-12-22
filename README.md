# Diverse_Images — Grand Feu

Site statique hors ligne, en français, qui expose 1 039 images et 13 musiques dans une manufacture d'émaux imaginaire de l'an 2076.

## Objectif

Parcourir, trier et réutiliser une collection d'images diverses sans serveur, sans connexion et sans dépendance.

| Famille | Contenu | Nombre |
|---|---|---|
| Carreaux | motifs à répéter (PNG) | 125 |
| Cloisonnés | illustrations de BD (JPG) | 88 |
| Émaux liquides | images WebP, dont 36 animées | 64 |
| Plaques | boutons vierges (GIF), en 82 séries | 762 |

## Les médias ne sont pas dans ce dépôt

Le dépôt contient seulement le texte du site : pages, styles, scripts, données et générateur. Les images, les musiques et les vignettes restent sur le disque. **Le site complet s'ouvre depuis le dossier local** ; cloné seul, il s'affiche sans images.

Restent aussi sur le disque, à cause de leur profondeur : `_site/four/` (images du tourbillon et du poinçon), `_site/miniatures/`, `_site/spectres/`, `_site/cache/` et `_site/tests/`.

## Utilisation

Ouvrir `index.html` dans un navigateur récent (Chrome conseillé). Autoriser les fenêtres pop-up pour le lecteur de musique.

Barre du haut : Accueil, Police, Thèmes, Musique, Console, Hasard, Spectacle.

| Touche | Effet |
|---|---|
| Ctrl + K | console : titre, numéro, `#couleur` ou commande (`nuit`, `thème océan`, `son`…) |
| ← → | image voisine dans la visionneuse, le ruban et le spectacle |
| Espace | pause du spectacle |
| Échap | fermer |

## Fonctionnalités

- **Le tourbillon** : les 1 039 images volent ensemble et se rangent par famille, par teinte ou par température.
- **Le front de cuisson** : au défilement, chaque image arrive incandescente puis prend ses couleurs.
- **Le poinçon** : graver un texte sur un bouton vierge. Le contraste est mesuré sur les pixels, puis on exporte en PNG ou en HTML.
- Visionneuse avec mesures, palette à copier, images ressemblantes et échelle de pose des motifs.
- Mur filtrable, carte des ressemblances, salle d'écoute, spectacle plein écran, veille après 75 s.
- 10 palettes et 16 thèmes tirés des images, de jour et de nuit. Palette par défaut : Inferno.

La « température » d'une image est un indice calculé sur sa clarté et sa vivacité, pas une mesure. Les titres des BD viennent des noms de fichiers.

## Technologies

HTML, CSS et JavaScript sans bibliothèque ; générateur en Python (Pillow, NumPy). Le menu du haut et ses styles se chargent en ligne quand c'est possible. Hors connexion, le menu se réduit au bouton « Mes sites » et tout le reste fonctionne.

Capacités récentes du navigateur et leurs replis :

| Capacité | Repli |
|---|---|
| WebGL2 (fond, tourbillon) | dégradés CSS, canvas 2D |
| Animations liées au défilement | IntersectionObserver |
| View Transitions | changement direct |
| Popover (curseur au-dessus des fenêtres) | curseur du système |
| Réfraction dans `backdrop-filter` | flou simple |

Les réglages système sont respectés : mouvement réduit, contraste renforcé, couleurs forcées, transparence réduite.

## Organisation

- `index.html` : accueil
- `pages/` : 24 galeries, la carte, la salle d'écoute, le poinçon
- `_site/` : styles, scripts, données, générateur, lecteur de musique
- `_site/univers.md` : direction artistique

## Régénérer et tester (en local)

```
python _site/images.py
python _site/generer.py --sans-inscription
python _site/tests/verifier_liens.py
node _site/tests/banc.mjs tout
```

`images.py` mesure les images et refait les vignettes ; il ne modifie aucun original. Sans `--sans-inscription`, le générateur inscrit aussi le site dans la bibliothèque locale. Le banc demande Node 22 ou plus et Chrome.
