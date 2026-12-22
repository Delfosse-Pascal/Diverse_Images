# Grand Feu — univers du site (22-12-2026)

**Palette : Inferno** (choix de l'utilisateur) : `#e3261c · #ff7a1a · #ffd23f`, nuit braise `#1a0604`.
Socle de départ : `socle_kinedrome` (22-12-2026, 158/158). Galeries et visionneuse reprises de `socle_pentafil`.

## 1. L'univers
En émaillerie, le « grand feu » est la cuisson la plus chaude, celle que peu de couleurs supportent. En 2076, une manufacture
creusée dans un four solaire y passe chaque image du dossier. Pourquoi ce monde : le dossier contient des **carreaux** (motifs qui se
répètent), des **plaques** (boutons vierges, brillants et bombés comme des plaques de rue émaillées), des **cloisonnés** (illustrations
de BD : aplats cernés de noir, comme l'émail entre ses cloisons) et des **émaux liquides** (WebP qui bougent encore).

Ce qui l'éloigne du Vitralium (verre et plomb) : rien n'est translucide. L'émail est opaque, brillant, il coule et se craquelle.

| Famille | Dossier | Pièces | Couleur de repère |
|---|---|---|---|
| Carreaux | `125_Paternes` | 125 | céladon `#8fe0a8` |
| Cloisonnés | `88_Images_BD` | 88 | corail `#ff8a6b` |
| Émaux liquides | `64_WEBP_Mouvante` | 64 | rose `#ff9be0` |
| Plaques | `Bouton_Vierge` | 762 en 82 séries | jaune `#ffd23f` |

La **température** affichée (700 à 1 300 °C) est un indice calculé : clarté moyenne et vivacité des couleurs. Le site le dit partout où il l'emploie.

## 2. Matière, forme, mouvement
- **Fond (shader)** : croûte d'émail refroidie. Des craquelures incandescentes (Voronoï) s'ouvrent autour du pointeur et battent sur les 16 bandes de la musique.
- **Héros** : une voûte de four en briques. La flamme prend la couleur de la pièce enfournée, comme un oxyde colore une vraie flamme.
- **Barre de commandes** : plaques émaillées bombées, liseré crème et deux vis, posées sur une coulure d'émail qui goutte sous la barre.
- **Titres** : décodés à travers des glyphes de feu, puis un reflet d'émail les balaye.
- **Allumage** : montée en température, 20 → 1 039 °C (un degré par pièce), 1,2 s, une fois par session.
- **Veille** : le tourbillon prend tout l'écran et change de forme.
- **Inondation** : la couleur de la pièce recouvre l'écran.

## 3. Modules signature (inédits)
1. **Le Tourbillon** (`EFFETS.four`, accueil) — les 1 039 pièces volent dans le four, une seule passe WebGL2 instanciée depuis un atlas.
   Quatre rangements : tourbillon, étagères (familles), roue des oxydes (teintes), pyromètre (températures). Pendant le passage de l'un à l'autre, toutes redeviennent
   incandescentes. **Temps réel** : chaque pièce vibre sur sa bande du spectre quand un morceau joue.
2. **Le Front de cuisson** (`EFFETS.front`, galeries et mur) — **capacité récente** : `view-timeline` nommée + `attr()` typé.
   En entrant dans l'écran, chaque carte passe de l'incandescence à ses vraies couleurs ; plus sa température est haute, plus elle met de temps à refroidir.
   Repli : IntersectionObserver.
3. **Le Poinçon** (`EFFETS.poincon`, `pages/poincon.html`) — l'outil : graver un texte sur l'un des 762 boutons vierges. Contraste mesuré sur les vrais
   pixels sous les lettres, couleur automatique, aperçu sur l'un des 125 motifs, export PNG et code HTML.

S'y ajoute l'**essai de pose** : dans la visionneuse, un motif se répète à l'échelle voulue, avec son raccord mesuré.

## 4. Curseur « goutte d'émail »
| Champ | Valeur |
|---|---|
| Forme | goutte d'émail en fusion de 26 px, suspendue à la pointe ; elle s'étire et se balance avec la vitesse |
| Centre | pointe de pyromètre : disque ivoire de 5 px cerné de braise, au point visé exact |
| Couleur | les trois couleurs réelles de la pièce survolée, en couches dans la goutte |
| Traînée | coulure : des perles tombent sous leur poids et refroidissent du jaune au rouge sombre |
| Survol | deux filets d'émail partent du haut de la carte et se rejoignent en bas + étiquette « ◉ Regarder · titre · 812 °C » |
| Clic | tressaillage : sept à onze craquelures courent depuis le point d'impact |

## 5. Contrôles prévus
Banc `tests/banc.mjs` : socle, modules, reduit, contraste, optique, perf, a11y, horsligne, retouches, capacites (passe coupée comprise).
