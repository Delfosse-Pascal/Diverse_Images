/* Grand Feu — modules ; signatures : tourbillon, front de cuisson, poinçon */
(function () {
"use strict";
var D = document, H = D.documentElement, S = window.SITE;
if (!S || H.hasAttribute("data-lecteur")) return;
var MOD = window.MODULES || {}, CAP = window.CAPACITES || {}, FAM = window.FAMILLES || [], IC = S.icones, REM = window.REMARQUABLES || [], PAGE = H.getAttribute("data-page") || "";
var E = window.EFFETS = window.EFFETS || {}, esc = S.esc, reduit = S.reduit, dist2 = S.dist2, charger = S.script, spectreDe = S.spectre, bandesA = S.bandesA;
function $(id) { return D.getElementById(id); }
function cede() { return window.scheduler && scheduler.yield ? scheduler.yield() : new Promise(function (r) { setTimeout(r, 0); }); }
function mmss(t) { t = Math.max(0, Math.floor(t || 0)); var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = ("0" + t % 60).slice(-2); return h ? h + ":" + ("0" + m).slice(-2) + ":" + s : m + ":" + s; }
function remarquable() { return IC[REM[Math.floor(Math.random() * REM.length)]] || IC[0]; }

/* État partagé avec le moteur de lumière */
var etat = E.etat = { son: null, plaque: null, joue: null, bandes: new Float32Array(16), niveau: 0, veille: 0, clic: null };
etat.courant = function () { return etat.joue || (etat.veille ? etat.plaque : null) || etat.son || etat.plaque; };
etat.couleurs = function () {
  var s = etat.courant(), cs = getComputedStyle(H), g = ["--g1", "--g2", "--g3"].map(function (n) { return cs.getPropertyValue(n).trim() || "#808080"; });
  if (s && (S.lire("cameleon") === "1" || etat.joue)) return [s.c1, s.c2, s.c3 || s.c1];
  return s ? [g[0], g[1], s.c1] : g; // la palette garde la main ; la pièce regardée teinte une couleur sur trois
};
var dernierC = "";
function majCouleurs() { var c = etat.couleurs(), k = c.join(); if (k !== dernierC) { dernierC = k; c.forEach(function (v, j) { H.style.setProperty("--c" + (j + 1), v); }); } }
D.addEventListener("ambiance", majCouleurs);

var spectre = E.spectre = { audio: null, son: null, sp: null, bandes: [], trame: -1, images: 0 }, bouclage = 0;
function suivre(audio, s) {
  spectre.audio = audio; spectre.son = s; spectre.sp = null; etat.joue = s; majCouleurs();
  spectreDe(s, function (sp) { if (spectre.son === s) spectre.sp = sp; });
  if (!bouclage) bouclage = requestAnimationFrame(boucleSpectre);
}
/* Platine dans une autre fenêtre : on recalcule ici ses bandes à partir de {morceau, temps, instant} */
var distant = null;
function lireDistant() {
  var v = null; try { v = JSON.parse(S.lire("piste") || "null"); } catch (e) { v = null; }
  var s = v && S.lire("lecture") === "1" ? S.son(v.sp) : null;
  if (!s || v.n !== s.nom) { distant = null; return; } // le lecteur d'un autre site
  distant = { s: s, t: +v.t || 0, at: +v.at || Date.now(), sp: distant && distant.s === s ? distant.sp : null };
  spectreDe(s, function (sp) { if (distant && distant.s === s) distant.sp = sp; });
  if (!bouclage) bouclage = requestAnimationFrame(boucleSpectre);
}
addEventListener("storage", function (e) { if (e.key === "piste" || e.key === "lecture") lireDistant(); });
E.distant = function () { return distant && { id: distant.s.id, pret: !!distant.sp }; };
function boucleSpectre() {
  bouclage = 0;
  var a = spectre.audio, s = spectre.son, sp = null, t = 0;
  if (a && !a.paused && !a.ended) { sp = spectre.sp; t = a.currentTime; }
  else if (distant) { s = distant.s; sp = distant.sp; t = distant.t + (Date.now() - distant.at) / 1000; }
  else {
    etat.niveau = 0; etat.bandes.fill(0); H.style.setProperty("--niveau", 0);
    if (etat.joue) { etat.joue = null; majCouleurs(); }
    return;
  }
  if (etat.joue !== s) { etat.joue = s; majCouleurs(); }
  if (sp) {
    spectre.trame = bandesA(sp, t, etat.bandes);
    var niv = 0, g = 0, ai = 0; for (var j = 0; j < 16; j++) { niv += etat.bandes[j]; if (j < 5) g += etat.bandes[j]; if (j > 10) ai += etat.bandes[j]; }
    etat.niveau = niv / 16; spectre.bandes = Array.prototype.slice.call(etat.bandes);
    H.style.setProperty("--niveau", etat.niveau.toFixed(3)); H.style.setProperty("--grave", (g / 5).toFixed(3)); H.style.setProperty("--aigu", (ai / 5).toFixed(3));
    var dq = D.querySelector(".piste.joue .disque canvas"); if (dq && spectre.images % 3 === 0) S.rosaceSon(dq, s, etat.bandes);
    spectre.images++;
  }
  bouclage = requestAnimationFrame(boucleSpectre);
}
function arreterTout(sauf) { D.querySelectorAll("audio, video").forEach(function (a) { if (a !== sauf && !a.paused) a.pause(); }); }

/* Ondes réelles (SVG, partie jouée découpée par --prog) */
function onde(el) {
  if (el._ok) return; el._ok = 1;
  var p = el.getAttribute("data-pics") || "", v = [];
  for (var i = 0; i < p.length; i++) v.push(parseInt(p.charAt(i), 36) / 35);
  var n = v.length || 1, d = "";
  v.forEach(function (x, k) { var h = Math.max(5, x * 94); d += "M" + (k + 0.2).toFixed(1) + " " + (50 - h / 2).toFixed(1) + "h.6v" + h.toFixed(1) + "h-.6z"; });
  el.innerHTML = "<svg viewBox=\"0 0 " + n + " 100\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"" + d + "\"/>" +
    "<path class=\"joue-part\" fill=\"currentColor\" d=\"" + d + "\" style=\"clip-path:inset(0 calc(100% - var(--prog, 0) * 100%) 0 0)\"/></svg>";
}

/* Carte d'une pièce (mêmes balises que carte_piece() dans generer.py) */
function mini(a, t, c) { return "<button type=\"button\" class=\"" + (c || "mini") + "\" " + a + ">" + t + "</button>"; }
function carteIcone(i, sansId) {
  return "<a class=\"piece f" + i.fam + "\"" + (sansId ? "" : " id=\"" + i.id + "\"") + " data-i=\"" + i.k + "\" data-t=\"" + i.T + "\" href=\"" + esc(S.lien(i)) + "\" style=\"--c1:" + i.c1 + ";--c2:" + i.c2 + ";--c3:" + i.c3 + "\">" +
    "<span class=\"piece-fig\"><img src=\"" + esc(S.src(i)) + "\" alt=\"\" width=\"" + i.vw + "\" height=\"" + i.vh + "\" loading=\"lazy\" decoding=\"async\"></span>" +
    "<b class=\"piece-nom\">" + esc(i.nom) + "</b><small class=\"piece-meta\">" + S.degres(i) + " ·\xa0" + i.w + " × " + i.h + (i.nb > 1 ? " ·\xa0animé" : "") + "</small></a>";
}
E.carteIcone = carteIcone;

/* Module signature « Front de cuisson » : l'image entre incandescente et refroidit en montant (animation-timeline: view(), CSS) ; ici, le repli et les émaux qui coulent au survol */
var front = E.front = { mode: "aucun", cuites: 0, coulees: 0 };
function construireFront() {
  if (!MOD.front || reduit()) return;
  if (H.classList.contains("cap-defilement") && !H.classList.contains("effets-reduits")) front.mode = "view()";
  else if ("IntersectionObserver" in window) {
    front.mode = "observateur"; H.classList.add("front-js");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("cuite"); front.cuites++; } }); }, { threshold: 0.35 });
    front.observer = function (z) { z.querySelectorAll(".piece:not(.cuite)").forEach(function (c) { io.observe(c); }); }; front.observer(D);
  }
  function couler(e, oui) { // un WebP animé coule tant qu'on le regarde
    var c = e.target.closest && e.target.closest(".piece[data-i]"), i = c && IC[+c.getAttribute("data-i")]; if (!i || i.nb < 2 || (!oui && c.contains(e.relatedTarget))) return;
    var m = c.querySelector("img"), u = oui ? S.chemin(i.rel) : S.src(i); if (m.getAttribute("src") !== u) { m.src = u; if (oui) front.coulees++; }
  }
  [["mouseover", true], ["focusin", true], ["mouseout", false], ["focusout", false]].forEach(function (x) { D.addEventListener(x[0], function (e) { couler(e, x[1]); }); });
}

/* Mur des émaux (accueil) */
var mur = E.mur = { resultats: 0, affiches: 0, etat: { fam: -1, q: "", tri: "num", couleur: "#ff7a1a" } };
function construireMur() {
  var g = $("mur-grille"); if (!g || !MOD.mur) return;
  var filtres = D.querySelector(".mur-outils .filtres"), noeuds = {}, liste = [], LOT = 48, vue = LOT;
  var voulu = new URLSearchParams(location.search).get("famille");
  FAM.forEach(function (f, k) { if (f[0] === voulu) mur.etat.fam = k; });
  filtres.innerHTML = [[-1, "Toutes", IC.length.toLocaleString("fr-FR")]].concat(FAM.map(function (f, k) { return [k, esc(f[1]), IC.filter(function (i) { return i.fam === k; }).length]; }))
    .map(function (f) { return mini("data-fam=\"" + f[0] + "\" aria-pressed=\"" + (mur.etat.fam === f[0]) + "\"", f[1] + " <small>" + f[2] + "</small>", "filtre"); }).join("");
  var pip = $("mur-pipette"); if (pip && window.EyeDropper) pip.hidden = false;
  function noeud(i) { if (!noeuds[i.k]) { var t = D.createElement("template"); t.innerHTML = carteIcone(i); noeuds[i.k] = t.content.firstChild; } return noeuds[i.k]; }
  function calculer() {
    var e = mur.etat, q = S.sansAccent(e.q.trim()), hex = /^#[0-9a-f]{6}$/i.test(q) ? q : null, num = /^(n°\s*)?\d+$/.test(q) ? q.replace(/\D/g, "") : null;
    liste = IC.filter(function (i) {
      if (e.fam >= 0 && i.fam !== e.fam) return false;
      if (num) return String(i.num).indexOf(num) === 0;
      if (q && !hex) return (i._n = i._n || S.sansAccent(i.nom + " " + i.fichier + " " + S.famille(i) + (i.nb > 1 ? " animé" : ""))).indexOf(q) >= 0;
      return true;
    });
    var tri = hex ? "couleur" : e.tri, ref = hex || e.couleur;
    if (tri === "couleur") liste.forEach(function (i) { i._d = Math.min(dist2(i.vif, ref), dist2(i.c1, ref) * 1.2, dist2(i.c2, ref) * 1.4); });
    liste.sort({
      num: function (a, b) { return a.k - b.k; }, nom: function (a, b) { return a.nom.localeCompare(b.nom, "fr"); }, chaud: function (a, b) { return b.T - a.T; },
      froid: function (a, b) { return a.T - b.T; }, grand: function (a, b) { return b.w * b.h - a.w * a.h; }, couleur: function (a, b) { return a._d - b._d; }
    }[tri]);
    mur.resultats = liste.length;
  }
  function rendre(flip) {
    var avant = {};
    if (flip && !reduit()) [].forEach.call(g.children, function (c) { avant[c.getAttribute("data-i")] = c.getBoundingClientRect(); });
    var frag = D.createDocumentFragment(), aff = liste.slice(0, vue);
    aff.forEach(function (i) { frag.appendChild(noeud(i)); });
    g.textContent = ""; g.appendChild(frag);
    if (!aff.length) g.innerHTML = "<p class=\"mur-vide\">Aucune pièce ne répond. Essayez une autre famille, un autre mot ou une couleur.</p>";
    mur.affiches = aff.length;
    if (E.front.observer) E.front.observer(g);
    $("mur-plus").parentNode.hidden = aff.length >= liste.length;
    D.querySelector(".mur-compte").textContent = liste.length.toLocaleString("fr-FR") + " pièce" + (liste.length > 1 ? "s" : "") + " sur " + IC.length.toLocaleString("fr-FR") + (aff.length < liste.length ? ", " + aff.length + " affichées" : "");
    if (flip && !reduit()) [].forEach.call(g.children, function (c, n) { // FLIP (seulement les 60 premières : au-delà, hors écran)
      if (n > 60) return;
      var a = avant[c.getAttribute("data-i")], b = c.getBoundingClientRect();
      if (a) c.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
      else c.animate([{ transform: "scale(.86)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    });
  }
  function maj(flip) { vue = LOT; calculer(); rendre(flip); }
  mur.maj = maj;
  D.querySelector(".mur-outils").addEventListener("click", function (e) {
    var b = e.target.closest("[data-fam]"); if (!b) return;
    mur.etat.fam = +b.getAttribute("data-fam");
    b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    maj(true);
  });
  var tempo = 0;
  $("mur-recherche").addEventListener("input", function () { mur.etat.q = this.value; clearTimeout(tempo); tempo = setTimeout(function () { maj(true); }, 140); });
  $("mur-plus").addEventListener("click", function () { vue += LOT; rendre(false); var c = g.children[vue - LOT]; if (c) c.focus(); });
  $("mur-tri").addEventListener("change", function () { mur.etat.tri = this.value; maj(true); });
  function teinte(c) { mur.etat.couleur = $("mur-couleur").value = c; mur.etat.tri = $("mur-tri").value = "couleur"; maj(true); }
  $("mur-couleur").addEventListener("input", function () { teinte(this.value); });
  if (pip) pip.addEventListener("click", function () {
    new window.EyeDropper().open().then(function (r) { teinte(r.sRGBHex); }, function () { /* annulé */ });
  });
  maj(false);
  if (voulu && mur.etat.fam >= 0) setTimeout(function () { $("mur").scrollIntoView({ behavior: "instant" }); }, 50);
}

/* Carte des ressemblances (ACP) */
var carte = E.carte = { etoiles: 0, vue: null, icones: 0 };
function construireCarte() {
  var cv = $("carte"); if (!cv || !MOD.carte) return;
  var ctx = cv.getContext("2d"), info = D.querySelector(".carte-info"), W = 0, Hh = 0, vue = { s: 1, x: 0, y: 0 }, survol = null, glisse = null, pointeurs = {}, raf = 0, imgs = {};
  carte.etoiles = IC.length; carte.vue = vue;
  var X = IC.map(function (i) { return (i.x - 500) / 500; }), Y = IC.map(function (i) { return (i.y - 500) / 500; });
  function cadrer() { // boîte des points, marge 8 %
    var a = Math.min.apply(0, X), b = Math.max.apply(0, X), c = Math.min.apply(0, Y), d = Math.max.apply(0, Y);
    vue.x = -(a + b) / 2; vue.y = -(c + d) / 2; carte.base = vue.s = Math.min(W / (b - a), Hh / (d - c)) * 0.84 / Math.min(W, Hh) / 0.46 || 0.95;
  }
  function disque(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  function k0() { return Math.min(W, Hh) * 0.46 * vue.s; }
  function px(n) { return W / 2 + (X[n] + vue.x) * k0(); }
  function py(n) { return Hh / 2 - (Y[n] + vue.y) * k0(); }
  function taille() { var r = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = W * r; cv.height = Hh * r; ctx.setTransform(r, 0, 0, r, 0, 0); demander(); }
  function demander() { if (!raf) raf = requestAnimationFrame(peindre); }
  function image(i) { var m = imgs[i.k]; if (!m) { m = imgs[i.k] = new Image(); m.onload = demander; m.src = S.src(i); } return m.complete && m.naturalWidth ? m : null; }
  function peindre() {
    raf = 0; ctx.fillStyle = "#1a0604"; ctx.fillRect(0, 0, W, Hh);
    var taille_ = Math.min(170, k0() * 0.17), visibles = [], n, x, y;
    for (n = 0; n < IC.length; n++) { x = px(n); y = py(n); if (x > -30 && y > -30 && x < W + 30 && y < Hh + 30) visibles.push(n); }
    var icones = taille_ >= 14 && visibles.length <= 900; carte.icones = 0;
    visibles.forEach(function (n) {
      var i = IC[n], x = px(n), y = py(n);
      if (icones) { var m = image(i); if (m) { var t = taille_, h = Math.min(t, t * m.naturalHeight / m.naturalWidth); if (h === t) t = h * m.naturalWidth / m.naturalHeight; ctx.drawImage(m, x - t / 2, y - h / 2, t, h); ctx.strokeStyle = i.gaz; ctx.lineWidth = 2; ctx.strokeRect(x - t / 2, y - h / 2, t, h); carte.icones++; return; } }
      disque(x, y, 7, i.gaz + "40"); disque(x, y, 4, i.gaz); // vue de loin : la couleur de repère de sa famille
    });
    var hl = survol;
    if (hl) { var p = [px(hl.k), py(hl.k)]; ctx.strokeStyle = "#fff8ec"; ctx.lineWidth = 3; var hw = Math.max(9, icones ? taille_ / 2 + 4 : 9), hh = icones ? hw * 0.66 : hw; ctx.strokeRect(p[0] - hw, p[1] - hh, hw * 2, hh * 2); ctx.lineWidth = 2;
      ctx.globalAlpha = 0.7; hl.cousins.forEach(function (j) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(px(j), py(j)); ctx.stroke(); }); ctx.globalAlpha = 1; }
  }
  function proche(e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = Math.max(12, Math.min(170, k0() * 0.17) * 0.45);
    for (var n = 0; n < IC.length; n++) { var d = Math.hypot(px(n) - x, py(n) - y); if (d < bd) { bd = d; best = IC[n]; } }
    return best;
  }
  cv.addEventListener("pointerdown", function (e) { pointeurs[e.pointerId] = [e.clientX, e.clientY]; glisse = { x: e.clientX, y: e.clientY, bouge: 0 }; cv.setPointerCapture(e.pointerId); cv.classList.add("glisse"); });
  cv.addEventListener("pointermove", function (e) {
    var ids = Object.keys(pointeurs);
    if (ids.length === 2 && pointeurs[e.pointerId]) { // pincement
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); pointeurs[e.pointerId] = [e.clientX, e.clientY];
      var d1 = Math.hypot(pointeurs[ids[0]][0] - pointeurs[ids[1]][0], pointeurs[ids[0]][1] - pointeurs[ids[1]][1]); if (d0) zoomer(d1 / d0); return;
    }
    if (glisse && pointeurs[e.pointerId]) {
      var k = k0(); vue.x += (e.clientX - glisse.x) / k; vue.y -= (e.clientY - glisse.y) / k;
      glisse.bouge += Math.abs(e.clientX - glisse.x) + Math.abs(e.clientY - glisse.y); glisse.x = e.clientX; glisse.y = e.clientY; pointeurs[e.pointerId] = [e.clientX, e.clientY]; demander(); return;
    }
    var s = proche(e); if (s !== survol) { survol = s; cv.setAttribute("data-i", s ? s.k : ""); info.textContent = s ? s.nom + " ·\xa0n° " + s.num + " ·\xa0" + S.famille(s) + " ·\xa0" + S.degres(s) : ""; if (s) { etat.son = s; majCouleurs(); } demander(); }
  });
  var tape = false;
  function fin(e) { delete pointeurs[e.pointerId]; cv.classList.remove("glisse"); tape = !!(glisse && glisse.bouge < 6 && e.type === "pointerup"); glisse = null; }
  cv.addEventListener("pointerup", fin); cv.addEventListener("pointercancel", fin);
  cv.addEventListener("click", function (e) { if (!tape) return; tape = false; var s = proche(e); if (s) S.voir(s, cv); });
  cv.addEventListener("keydown", function (e) { if (e.key === "Enter" && survol) S.voir(survol, cv); });
  function zoomer(f) { vue.s = Math.max(carte.base * 0.6, Math.min(carte.base * 120, vue.s * f)); demander(); }
  cv.addEventListener("wheel", function (e) { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
  cv.addEventListener("keydown", function (e) {
    var pas = 0.1 / vue.s;
    if (e.key === "+" || e.key === "=") zoomer(1.25); else if (e.key === "-") zoomer(1 / 1.25);
    else if (/^Arrow/.test(e.key)) { e.preventDefault(); vue.x += e.key === "ArrowLeft" ? pas : e.key === "ArrowRight" ? -pas : 0; vue.y += e.key === "ArrowDown" ? pas : e.key === "ArrowUp" ? -pas : 0; demander(); }
  });
  $("carte-zoom-plus").addEventListener("click", function () { zoomer(1.5); });
  $("carte-zoom-moins").addEventListener("click", function () { zoomer(1 / 1.5); });
  $("carte-recentrer").addEventListener("click", function () { cadrer(); demander(); });
  addEventListener("resize", taille); taille(); cadrer(); demander();
  carte.ouvrir = function (k) { S.voir(IC[k], cv); }; carte.peindre = peindre;
  carte.zoomer = function (f, x, y) { if (x != null) { vue.x = -x; vue.y = -y; } vue.s = carte.base * f; peindre(); };
  var boite = $("carte-liste-boite"), l = $("carte-liste");
  if (boite) boite.addEventListener("toggle", function () { // la même carte au clavier, construite à la demande par tranches
    if (!boite.open || l.childElementCount) return;
    (async function () {
      for (var f = 0; f < FAM.length; f++) {
        var ss = IC.filter(function (i) { return i.fam === f; }).sort(function (a, b) { return a.x - b.x; });
        var d = D.createElement("details");
        d.innerHTML = "<summary>" + esc(FAM[f][1]) + " (" + ss.length + ")</summary><ol>" + ss.map(function (i) { return "<li><a data-voir data-i=\"" + i.k + "\" href=\"" + esc(S.lien(i)) + "\">n° " + i.num + " ·\xa0" + esc(i.nom) + "</a></li>"; }).join("") + "</ol>";
        l.appendChild(d); await cede();
      }
      carte.liste = true;
    })();
  });
}

/* Module signature « Le tourbillon » (accueil, veille) : les 1 039 pièces en une passe WebGL2 instanciée. Tout le calcul est ici, en pixels :
   la même table sert au dessin, au repli canvas 2D et à la visée. Quatre rangements ; la musique fait vibrer chaque pièce sur sa bande. */
var four = E.four = { pieces: 0, images: 0, forme: 0, marche: false, visible: false, rendu: "", vise: -1, pret: false, plein: function () {}, ranger: function () {} };
var FOUR_DIRE = ["Chaque pièce tourne à son rythme : plus elle est près du cœur, plus elle va vite.", "De gauche à droite : carreaux, cloisonnés, émaux liquides, plaques.", "Autour : les couleurs, rangées par teinte. Au centre : les gris.", "De 700 °C à gauche à 1 300 °C à droite. C’est un indice calculé, pas une mesure de four."];
function construireFour() {
  var sc = $("four-scene"), cv = $("four-toile"), lk = $("four-lien"), btn = $("four-pause"); if (!sc || !MOD.four) return;
  var N = IC.length, D0 = 3.4, F = [], P = new Float32Array(N * 6), POS = new Float32Array(N * 4), DE = new Float32Array(N * 4), W = 0, Hh = 0, r = 1, horloge = 0, t0 = 0, chg = -99, raf = 0, pause = false, img = null, gl = null, c2 = null, u = {}, tampon = null;
  var cam = [0, 0.42], but = [0, 0.42], sel = -1, prise = null, souris = null, glisse = 0, hote = null, charge = 0, RET = IC.map(function (i) { return (i.T - 700) / 600 * 0.7; });
  function alea(k, s) { var x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }
  function ranger() { // x, y, z, taille, vitesse ; demi-hauteur de la scène = 1
    var asp = W / Hh, L = Math.max(4, Math.ceil(Math.sqrt(N * 1.12 / (asp * 0.75)))), R0 = Math.min(asp * 0.82, 1.65), n;
    F = [0, 1, 2, 3].map(function () { return new Float32Array(N * 5); });
    function poser(f, k, x, y, z, s, v) { F[f].set([x, y, z, s, v || 0], k * 5); }
    IC.forEach(function (i, k) { var a = alea(k, 1), b = alea(k, 2) * 6.2832, d = 0.16 + Math.pow(a, 0.62) * 0.98; poser(0, k, Math.cos(b) * d * R0, (d - 0.62) * 0.5 + (alea(k, 3) - 0.5) * 0.3, Math.sin(b) * d * R0, 0.15 * Math.min(1, R0 / 1.1), 0.16 / (0.18 + d)); });
    var cols = -0.9, blocs = FAM.map(function (f, j) { var l = IC.filter(function (i) { return i.fam === j; }), x0 = cols + 0.9; cols = x0 + Math.ceil(l.length / L); return [l, x0]; }), cw = Math.min(asp * 1.9 / cols, 1.8 / (L * 0.75));
    blocs.forEach(function (b) { b[0].forEach(function (i, n) { poser(1, i.k, (b[1] + Math.floor(n / L) + 0.5 - cols / 2) * cw, (L / 2 - n % L - 0.5) * cw * 0.75, 0, cw * 0.93); }); });
    var gris = [], vives = [], RX = Math.min(asp * 0.93, 1.7), RY = 0.92;
    IC.forEach(function (i) { var c = S.hexRgb(i.vif), M = Math.max.apply(0, c), m = Math.min.apply(0, c), d = M - m, h = !d ? 0 : M === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : M === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; (d < 40 ? gris : vives).push([i.k, d < 40 ? M : h]); });
    [gris, vives].forEach(function (l) { l.sort(function (a, b) { return a[1] - b[1]; }); });
    var s = Math.sqrt(1.4 * RY * (RX + RY) / vives.length), nr = Math.max(1, Math.round(0.46 * RY / (0.75 * s))), sg = 0.92 * Math.sqrt(0.62 * RX * RY / Math.max(1, gris.length));
    vives.forEach(function (x, n) { var a = Math.floor(n / nr) / Math.ceil(vives.length / nr) * 6.2832, q = 0.53 + (n % nr + 0.5) / nr * 0.46; poser(2, x[0], Math.sin(a) * q * RX, Math.cos(a) * q * RY, 0, s * 0.95); });
    gris.forEach(function (x, n) { var q = Math.sqrt((n + 0.5) / gris.length) * 0.44, a = n * 2.39996; poser(2, x[0], Math.cos(a) * q * RX, Math.sin(a) * q * RY, 0, sg); });
    var nb = Math.max(6, Math.round(9 * asp)), piles = [], max = 0, lb = asp * 1.9 / nb, col = 1; IC.slice().sort(function (a, b) { return a.L - b.L; }).forEach(function (i) { var b = Math.min(nb - 1, Math.floor((i.T - 700) / 600 * nb)); (piles[b] = piles[b] || []).push(i.k); max = Math.max(max, piles[b].length); });
    while (Math.ceil(max / col) * lb * 0.92 / col * 0.75 > 1.8) col++; // plusieurs pièces de front, jusqu'à tenir en hauteur
    cw = lb * 0.92 / col; piles.forEach(function (l, b) { l.forEach(function (k, n) { poser(3, k, b * lb - asp * 0.95 + (n % col + 0.5) * cw, -0.9 + (Math.floor(n / col) + 0.5) * cw * 0.75, 0, cw * 0.94); }); });
  }
  function calculer() {
    var f = F[four.forme], age = horloge - chg, cl = Math.cos(cam[0]), sl = Math.sin(cam[0]), ct = Math.cos(cam[1]), st = Math.sin(cam[1]), ech = Hh / 2, niv = etat.niveau, fini = true;
    for (var k = 0; k < N; k++) {
      var j = k * 5, d = k * 4, q = k * 6, i = IC[k], a = f[j + 4] * horloge, ca = Math.cos(a), sa = Math.sin(a), x = f[j] * ca - f[j + 2] * sa, z = f[j] * sa + f[j + 2] * ca, y = f[j + 1], s = f[j + 3], m = Math.max(0, Math.min(1, (age - RET[k]) / 1.1)), feu = 0;
      if (m < 1) { fini = false; var e = m * m * (3 - 2 * m); x = DE[d] + (x - DE[d]) * e; y = DE[d + 1] + (y - DE[d + 1]) * e; z = DE[d + 2] + (z - DE[d + 2]) * e; s = DE[d + 3] + (s - DE[d + 3]) * e; feu = Math.min(1, Math.sin(Math.PI * Math.max(0.12, m)) * 1.25); } // en vol, une pièce redevient incandescente
      POS[d] = x; POS[d + 1] = y; POS[d + 2] = z; POS[d + 3] = s;
      if (niv) { var b = etat.bandes[k % 16]; y += b * 0.1; s *= 1 + b * 0.6; feu = Math.max(feu, b * 0.3); }
      var x1 = x * cl + z * sl, z1 = z * cl - x * sl, y1 = y * ct - z1 * st, z2 = y * st + z1 * ct, p = D0 / (D0 - z2), l = s * p * ech / 96, pr = (D0 - z2) / (2 * D0);
      if (k === sel) { l = Math.max(l * 1.5, 74 / Math.max(i.aw, i.ah * 1.2)); pr *= 0.2; feu = 0; }
      P[q] = W / 2 + x1 * p * ech; P[q + 1] = Hh / 2 - y1 * p * ech; P[q + 2] = l * i.aw; P[q + 3] = l * i.ah; P[q + 4] = pr; P[q + 5] = feu;
    }
    four.pose = fini;
  }
  function peindre() {
    if (!four.pret) return; calculer();
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(u.res, W, Hh); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
    else if (c2) { c2.setTransform(r, 0, 0, r, 0, 0); c2.clearRect(0, 0, W, Hh); var A = window.FOUR_ATLAS; IC.map(function (i) { return i.k; }).sort(function (a, b) { return P[b * 6 + 4] - P[a * 6 + 4]; }).forEach(function (k) { var q = k * 6, i = IC[k]; c2.drawImage(img, k % A.n * A.w, Math.floor(k / A.n) * A.h, i.aw, i.ah, P[q] - P[q + 2] / 2, P[q + 1] - P[q + 3] / 2, P[q + 2], P[q + 3]); }); }
    four.images++;
  }
  function ouvrirGL() {
    try { gl = CAP.webgl2 === false ? null : cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); } catch (e) { gl = null; }
    if (!gl) return false;
    var A = window.FOUR_ATLAS, pg = gl.createProgram(), src = [gl.VERTEX_SHADER, "#version 300 es\nin vec2 q;in vec4 r;in vec2 e;in vec4 a;uniform vec2 res;out vec2 uv;out vec2 v;void main(){vec2 p=r.xy+q*r.zw;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,e.x*2.-1.,1.);uv=a.xy+(q+.5)*a.zw;v=vec2(smoothstep(.86,.46,e.x)*.62+.38,e.y);}",
      gl.FRAGMENT_SHADER, "#version 300 es\nprecision mediump float;in vec2 uv;in vec2 v;uniform sampler2D atlas;out vec4 o;void main(){vec4 c=texture(atlas,uv);if(c.a<.45)discard;float l=dot(c.rgb,vec3(.3,.59,.11));vec3 f=mix(vec3(.62,.07,.02),vec3(1.,.9,.55),l*.75+v.y*.25);o=vec4(mix(c.rgb*v.x,f,v.y),1.);}"];
    for (var n = 0; n < 4; n += 2) { var s = gl.createShader(src[n]); gl.shaderSource(s, src[n + 1]); gl.compileShader(s); gl.attachShader(pg, s); }
    gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { console.warn("effets.js : tourbillon, shader refusé", gl.getProgramInfoLog(pg)); return false; }
    gl.useProgram(pg); u.res = gl.getUniformLocation(pg, "res"); gl.enable(gl.DEPTH_TEST);
    function lier(nom, donnees, taille, pas, decal, div, usage) { var b = donnees ? gl.createBuffer() : null, l = gl.getAttribLocation(pg, nom); if (b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, donnees, usage || gl.STATIC_DRAW); } gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, taille, gl.FLOAT, false, pas, decal); gl.vertexAttribDivisor(l, div); return b; }
    lier("q", new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), 2, 0, 0, 0);
    var a = new Float32Array(N * 4); IC.forEach(function (i, k) { a.set([(k % A.n * A.w + 0.5) / A.W, (Math.floor(k / A.n) * A.h + 0.5) / A.H, (i.aw - 1) / A.W, (i.ah - 1) / A.H], k * 4); }); lier("a", a, 4, 0, 0, 1);
    tampon = lier("r", P, 4, 24, 0, 1, gl.DYNAMIC_DRAW); lier("e", null, 2, 24, 16, 1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 2); gl.generateMipmap(gl.TEXTURE_2D);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gl = null; var n = cv.cloneNode(); cv.replaceWith(n); cv = n; c2 = cv.getContext("2d"); four.rendu = "canvas 2D"; taille(); });
    four.perdre = function () { var x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
    return true;
  }
  function taille() { var z = cv.parentNode; W = z.clientWidth; Hh = z.clientHeight; if (!W || !Hh) return; r = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * r; cv.height = Hh * r; ranger(); peindre(); }
  function allumer() { // l'atlas (0,9 Mo) n'arrive que si le four approche de l'écran
    if (charge) return; charge = 1;
    charger(S.R + "_site/four/atlas.js", function (ok) { if (!ok) { lk.textContent = "Atlas introuvable : lancez python _site/images.py"; return; }
      img = new Image(); img.onload = function () { if (!ouvrirGL()) { gl = null; c2 = cv.getContext("2d"); } four.rendu = gl ? "webgl2" : "canvas 2D"; four.pret = true; four.pieces = N; chg = reduit() ? -99 : horloge; taille(); viser(IC[+lk.getAttribute("data-i")].k, true); sel = -1; regler(); if (!four.marche) peindre(); }; img.src = window.FOUR_ATLAS.u; window.FOUR_ATLAS.u = ""; });
  }
  function boucle(t) {
    raf = 0; if (!four.marche) return; var dt = Math.min(0.06, (t - t0) / 1000); t0 = t; horloge += dt;
    for (var j = 0; j < 2; j++) cam[j] += (but[j] - cam[j]) * Math.min(1, dt * 5);
    if (souris && !prise) pointer(); peindre(); raf = requestAnimationFrame(boucle);
  }
  function regler() { var m = four.pret && (four.visible || hote) && !pause && !reduit() && !D.hidden; if (m && !four.marche) { four.marche = true; t0 = performance.now(); if (!raf) raf = requestAnimationFrame(boucle); } else if (!m) four.marche = false; }
  function viser(k, muet) {
    if (k === sel) return; sel = four.vise = k; var i = IC[k]; cv.setAttribute("data-i", i ? k : ""); if (!i) { if (!four.marche) peindre(); return; }
    lk.href = S.lien(i); lk.setAttribute("data-i", k); lk.textContent = "n° " + i.num + " ·\xa0" + i.nom + " ·\xa0" + S.degres(i); if (!muet) { etat.son = i; majCouleurs(); } if (!four.marche) peindre();
  }
  function sous(x, y) { var best = -1, bz = 9; for (var k = 0; k < N; k++) { var q = k * 6; if (P[q + 4] < bz && Math.abs(P[q] - x) < P[q + 2] / 2 && Math.abs(P[q + 1] - y) < P[q + 3] / 2) { bz = P[q + 4]; best = k; } } return best; }
  function pointer() { var b = cv.getBoundingClientRect(); viser(sous(souris[0] - b.left, souris[1] - b.top)); }
  four.sous = sous; four.position = function (k) { return Array.prototype.slice.call(P, k * 6, k * 6 + 6); };
  four.ranger = function (f) {
    DE.set(POS); four.forme = f; chg = four.marche ? horloge : -99; but = f ? [0, 0] : [0, 0.42]; if (!four.marche) { cam = but.slice(); peindre(); }
    D.querySelectorAll("[data-forme]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-forme") === f)); }); $("four-legende").textContent = FOUR_DIRE[f];
  };
  four.plein = function (oui) { // veille : la même toile, plein écran
    if (oui && !hote) { hote = D.createElement("div"); hote.id = "veille-four"; hote.setAttribute("aria-hidden", "true"); D.body.appendChild(hote); viser(-1); hote.appendChild(cv); allumer(); }
    else if (!oui && hote) { sc.prepend(cv); hote.remove(); hote = null; }
    taille(); regler();
  };
  sc.addEventListener("pointermove", function (e) {
    if (prise) { var dx = e.clientX - prise[0], dy = e.clientY - prise[1]; prise[2] += Math.abs(dx) + Math.abs(dy); prise[0] = e.clientX; prise[1] = e.clientY; if (prise[2] > 6) { but[0] += dx * 0.005; but[1] = Math.max(-0.5, Math.min(1.2, but[1] + dy * 0.004)); if (!four.marche) { cam = but.slice(); peindre(); } } return; }
    souris = e.target === cv && e.pointerType !== "touch" ? [e.clientX, e.clientY] : null; if (souris) pointer();
  });
  sc.addEventListener("pointerleave", function () { souris = null; if (!prise) viser(-1); });
  sc.addEventListener("pointerdown", function (e) { if (e.target === cv && e.button === 0) prise = [e.clientX, e.clientY, 0]; });
  addEventListener("pointerup", function () { glisse = prise ? prise[2] : 0; prise = null; });
  sc.addEventListener("click", function (e) { if (e.target !== cv || glisse > 6) return; souris = [e.clientX, e.clientY]; pointer(); if (sel >= 0) { souris = null; S.voir(IC[sel], lk); } }); // au clic, pas au relâchement : sinon ce même clic referme le dialogue
  addEventListener("pointercancel", function () { prise = null; });
  lk.addEventListener("keydown", function (e) { var n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key]; if (!n) return; e.preventDefault(); souris = null; viser((+lk.getAttribute("data-i") + n + N) % N); });
  lk.addEventListener("focus", function () { if (four.pret) viser(+lk.getAttribute("data-i")); }); lk.addEventListener("blur", function () { viser(-1); });
  D.querySelectorAll("[data-forme]").forEach(function (b) { b.addEventListener("click", function () { four.ranger(+b.getAttribute("data-forme")); }); });
  btn.addEventListener("click", function () { pause = !pause; btn.setAttribute("aria-pressed", String(pause)); btn.textContent = pause ? "▷ Reprendre le mouvement" : "❚❚ Arrêter le mouvement"; regler(); }); if (S.REDUIT) btn.hidden = true;
  $("four-legende").textContent = FOUR_DIRE[0];
  new IntersectionObserver(function (es) { four.visible = es[es.length - 1].isIntersecting; if (four.visible) allumer(); regler(); }, { rootMargin: "200px" }).observe(sc);
  D.addEventListener("visibilitychange", regler); D.addEventListener("palier", regler); addEventListener("resize", taille); four.charger = allumer; four.peindre = peindre;
}

/* Visionneuse : une pièce en grand, ses mesures, ses couleurs ; un carreau s'y pose à l'échelle voulue */
var vision = E.visionneuse = { ouvert: false, icone: null, vues: 0 }, vs = null;
function octets(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1000)) + " ko" : (n / 1e6).toFixed(1).replace(".", ",") + " Mo"; }
function raccordFr(r) { return r <= 1 ? "invisible" : r <= 1.6 ? "discret" : "visible"; }
function decrire(i) { // tout vient des mesures : rien n'est deviné sur le sujet de l'image
  var clair = i.L < 25 ? "très sombre" : i.L < 45 ? "sombre" : i.L < 65 ? "de clarté moyenne" : i.L < 85 ? "claire" : "très claire";
  return ["Un motif à répéter : son image est " + clair + ". Posé bord à bord, son raccord est " + raccordFr(i.raccord) + ".", "Une illustration " + clair + ". Son titre vient du nom du fichier.",
    i.nb > 1 ? "Une image animée " + clair + " : " + i.nb + " images, " + S.duree(i.d) + " par tour." : "Une image fixe " + clair + ", au format WebP.", "Un bouton vierge " + clair + ", de la série «\xa0" + S.series[i.serie] + "\xa0». Le poinçon peut y graver un texte."][i.fam] + " Température : " + S.degres(i) + ", un indice calculé sur la clarté et la vivacité.";
}
vision.montrer = function (i) {
  var z = vs.querySelector(".vs-place"), u = S.chemin(i.rel), fixe = i.nb > 1 && reduit(), th = S.themeProche(i.vif), css = "background: url(\"" + i.fichier + "\") 0 0 / " + i.w + "px repeat;";
  vision.icone = i.id; vision.vues++; vs.style.setProperty("--c1", i.c1); vs.style.setProperty("--c2", i.c2);
  z.innerHTML = "<div><div class=\"vs-figure" + (reduit() ? "" : " scan") + "\">" + (i.fam === 0 ? "<div class=\"vs-pose\" role=\"img\" aria-label=\"" + esc(i.nom) + ", répété\" style=\"background-image:url('" + u.replace(/'/g, "%27") + "');background-size:" + i.w + "px\"></div>" :
      "<img " + (i.fam === 3 ? "class=\"petit\" style=\"--l:" + i.w * 3 + "px\" " : "") + "src=\"" + esc(fixe ? S.src(i) : u) + "\" alt=\"" + esc(i.nom) + "\" width=\"" + i.w + "\" height=\"" + i.h + "\">") + "</div>" +
    "<div class=\"vs-outils\">" + (i.fam === 0 ? "<label class=\"champ\">Échelle de pose <input type=\"range\" id=\"vs-echelle\" min=\"25\" max=\"400\" step=\"5\" value=\"100\"> <output>100 %</output></label>" : "") + (i.nb > 1 ? mini("id=\"vs-figer\" aria-pressed=\"" + fixe + "\"", fixe ? "▷ Animer" : "❚❚ Figer") : "") + "</div></div>" +
    "<div class=\"vs-infos\"><p class=\"sur-titre\">N° " + i.num + " ·\xa0" + esc(S.famille(i)) + "</p><h2 id=\"vs-titre\" class=\"dlg-titre\" tabindex=\"-1\">" + esc(i.nom) + "</h2><p class=\"vs-desc\">" + esc(decrire(i)) + "</p>" +
    "<dl class=\"rapport\">" + [["Dimensions", i.w + " × " + i.h], ["Poids", octets(i.octets)], ["Température", S.degres(i)], ["Clarté", i.L + " %"], i.fam === 0 ? ["Raccord", raccordFr(i.raccord)] : i.nb > 1 ? ["Images", i.nb + " en " + S.duree(i.d)] : ["Format", i.fichier.split(".").pop().toUpperCase()]].map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" +
    "<div class=\"puces\" role=\"group\" aria-label=\"Couleurs à copier\">" + [i.c1, i.c2, i.c3, i.vif].filter(function (c, n, t) { return t.indexOf(c) === n; }).map(function (c) { return "<button type=\"button\" class=\"puce\" data-copier=\"" + c + "\" style=\"--p:" + c + "\">" + c + "</button>"; }).join("") + "</div>" +
    "<div class=\"actions\">" + (i.fam === 3 ? "<a class=\"bouton bouton-plein\" href=\"" + S.R + "pages/poincon.html#" + i.id + "\">✎ Graver un texte</a>" : "") + (i.fam === 0 ? mini("data-quoi=\"le CSS du motif\" data-copier=\"" + esc(css) + "\"", "⧉ Copier le CSS") : "") + mini("data-quoi=\"le chemin\" data-copier=\"" + esc(i.rel) + "\"", "⧉ Copier le chemin") + mini("data-adopter=\"" + th + "\"", "◐ En faire mon thème") + "<a class=\"mini\" target=\"_blank\" rel=\"noopener\" href=\"" + esc(u) + "\">↗ Ouvrir l’original</a></div></div>" +
    "<div class=\"vs-cousines\"><h3>Les plus ressemblantes</h3><div class=\"mur\">" + i.cousins.map(function (k) { return carteIcone(IC[k], true); }).join("") + "</div></div>";
  if (front.observer) front.observer(z);
  var e = $("vs-echelle"); if (e) e.addEventListener("input", function () { z.querySelector(".vs-pose").style.backgroundSize = (i.w * e.value / 100).toFixed(1) + "px"; e.parentNode.querySelector("output").textContent = e.value + " %"; });
  var f = $("vs-figer"); if (f) f.addEventListener("click", function () { fixe = !fixe; z.querySelector(".vs-figure img").src = fixe ? S.src(i) : u; f.setAttribute("aria-pressed", String(fixe)); f.textContent = fixe ? "▷ Animer" : "❚❚ Figer"; });
  etat.son = i; majCouleurs(); vs.scrollTop = 0; $("vs-titre").focus({ preventScroll: true });
};
vision.ouvrir = function (k, depuis) {
  var i = IC[k]; if (!i) return;
  if (!vs) {
    vs = S.dialogue("visionneuse", "vs-titre", S.FERMER + "<div class=\"vs-boite\"><div class=\"vs-place\" style=\"display:contents\"></div><div class=\"vs-nav\">" + mini("data-pas=\"-1\"", "← Précédente", "bouton") + mini("data-pas=\"1\"", "Suivante →", "bouton") + "</div></div>");
    vs.addEventListener("click", function (e) { var b = e.target.closest("[data-pas]"); if (b) { vision.voisine(+b.getAttribute("data-pas")); b.focus({ preventScroll: true }); } });
    vs.addEventListener("keydown", function (e) { if (/^Arrow(Left|Right)$/.test(e.key) && !e.target.matches("input")) { e.preventDefault(); vision.voisine(e.key === "ArrowRight" ? 1 : -1); } });
    vs.addEventListener("ferme", function () { vision.ouvert = false; vs.querySelector(".vs-place").textContent = ""; etat.son = null; majCouleurs(); });
  }
  if (!vision.ouvert) S.ouvrirDlg(vs, depuis || D.activeElement); vision.ouvert = true; vision.montrer(i);
};
vision.voisine = function (n) { vision.ouvrir((S.icone(vision.icone).k + n + IC.length) % IC.length); };
function construireVision() {
  D.addEventListener("click", function (e) { // toute carte, tout lien de pièce : visionneuse sur place (Ctrl + clic garde le lien)
    var a = e.target.closest && e.target.closest("a.piece[data-i], a[data-voir][data-i]"); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); vision.ouvrir(+a.getAttribute("data-i"), a.closest("#visionneuse") ? null : a);
  }, true);
  function ancre() { var m = /^#i(\d+)$/.exec(location.hash); if (m && PAGE === "galerie" && IC[m[1] - 1]) vision.ouvrir(m[1] - 1, D.querySelector(location.hash)); }
  addEventListener("hashchange", ancre); ancre();
}

/* Module signature « Le poinçon » : un texte sur un bouton vierge ; le contraste se mesure sur les pixels cachés sous les lettres */
var poincon = E.poincon = { icone: null, contraste: 0, texte: "", exports: 0 };
function lum(r, g, b) { return [r, g, b].reduce(function (s, x, j) { x /= 255; return s + [0.2126, 0.7152, 0.0722][j] * (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); }, 0); }
function rapport(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
console.assert(Math.abs(rapport(lum(255, 255, 255), lum(0, 0, 0)) - 21) < 1e-9, "effets.js : rapport");
function construirePoincon() {
  var cv = $("po-toile"); if (!cv || !MOD.poincon) return;
  var POL = window.POLICES, el = {}, img = null, i = null, L = null, ctx = cv.getContext("2d"), tour = 0;
  "texte serie choix police relief taille encre auto gras motif echelle verdict code etabli".split(" ").forEach(function (n) { el[n] = $("po-" + n); });
  function coche(b) { return b.getAttribute("aria-checked") === "true"; }
  function police(t) { return (coche(el.gras) ? "700 " : "400 ") + t + "px " + POL[+el.police.value][1]; }
  function ecrireTexte(c, w, h, e, encre, relief) {
    c.font = police(+el.taille.value * e); c.textAlign = "center"; c.textBaseline = "alphabetic"; var t = el.texte.value, m = c.measureText(t), x = w / 2, y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    if (relief === "grave") { var cl = lum.apply(0, S.hexRgb(encre)) > 0.4; c.fillStyle = cl ? "rgba(0,0,0,.55)" : "rgba(255,255,255,.55)"; c.fillText(t, x, y + (cl ? -1 : 1) * e); }
    if (relief === "email") { c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 2 * e; c.shadowOffsetY = e; c.fillStyle = encre; c.fillText(t, x, y); c.restore(); }
    c.fillStyle = encre; c.fillText(t, x, y); return m.width / e;
  }
  function mesurer() { // luminances des pixels du bouton sous les lettres, à l'échelle 2
    var w = i.w * 2, h = i.h * 2, a = D.createElement("canvas"), b = D.createElement("canvas"); a.width = b.width = w; a.height = b.height = h;
    var ca = a.getContext("2d", { willReadFrequently: true }), cb = b.getContext("2d", { willReadFrequently: true }); ca.imageSmoothingEnabled = false; ca.fillStyle = "#fff"; ca.fillRect(0, 0, w, h); ca.drawImage(img, 0, 0, w, h); poincon.largeur = ecrireTexte(cb, w, h, 2, "#000", "plat");
    var p = ca.getImageData(0, 0, w, h).data, q = cb.getImageData(0, 0, w, h).data; L = []; for (var n = 3; n < q.length; n += 4) if (q[n] > 90) L.push(lum(p[n - 3], p[n - 2], p[n - 1]));
  }
  function contraste(encre) { if (!L.length) return 0; var a = lum.apply(0, S.hexRgb(encre)), t = L.map(function (x) { return rapport(a, x); }).sort(function (x, y) { return x - y; }); return t[Math.floor(t.length * 0.05)]; } // les 5 % de pixels les plus faibles
  function dessiner(c, x, e) { c.width = i.w * e; c.height = i.h * e; x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, c.width, c.height); ecrireTexte(x, c.width, c.height, e, el.encre.value, el.relief.value); }
  function maj() {
    if (!img) return; mesurer();
    if (coche(el.auto) && L.length) el.encre.value = ["#fff8ec", "#1a0604", "#ffffff", "#000000", "#ffd23f"].map(function (c) { return [contraste(c), c]; }).sort(function (a, b) { return b[0] - a[0]; })[0][1];
    dessiner(cv, ctx, 3); cv.style.width = i.w * 3 + "px"; var c = poincon.contraste = contraste(el.encre.value), t = poincon.texte = el.texte.value, large = poincon.largeur > i.w * 0.94, mot = c >= 4.5 ? "lisible" : c >= 3 ? "lisible en grand seulement" : "trop faible";
    el.verdict.innerHTML = !t ? "Écrivez un mot pour mesurer son contraste." : "Contraste <b>" + c.toFixed(1).replace(".", ",") + " : 1</b>, " + mot + "." + (large ? " Le texte dépasse du bouton : réduisez la taille." : "") + "<br>" + esc(i.nom) + ", " + i.w + " × " + i.h + " px.";
    el.code.textContent = "<a href=\"#\" style=\"display:inline-block;width:" + i.w + "px;height:" + i.h + "px;line-height:" + i.h + "px;background:url('" + i.fichier + "') no-repeat;color:" + el.encre.value + ";font:" + (coche(el.gras) ? 700 : 400) + " " + el.taille.value + "px/" + i.h + "px " + POL[+el.police.value][1] + ";text-align:center;text-decoration:none\">" + esc(t) + "</a>";
    $("po-taille-val").textContent = String(el.taille.value).replace(".", ",") + " px"; cv.setAttribute("aria-label", "Bouton « " + i.nom + " » gravé : " + t); poincon.icone = i.id; poincon.images = (poincon.images || 0) + 1;
  }
  function choisir(n) {
    i = n; var id = ++tour, j = i.serie; el.serie.value = j; var soeurs = IC.filter(function (x) { return x.serie === j; });
    el.choix.innerHTML = soeurs.map(function (x) { return "<button type=\"button\" data-k=\"" + x.k + "\" aria-pressed=\"" + (x === i) + "\" aria-label=\"" + esc(x.nom) + "\"><img src=\"" + esc(S.src(x)) + "\" alt=\"\" width=\"" + x.w + "\" height=\"" + x.h + "\"></button>"; }).join("");
    function pret() { var u = window.EMAUX && window.EMAUX[j]; if (!u) { el.verdict.textContent = "Série introuvable : lancez python _site/images.py"; return; } var m = new Image(); m.onload = function () { if (id !== tour) return; img = m; maj(); }; m.src = u[soeurs.indexOf(i)]; }
    if (window.EMAUX && window.EMAUX[j]) pret(); else charger(S.R + "_site/four/s" + ("0" + j).slice(-2) + ".js", pret);
    etat.son = i; majCouleurs();
  }
  el.choix.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (!b) return; choisir(IC[+b.getAttribute("data-k")]); el.choix.querySelector("[aria-pressed=true]").focus(); });
  el.serie.addEventListener("change", function () { var j = +el.serie.value; choisir(IC.filter(function (x) { return x.serie === j; })[0]); });
  $("po-hasard").addEventListener("click", function () { var l = IC.filter(function (x) { return x.fam === 3; }); choisir(l[Math.floor(Math.random() * l.length)]); });
  ["texte", "police", "relief", "taille"].forEach(function (n) { el[n].addEventListener("input", maj); });
  el.encre.addEventListener("input", function () { el.auto.setAttribute("aria-checked", "false"); maj(); });
  [el.auto, el.gras].forEach(function (b) { b.addEventListener("click", function () { b.setAttribute("aria-checked", String(!coche(b))); maj(); }); });
  el.motif.addEventListener("change", function () { var m = IC[el.motif.value]; el.etabli.style.background = el.motif.value ? "url('" + S.chemin(m.rel).replace(/'/g, "%27") + "') repeat" : ""; });
  $("po-html").addEventListener("click", function () { S.copier(el.code.textContent, "le code du bouton"); });
  $("po-png").addEventListener("click", function () {
    if (!img) return; var c = D.createElement("canvas"); dessiner(c, c.getContext("2d"), +el.echelle.value);
    c.toBlob(function (b) { var a = D.createElement("a"), nom = (S.sansAccent(el.texte.value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "bouton") + "-" + i.fichier.replace(/\.gif$/i, "") + ".png"; poincon.exports++; poincon.dernier = { nom: nom, w: c.width, h: c.height, octets: b.size }; a.href = URL.createObjectURL(b); a.download = nom; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); S.toast("Exporté : " + nom, i.vif); });
  });
  var ancre = S.icone(location.hash.slice(1)), dep = ancre && ancre.fam === 3 ? ancre : IC.filter(function (x) { return x.fam === 3; })[9 * 17 + 3]; poincon.choisir = function (k) { choisir(IC[k]); }; choisir(dep);
  addEventListener("hashchange", function () { var a = S.icone(location.hash.slice(1)); if (a && a.fam === 3) choisir(a); });
}

/* Sons d'interface : coupés par défaut, activés par la console (« son ») ; aucun contexte audio avant un geste */
var sons = E.sons = { actif: S.lire("sons") === "1", ctx: null, notes: 0 };
function note(f, d, v, retard) {
  if (!sons.actif || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; var ac = sons.ctx = sons.ctx || new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (retard || 0);
  o.type = "sine"; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); sons.notes++;
}
sons.basculer = function () { sons.actif = !sons.actif; S.ecrire("sons", sons.actif ? "1" : "0"); S.toast("Sons d’interface " + (sons.actif ? "activés" : "coupés")); note(880, 0.4, 0.08); };
function construireSons() {
  D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a, button")) note(1320, 0.18, 0.05); });
  D.addEventListener("mouseover", function (e) { var c = e.target.closest && e.target.closest(".piece"); if (c && !c.contains(e.relatedTarget)) note(600 + (IC[+c.getAttribute("data-i")].T - 700), 0.12, 0.015); });
  D.addEventListener("ambiance", function () { if (D.hidden) return; var c = S.hexRgb(S.couleurDe(D.body)), f = 220 + (c[0] - c[2] + 255) * 0.5; [1, 1.25, 1.5].forEach(function (m, n) { note(f * m, 0.9, 0.035, n * 0.05); }); }); // accord tiré de la teinte
}

/* Spectacle : dérive de voisin en voisin, 7 s chacun */
var spectacle = E.spectacle = { ouvert: false, vues: 0, ouvrir: ouvrirSpectacle };
var sp = null, spTimer = 0, spI = null, spPause = false, verrou = null;
function ouvrirSpectacle(depuis) {
  if (!MOD.spectacle) return;
  if (!sp) {
    sp = S.dialogue("spectacle", "sp-titre", "<div class=\"sp-scene\"><img class=\"sp-a\" alt=\"\"><img class=\"sp-b\" alt=\"\"><div class=\"sp-legende\"><h2 id=\"sp-titre\"></h2><p></p></div>" +
      "<div class=\"sp-commandes\">" + mini("data-sp=\"-1\" aria-label=\"Précédente\"", "←") + mini("data-sp=\"pause\" aria-pressed=\"false\"", "❚❚ Pause") + mini("data-sp=\"1\" aria-label=\"Suivante\"", "→") + mini("", "✕ Fermer", "mini dlg-fermer") + "</div></div>", "spectacle");
    sp.addEventListener("click", function (e) { var b = e.target.closest("[data-sp]"); if (!b) return; var v = b.getAttribute("data-sp"); if (v === "pause") { spPause = !spPause; b.setAttribute("aria-pressed", String(spPause)); b.textContent = spPause ? "▶ Reprendre" : "❚❚ Pause"; programmer(); } else suivante(+v); });
    sp.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); suivante(e.key === "ArrowRight" ? 1 : -1); } else if (e.key === " " && !e.target.closest(".dlg-fermer")) { e.preventDefault(); sp.querySelector("[data-sp=pause]").click(); } });
    sp.addEventListener("ferme", function () { spectacle.ouvert = false; clearTimeout(spTimer); if (verrou) { verrou.release().catch(function () {}); verrou = null; } if (D.fullscreenElement) D.exitFullscreen().catch(function () {}); etat.plaque = null; majCouleurs(); });
    D.addEventListener("fullscreenchange", function () { var f = spectacle.pleinEcran = D.fullscreenElement === scene; if (f && !sp.open) D.exitFullscreen().then(sp._rendre, function () {}); else if (!f && sp.open && !(D.activeElement && D.activeElement.closest("dialog[open]:not(#spectacle)"))) sp.close(); }); // un seul Échap ferme tout
  }
  spectacle.ouvert = true; spI = null; S.ouvrirDlg(sp, depuis || D.activeElement);
  var scene = sp.querySelector(".sp-scene"); // la norme interdit le plein écran sur <dialog>
  try { if (scene.requestFullscreen && !reduit()) scene.requestFullscreen().catch(function () {}); } catch (e) { /* plein écran refusé : le dialogue occupe déjà l'écran */ }
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (v) { verrou = v; }, function () { /* refusé */ });
  suivante(1);
}
var spHist = [];
function suivante(sens) {
  var i;
  if (sens < 0 && spHist.length > 1) { spHist.pop(); i = spHist.pop(); }
  else if (spI && Math.random() < 0.75) { i = IC[spI.cousins[Math.floor(Math.random() * spI.cousins.length)]]; if (spHist.indexOf(i) >= 0) i = remarquable(); } // dérive par ressemblance
  else i = remarquable();
  spI = i; spHist.push(i); if (spHist.length > 50) spHist.shift();
  var cur = sp.querySelector(".sp-scene img.vue"), nxt = sp.querySelector(".sp-scene img:not(.vue)");
  nxt.src = S.chemin(i.rel); nxt.width = i.w; nxt.height = i.h; nxt.alt = i.nom;
  nxt.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px"); nxt.style.setProperty("--dy", (Math.random() * 20 - 10).toFixed(0) + "px");
  nxt.classList.add("vue"); if (cur) cur.classList.remove("vue");
  sp.querySelector("#sp-titre").textContent = i.nom;
  sp.querySelector(".sp-legende p").textContent = "n° " + i.num + " ·\xa0" + S.famille(i) + " ·\xa0" + S.degres(i) + " ·\xa0" + i.w + " × " + i.h;
  sp.style.setProperty("--c1", i.c1); sp.style.setProperty("--c2", i.c2);
  etat.plaque = i; etat.son = i; majCouleurs(); spectacle.vues++;
  programmer();
}
function programmer() { clearTimeout(spTimer); if (!spPause && spectacle.ouvert) spTimer = setTimeout(function () { suivante(1); }, 7000); }

/* Salle d'écoute */
function salleEcoute() {
  D.querySelectorAll(".piste canvas").forEach(function (cv) { var s = S.son(cv.closest("[data-son]").getAttribute("data-son")); if (s) S.rosaceSon(cv, s); });
  D.querySelectorAll(".onde[data-pics]").forEach(onde);
  D.querySelectorAll(".piste audio").forEach(function (a) {
    var p = a.closest(".piste"), s = S.son(a.getAttribute("data-son"));
    var b = p.querySelector(".piste-jouer"), tps = p.querySelector(".piste-temps"), nom = b ? b.getAttribute("aria-label").replace(/^Écouter /, "") : "";
    var lancer = function () { var pr = a.play(); if (pr && pr.catch) pr.catch(function () { S.toast("Lecture impossible : " + s.nom); }); };
    a.addEventListener("play", function () { arreterTout(a); p.classList.add("joue"); suivre(a, s); if (b) { b.firstChild.textContent = "❚❚"; b.setAttribute("aria-label", "Pause " + nom); } });
    ["pause", "ended"].forEach(function (ev) { a.addEventListener(ev, function () { p.classList.remove("joue"); S.rosaceSon(p.querySelector("canvas"), s); if (b) { b.firstChild.textContent = "▶"; b.setAttribute("aria-label", "Écouter " + nom); } }); });
    if (b) b.addEventListener("click", function () { if (a.paused) lancer(); else a.pause(); });
    var o = p.querySelector(".onde-cliquable"); o.setAttribute("data-son", s.id);
    function allerA(f) { // position en fraction du morceau ; la durée arrive avec les métadonnées
      var go = function () { a.currentTime = Math.max(0, Math.min(1, f)) * a.duration; lancer(); };
      if (a.duration) go(); else { a.preload = "metadata"; a.addEventListener("loadedmetadata", go, { once: true }); a.load(); }
    }
    o.addEventListener("click", function (e) { var r = o.getBoundingClientRect(); allerA((e.clientX - r.left) / r.width); });
    o.addEventListener("keydown", function (e) { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); var d = a.duration || s.d; allerA((a.currentTime + (e.key === "ArrowRight" ? 5 : -5)) / d); });
    a.addEventListener("timeupdate", function () {
      if (!a.duration) return;
      o.style.setProperty("--prog", (a.currentTime / a.duration).toFixed(4)); o.setAttribute("aria-valuenow", Math.round(a.currentTime / a.duration * 100));
      if (tps) tps.textContent = mmss(a.currentTime) + " / " + mmss(a.duration);
    });
  });
}

/* Pièce du jour (change chaque jour sans régénérer) */
function duJour() {
  var z = $("icone-du-jour"); if (!z || !MOD.du_jour) return;
  var j0 = new Date(new Date().getFullYear(), 0, 0), k = Math.floor((new Date() - j0) / 864e5) % REM.length, i = IC[REM[k]];
  z.innerHTML = carteIcone(i, true) + "<p class=\"intro\" id=\"jour-desc\">" + esc(decrire(i)) + "</p>";
  E.duJour = { id: i.id, indice: k };
}

/* Héros : le four est peint par le shader ; toutes les 7 s, une autre pièce y entre et donne ses couleurs à la flamme */
var plaqueE = E.plaque = { icone: null, changements: 0 };
function blocHero() {
  var z = $("zone-plaque"); if (!z) return;
  var etq = z.querySelector(".bloc-etiquette"), m = z.querySelector("img"), survol = false, choix = IC.filter(function (i) { return i.fam < 2 || (i.fam === 2 && REM.indexOf(i.k) >= 0); });
  function poser(i) { etat.plaque = i; plaqueE.icone = i.id; plaqueE.changements++; z.href = S.lien(i); z.setAttribute("data-i", i.k); z.setAttribute("aria-label", "Regarder la pièce n° " + i.num + " « " + i.nom + " »"); etq.textContent = i.nom + " ·\xa0" + S.degres(i); majCouleurs(); }
  function suivant() {
    var i = choix[Math.floor(Math.random() * choix.length)], n = new Image();
    n.onload = function () { m.width = i.vw; m.height = i.vh; m.src = n.src; m.classList.remove("entre"); void m.offsetWidth; m.classList.add("entre"); poser(i); }; n.src = S.src(i);
  }
  poser(IC[+z.getAttribute("data-i")]); plaqueE.suivant = suivant;
  ["pointerenter", "focus"].forEach(function (e) { z.addEventListener(e, function () { survol = true; }); }); ["pointerleave", "blur"].forEach(function (e) { z.addEventListener(e, function () { survol = false; }); });
  if (!reduit()) setInterval(function () { if (!D.hidden && !etat.veille && !survol && !vision.ouvert) suivant(); }, 7000);
}

/* Caméléon : les couleurs de la pièce au centre de l'écran */
function cameleon() {
  var t = 0;
  function centre() {
    t = 0; var best = null, bd = 1e9, cy = innerHeight / 2;
    D.querySelectorAll("main .piece[data-i], main .piste[data-son]").forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; var d = Math.abs(r.top + r.height / 2 - cy); if (d < bd) { bd = d; best = e; } });
    var hero = $("zone-plaque"), rh = hero && hero.getBoundingClientRect();
    etat.son = rh && rh.bottom > cy * 0.6 ? null : best ? (best.hasAttribute("data-i") ? IC[+best.getAttribute("data-i")] : S.son(best.getAttribute("data-son"))) : null;
    majCouleurs();
  }
  addEventListener("scroll", function () { if (!t) t = setTimeout(centre, 250); }, { passive: true });
  centre();
}

/* Révélations, compteurs, barre de lecture (repli), décodage */
function revelations() {
  var cibles = D.querySelectorAll(".revele"), vu = function (c) { c.classList.add("vu"); };
  if (!CAP.defilement || !H.classList.contains("cap-defilement")) {
    if (!("IntersectionObserver" in window) || reduit()) cibles.forEach(vu);
    else {
      H.classList.add("js-revele");
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { vu(e.target); io.unobserve(e.target); } }); }, { threshold: 0.08 });
      cibles.forEach(function (c) { io.observe(c); });
    }
    var barre = $("barre-lecture"), raf = 0;
    if (barre && !(window.CSS && CSS.supports("animation-timeline: scroll()"))) addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; var h = D.documentElement.scrollHeight - innerHeight; barre.style.setProperty("--p", h > 0 ? (scrollY / h).toFixed(4) : 0); }); }, { passive: true });
  } else cibles.forEach(vu);
  var cpt = D.querySelectorAll("[data-compte]");
  if (!reduit() && "IntersectionObserver" in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io2.unobserve(e.target);
        var el = e.target, fin = +el.getAttribute("data-compte"), t0 = performance.now();
        (function pas(t) { var u = Math.min(1, (t - t0) / 1100), v = Math.round(fin * (1 - Math.pow(1 - u, 3))); el.textContent = v.toLocaleString("fr-FR"); if (u < 1) requestAnimationFrame(pas); })(t0);
      });
    });
    cpt.forEach(function (c) { io2.observe(c); });
  } else cpt.forEach(function (c) { c.textContent = (+c.getAttribute("data-compte")).toLocaleString("fr-FR"); });
  var lettres = D.querySelectorAll(".titre-cinetique .l").length;
  E.decodage = { fini: reduit(), duree: lettres * 45 + 900 };
  setTimeout(function () { E.decodage.fini = true; }, reduit() ? 0 : lettres * 45 + 950);
}

/* Allumage : le four monte de 20 à 1 039 °C, un degré par pièce, une fois par session */
E.allumage = { joue: false, vu: false };
function allumage() {
  if (PAGE !== "accueil" || !MOD.allumage || reduit()) return;
  var deja = null; try { deja = sessionStorage.getItem("allumage"); sessionStorage.setItem("allumage", "1"); } catch (e) { deja = "1"; }
  if (deja) return;
  var nb = IC.length;
  var a = D.createElement("div"); a.id = "allumage"; a.setAttribute("aria-hidden", "true"); a.innerHTML = "<i></i><p>CUISSON ·\xa0<span>20</span> °C</p>";
  D.body.appendChild(a); E.allumage.joue = true; E.allumage.vu = true;
  var spn = a.querySelector("span"), t0 = performance.now();
  function fin() { if (!a.isConnected) return; a.remove(); E.allumage.joue = false; D.removeEventListener("keydown", fin); D.removeEventListener("pointerdown", fin); }
  (function pas(t) { var u = Math.min(1, (t - t0) / 850); spn.textContent = Math.round(20 + (nb - 20) * u).toLocaleString("fr-FR"); if (u < 1 && a.isConnected) requestAnimationFrame(pas); })(t0);
  setTimeout(fin, 1300); D.addEventListener("keydown", fin); D.addEventListener("pointerdown", fin);
  E.allumage.finir = fin;
}

/* Veille : le tourbillon prend tout l'écran (75 s sans action) */
var veille = E.veille = { active: false };
function initVeille() {
  if (PAGE !== "accueil" || !MOD.veille) return; // sans veille.lancer, la commande « veille » ramène à l'accueil
  var minut = 0, tour = 0, avant = null, i0 = 0;
  function armer() { clearTimeout(minut); if (!reduit()) minut = setTimeout(function () { if (!D.hidden && !D.querySelector("dialog[open]") && !(D.activeElement && D.activeElement.matches("input, textarea, select"))) lancer(); else armer(); }, 75000); }
  function lancer() {
    if (veille.active || reduit()) return;
    veille.active = true; etat.veille = 1; avant = { y: scrollY, amb: S.ambianceActive() }; H.classList.add("veille");
    E.four.plein(true);
    var A = window.AMBIANCES;
    function pas() {
      etat.plaque = remarquable(); majCouleurs(); E.four.ranger((E.four.forme + 1) % 4);
      if (A && A.ordre.length) window.appliquerAmbiance(A.ordre[++i0 % A.ordre.length], avant.amb[1]);
      D.dispatchEvent(new CustomEvent("ambiance"));
    }
    pas(); tour = setInterval(pas, 7000);
    setTimeout(function () { ["mousemove", "keydown", "pointerdown", "touchstart", "wheel"].forEach(function (ev) { D.addEventListener(ev, arreter, { once: true, capture: true }); }); }, 300);
  }
  // le geste du réveil n'agit pas sur la page cachée (une souris bouge avant le clic)
  var reveil = -1e9, appui = 0;
  addEventListener("pointerdown", function (x) { appui = x.timeStamp; }, true);
  ["mousedown", "click", "auxclick"].forEach(function (n) { addEventListener(n, function (x) { if (x.detail && appui - reveil < 400) { x.preventDefault(); x.stopImmediatePropagation(); } }, true); });
  function arreter(e) {
    if (!veille.active) return;
    if (e && (e.key === "Enter" || e.key === " ")) {
      var stop = function (x) { if (x === e || x.repeat) { x.preventDefault(); x.stopPropagation(); } }; stop(e); // touche tenue : ses répétitions aussi
      addEventListener("keydown", stop, true); addEventListener("keyup", function () { removeEventListener("keydown", stop, true); }, { once: true, capture: true });
    }
    else if (e) reveil = e.timeStamp;
    veille.active = false; etat.veille = 0; clearInterval(tour); H.classList.remove("veille"); E.four.plein(false);
    window.appliquerAmbiance(avant.amb[0], avant.amb[1]); D.dispatchEvent(new CustomEvent("ambiance"));
    scrollTo({ top: avant.y, behavior: "instant" }); armer();
  }
  veille.lancer = lancer; veille.arreter = arreter;
  addEventListener("storage", function (e) { if (veille.active && /^(ambiance|mode|cameleon)$/.test(e.key)) avant.amb = S.ambianceActive(); }); // changé dans une autre fenêtre
  ["mousemove", "keydown", "pointerdown", "scroll", "touchstart"].forEach(function (ev) { addEventListener(ev, function () { if (!veille.active) armer(); }, { passive: true }); });
  armer();
}

/* Garde-fou de fluidité (paliers P0 → P3, hystérésis) */
var gardeFou = { palier: 0, ips: 60, simule: null, actif: S.lire("garde-fou") !== "non" };
E.simuler = function (ips) { gardeFou.simule = ips; };
Object.defineProperty(E, "palier", { get: function () { return gardeFou.palier; } });
E.gardeFou = gardeFou;
function poserPalier(p) {
  gardeFou.palier = p;
  H.classList.toggle("palier-1", p === 1); H.classList.toggle("palier-2", p >= 2); H.classList.toggle("effets-reduits", p >= 3);
  D.dispatchEvent(new CustomEvent("palier", { detail: p }));
}
function surveiller() {
  if (!gardeFou.actif) return;
  if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4)) poserPalier(2);
  var images = [], haut = 0, bas = 0;
  (function boucle(t) {
    if (!D.hidden) {
      images.push(t); while (images.length && t - images[0] > 2000) images.shift();
      var ips = gardeFou.simule != null ? gardeFou.simule : images.length > 10 ? (images.length - 1) / ((t - images[0]) / 1000) : 60;
      gardeFou.ips = ips;
      if (images.length > 20 || gardeFou.simule != null) {
        if (ips < 50) { haut = 0; if (!bas) bas = t; if (t - bas > 2000 && gardeFou.palier < 3) { poserPalier(gardeFou.palier + 1); images = []; bas = t; } } // 2 s sous 50 i/s
        else if (ips > 58) { bas = 0; if (!haut) haut = t; if (t - haut > 6000 && gardeFou.palier > 0) { poserPalier(gardeFou.palier - 1); haut = 0; } }
        else haut = bas = 0;
      }
    }
    requestAnimationFrame(boucle);
  })(performance.now());
}

function init() {
  revelations(); allumage(); surveiller();
  construireFront(); blocHero(); duJour(); construireMur(); construireCarte(); construireFour(); construirePoincon(); construireVision(); construireSons(); salleEcoute(); initVeille(); cameleon(); lireDistant();
}
if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
