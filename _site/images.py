# -*- coding: utf-8 -*-
"""Mesure les images en une passe (jamais modifiées) :  python _site\\images.py
Écrit _site/cache/images.json, _site/miniatures/*.webp, _site/four/atlas.js et _site/four/sNN.js (boutons en data-URI :
un canvas nourri d'une image locale est bloqué en file://, un data-URI ne l'est pas)."""
import base64
import io
import json
import math
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

SITE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(SITE)
FAMILLES = [("carreaux", "125_Paternes"), ("cloisonnes", "88_Images_BD"), ("liquides", "64_WEBP_Mouvante"), ("plaques", "Bouton_Vierge")]
COLS, CW, CH = 33, 96, 72   # atlas : 33 colonnes de cases de 96 × 72 px
sys.stdout.reconfigure(encoding="utf-8")


def serie(fichier):
    """Série d'un bouton : son nom sans le chiffre final. Les ovales et les drakkars, tous uniques, forment chacun une série."""
    s = re.sub(r"\d+$", "", os.path.splitext(fichier)[0])
    return re.sub(r"^(OvalTxt|TexDrakkar)D?.*|^(TexDrakkar)L.*", lambda m: m.group(1) or m.group(2), s)


assert serie("TurboDa3.gif") == "TurboDa" and serie("OvalTxtDaa.gif") == "OvalTxt" and serie("TexDrakkarLg.gif") == "TexDrakkar"


def lister():
    out = []
    for f, (_, d) in enumerate(FAMILLES):
        noms = sorted(os.listdir(os.path.join(RACINE, d)), key=str.lower)
        if f == 3:   # les séries de neuf d'abord, les pièces uniques à la fin
            noms.sort(key=lambda n: (serie(n) in ("OvalTxt", "TexDrakkar"), serie(n).lower(), n.lower()))
        out += [(f, d, n) for n in noms if os.path.isfile(os.path.join(RACINE, d, n))]
    return out


def lab(rgb):
    v = np.asarray(rgb, float) / 255
    v = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
    l = np.cbrt(v @ np.array([[.4122214708, .2119034982, .0883024619], [.5363325363, .6806995451, .2817188376], [.0514459929, .1073969566, .6299787005]]))
    return l @ np.array([[.2104542553, 1.9779984951, .0259040371], [.7936177850, -2.4285922050, .7827717662], [-.0040720468, .4505937099, -.8086757660]])


def raccord(a):
    """Couture au bord du motif répété, comparée à l'écart moyen entre deux rangs voisins de l'intérieur."""
    a = a.astype(float)
    pire = 0
    for b in (a, a.transpose(1, 0, 2)):
        dedans = np.abs(np.diff(b, axis=1)).mean()
        pire = max(pire, (np.abs(b[:, 0] - b[:, -1]).mean() - 2) / (dedans + 1.5))
    return round(float(pire), 2)


_x = np.arange(16) / 16 * 2 * math.pi
_t = (127 + 100 * np.sin(_x[:, None, None] + _x[None, :, None])).repeat(3, 2)
assert raccord(_t) < 1.3 and raccord(np.linspace(0, 255, 16)[None, :, None].repeat(16, 0).repeat(3, 2)) > 3


def mesurer(args):
    k, f, d, n = args
    p = os.path.join(RACINE, d, n)
    im = Image.open(p)
    w, h, nb = im.width, im.height, getattr(im, "n_frames", 1)
    dur, choix = 0, None
    if nb > 1:   # image la plus « pleine » parmi douze instants ; durée d'un tour
        best = -1
        for j in range(nb):
            im.seek(j)
            im.load()
            dur += im.info.get("duration", 100) or 100
            if j % max(1, nb // 12) == 0:
                a = np.asarray(im.convert("RGBA").resize((40, 40)))
                s = (a[..., 3] > 128).mean() * (5 + a[..., :3].std())
                if s > best:
                    best, choix = s, im.convert("RGBA").copy()
    rgba = choix or im.convert("RGBA")
    petit = rgba.copy()
    petit.thumbnail((160, 160))
    a = np.asarray(petit).reshape(-1, 4)
    px = a[a[:, 3] > 128][:, :3]
    if len(px) < 8:
        px = a[:, :3]
    q = Image.fromarray(px[None].astype(np.uint8)).quantize(8, Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:24]).reshape(-1, 3)
    cpt = np.bincount(np.asarray(q).ravel(), minlength=8)[:len(pal)]
    L = lab(pal)
    c = np.hypot(L[:, 1], L[:, 2])
    dom = [int(cpt.argmax())]                        # la plus présente, puis les plus éloignées (pondérées par leur surface)
    while len(dom) < 3:
        e = np.min([np.linalg.norm(L - L[j], axis=1) for j in dom], axis=0) * np.sqrt(cpt / cpt.sum()) * (cpt > 0)
        dom.append(int(e.argmax()) if e.max() > 0 else dom[0])
    vif = int((c * (cpt / cpt.sum()) ** .35).argmax())
    toutes = lab(px)
    gris = np.histogram(toutes[:, 0], 32, (0, 1))[0] / len(px)
    hexa = lambda v: "%02x%02x%02x" % tuple(int(x) for x in v)
    r = {"k": k, "f": f, "n": n, "w": w, "h": h, "nb": nb, "d": dur, "o": os.path.getsize(p), "c": [hexa(pal[j]) for j in dom], "vif": hexa(pal[vif]),
         "L": round(float(toutes[:, 0].mean()), 4), "ct": round(float(toutes[:, 0].std()), 4), "ch": round(float(np.hypot(toutes[:, 1], toutes[:, 2]).mean()), 4),
         "en": round(float(-(gris[gris > 0] * np.log2(gris[gris > 0])).sum()), 3), "tr": round(float((a[:, 3] <= 128).mean()), 3)}
    if f == 3:
        r["s"] = serie(n)
    if f == 0:
        r["r"] = raccord(np.asarray(rgba.convert("RGB")))
    # vignette (sauf boutons : l'original est déjà petit) et case d'atlas
    if f == 0:
        def paver(W, H, z=1):
            t = rgba if z == 1 else rgba.resize((max(1, round(w * z)), max(1, round(h * z))), Image.LANCZOS)
            o = Image.new("RGBA", (W, H))
            for y in range(0, H, t.height):
                for x in range(0, W, t.width):
                    o.paste(t, (x, y))
            return o
        vig, case = paver(320, 200), paver(CW, CH, .5 if min(w, h) > 60 else 1)
    else:
        vig = rgba.copy()
        vig.thumbnail((400, 400) if f == 1 else (320, 320), Image.LANCZOS)
        case = rgba.copy()
        z = min(CW / w, CH / h)
        case = rgba.resize((max(1, round(w * z)), max(1, round(h * z))), Image.LANCZOS)
    if f != 3:
        vig.save(os.path.join(SITE, "miniatures", f"i{k + 1}.webp"), quality=80, method=5)
        r["vw"], r["vh"] = vig.size
    b = io.BytesIO()
    case.save(b, "PNG")
    return r, b.getvalue()


def main():
    for d in ("cache", "miniatures", "four"):
        os.makedirs(os.path.join(SITE, d), exist_ok=True)
    liste = lister()
    with ProcessPoolExecutor() as ex:
        res = list(ex.map(mesurer, [(k,) + x for k, x in enumerate(liste)], chunksize=8))
    lignes = math.ceil(len(res) / COLS)
    atlas = Image.new("RGBA", (COLS * CW, lignes * CH))
    for r, png in res:
        c = Image.open(io.BytesIO(png))
        k = r["k"]
        r["aw"], r["ah"] = c.size
        atlas.paste(c, (k % COLS * CW, k // COLS * CH))
    b = io.BytesIO()
    atlas.save(b, "WEBP", quality=74, method=5)
    uri = lambda t, o: f"data:image/{t};base64," + base64.b64encode(o).decode("ascii")
    ecrire = lambda n, t: open(os.path.join(SITE, "four", n), "w", encoding="ascii", newline="\n").write(t)
    ecrire("atlas.js", f'window.FOUR_ATLAS={{"n":{COLS},"w":{CW},"h":{CH},"W":{atlas.width},"H":{atlas.height},"u":"{uri("webp", b.getvalue())}"}};\n')
    R = [r for r, _ in res]
    series = list(dict.fromkeys(r["s"] for r in R if r["f"] == 3))
    for j, s in enumerate(series):
        l = [uri("gif", open(os.path.join(RACINE, FAMILLES[3][1], r["n"]), "rb").read()) for r in R if r.get("s") == s]
        ecrire(f"s{j:02d}.js", f"(window.EMAUX=window.EMAUX||{{}})[{j}]={json.dumps(l, separators=(',', ':'))};\n")
    json.dump(R, open(os.path.join(SITE, "cache", "images.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(R), "images,", sum(r["nb"] > 1 for r in R), "animées,", len(series), "séries de boutons ; atlas", atlas.size, round(len(b.getvalue()) / 1e6, 2), "Mo")
    rr = sorted(r["r"] for r in R if r["f"] == 0)
    print("raccord des motifs : quartiles", rr[31], rr[62], rr[93], "max", rr[-1])


if __name__ == "__main__":
    main()
