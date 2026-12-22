# -*- coding: utf-8 -*-
"""Grand Feu — générateur du site des 1 039 images de Diverse_Images. Prompt v8, palette Inferno.

Relance (depuis n'importe où) :  python _site\\generer.py            (tout, inscription comprise)
                                  python _site\\generer.py --sans-inscription
Lit   : les cinq dossiers de médias — jamais modifiés — et les mesures de _site/cache : images.py (images), medias.py (sons) ; titres français dans textes.json.
Écrit : index.html, pages/*.html (galeries de 50 pièces au plus, carte, écoute, poinçon), _site/ambiances.js, _site/donnees.js,
        _site/spectres/p*.js, _site/musique.html, puis contrôle le contraste (échec = code de sortie 1) et inscrit le site.
"""
import base64
import bisect
import colorsys
import datetime
import html
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from urllib.parse import quote

import numpy as np

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

SITE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(SITE)
BUREAU = os.path.normpath(os.path.join(RACINE, ".."))
BIBLIO = os.path.join(BUREAU, "11111111", "_Bibliotheque_Sites")
PAGES = os.path.join(RACINE, "pages")
ID = os.path.basename(RACINE)
AUJOURDHUI = datetime.date.today().isoformat()
NB_GRAINES = 16
PALETTE = "inferno"   # prompt §6.0 : réponse « Inferno » du 22-12-2026
# Les 10 palettes du prompt (§6.0) : slug, nom, couleurs dominantes (départ, ajustées par ajuster()), fond nuit.
PALETTES = [
    ("inferno", "Inferno", ["#e3261c", "#ff7a1a", "#ffd23f"], "#1a0604"),
    ("volcan", "Volcan", ["#c8141e", "#ff6a13", "#0e0a09"], "#0e0a09"),
    ("neon", "Néon futuriste", ["#8b2cf5", "#ff1fc4", "#ff7ad1"], "#12061f"),
    ("ocean", "Océan", ["#19d3c5", "#00b4f0", "#0b3a7a"], "#03121c"),
    ("nature", "Nature", ["#12b886", "#1f5c3a", "#d9a930"], "#07130c"),
    ("royal", "Royal", ["#4a1782", "#d4af37", "#0b0710"], "#0b0710"),
    ("glacial", "Glacial", ["#f4f9ff", "#b9c3cf", "#7cc6ee"], "#0a141c"),
    ("sunset", "Sunset", ["#ff7b1c", "#ff5e62", "#ff8fb8", "#7a3fa3"], "#1a0a14"),
    ("elegance", "Élégance", ["#c8783a", "#2f3137", "#0c0c0e"], "#0c0c0e"),
    ("galaxie", "Galaxie", ["#2e1d7a", "#7c3aed", "#ff5fd2"], "#07051a"),
]
NUIT, BLANC, FEU = "#1a0604", "#fff8ec", "#ffd23f"   # couleurs fixes de l'univers : braise, ivoire d'émail, jaune incandescent

sys.path.insert(0, SITE)
import medias  # noqa: E402  (mesures audio et cache)
from images import FAMILLES as DOSSIERS, serie  # noqa: E402

MODULES = {
    "galaxie": True, "curseur": True, "dock": True, "roue": True, "inondation": True, "lumiere": True, "aurore": True,
    "revelations": True, "camera": True, "decodage": True, "barre": True, "console": True, "allumage": True, "veille": True,
    "mur": True, "carte": True, "spectacle": True, "spectre": True, "onde": True, "ruban": True, "du_jour": True, "garde_fou": True,
    "visionneuse": True, "four": True, "front": True, "poincon": True, "png": True, "sons": True,
    "narration": False, "forge": False, "atelier": False, "capteurs": False, "ia_locale": False, "hud": False,
    "inclinaison": False, "synesthesie": False,
}

# Une famille par dossier : slug, nom, singulier, couleur de repère (lisible sur la braise ; aucun bleu d'identité), phrase.
FAMILLES = [("carreaux", "Carreaux", "carreau", "#8fe0a8", "des motifs qui se répètent, prêts à couvrir une page"),
            ("cloisonnes", "Cloisonnés", "cloisonné", "#ff8a6b", "des illustrations de BD : aplats de couleur cernés de noir"),
            ("liquides", "Émaux liquides", "émail liquide", "#ff9be0", "des WebP qui bougent encore, ou presque"),
            ("plaques", "Plaques", "plaque", "#ffd23f", "des boutons vierges, brillants, à graver")]
PAR_PAGE = [50, 50, 50, 45]   # 45 plaques : cinq séries de neuf entières

NOMS_COULEURS = [
    ("bleu nuit", "#191970"), ("bleu marine", "#1b2a5c"), ("bleu roi", "#2b4fd8"), ("bleu outremer", "#3f51b5"),
    ("bleu azur", "#2f9bff"), ("bleu ciel", "#87ceeb"), ("bleu pervenche", "#a8b4f0"), ("bleu glacier", "#cfe3f5"),
    ("bleu pétrole", "#155a72"), ("bleu acier", "#4682b4"), ("bleu ardoise", "#3e5068"), ("bleu cobalt", "#004e92"),
    ("turquoise", "#30d5c8"), ("cyan", "#00c8e0"), ("aigue-marine", "#7fe0d0"), ("vert d’eau", "#9fe2c8"), ("bleu sarcelle", "#0f7c80"),
    ("vert émeraude", "#16a37a"), ("vert menthe", "#4ccb9a"), ("vert jade", "#2f9e83"), ("vert sapin", "#0d4a3c"), ("vert forêt", "#245c3a"),
    ("vert sauge", "#86b08a"), ("vert pomme", "#6cc644"), ("vert anis", "#b8e65a"), ("vert tilleul", "#d4f07a"), ("vert olive", "#6b7a2a"),
    ("jaune citron", "#f5e52a"), ("jaune soleil", "#ffd200"), ("jaune paille", "#ede08a"), ("jaune moutarde", "#d9a521"),
    ("or", "#e6b422"), ("miel", "#e8a33d"), ("orange", "#f7931e"), ("mandarine", "#ff8a3d"), ("abricot", "#fbb48a"),
    ("pêche", "#ffd2b0"), ("saumon", "#fa8f78"), ("corail", "#ff6f61"), ("vermillon", "#e8371c"), ("rouge vif", "#e81e2c"),
    ("rouge framboise", "#d6254d"), ("carmin", "#b01030"), ("bordeaux", "#6a1530"), ("lie-de-vin", "#7a2e4d"),
    ("prune", "#5e2750"), ("aubergine", "#3b1c3a"), ("rose bonbon", "#f45db0"), ("rose fuchsia", "#ff0090"),
    ("rose framboise", "#e0457b"), ("rose poudré", "#f2c4ce"), ("vieux rose", "#c48a8f"), ("magenta", "#e100c8"),
    ("orchidée", "#c060c0"), ("mauve", "#b48ccf"), ("lavande", "#c6b8f2"), ("lilas", "#dcc6f5"), ("violet", "#7f00ff"),
    ("améthyste", "#9b59d0"), ("pourpre", "#6a2c91"), ("indigo", "#3a0ca3"), ("violet nuit", "#2a1f5c"),
    ("blanc", "#f7f7f7"), ("gris perle", "#dcdde2"), ("gris tourterelle", "#a59f97"), ("gris", "#808080"), ("gris ardoise", "#4a4e57"),
    ("anthracite", "#333333"), ("noir", "#0c0c0c"),
    ("sable", "#d4a574"), ("caramel", "#c2864f"), ("havane", "#a67c52"), ("chocolat", "#5a3420"), ("braise", "#c8431f"),
    ("ambre", "#e0901a"), ("cuivre", "#b86b3a"), ("bronze", "#9a7a3a"), ("céladon", "#9ec9a8"), ("glycine", "#9f8fd8"),
]


# ------------------------------------------------------------------------------------------------ couleurs
def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def hexa(c):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v))) for v in c)


def lin(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def lum(c):
    r, g, b = (lin(x) for x in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def mix(a, b, t):
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def oklab(c):
    r, g, b = (lin(x) for x in c)
    l_ = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m_ = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s_ = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = (x ** (1 / 3) for x in (l_, m_, s_))
    return (0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
            1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
            0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_)


def chroma(c):
    _, a, b = oklab(c)
    return math.hypot(a, b)


def oklch_rgb(L, C, h):
    """OKLCH → sRGB 0–255, chroma réduite jusqu'à entrer dans la gamme."""
    for _ in range(40):
        a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
        l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
        m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
        s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
        rgb = (4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
               -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
               -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_)
        if all(-1e-4 <= v <= 1.0001 for v in rgb):
            return tuple(255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055) for v in (max(0, min(1, x)) for x in rgb))
        C *= 0.9
    return (L * 255,) * 3


def dist(a, b):
    return math.dist(oklab(a), oklab(b))


def hls(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return hx(hexa((r * 255, g * 255, b * 255)))


def vers_hls(c):
    return colorsys.rgb_to_hls(*(x / 255 for x in c))


assert abs(ratio((255, 255, 255), (0, 0, 0)) - 21) < 1e-6 and hexa(hx("#13547a")) == "#13547a"
assert dist(oklch_rgb(0.7, 0.1, 140), oklch_rgb(0.7, 0.1, 140)) == 0 and hexa(oklch_rgb(1, 0, 0)) == "#ffffff"
NC_LAB = [(n, oklab(hx(h))) for n, h in NOMS_COULEURS]


def nom_couleur(c):
    o = oklab(c)
    return min(NC_LAB, key=lambda n: math.dist(o, n[1]))[0]


def de(nom):
    return ("de l’" if nom[0].lower() in "aeiouyéèh" else "du ") + nom


def le(nom):
    return ("l’" if nom[0].lower() in "aeiouyéèh" else "le ") + nom


assert de("or") == "de l’or" and le("ambre") == "l’ambre" and le("bleu ciel") == "le bleu ciel"


def nombre(x, d=1):
    s = f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")
    return s[:-2] if d == 1 and s.endswith(",0") else s


def duree_fr(s):
    if s < 60:
        return f"{nombre(s, 1 if s < 10 else 0)} s"
    if s < 3600:
        return f"{int(s // 60)} min {int(round(s % 60)):02d} s"
    return f"{int(s // 3600)} h {int(s % 3600 // 60):02d} min"


def mmss(s):
    s = int(round(s))
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


assert duree_fr(4.24) == "4,2 s" and duree_fr(131) == "2 min 11 s" and nombre(1771, 0) == "1\u202f771" and mmss(4596) == "1:16:36"


# ------------------------------------------------------------------------------------------------ pièces
def nom_serie(s, bases):
    m = re.match(r"(.+?)([DLA][a-z])$", s)
    base, code = (m.group(1), m.group(2)) if m and m.group(1) in TXT["plaques"] else (s, "")
    return TXT["plaques"][base] + (f" {code}" if code and bases[base] > 1 else "")


def base_serie(s):
    m = re.match(r"(.+?)([DLA][a-z])$", s)
    return m.group(1) if m and m.group(1) in TXT["plaques"] else s


def nom_bd(n):
    return TXT["cloisonnes"].get(n) or re.sub(r"\s+(Kopi|CMYK|Print)\b", "", n.replace("_", " ")).strip()


TXT = json.load(open(os.path.join(SITE, "textes.json"), encoding="utf-8"))
assert base_serie("GhostAlphaDa") == "GhostAlpha" and base_serie("OvalTxt") == "OvalTxt" and nom_bd("Frank_Doom") == "Frank Doom"


def lire_pieces():
    R = medias.lire_json("images.json", [])
    assert R, "mesures absentes : lancer python _site/images.py"
    series = list(dict.fromkeys(r["s"] for r in R if r["f"] == 3))
    bases = {}
    for s in series:
        bases[base_serie(s)] = bases.get(base_serie(s), 0) + 1
    lire_pieces.series = [nom_serie(s, bases) for s in series]
    # température : indice de clarté et de vivacité, étalé de 700 à 1 300 °C entre les centiles 2 et 98
    v = np.array([0.65 * r["L"] + 1.6 * r["ch"] for r in R])
    a, b = np.percentile(v, [2, 98])
    T = np.round(700 + 600 * np.clip((v - a) / (b - a), 0, 1)).astype(int)
    out, rang = [], [0] * 4
    for r in R:
        b, f = os.path.splitext(r["n"])[0], r["f"]
        d = {"k": r["k"], "num": r["k"] + 1, "id": f"i{r['k'] + 1}", "famille": f, "fichier": r["n"], "rel": f"{DOSSIERS[f][1]}/{r['n']}", "w": r["w"], "h": r["h"], "nb": r["nb"], "d": r["d"] / 1000,
             "poids": r["o"], "c": ["#" + c for c in r["c"]], "vif": "#" + r["vif"], "L": r["L"], "ct": r["ct"], "ch": r["ch"], "en": r["en"], "tr": r["tr"], "T": int(T[r["k"]]),
             "serie": series.index(r["s"]) if f == 3 else -1, "raccord": r.get("r"), "aw": r["aw"], "ah": r["ah"]}
        if f == 3:
            d["nom"] = lire_pieces.series[d["serie"]] + " " + re.sub(r"^(OvalTxt|TexDrakkar)(\w+?)0$|^.*?(\d+)$", lambda m: m.group(2) or m.group(3), b)   # les pièces uniques gardent leur code
            d["vig"], d["vw"], d["vh"] = d["rel"], r["w"], r["h"]
        else:
            d["nom"] = nom_bd(b) if f == 1 else TXT[DOSSIERS[f][0]][b]
            d["vig"], d["vw"], d["vh"] = f"_site/miniatures/i{r['k'] + 1}.webp", r["vw"], r["vh"]
        d["autre"] = max(d["c"], key=lambda c: dist(hx(c), hx(d["vif"])))
        d["page"] = f"{FAMILLES[f][0]}-{rang[f] // PAR_PAGE[f] + 1:02d}.html"
        rang[f] += 1
        out.append(d)
    noms = [d["nom"] for d in out]
    assert len(set(noms)) == len(noms), "titres en double : " + str([x for x in noms if noms.count(x) > 1][:6])
    return out


def carte(P):
    """ACP de l'empreinte de chaque image → 2 axes ; 4 cousines = plus proches voisines sur 12 axes, prises hors de la même série de boutons."""
    X = np.array([[p["L"] * 2, p["ct"] * 2, p["ch"] * 4, p["en"] * .3, math.log(p["w"] / p["h"]) * .4, math.log(p["w"] * p["h"]) * .15, p["tr"], .5 if p["nb"] > 1 else 0]
                  + [x * 1.6 for c in (p["c"][0], p["c"][1], p["vif"]) for x in oklab(hx(c))] + [.35 if f == p["famille"] else 0 for f in range(4)] for p in P])
    X -= X.mean(0)
    _, sv, Vt = np.linalg.svd(X, full_matrices=False)
    Q = X @ Vt[:12].T
    xy = Q[:, :2] / np.percentile(np.abs(Q[:, :2]), 99.5, axis=0)
    xy = np.clip(xy, -1, 1)
    var = sv ** 2 / (sv ** 2).sum()
    traits = {("sombre", "clair"): [p["L"] for p in P], ("couleurs éteintes", "couleurs vives"): [p["ch"] for p in P], ("uni", "contrasté"): [p["ct"] for p in P],
              ("petit", "grand"): [math.log(p["w"] * p["h"]) for p in P], ("en hauteur", "en largeur"): [math.log(p["w"] / p["h"]) for p in P]}
    carte.axes = []
    for ax in (0, 1):
        r = {k: float(np.corrcoef(xy[:, ax], v)[0, 1]) for k, v in traits.items() if k not in carte.axes and k[::-1] not in carte.axes}
        k = max(r, key=lambda k: abs(r[k]))
        carte.axes.append(k if r[k] > 0 else k[::-1])
    n2 = (Q ** 2).sum(1)
    D = n2[:, None] + n2[None, :] - 2 * Q @ Q.T
    s = np.array([p["serie"] if p["serie"] >= 0 else -2 - p["k"] for p in P])
    D[s[:, None] == s[None, :]] = np.inf
    for k, p in enumerate(P):
        p["cousins"] = [int(j) for j in np.argsort(D[k])[:4]]
        p["x"], p["y"] = int(round((xy[k, 0] + 1) * 500)), int(round((xy[k, 1] + 1) * 500))
    return float(var[0] + var[1])


# ------------------------------------------------------------------------------------------------ musiques
def nom_musique(rel):
    b = os.path.splitext(os.path.basename(rel))[0]
    return re.sub(r"\s*\(\d+kbit_\w+\)$", "", b).strip()


def lire_sons(P):
    sondes, analyses = medias.lire_json("sondes.json", {}), medias.lire_json("analyses.json", {})
    assert sondes and len(analyses) == len(sondes), "cache incomplet : lancer python _site/medias.py sondes puis analyses"
    sons = []
    for rel in sorted(sondes, key=lambda r: -sondes[r]["duree"]):
        s, a = sondes[rel], analyses[rel]
        e, t = a["empreinte"], s["tags"]
        b = np.array(e["bandes"])
        m = {"id": f"m{len(sons) + 1}", "cache": s["id"], "rel": rel, "nom": nom_musique(rel), "artiste": re.sub(r"\s*-\s*Topic$", "", t.get("artist") or "").strip() or None,
             "duree": e["duree"] or s["duree"], "poids": s["poids"], "bandes": b, "pics": a["pics"]}
        # couleur spectrale : teinte = registre (rose → or → menthe → violet, sans bleu), chroma = tonalité, clarté = intensité
        reg, pic = float((b * np.arange(16)).sum() / (b.sum() or 1)), int(b.argmax())
        L = 0.68 + 0.14 * max(0.0, min(1.0, (e["rms_db"] + 40) / 30))
        teinte = lambda x: (330 + max(0.0, min(1.0, (x - 1) / 9)) * 225) % 360
        m["c1"], m["c2"] = hexa(oklch_rgb(L, 0.17, teinte(reg))), hexa(oklch_rgb(L - 0.06, 0.16, teinte(reg) + (55 if teinte(reg) < 140 else -55) + pic * 3))
        m["flocon"] = [round(float(x), 3) for x in np.sqrt(b / (b.max() + 1e-9))]
        m["demo"] = min((p for p in P if p["famille"] == 1), key=lambda p: dist(hx(p["vif"]), hx(m["c1"])))["k"]   # l'illustration accordée : la couleur la plus proche
        sons.append(m)
    return sons


# ------------------------------------------------------------------------------------------------ ambiances (thèmes)
AURORE = 0.16    # voile du moteur de lumière / de l'aurore au fond de page
VERRE = 0.12     # transparence des panneaux de verre


def lum_np(rgb):
    v = rgb / 255
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    return v @ np.array([0.2126, 0.7152, 0.0722])


def lums(fonds, T=None):
    """Luminances triées (dédoublonnées) des fonds fixes + des voiles de lumière et de verre teintés par chaque couleur de T."""
    L = [lum(f) for f in fonds]
    if T is not None:
        f, c = np.array(fonds[0], float), np.array(fonds[1], float)
        L += lum_np(f * (1 - AURORE) + T * AURORE).tolist() + lum_np(c * (1 - VERRE) + T * VERRE).tolist()
    return sorted(set(round(x, 7) for x in L))


def pire(c, L):
    """Ratio minimal de c contre une liste triée de luminances de fond (le pire fond est celui de luminance la plus proche)."""
    lc = lum(c)
    i = bisect.bisect(L, lc)
    return min((max(lc, l) + 0.05) / (min(lc, l) + 0.05) for l in L[max(0, i - 1):i + 1])


def ajuster(c, L, cible, sens):
    h, l, s = vers_hls(c)
    for _ in range(120):
        col = hls(h, l, s)
        if pire(col, L) >= cible:
            return col
        l = min(1.0, max(0.0, l + 0.01 * sens))
    col = (255, 255, 255) if sens > 0 else (0, 0, 0)
    assert pire(col, L) >= cible, (hexa(c), cible)
    return col


def ambiance(cs, T, fond_nuit=None):
    """Six couleurs par mode. La teinte des fonds vient de la couleur la plus saturée ; les accents sont celles qui le restent après ajustement."""
    h0, _, s0 = vers_hls(max(cs, key=chroma))
    res = {}
    for mode in ("jour", "nuit"):
        if mode == "nuit":   # la nuit (fond imposé par une palette : son « fond nuit »)
            fond, carte_, sens = hls(h0, 0.065, min(s0, 0.55)), hls(h0, 0.12, min(s0, 0.45)), +1
            if fond_nuit:
                fond = hx(fond_nuit)
                carte_ = mix(mix(fond, (255, 255, 255), 0.06), max(cs, key=chroma), 0.08)
            texte0, bord0 = hls(h0, 0.93, 0.35), hls(h0, 0.5, 0.3)
        else:                # le jour
            fond, carte_, sens = hls(h0, 0.95, min(s0, 0.55)), hls(h0, 0.985, 0.5), -1
            texte0, bord0 = hls(h0, 0.13, 0.5), hls(h0, 0.5, 0.3)
        L = lums([fond, carte_], T)
        texte = ajuster(texte0, L, 7.0, sens)
        k = max(range(len(cs)), key=lambda k: chroma(ajuster(cs[k], L, 4.8, sens)))
        a1 = ajuster(cs[k], L, 4.8, sens)
        a2 = max((ajuster(c, L, 3.3, sens) for j, c in enumerate(cs) if j != k), key=chroma)
        Lb = lums([fond, carte_])
        bord = ajuster(bord0, Lb, 3.0, sens)
        res[mode] = [hexa(x) for x in (fond, carte_, texte, a1, a2, bord)]
        res[mode + "_min"] = {"texte": pire(texte, L), "accent1": pire(a1, L), "accent2": pire(a2, L),
                              "bordure": pire(bord, Lb), "fond/accent1": ratio(fond, a1)}
    return res


def graines(P):
    """Graines tirées des couleurs les plus vives des images (point le plus éloigné en OKLab), rangées par teinte."""
    cand = [d for d in P if chroma(hx(d["vif"])) >= 0.06 and 0.35 <= oklab(hx(d["vif"]))[0] <= 0.92]
    if len(cand) < 8:
        return []
    pts = np.array([oklab(hx(d["vif"])) + tuple(0.5 * x for x in oklab(hx(d["autre"]))) for d in cand])
    choix, e = [int(np.argmax([chroma(hx(d["vif"])) for d in cand]))], np.full(len(cand), np.inf)
    while len(choix) < min(NB_GRAINES, len(cand)):
        e = np.minimum(e, np.linalg.norm(pts - pts[choix[-1]], axis=1))
        choix.append(int(e.argmax()))
    return sorted((cand[k] for k in choix), key=lambda d: (vers_hls(hx(d["vif"]))[0] * 360 - 20) % 360)


def nom_graine(d):
    return f"{nom_couleur(hx(d['vif'])).capitalize()} · {d['nom']}"


def graines_familles(P, grs):
    """Caméléon : chaque famille prend la graine la plus proche de sa couleur de repère."""
    return {f[0]: min(grs, key=lambda g: dist(hx(g["vif"]), hx(f[3])))["id"] for f in FAMILLES} if grs else {}


def palettes(T):
    res = {}
    for slug, nom, cs, fn in PALETTES:
        res[slug] = {"n": f"Palette {nom}", "g": cs, "a": ambiance([hx(c) for c in cs], T, fn), "p": 1}
    return res


# ------------------------------------------------------------------------------------------------ spectres (paquets chargés à la demande)
def paquets(pistes):
    """Un paquet par morceau."""
    dossier = os.path.join(SITE, "spectres")
    os.makedirs(dossier, exist_ok=True)
    actuels = set()
    for k, s in enumerate(pistes):
        sp = open(os.path.join(medias.CACHE, "spectres", s["cache"] + ".b64"), encoding="ascii").read()
        pics = base64.b64encode(bytes(min(255, round(v * 255)) for v in s["pics"])).decode("ascii")
        nom = f"p{k:03d}.js"
        ecrire(os.path.join(dossier, nom), "/* Généré par generer.py — spectre (20 trames/s × 16 bandes, base64) et onde. Chargé à la demande par <script>. */\n"
               f'(window.SPECTRES=window.SPECTRES||{{}});window.SPECTRES["{s["id"]}"]={{"i":20,"b":16,"d":"{sp}","p":"{pics}"}};\n')
        s["pack"] = k
        actuels.add(nom)
    for f in os.listdir(dossier):
        if f.endswith(".js") and f not in actuels:
            os.remove(os.path.join(dossier, f))
    return len(actuels), sum(os.path.getsize(os.path.join(dossier, f)) for f in actuels)


# ------------------------------------------------------------------------------------------------ HTML commun
E = html.escape
EXT = """<link rel="canonical" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.png" type="image/png">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.ico" type="image/x-icon">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/style.css">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/basedusite.css">
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/script.js" defer></script>
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/menu.js" defer></script>"""
SOCIAL = """<nav class="social-menu" aria-label="Réseaux sociaux">
  <ul>
    <li><a href="https://fr.pinterest.com/pascal509/mes-tableaux-tous-genre/" target="_blank" rel="noopener">Pinterest</a></li>
    <li><a href="https://www.flickr.com/photos/delfossepascal" target="_blank" rel="noopener">Flickr</a></li>
    <li><a href="https://www.tumblr.com/lestoilesdepascal" target="_blank" rel="noopener">Tumblr</a></li>
    <li><a href="https://x.com/PascalDelfossee" target="_blank" rel="noopener">X</a></li>
    <li><a href="https://www.youtube.com/c/DelfossePascal" target="_blank" rel="noopener">YouTube</a></li>
  </ul>
</nav>"""


def bouton_dock(ident, glyphe, lib, extra=""):
    return (f'<button id="{ident}" class="dock-btn" type="button"{extra}><span class="dock-ico" aria-hidden="true">'
            f'<span class="glyphe">{glyphe}</span></span><span class="dock-lib">{lib}</span></button>')


def dock(R):
    """Barre de commandes fixée en haut ; ordre imposé (prompt §8-D) : Accueil, Police, Thèmes, Musique, puis Console, Hasard, Spectacle."""
    b = [f'<a id="btn-accueil" class="dock-btn" href="{R}index.html" aria-label="Accueil"><span class="dock-ico" aria-hidden="true"><span class="glyphe">⌂</span></span><span class="dock-lib">Accueil</span></a>',
         '<button id="btn-police" class="dock-btn" type="button" aria-label="Changer de police"><span class="dock-ico" aria-hidden="true"><span class="glyphe glyphe-police">Aa</span></span><span class="dock-lib">Calligraphie</span></button>',
         bouton_dock("btn-ambiances", "◐", "Thèmes", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Thèmes : ouvrir la roue des thèmes"'),
         '<button id="btn-musique" class="dock-btn" type="button" aria-label="Musique : ouvrir le lecteur en fenêtre"><span class="dock-ico" aria-hidden="true"><i class="eq"><b></b><b></b><b></b></i><span class="glyphe">♫</span></span><span class="dock-lib">Musique</span></button>',
         bouton_dock("btn-console", "⌘", "Console", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Console de bord (Ctrl+K)" aria-keyshortcuts="Control+K /"'),
         bouton_dock("btn-hasard", "⚄", "Hasard", ' aria-label="Une pièce au hasard"'),
         bouton_dock("btn-spectacle", "✺", "Spectacle", ' aria-haspopup="dialog" aria-label="Spectacle : les images en plein écran"')]
    return '<div class="dock" role="toolbar" aria-label="Outils du site">\n  ' + "\n  ".join(b) + "\n</div>"


def page(titre, desc, R, B, corps, attrs="", lecteur=False, classe="", scripts=""):
    typo = lambda t: t.replace("« ", "«\u00a0").replace(" »", "\u00a0»").replace(" · ", " ·\u00a0")   # jamais de « ou de · orphelin en bout de ligne
    corps = "".join(x if x.startswith("<pre") else typo(x) for x in re.split(r"(<pre.*?</pre>)", corps, flags=re.S))   # le code reste tel quel
    tete = f"""<!DOCTYPE html>
<html lang="fr" data-racine="{R}" data-bureau="{B}"{attrs}{' data-lecteur' if lecteur else ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(titre)}</title>
<meta name="description" content="{E(desc)}">
{EXT}
<!-- Nos fichiers APRÈS les externes : ils ont le dernier mot. capacites.js et ambiances.js sont synchrones (radar, anti-flash) -->
<script src="{R}_site/capacites.js"></script>
<script src="{R}_site/ambiances.js"></script>
<link rel="stylesheet" href="{R}_site/site.css">
<script src="{B}11111111/_Bibliotheque_Sites/sites.js" defer></script>
<script src="{R}_site/donnees.js" defer></script>
<script src="{R}_site/site.js" defer></script>"""
    if lecteur:
        return tete + f'\n</head>\n<body class="{classe}">\n{corps}\n</body>\n</html>\n'
    return tete + f"""
{scripts}<script src="{R}_site/effets.js" defer></script>
<script src="{R}_site/lumiere.js" defer></script>
</head>
<body class="{classe}">
<a class="saut" href="#contenu">Aller au contenu</a>
{dock(R)}
{SOCIAL}
<header class="ancre-menu"></header>
<canvas id="lumiere" aria-hidden="true"></canvas>
<div id="aurore" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div id="barre-lecture" aria-hidden="true"></div>
<svg class="filtres" width="0" height="0" aria-hidden="true" focusable="false"><filter id="verre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .013" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
{corps}
<footer class="ruban" aria-label="Ruban de coulures : toutes les images"></footer>
</body>
</html>
"""


def ecrire(chemin, texte):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="\n") as f:
        f.write(texte)


GLYPHES = "▲△◆◇⬬⬭●○∴"   # montres fusibles, gouttes et braises du décodage des titres


def graphemes(texte):
    out = []
    for ch in texte:
        if out and unicodedata.category(ch).startswith("M"):
            out[-1] += ch
        else:
            out.append(ch)
    return out


def titre_cinetique(texte, balise="h1", ident="titre-site"):
    """Lettres groupées par mot (la ligne ne se coupe qu'entre deux mots) ; data-g = glyphe de feu (calque ::before)."""
    i, mots = 0, []
    for mot in texte.split(" "):
        g = graphemes(mot)
        mots.append('<span class="mot">' + "".join(
            f'<span class="l" style="--i:{i + k}" data-g="{GLYPHES[(i + k) * 7 % len(GLYPHES)]}">{E(ch)}</span>' for k, ch in enumerate(g)) + "</span>")
        i += len(g) + 1
    return f'<{balise} id="{ident}" class="titre-cinetique" aria-label="{E(texte)}"><span aria-hidden="true">{" ".join(mots)}</span></{balise}>'



def fil(R, *etapes):
    t = f'<nav class="fil" aria-label="Fil d’Ariane"><a href="{R}index.html">Accueil</a>'
    for nom, lien in etapes:
        t += '<span aria-hidden="true"> › </span>' + (f'<a href="{lien}">{E(nom)}</a>' if lien else f'<span aria-current="page">{E(nom)}</span>')
    return t + "</nav>"


# ------------------------------------------------------------------------------------------------ pages
def pluriel(n, mot, mots=None):
    return f"{nombre(n, 0)} {(mots or mot + 's') if n > 1 else mot}"


def carte_piece(p, R):
    """Une carte = un seul lien (mêmes balises que carteIcone() dans effets.js). Sans script, l'ancre mène à la carte dans sa galerie."""
    c1, c2, c3 = p["c"]
    return (f'<a class="piece f{p["famille"]}" id="{p["id"]}" data-i="{p["k"]}" data-t="{p["T"]}" href="{R}pages/{p["page"]}#{p["id"]}" style="--c1:{c1};--c2:{c2};--c3:{c3}">'
            f'<span class="piece-fig"><img src="{R}{quote(p["vig"])}" alt="" width="{p["vw"]}" height="{p["vh"]}" loading="lazy" decoding="async"></span>'
            f'<b class="piece-nom">{E(p["nom"])}</b><small class="piece-meta">{nombre(p["T"], 0)} °C · {p["w"]} × {p["h"]}{" · animé" if p["nb"] > 1 else ""}</small></a>')


def page_accueil(P, sons, titre):
    R, B = "", "../"
    n, nbf = len(P), [sum(1 for p in P if p["famille"] == k) for k in range(4)]
    anim = sum(1 for p in P if p["nb"] > 1)
    portes = [(f"{f[0]}-01.html", str(nbf[k]), f[1], f[4], f[3]) for k, f in enumerate(FAMILLES)] + [
        ("poincon.html", "✎", "Le poinçon", "graver un texte sur un bouton, l’exporter en PNG", FEU),
        ("carte.html", "✦", "La carte des ressemblances", f"{nombre(n, 0)} images rangées par parenté", FEU),
        ("ecoute.html", "♫", "La salle d’écoute", f"{len(sons)} morceaux, onde et spectre", FEU)]
    portes_h = "".join(f'<li><a class="porte" href="pages/{f}" style="--fam:{c}"><span class="porte-ico" aria-hidden="true">{g}</span><span class="porte-nom">{E(t)}</span><span class="porte-desc">{E(x)}</span></a></li>' for f, g, t, x, c in portes)
    h = P[nbf[0] + 8]
    corps = f"""<main id="contenu" class="accueil">
<section class="hero" aria-labelledby="titre-site">
  <div class="hero-titre"><p class="sur-titre">An 2076 · manufacture d’émaux solaires</p>
  {titre_cinetique("Grand Feu")}</div>
  <div class="hero-texte">
    <p class="sous-titre"><strong>{nombre(n, 0)} images</strong> passées au four : des carreaux, des plaques, des cloisonnés et des émaux qui coulent encore.</p>
    <div class="actions"><a class="bouton bouton-plein" href="#four">Ouvrir le four</a><a class="bouton" href="pages/poincon.html">✎ Graver un bouton</a></div>
  </div>
  <a class="gueule" id="zone-plaque" href="pages/{h['page']}#{h['id']}" data-i="{h['k']}" data-voir aria-label="Regarder la pièce au four"><img class="gueule-piece" src="{quote(h['vig'])}" alt="" width="{h['vw']}" height="{h['vh']}"><span class="bloc-etiquette"></span></a>
  <ul class="chiffres" aria-label="La collection en chiffres">
    <li><b data-compte="{n}">{nombre(n, 0)}</b><span>pièces</span></li>
    <li><b data-compte="{len(lire_pieces.series)}">{len(lire_pieces.series)}</b><span>séries de boutons</span></li>
    <li><b data-compte="{anim}">{anim}</b><span>images animées</span></li>
    <li><b data-compte="{len(sons)}">{len(sons)}</b><span>morceaux</span></li>
  </ul>
</section>

<section id="four" class="four-section" aria-labelledby="t-four">
  <div class="four-tete"><h2 id="t-four" class="titre-section">Le tourbillon</h2>
  <p class="intro">Toute la collection vole dans le four, d’un seul tenant. Glissez pour tourner, cliquez une pièce pour la regarder.
  Lancez une musique : chaque pièce vibre sur sa bande de fréquence.</p></div>
  <div class="four-scene" id="four-scene"><canvas id="four-toile" aria-hidden="true"></canvas>
    <a class="four-lien" id="four-lien" href="pages/{h['page']}#{h['id']}" data-voir data-i="{h['k']}">Allumer le four…</a></div>
  <div class="four-pied"><div class="segment" role="group" aria-label="Ranger les pièces">
    <button type="button" data-forme="0" aria-pressed="true">Tourbillon</button><button type="button" data-forme="1" aria-pressed="false">Étagères</button>
    <button type="button" data-forme="2" aria-pressed="false">Teintes</button><button type="button" data-forme="3" aria-pressed="false">Températures</button></div>
  <button type="button" class="mini" id="four-pause" aria-pressed="false">❚❚ Arrêter le mouvement</button>
  <p class="four-legende" id="four-legende" aria-live="polite"></p></div>
</section>

<section class="presentation panneau revele" aria-labelledby="t-presentation">
  <h2 id="t-presentation" class="titre-section">Lire une pièce</h2>
  <ol class="lecons">
    <li><h3>Sa température</h3><p>Entre 700 et 1 300 °C. C’est un indice calculé : plus l’image est claire et vive, plus elle chauffe. Aucun vrai four n’a servi.</p></li>
    <li><h3>Son front de cuisson</h3><p>En défilant, chaque carte arrive incandescente puis prend ses vraies couleurs. Les plus chaudes refroidissent en dernier.</p></li>
    <li><h3>Son usage</h3><p>Un carreau se pose et se répète à l’échelle voulue. Une plaque se grave. La barre du haut et <kbd>Ctrl</kbd> <kbd>K</kbd> mènent partout.</p></li>
  </ol>
</section>

<section class="salles revele" aria-labelledby="t-portes">
  <h2 id="t-portes" class="titre-section">Les ateliers</h2>
  <ul class="portes">{portes_h}</ul>
</section>

<section class="du-jour panneau revele" aria-labelledby="t-jour">
  <h2 id="t-jour" class="titre-section">La pièce du jour</h2>
  <div id="icone-du-jour" class="jour-carte"></div>
</section>

<section id="mur" class="mur-section" aria-labelledby="t-mur">
  <h2 id="t-mur" class="titre-section">Le mur des émaux</h2>
  <div class="mur-outils panneau">
    <div class="filtres" role="group" aria-label="Familles de pièces"></div>
    <div class="mur-champs">
      <label class="champ">Rechercher <input id="mur-recherche" type="search" autocomplete="off" placeholder="titre, série, n° ou #couleur"></label>
      <label class="champ">Trier <select id="mur-tri">
        <option value="num">par numéro</option><option value="nom">par titre</option><option value="chaud">de la plus chaude</option><option value="froid">de la plus froide</option>
        <option value="grand">de la plus grande</option><option value="couleur">par couleur proche</option>
      </select></label>
      <label class="champ champ-couleur">Couleur <input id="mur-couleur" type="color" value="#ff7a1a"></label>
      <button type="button" class="mini" id="mur-pipette" hidden>⌖ Prélever à l’écran</button>
    </div>
  </div>
  <p class="mur-compte" aria-live="polite"></p>
  <div class="mur" id="mur-grille"></div>
  <p class="mur-plus"><button type="button" class="bouton" id="mur-plus">Afficher 48 pièces de plus</button></p>
</section>
</main>"""
    ecrire(os.path.join(RACINE, "index.html"),
           page(titre, f"{nombre(n, 0)} motifs, boutons vierges, illustrations et images animées, dans un four solaire de 2076.", R, B, corps, ' data-page="accueil"', classe="page-accueil"))


def raccord_fr(r):
    return "raccord invisible" if r <= 1 else "raccord discret" if r <= 1.6 else "bord marqué"


def pages_galeries(P):
    R, B = "../", "../../"
    par = {}
    for p in P:
        par.setdefault(p["page"], []).append(p)
    for f, l in par.items():
        k = l[0]["famille"]
        F, soeurs = FAMILLES[k], [x for x in par if par[x][0]["famille"] == k]
        i = soeurs.index(f)
        nom = lambda x: f'{par[x][0]["num"]}–{par[x][-1]["num"]}'
        onglets = "".join(f'<li><a class="mini" href="{FAMILLES[j][0]}-01.html"{" aria-current=page" if j == k else ""}>{E(FAMILLES[j][1])}</a></li>' for j in range(4))
        lots = "".join(f'<li><a class="mini" href="{x}"{" aria-current=page" if x == f else ""} aria-label="Lot {j + 1}, pièces {nom(x)}">{j + 1}</a></li>' for j, x in enumerate(soeurs))
        if k == 3:
            blocs = ""
            for s in dict.fromkeys(p["serie"] for p in l):
                ps = [p for p in l if p["serie"] == s]
                blocs += f'<section class="serie" id="s{s}"><h2 class="serie-titre">{E(lire_pieces.series[s])} <small>{pluriel(len(ps), "plaque")} · {ps[0]["w"]} × {ps[0]["h"]} px</small></h2><div class="mur mur-plaques">{"".join(carte_piece(p, R) for p in ps)}</div></section>'
        else:
            blocs = f'<div class="mur">{"".join(carte_piece(p, R) for p in l)}</div>'
        voisins = "".join(f'<a class="bouton" href="{soeurs[j]}">{t}</a>' if 0 <= j < len(soeurs) else "<span></span>" for j, t in ((i - 1, "← Lot précédent"), (i + 1, "Lot suivant →")))
        total = sum(len(par[x]) for x in soeurs)
        plus = {0: "Ouvrez un carreau pour le poser et changer son échelle.", 1: "Les titres viennent des noms de fichiers.", 2: "Passez sur une pièce animée pour la voir couler.", 3: "Ouvrez une plaque pour y graver un texte."}[k]
        corps = f"""<main id="contenu" class="galerie">
{fil(R, (F[1], None))}
<section class="tete panneau" aria-labelledby="titre-galerie">
  {titre_cinetique(F[1], "h1", "titre-galerie")}
  <p class="intro">{pluriel(total, F[2], "émaux liquides" if k == 2 else None)} : {E(F[4])}. Lot {i + 1} sur {len(soeurs)}, pièces {nom(f)}. {plus}</p>
  <nav class="lots" aria-label="Familles et lots"><ul>{onglets}</ul><ul>{lots}</ul></nav>
</section>
{blocs}
<nav class="voisins" aria-label="Lots voisins">{voisins}</nav>
</main>"""
        t = f"{F[1]}, lot {i + 1}"
        ecrire(os.path.join(PAGES, f), page(f"{t} · Grand Feu", f"{F[1]} : {F[4]}. Pièces {nom(f)}.", R, B, corps, f' data-page="galerie" data-famille="{F[0]}"', classe="page-galerie"))
    return list(par)


def page_carte(P, variance):
    R, B = "../", "../../"
    n = nombre(len(P), 0)
    corps = f"""<main id="contenu" class="page-carte-main">
{fil(R, ("La carte des ressemblances", None))}
<section class="carte-tete panneau tete" aria-labelledby="titre-carte">
  {titre_cinetique("La carte des ressemblances", "h1", "titre-carte")}
  <p class="intro">Les {n} images placées selon leur parenté : clarté, contraste, vivacité, couleurs, format et taille. Une analyse en composantes principales
  réduit le tout à deux axes ({nombre(variance * 100, 0)} % de l’information gardée). Molette ou pincement pour zoomer, glisser pour voyager, clic pour regarder.</p>
</section>
<div class="carte-cadre">
  <canvas id="carte" tabindex="0" role="img" aria-label="Constellation des {n} images ; la liste plus bas donne les mêmes images au clavier"></canvas>
  <div class="carte-outils"><button type="button" class="mini" id="carte-zoom-plus" aria-label="Zoomer">+</button><button type="button" class="mini" id="carte-zoom-moins" aria-label="Dézoomer">−</button><button type="button" class="mini" id="carte-recentrer">Recentrer</button></div>
  <p class="carte-info" aria-live="polite"></p>
  <p class="carte-axe y" aria-hidden="true">↑ {carte.axes[1][1]} · ↓ {carte.axes[1][0]}</p><p class="carte-axe x" aria-hidden="true">← {carte.axes[0][0]} · {carte.axes[0][1]} →</p>
</div>
<details class="carte-liste" id="carte-liste-boite">
  <summary>La carte au clavier : les images rangées de gauche à droite, par famille</summary>
  <div id="carte-liste"></div>
</details>
</main>"""
    ecrire(os.path.join(PAGES, "carte.html"), page("La carte des ressemblances · Grand Feu", "Constellation des images rangées par ressemblance.", R, B, corps, ' data-page="carte"', classe="page-carte"))


def page_poincon(P):
    R, B = "../", "../../"
    series = "".join(f'<option value="{k}">{E(s)}</option>' for k, s in enumerate(lire_pieces.series))
    motifs = '<option value="">fond du site</option>' + "".join(f'<option value="{p["k"]}">{E(p["nom"])}</option>' for p in P if p["famille"] == 0)
    polices = "".join(f'<option value="{k}">{E(p[0])}</option>' for k, p in enumerate(POLICES))
    corps = f"""<main id="contenu" class="poincon">
{fil(R, ("Le poinçon", None))}
<section class="panneau tete" aria-labelledby="titre-poincon">
  {titre_cinetique("Le poinçon", "h1", "titre-poincon")}
  <p class="intro">{sum(1 for p in P if p["famille"] == 3)} boutons attendent un mot. Choisissez-en un, écrivez, exportez. Le contraste est mesuré sur les vrais pixels placés sous les lettres.</p>
</section>
<section class="po-atelier" aria-label="Atelier">
  <div class="po-etabli" id="po-etabli"><canvas id="po-toile" width="381" height="81" role="img" aria-label="Aperçu du bouton gravé"></canvas></div>
  <div class="panneau po-reglages">
    <label class="champ po-large">Texte <input id="po-texte" type="text" maxlength="40" value="Accueil" autocomplete="off"></label>
    <label class="champ">Série <select id="po-serie">{series}</select></label>
    <button type="button" class="mini" id="po-hasard">⚄ Autre bouton</button>
    <div class="po-choix" id="po-choix" role="group" aria-label="Boutons de la série"></div>
    <label class="champ">Police <select id="po-police">{polices}</select></label>
    <label class="champ">Relief <select id="po-relief"><option value="grave">gravé</option><option value="email">émaillé</option><option value="plat">à plat</option></select></label>
    <label class="champ">Taille <input id="po-taille" type="range" min="7" max="36" step="0.5" value="13"> <output id="po-taille-val">13 px</output></label>
    <label class="champ">Encre <input id="po-encre" type="color" value="{BLANC}"></label>
    <button type="button" class="interrupteur" role="switch" aria-checked="true" id="po-auto"><i aria-hidden="true"></i>Encre la plus lisible</button>
    <button type="button" class="interrupteur" role="switch" aria-checked="true" id="po-gras"><i aria-hidden="true"></i>Gras</button>
    <label class="champ">Posé sur <select id="po-motif">{motifs}</select></label>
  </div>
  <div class="panneau po-sorties">
    <p class="po-verdict" id="po-verdict" aria-live="polite"></p>
    <label class="champ">Échelle du PNG <select id="po-echelle"><option value="1">× 1</option><option value="2">× 2</option><option value="4">× 4</option></select></label>
    <div class="actions"><button type="button" class="bouton bouton-plein" id="po-png">⇩ Exporter le PNG</button><button type="button" class="bouton" id="po-html">⧉ Copier le HTML</button></div>
    <pre class="po-code"><code id="po-code"></code></pre>
  </div>
</section>
</main>"""
    ecrire(os.path.join(PAGES, "poincon.html"), page("Le poinçon · Grand Feu", "Graver un texte sur un bouton vierge, mesurer son contraste, l’exporter en PNG.", R, B, corps, ' data-page="poincon"', classe="page-poincon"))


def piste(m, R, P, k):
    d = P[m["demo"]]
    pics = "".join("0123456789abcdefghijklmnopqrstuvwxyz"[min(35, round(x * 35))] for x in m["pics"])
    meta = f'<span class="duree">{mmss(m["duree"])}</span> · {nombre(m["poids"] / 1e6)} Mo' + (f" · {E(m['artiste'])}" if m["artiste"] else "")
    return f"""<article class="piste revele" id="{m['id']}" data-son="{m['id']}" style="--i:{k % 10};--c1:{m['c1']};--c2:{m['c2']}">
  <div class="disque" aria-hidden="true"><canvas width="160" height="160"></canvas></div>
  <div class="piste-corps">
    <h2 class="piste-titre">{E(m['nom'])}</h2>
    <p class="piste-meta">{meta}</p>
    <p class="piste-vitre">Image accordée (couleur la plus proche) : <a href="{d['page']}#{d['id']}" data-voir data-i="{d['k']}"><img src="{R}{quote(d['vig'])}" alt="" width="40" height="25" loading="lazy">{E(d['nom'])}</a></p>
    <div class="onde onde-cliquable" data-pics="{pics}" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Position dans « {E(m['nom'])} » : cliquez sur l’onde ou flèches ← →"></div>
    <div class="piste-commandes"><button type="button" class="son-jouer piste-jouer" aria-label="Écouter « {E(m['nom'])} »"><span aria-hidden="true">▶</span></button><span class="piste-temps">0:00 / {mmss(m["duree"])}</span></div>
    <audio preload="none" data-son="{m['id']}" src="{R}{quote(m['rel'])}"></audio>
  </div>
</article>"""


def page_ecoute(sons, P):
    R, B = "../", "../../"
    corps = f"""<main id="contenu" class="ecoute">
{fil(R, ("La salle d’écoute", None))}
<section class="ecoute-tete panneau tete" aria-labelledby="titre-ecoute">
  {titre_cinetique("La salle d’écoute", "h1", "titre-ecoute")}
  <p class="intro">{len(sons)} morceaux ({duree_fr(sum(m["duree"] for m in sons))}), du plus long au plus court. Chaque disque est une <strong>assiette émaillée</strong> : seize coulures partent du centre,
  aussi longues que les seize bandes de fréquence mesurées sur le morceau. L’onde est calculée sur le vrai son ; un clic dessus vous place dans le morceau.</p>
  <p class="actions"><button type="button" class="bouton bouton-plein" id="btn-musique-page">♫ Écouter en naviguant (lecteur en fenêtre)</button></p>
</section>
<section class="pistes" aria-label="Morceaux">{"".join(piste(m, R, P, i) for i, m in enumerate(sons))}</section>
</main>"""
    ecrire(os.path.join(PAGES, "ecoute.html"), page("La salle d’écoute · Grand Feu", f"{len(sons)} morceaux avec onde et spectre réels.", R, B, corps, ' data-page="ecoute"', classe="page-ecoute"))


def lecteur(sons, P):
    R, B = "../", "../../"
    pl = [{"t": m["nom"], "s": "../" + quote(m["rel"]), "o": round(m["duree"], 2), "z": mmss(m["duree"]), "pics": [round(v, 2) for v in m["pics"][::2]],
           "g": [m["c1"], m["c2"]], "f": m["flocon"], "v": P[m["demo"]]["c"], "sp": m["id"], "pk": m["pack"]} for m in sons]
    corps = f"""<main class="lecteur platine" aria-label="Lecteur de musique">
  <h1 class="platine-titre">♫ Platine du Grand Feu</h1>
  <div class="platine-scene" aria-hidden="true">
    <svg class="platine-onde" viewBox="-160 -160 320 320"><g id="onde-anneau"></g><circle class="platine-progres" r="152" pathLength="1000"></circle></svg>
    <div class="platine-disque"><canvas id="platine-figure" width="220" height="220" aria-hidden="true"></canvas></div>
  </div>
  <p id="titre-piste" class="titre-piste" aria-live="polite">—</p>
  <div class="temps"><span id="temps-ecoule">0:00</span><input id="progression" type="range" min="0" max="1000" value="0" aria-label="Position dans le morceau"><span id="temps-total">0:00</span></div>
  <div class="commandes">
    <button type="button" id="btn-alea" aria-pressed="false" aria-label="Aléatoire">⤮</button>
    <button type="button" id="btn-prec" aria-label="Précédent">⏮&#xFE0E;</button>
    <button type="button" id="btn-lecture" class="btn-lecture" aria-label="Lecture">▶</button>
    <button type="button" id="btn-suiv" aria-label="Suivant">⏭&#xFE0E;</button>
    <button type="button" id="btn-repet" aria-pressed="false" aria-label="Répéter la liste">↻</button>
  </div>
  <label class="volume">Volume <input id="volume" type="range" min="0" max="1" step="0.01" value="1"><span id="volume-val">100 %</span></label>
  <p id="vide" class="vide" hidden>Aucune musique dans ce dossier.</p>
  <ol id="liste" class="liste-pistes"></ol>
  <audio id="audio" preload="metadata"></audio>
</main>
<script>window.PLAYLIST = {json.dumps(pl, ensure_ascii=False)};</script>
<script src="lecteur.js" defer></script>
<script src="platine.js" defer></script>"""
    ecrire(os.path.join(SITE, "musique.html"), page("♫ Platine du Grand Feu", "Lecteur de musique en fenêtre.", R, B, corps, lecteur=True, classe="page-lecteur"))


# ------------------------------------------------------------------------------------------------ données JS
POLICES = [["Calligraphie", "'Segoe Script','Brush Script MT',cursive"], ["Segoe UI", "'Segoe UI',system-ui,sans-serif"], ["Georgia", "Georgia,'Times New Roman',serif"],
           ["Palatino", "'Palatino Linotype','Book Antiqua',Palatino,serif"], ["Cambria", "Cambria,Georgia,serif"], ["Trebuchet", "'Trebuchet MS',sans-serif"],
           ["Verdana", "Verdana,Geneva,sans-serif"], ["Garamond", "Garamond,'EB Garamond',Georgia,serif"], ["Consolas", "Consolas,'Courier New',monospace"]]


AMBIANCE_JS = r"""(function () {
  "use strict";
  var H = document.documentElement, A = window.AMBIANCES;
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var NOMS = ["--fond", "--fond-carte", "--texte", "--accent1", "--accent2", "--bordure"];
  var auto = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  /* Applique une ambiance : 6 couleurs de thème + 2 couleurs de la graine (moteur de lumière, titres) sur <html>. */
  window.appliquerAmbiance = function (slug, mode) {
    if (!A.l[slug]) slug = A.defaut;
    var a = A.l[slug], choisi = mode === "jour" || mode === "nuit" || mode === "auto" ? mode : "auto";
    var reel = choisi === "auto" ? (auto && auto.matches ? "nuit" : "jour") : choisi;
    var v = reel === "jour" ? a.j : a.s, g = a.g;
    for (var i = 0; i < 6; i++) H.style.setProperty(NOMS[i], v[i]);
    H.style.setProperty("--g1", g[0]); H.style.setProperty("--g2", g[1]); H.style.setProperty("--g3", v[3]);
    H.style.setProperty("--ambiance", "linear-gradient(135deg," + g[0] + "," + g[1] + ")");
    H.setAttribute("data-ambiance", slug); H.setAttribute("data-mode", reel); H.setAttribute("data-mode-choisi", choisi);
  };
  window.ambianceVoulue = function () {
    var mode = lire("mode");
    if (mode !== "jour" && mode !== "nuit" && mode !== "auto") mode = "auto"; // première visite : le réglage du système
    var slug = lire("ambiance") || A.defaut, fam = H.getAttribute("data-famille");
    if (fam && A.familles[fam] && lire("cameleon") === "1") slug = A.familles[fam];
    return [slug, mode];
  };
  var v = window.ambianceVoulue();
  window.appliquerAmbiance(v[0], v[1]);
  if (auto && auto.addEventListener) auto.addEventListener("change", function () { var w = [H.getAttribute("data-ambiance"), H.getAttribute("data-mode-choisi")]; if (w[1] === "auto") { window.appliquerAmbiance(w[0], w[1]); document.dispatchEvent(new CustomEvent("ambiance")); } });
  var p = lire("police"), P = window.POLICES, k = 0;
  for (var j = 0; j < P.length; j++) if (P[j][0] === p) k = j;
  H.style.setProperty("--police", P[k][1]);
})();
"""


def donnees(P, sons, grs, pals, ambs, titre):
    l = {k: {"n": v["n"], "g": v["g"], "p": 1, "j": v["a"]["jour"], "s": v["a"]["nuit"]} for k, v in pals.items()}
    l.update({g["id"]: {"n": nom_graine(g), "g": [g["vif"], g["autre"]], "i": g["k"], "j": ambs[g["id"]]["jour"], "s": ambs[g["id"]]["nuit"]} for g in grs})
    amb = {"defaut": PALETTE, "ordre": list(pals) + [g["id"] for g in grs], "l": l, "familles": graines_familles(P, grs)}
    gabarit = f"""/* Généré par generer.py — les 10 palettes du prompt (défaut : {PALETTE}) + {len(grs)} graines tirées des couleurs des images, × jour/nuit (contraste vérifié), et polices.
   SYNCHRONE : anti-flash. */
window.AMBIANCES = {json.dumps(amb, ensure_ascii=False, separators=(",", ":"))};
window.POLICES = {json.dumps(POLICES, ensure_ascii=False)};
"""
    ecrire(os.path.join(SITE, "ambiances.js"), gabarit + AMBIANCE_JS)
    pages = list(dict.fromkeys(p["page"] for p in P))
    I = [[p["fichier"], p["nom"], p["famille"], p["serie"], p["c"][0][1:], p["c"][1][1:], p["c"][2][1:], p["vif"][1:], p["x"], p["y"], p["cousins"], p["w"], p["h"], p["nb"], round(p["d"], 1), p["poids"],
          p["T"], round(p["L"] * 100), p["raccord"] or 0, pages.index(p["page"]), p["aw"], p["ah"], p["vw"], p["vh"]] for p in P]
    info = {"id": ID, "titre": titre, "icones": len(P), "musiques": len(sons)}
    musiques = [{"id": m["id"], "nom": m["nom"], "d": round(m["duree"], 2), "g": [m["c1"], m["c2"]], "f": m["flocon"], "v": m["demo"], "pk": m["pack"], "rel": m["rel"]} for m in sons]
    js = f"""/* Généré par generer.py — données du site (aucun fetch : lisible en file://).
   ICONES[k] = [fichier, titre, famille, série (ou -1), c1, c2, c3, couleur la plus vive, x 0–1000, y 0–1000, cousines, largeur, hauteur, images, durée d'un tour s, octets,
                température °C (indice), clarté %, raccord (0 = parfait), page (indice PAGES_IMG), largeur et hauteur dans l'atlas, largeur et hauteur de la vignette] */
window.ICONES = {json.dumps(I, ensure_ascii=False, separators=(",", ":"))};
window.PAGES_IMG = {json.dumps(pages, separators=(",", ":"))};
window.SERIES = {json.dumps(lire_pieces.series, ensure_ascii=False, separators=(",", ":"))};
window.FAMILLES = {json.dumps([list(f[:4]) + [DOSSIERS[k][1]] for k, f in enumerate(FAMILLES)], ensure_ascii=False)};
window.REMARQUABLES = {json.dumps([p["k"] for p in P if p["famille"] in (1, 2) and min(p["w"], p["h"]) >= 200], separators=(",", ":"))};
window.MUSIQUES = {json.dumps(musiques, ensure_ascii=False, separators=(",", ":"))};
window.MODULES = {json.dumps(MODULES)};
window.SITE_INFO = {json.dumps(info, ensure_ascii=False)};
"""
    ecrire(os.path.join(SITE, "donnees.js"), js)
    return len(js.encode("utf-8"))


# ------------------------------------------------------------------------------------------------ contrôle du contraste
def controle(ambs):
    echecs, lignes = [], []
    seuils = {"texte": 7.0, "accent1": 4.5, "accent2": 3.0, "bordure": 3.0, "fond/accent1": 4.5}
    for gid, a in ambs.items():
        for mode in ("jour", "nuit"):
            m = a[mode + "_min"]
            for k, s in seuils.items():
                if m[k] < s:
                    echecs.append(f"{gid}/{mode} {k} {m[k]:.2f} < {s}")
            lignes.append((gid, mode, m))
    voile = lambda t: hexa(mix((255, 255, 255), hx(NUIT), t))   # braise semi-opaque posée sur le blanc le plus fort
    fixes = [("Accueil pastels / encre #1f1020", ["#fbc2eb", "#a6c1ee", "#d4fc79", "#ffecd2", "#89f7fe", "#e0c3fc", "#ffd56b"], "#1f1020", 4.5),
             ("Musique miel / brun #2a1410", ["#f6c3cf", "#f3d9a0", "#e0965a"], "#2a1410", 4.5),
             (f"Toast, allumage, ruban : ivoire {BLANC} sur braise {NUIT}", [NUIT], BLANC, 4.5),
             (f"Curseur : étiquette {NUIT} sur ivoire {BLANC}", [BLANC], NUIT, 4.5),
             (f"Légende du four, de la voûte, du spectacle : {BLANC} sur braise 86 % au-dessus du blanc", [voile(0.86)], BLANC, 4.5),
             (f"Carte : info {BLANC} sur braise 90 % au-dessus du blanc", [voile(0.9)], BLANC, 4.5),
             (f"Code du poinçon : {BLANC} sur #2a0d08", ["#2a0d08"], BLANC, 4.5)]
    fixes += [(f"{f[1]} {f[3]} : encre {NUIT} dessus, et sur braise", [NUIT], f[3], 4.5) for f in FAMILLES]
    for nom, fonds, txt, s in fixes:
        r = min(ratio(hx(txt), hx(f)) for f in fonds)
        lignes.append((nom, "fixe", {"ratio": r}))
        if r < s:
            echecs.append(f"{nom} {r:.2f} < {s}")
    d = ambs[PALETTE]
    for mode in ("jour", "nuit"):   # §6 : jamais bleu par défaut
        for k, i in (("fond", 0), ("accent1", 3)):
            _, a, b = oklab(hx(d[mode][i]))
            h = math.degrees(math.atan2(b, a)) % 360
            if math.hypot(a, b) > 0.02 and 200 <= h <= 265:
                echecs.append(f"palette par défaut {mode} {k} : teinte bleue {h:.0f}°")
    for k in seuils:
        p = min((l for l in lignes if l[1] != "fixe"), key=lambda l: l[2][k])
        print(f"  {k:<13} pire {p[2][k]:5.2f}:1  ({p[0]} / {p[1]})")
    for l in lignes:
        if l[1] == "fixe":
            print(f"  {l[0]:<86} {l[2]['ratio']:5.2f}:1")
    return echecs


# ------------------------------------------------------------------------------------------------ inscription
CURSEUR = {
    "forme": "goutte d'émail en fusion de 26 px suspendue à la pointe, qui s'étire et se balance avec la vitesse",
    "centre": "pointe de pyromètre : disque ivoire de 5 px cerné de braise #1a0604, au point visé exact",
    "couleur": "les trois couleurs réelles de l'image survolée, en couches dans la goutte",
    "trainee": "coulure : des perles tombent sous leur poids et refroidissent du jaune au rouge sombre (canvas, 90 au plus)",
    "survol": "deux filets d'émail partent du haut de la carte et se rejoignent en bas + étiquette « ◉ Regarder · titre · température »",
    "clic": "tressaillage : sept à onze craquelures courent depuis l'impact + onde de chaleur dans le shader",
}


def inscrire(P, sons, titre):
    man = {"id": ID, "titre": titre, "date": AUJOURDHUI, "palette": PALETTE, "medias": len(P) + len(sons),
           "types": ["images", "motifs", "boutons", "bd", "webp animé", "audio", "musique"], "apercu": "_site/apercu.jpg", "curseur": CURSEUR}
    ecrire(os.path.join(SITE, "site.json"), json.dumps(man, ensure_ascii=False, indent=1))
    reg = os.path.join(BIBLIO, "curseurs.json")
    if os.path.isfile(reg):
        r = json.load(open(reg, encoding="utf-8"))
        mini = len(CURSEUR)
        for c in r["curseurs"]:
            if c["site"] != ID:
                diff = [k for k in CURSEUR if c.get(k) != CURSEUR[k]]
                assert len(diff) >= 3, f"curseur trop proche de {c['site']}"
                mini = min(mini, len(diff))
        r["curseurs"] = [c for c in r["curseurs"] if c["site"] != ID] + [dict(site=ID, date=AUJOURDHUI, univers="Grand Feu : manufacture d'émaux solaires (2076), 1 039 images cuites dans un four en voûte", reference="_site/univers.md du site", **CURSEUR)]
        ecrire(reg, json.dumps(r, ensure_ascii=False, indent=2))
        print(f"Curseur inscrit dans curseurs.json ({len(r['curseurs'])} curseurs, au moins {mini} champs sur 6 différents de chaque autre).")


def apercu():
    chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    if not os.path.exists(chrome):
        return print("Chrome introuvable : apercu.jpg non produit")
    png = os.path.join(SITE, "apercu.png")
    url = "file:///" + os.path.join(RACINE, "index.html").replace("\\", "/")
    subprocess.run([chrome, "--headless=new", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--hide-scrollbars", "--window-size=1280,800",
                    "--virtual-time-budget=8000", "--host-resolver-rules=MAP * ~NOTFOUND", "--force-prefers-reduced-motion", f"--screenshot={png}", url],
                   capture_output=True, timeout=120)  # mouvement réduit : état final, sans entrée animée
    if os.path.exists(png):
        from PIL import Image
        im = Image.open(png).convert("RGB")
        im.thumbnail((640, 640))
        im.save(os.path.join(SITE, "apercu.jpg"), quality=86)
        os.remove(png)
        print("Aperçu : _site/apercu.jpg")


# ------------------------------------------------------------------------------------------------ principal
def main():
    P = lire_pieces()
    sons = lire_sons(P)
    n = len(P)
    titre = f"Grand Feu — {nombre(n, 0)} émaux au four"
    variance = carte(P)
    grs = graines(P)
    # toutes les couleurs que la lumière ou le verre peuvent poser derrière un texte
    T = np.unique(np.array([hx(c) for p in P for c in p["c"] + [p["vif"]]] + [hx(m[k]) for m in sons for k in ("c1", "c2")] + [hx(f[3]) for f in FAMILLES], dtype=float), axis=0)
    ambs = {g["id"]: ambiance([hx(g["vif"]), hx(g["autre"])], T) for g in grs}
    pals = palettes(T)
    nb_paquets, poids_sp = paquets(sons)
    print(f"Profil : {n} images, {len(lire_pieces.series)} séries de boutons ; {len(sons)} morceaux ({duree_fr(sum(m['duree'] for m in sons))})")
    print("Familles : " + ", ".join(f"{f[1]} {sum(1 for p in P if p['famille'] == k)}" for k, f in enumerate(FAMILLES)))
    print(f"Carte : {n} points, variance expliquée {variance * 100:.1f} % ; axes {carte.axes}")
    print(f"Spectres : {nb_paquets} paquets, {poids_sp / 1e6:.1f} Mo")
    print(f"donnees.js : {donnees(P, sons, grs, pals, ambs, titre) / 1e3:.0f} ko")
    page_accueil(P, sons, titre)
    galeries = pages_galeries(P)
    page_carte(P, variance)
    page_ecoute(sons, P)
    page_poincon(P)
    lecteur(sons, P)
    attendues = set(galeries) | {"carte.html", "ecoute.html", "poincon.html"}
    for f in os.listdir(PAGES):   # une page d'une génération précédente devenue inutile
        if f.endswith(".html") and f not in attendues:
            os.remove(os.path.join(PAGES, f))
    print(f"Pages : index.html · pages/ ({len(galeries)} galeries + carte + écoute + poinçon) · _site/musique.html")
    print("Modules : " + ", ".join(k for k, v in MODULES.items() if v))
    print("Écartés : " + ", ".join(k for k, v in MODULES.items() if not v))
    print(f"Palette choisie : {PALETTE} ; thèmes : 10 palettes + {len(grs)} graines × jour/nuit")
    for g in grs:
        print(f"  graine {nom_graine(g):<48} {g['vif']} {g['autre']}")
    for v in pals.values():
        print(f"  {v['n']:<26} jour {' '.join(v['a']['jour'])} | nuit {' '.join(v['a']['nuit'])}")
    print(f"Contraste (pire cas lumière {AURORE:.0%} / verre {VERRE:.0%} sur les {len(T)} couleurs distinctes de la collection) :")
    echecs = controle({**ambs, **{k: v["a"] for k, v in pals.items()}})
    if echecs:
        print("ÉCHECS :\n  " + "\n  ".join(echecs))
        sys.exit(1)
    print("Contraste : 0 échec")
    if "--sans-inscription" not in sys.argv:
        inscrire(P, sons, titre)
        apercu()
        a = os.path.join(BIBLIO, "actualiser_sites.py")
        if os.path.isfile(a):
            subprocess.run([sys.executable, a])


if __name__ == "__main__":
    main()
