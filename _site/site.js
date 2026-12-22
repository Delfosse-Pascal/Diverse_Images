/* Grand Feu — socle */
(function () {
"use strict";
var D = document, H = D.documentElement, R = H.getAttribute("data-racine") || "./", BUREAU = H.getAttribute("data-bureau") || "../", LECTEUR = H.hasAttribute("data-lecteur"), MOD = window.MODULES || {};
var A = window.AMBIANCES || { l: {}, ordre: [], familles: {} }, POLICES = window.POLICES || [["Calligraphie", "'Segoe Script',cursive"]], CAP = window.CAPACITES || {};
var NUIT = "#1a0604", BLANC = "#fff8ec", FEU = "#ffd23f"; // couleurs fixes de l'univers
var REDUIT = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

function $(id) { return D.getElementById(id); }
function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage bloqué */ } }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function reduit() { return REDUIT || H.classList.contains("effets-reduits"); }
function sansAccent(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\xa0/g, " ").toLowerCase(); }
console.assert(sansAccent("Épée Crépitements") === "epee crepitements", "site.js : sansAccent");

/* Données : voir l'en-tête de donnees.js */
var ICONES = [], PAR_ID = {}, FAM = window.FAMILLES || [], SERIES = window.SERIES || [], PAGES = window.PAGES_IMG || [];
(window.ICONES || []).forEach(function (t, k) {
  var i = { k: k, num: k + 1, id: "i" + (k + 1), fichier: t[0], nom: t[1], fam: t[2], serie: t[3], c1: "#" + t[4], c2: "#" + t[5], c3: "#" + t[6], vif: "#" + t[7], x: t[8], y: t[9], cousins: t[10], w: t[11], h: t[12], nb: t[13], d: t[14], octets: t[15],
    T: t[16], L: t[17], raccord: t[18], page: PAGES[t[19]], aw: t[20], ah: t[21], vw: t[22], vh: t[23] };
  i.rel = (FAM[i.fam] || [])[4] + "/" + i.fichier; i.vig = i.fam === 3 ? i.rel : "_site/miniatures/" + i.id + ".webp"; i.gaz = (FAM[i.fam] || [])[3] || FEU;
  i.autre = [i.c1, i.c2, i.c3].sort(function (a, b) { return dist2(b, i.vif) - dist2(a, i.vif); })[0]; ICONES.push(i); PAR_ID[i.id] = i;
});
var MUSIQUES = (window.MUSIQUES || []).map(function (m, k) { var v = ICONES[m.v] || { c1: m.g[0], c2: m.g[1] }, s = { k: k, id: m.id, nom: m.nom, d: m.d, c1: m.g[0], c2: m.g[1], c3: m.g[0], flocon: m.f, verre: [lumineux(m.g[0]), lumineux(v.c2), lumineux(v.c1)], vitre: m.v, pk: m.pk, rel: m.rel, musique: true, gaz: m.g[0] }; PAR_ID[s.id] = s; return s; });
function icone(k) { return typeof k === "number" ? ICONES[k] || null : PAR_ID[k] || ICONES[+k] || null; }
function son(id) { return PAR_ID[id] && PAR_ID[id].musique ? PAR_ID[id] : null; }
/* Spectres : paquets <script> à la demande (pas de fetch en file://) */
var SP = {}, PK = {};
function script(url, cb) { var sc = D.createElement("script"); sc.src = url; sc.onload = function () { cb(true); }; sc.onerror = function () { cb(false); }; D.head.appendChild(sc); }
function b64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function spectre(s, cb) {
  if (!s || !s.musique) return cb(null);
  if (SP[s.id]) return cb(SP[s.id]);
  var pk = s.pk;
  if (PK[pk] === true) fini(); else if (PK[pk]) PK[pk].push(fini); else { PK[pk] = [fini]; script(R + "_site/spectres/p" + ("00" + pk).slice(-3) + ".js", function () { var l = PK[pk]; PK[pk] = true; l.forEach(function (f) { f(); }); }); }
  function fini() { var e = window.SPECTRES && window.SPECTRES[s.id]; if (!e) return cb(null); SP[s.id] = SP[s.id] || { d: b64(e.d), p: b64(e.p) }; cb(SP[s.id]); }
}
function bandesA(sp, t, out) { // trame = t × 20, interpolation linéaire
  var n = sp.d.length / 16, f = Math.max(0, Math.min(n - 1, t * 20)), i0 = Math.floor(f), i1 = Math.min(n - 1, i0 + 1), u = f - i0;
  for (var j = 0; j < 16; j++) out[j] = ((1 - u) * sp.d[i0 * 16 + j] + u * sp.d[i1 * 16 + j]) / 255;
  return i0;
}
function chemin(p) { return R + p.split("/").map(encodeURIComponent).join("/"); }
function src(i) { return chemin(i.vig || i.rel); } // vignette ; original : chemin(i.rel)
function lien(i) { return R + "pages/" + (i.musique ? "ecoute.html" : i.page) + "#" + i.id; }
function duree(sec) {
  if (sec < 10) return sec.toFixed(1).replace(".", ",") + " s";
  if (sec < 60) return Math.round(sec) + " s";
  var m = Math.floor(sec / 60), r = Math.round(sec % 60);
  return sec < 3600 ? m + " min " + ("0" + r).slice(-2) + " s" : Math.floor(m / 60) + " h " + ("0" + m % 60).slice(-2) + " min";
}
console.assert(duree(4.24) === "4,2 s" && duree(131) === "2 min 11 s", "site.js : duree");
function famille(i) { return (FAM[i.fam] || ["", "?"])[1]; }
function degres(i) { return i.T.toLocaleString("fr-FR") + " °C"; }
function hexRgb(h) { h = String(h).replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function dist2(a, b) { var x = hexRgb(a), y = hexRgb(b); return 2 * Math.pow(x[0] - y[0], 2) + 4 * Math.pow(x[1] - y[1], 2) + 3 * Math.pow(x[2] - y[2], 2); } // distance RGB pondérée
/* Assiette émaillée : seize coulures partent du centre, longueur = les 16 bandes du morceau */
function rosaceSon(cv, s, niv) {
  var ctx = cv && cv.getContext("2d"); if (!ctx || !s) return;
  var W = cv.width, r = W * 0.46, b = s.flocon || [], v = s.verre && s.verre[0] ? s.verre : [s.c1, s.c2, s.c1];
  ctx.clearRect(0, 0, W, W); ctx.save(); ctx.translate(W / 2, W / 2); ctx.lineCap = "round";
  for (var k = 0; k < 16; k++) {
    var a = -Math.PI / 2 + k * Math.PI / 8, l = r * (0.24 + 0.72 * Math.min(1, (b[k] || 0) * 0.85 * (1 + (niv ? niv[k] * 0.6 : 0)))), x = Math.cos(a), y = Math.sin(a);
    ctx.strokeStyle = ctx.fillStyle = v[k % 3]; ctx.lineWidth = W / 26; ctx.beginPath(); ctx.moveTo(x * r * 0.16, y * r * 0.16); ctx.lineTo(x * l, y * l); ctx.stroke();
    ctx.beginPath(); ctx.arc(x * l, y * l, W / 34, 0, 6.2832); ctx.fill(); // la goutte au bout
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 6.2832); ctx.fillStyle = FEU; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r * 0.05, 0, 6.2832); ctx.fillStyle = NUIT; ctx.fill(); ctx.restore();
}

/* Messages et copie */
function toast(txt, couleur) {
  var z = $("toasts"), d = D.querySelectorAll("dialog[open]"), hote = (D.activeElement && D.activeElement.closest("dialog[open]")) || (d.length ? d[d.length - 1] : D.body); // dans la fenêtre ouverte, sinon caché sous son voile et muet
  if (!z) { z = D.createElement("div"); z.id = "toasts"; z.setAttribute("aria-live", "polite"); }
  if (z.parentNode !== hote) hote.appendChild(z);
  if (HTMLElement.prototype.hasOwnProperty("popover")) { z.popover = "manual"; if (z.matches(":popover-open")) z.hidePopover(); z.showPopover(); var c = $("calque-curseur"); if (c && c.matches(":popover-open")) { c.hidePopover(); c.showPopover(); } } // le curseur reste au-dessus du message
  var t = D.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
  t.innerHTML = "<i aria-hidden=\"true\"" + (couleur ? " style=\"--c:" + esc(couleur) + "\"" : "") + "></i>" + esc(txt);
  z.appendChild(t); setTimeout(function () { t.remove(); }, 2700);
}
function copier(texte, quoi) {
  function fin(ok) { window.DERNIERE_COPIE = ok ? texte : null; toast(ok ? "Copié : " + (quoi || texte).slice(0, 60) : "Copie impossible : sélectionnez le texte à la main"); }
  function secours() {
    var ta = D.createElement("textarea"); ta.value = texte; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0";
    D.body.appendChild(ta); ta.select(); var ok = false; try { ok = D.execCommand("copy"); } catch (e) { ok = false; } ta.remove(); fin(ok);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(function () { fin(true); }, secours); else secours();
}
function message(txt) {
  var m = $("message-popup");
  if (!m) { m = D.createElement("div"); m.id = "message-popup"; m.setAttribute("role", "alert"); D.body.appendChild(m); }
  m.textContent = txt; m.hidden = false; clearTimeout(message.t); message.t = setTimeout(function () { m.hidden = true; }, 7000);
}

/* Thèmes (palettes et graines × jour / nuit / auto) */
function ambianceActive() { return [H.getAttribute("data-ambiance") || A.defaut, H.getAttribute("data-mode-choisi") || "auto"]; }
function changerAmbiance(slug, mode, x, y, memoriser) {
  if (memoriser !== false) { if (slug) ecrire("ambiance", slug); ecrire("mode", mode); }
  slug = slug || ambianceActive()[0]; // clarté seule : thème choisi gardé
  var faire = function () { window.appliquerAmbiance(slug, mode); majRoue(); D.dispatchEvent(new CustomEvent("ambiance")); };
  if (reduit() || !D.startViewTransition) { faire(); return; }
  H.style.setProperty("--vtx", (x == null ? innerWidth / 2 : x) + "px"); H.style.setProperty("--vty", (y == null ? innerHeight / 2 : y) + "px");
  // pendant le fondu, les clics visent la racine : un dialogue « closedby=any » se fermerait → fermeture par clic extérieur suspendue
  var ouverts = [].slice.call(D.querySelectorAll("dialog[open][closedby=\"any\"]"));
  ouverts.forEach(function (d) { d.setAttribute("closedby", "closerequest"); });
  var rendre = function () { ouverts.forEach(function (d) { d.setAttribute("closedby", "any"); }); };
  try { D.startViewTransition(faire).finished.then(rendre, rendre); } catch (e) { rendre(); faire(); }
}
function themeProche(c) {
  var best = A.defaut, bd = 1e9;
  A.ordre.forEach(function (k) { var d = dist2(c, A.l[k].g[0]); if (d < bd) { bd = d; best = k; } });
  return best;
}

/* Police (9 choix, le libellé du dock donne le nom) */
function indicePolice() { var n = lire("police"); for (var i = 0; i < POLICES.length; i++) if (POLICES[i][0] === n) return i; return 0; }
function appliquerPolice(i) {
  var p = POLICES[i] || POLICES[0], b = $("btn-police");
  H.style.setProperty("--police", p[1]);
  if (b) { var l = b.querySelector(".dock-lib"); if (l) l.textContent = p[0]; b.setAttribute("aria-label", "Police : " + p[0] + " (changer)"); }
}

/* Menus : menu.js injecte nav.menu ; hors-ligne, menu local */
function entreeMesSites(menu) {
  var ul = menu.querySelector("ul");
  if (!ul) { ul = D.createElement("ul"); menu.appendChild(ul); }
  var li = ul.querySelector("li.li-mes-sites");
  if (!li) { li = D.createElement("li"); li.className = "li-mes-sites"; li.innerHTML = "<a href=\"#galaxie\" id=\"btn-mes-sites\" role=\"button\" aria-haspopup=\"dialog\">✦ Mes sites</a>"; }
  if (ul.lastElementChild !== li) ul.appendChild(li);
}
function reparerMenus() {
  var b = D.body; if (!b) return;
  var menus = [].slice.call(D.querySelectorAll("nav.menu"));
  if (LECTEUR) { menus.forEach(function (m) { m.remove(); }); return; }
  var soc = D.querySelector("nav.social-menu"), anc = D.querySelector("header.ancre-menu");
  if (!anc) { anc = D.createElement("header"); anc.className = "ancre-menu"; }
  var menu = menus.filter(function (m) { return !m.classList.contains("menu-local"); })[0] || menus[0] || null;
  menus.forEach(function (m) { if (m !== menu) m.remove(); });
  if (!menu) { menu = D.createElement("nav"); menu.className = "menu menu-local"; menu.setAttribute("aria-label", "Menu"); }
  if (menu.parentNode !== anc) anc.appendChild(menu);
  var saut = D.querySelector("a.saut"), dk = D.querySelector(".dock");
  if (dk && saut && saut.nextElementSibling !== dk) saut.insertAdjacentElement("afterend", dk); // barre de commandes : juste après le lien d'évitement (fixée en haut)
  var tete = dk || saut, avant = tete ? tete.nextSibling : b.firstChild;
  if (soc && soc.previousElementSibling !== tete) b.insertBefore(soc, avant);
  if (soc) { if (soc.nextElementSibling !== anc) soc.insertAdjacentElement("afterend", anc); }
  else if (anc.parentNode !== b) b.insertBefore(anc, avant);
  [soc, menu, anc].forEach(function (e) { if (e) e.removeAttribute("style"); });
  entreeMesSites(menu);
  appliquerPolice(indicePolice());
}

/* Lecteur en fenêtre (la musique continue d'une page à l'autre) */
function fenetre(page, nom, dimensions) {
  var w = null;
  try { w = window.open("", nom, dimensions); } catch (e) { w = null; }
  if (!w) { message("Autorisez les fenêtres pop-up pour ce site afin d’ouvrir le lecteur."); return; }
  var aCharger;
  try { var h = w.location.href; aCharger = h === "about:blank" || h.indexOf(page) < 0; } catch (e) { aCharger = false; } // déjà ouvert (autre origine en file://) : ne pas recharger
  if (aCharger) w.location.href = new URL(R + "_site/" + page, location.href).href;
  try { w.focus(); } catch (e) { /* rien */ }
}
function etatMusique() {
  var v = null; try { v = JSON.parse(lire("piste") || "null"); } catch (e) { v = null; }
  clearTimeout(etatMusique.t);
  if (lire("lecture") === "1") { // un lecteur vivant publie toutes les 5 s
    var reste = v ? 15000 - Math.abs(Date.now() - v.at) : 0;
    if (reste > 0) etatMusique.t = setTimeout(etatMusique, reste + 100);
    else { ecrire("lecture", "0"); if (lire("lecture") === "0") dispatchEvent(new StorageEvent("storage", { key: "lecture" })); }
  }
  H.classList.toggle("musique-en-cours", lire("lecture") === "1");
}

/* Dock : loupe vers le bas (transform seulement) */
function dock() {
  var d = D.querySelector(".dock"); if (!d) return;
  var btns = d.querySelectorAll(".dock-btn"), raf = 0, mx = null;
  function maj() {
    raf = 0;
    for (var i = 0; i < btns.length; i++) {
      var r = btns[i].getBoundingClientRect();
      var m = mx == null || reduit() ? 0 : Math.max(0, 1 - Math.abs(mx - (r.left + r.width / 2)) / 150);
      btns[i].style.setProperty("--m", m.toFixed(3));
    }
  }
  d.addEventListener("mousemove", function (e) { mx = e.clientX; if (!raf) raf = requestAnimationFrame(maj); });
  d.addEventListener("mouseleave", function () { mx = null; if (!raf) raf = requestAnimationFrame(maj); });
}

/* Navigation par inondation */
var flot = null;
function couleurDe(el) {
  var s = el && el.closest && el.closest("[data-i], [data-son]");
  if (s) { var i = s.hasAttribute("data-i") ? icone(+s.getAttribute("data-i")) : son(s.getAttribute("data-son")); if (i) return i.c1; }
  var c = el && getComputedStyle(el).getPropertyValue("--c1").trim();
  return c || getComputedStyle(H).getPropertyValue("--accent1").trim();
}
function naviguer(url, couleur, x, y) {
  var u = new URL(url, location.href), ici = u.hash && u.href.split("#")[0] === location.href.split("#")[0]; // simple ancre : pas de rechargement, donc pas de voile
  if (!flot || ici || reduit() || !MOD.inondation) { location.href = url; return; }
  flot.style.setProperty("--flot", couleur); flot.style.setProperty("--x", x + "px"); flot.style.setProperty("--y", y + "px");
  flot.className = ""; void flot.offsetWidth; flot.className = "couvre";
  try { sessionStorage.setItem("inondation", couleur); } catch (e) { /* rien */ }
  setTimeout(function () { location.href = url; }, 470);
}
function inondation() {
  flot = D.createElement("div"); flot.id = "inondation"; flot.setAttribute("aria-hidden", "true"); D.body.appendChild(flot);
  var s = null;
  try { s = sessionStorage.getItem("inondation"); sessionStorage.removeItem("inondation"); } catch (e) { s = null; }
  if (s && !reduit()) {
    flot.style.setProperty("--flot", s); flot.className = "plein";
    requestAnimationFrame(function () { requestAnimationFrame(function () { flot.className = "decouvre"; }); });
    flot.addEventListener("animationend", function () { if (flot.className === "decouvre") flot.className = ""; });
  }
  addEventListener("pageshow", function (e) { if (e.persisted) flot.className = ""; });
  D.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(javascript|mailto|tel):/i.test(href)) return;
    var u = new URL(a.href, location.href);
    if (u.protocol !== location.protocol || u.host !== location.host || !/\.html?$/i.test(u.pathname)) return;
    if (u.pathname === location.pathname && u.hash) return;
    if (reduit() || !MOD.inondation) return;
    e.preventDefault();
    var r = a.getBoundingClientRect(), x = e.detail === 0 ? r.left + r.width / 2 : e.clientX, y = e.detail === 0 ? r.top + r.height / 2 : e.clientY;
    naviguer(a.href, couleurDe(a), x, y);
  });
}
function voir(i, depuis) { // image : visionneuse sur place ; musique : salle d'écoute
  if (!i.musique && window.EFFETS && EFFETS.visionneuse) return EFFETS.visionneuse.ouvrir(i.k, depuis);
  naviguer(new URL(lien(i), location.href).href, i.c1, innerWidth / 2, innerHeight / 2);
}
function hasard(depuis) {
  if (!ICONES.length) return;
  var i = ICONES[Math.floor(Math.random() * ICONES.length)];
  voir(i, depuis && depuis.focus ? depuis : null); toast("Au hasard : «\xa0" + i.nom + "\xa0»", i.vif); // après l'ouverture, sinon caché sous la visionneuse
}

/* Dialogues natifs (<dialog> modal : couche supérieure, Échap, focus rendu) */
var FERMER = "<button type=\"button\" class=\"dlg-fermer\" aria-label=\"Fermer\">×</button>";
function dialogue(id, titreId, html, classe) {
  var d = D.createElement("dialog"); d.id = id; d.setAttribute("aria-labelledby", titreId);
  if ("closedBy" in d) d.setAttribute("closedby", "any");
  d.innerHTML = html; if (classe) d.className = classe; D.body.appendChild(d);
  d.addEventListener("click", function (e) {
    if (e.target.closest(".dlg-fermer")) { d.close(); return; }
    if (e.target === d && !("closedBy" in d)) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
  });
  d.addEventListener("keydown", function (e) { if (e.key === "Tab") piege(e, d); });
  d.addEventListener("close", function () {
    remonterCurseur(); var o = d._origine; d._origine = null;
    if (d._bouton) d._bouton.setAttribute("aria-expanded", "false");
    var rendre = d._rendre = function () { if (o && o.isConnected && o.focus) o.focus({ preventScroll: true }); }; rendre();
    if (D.fullscreenElement) D.addEventListener("fullscreenchange", rendre, { once: true }); // en plein écran le reste de la page est inerte : focus rendu à la sortie
    d.dispatchEvent(new CustomEvent("ferme"));
  });
  return d;
}
function ouvrirDlg(d, depuis, bouton) {
  d._origine = depuis && depuis.focus ? depuis : D.activeElement; d._bouton = bouton || null;
  if (bouton) bouton.setAttribute("aria-expanded", "true");
  if (!d.open) d.showModal();
  remonterCurseur();
}
function piege(e, boite) {
  var f = [].slice.call(boite.querySelectorAll("button, a[href], input, select, [tabindex='0']")).filter(function (x) { return x.offsetParent !== null && !x.disabled; });
  if (!f.length) return;
  if (e.shiftKey && D.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && D.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
}

/* Roue des thèmes */
var roue = null;
function majRoue() {
  if (!roue) return;
  var a = ambianceActive(), cam = lire("cameleon") === "1";
  roue.querySelectorAll(".orbe").forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute("data-amb") === a[0])); });
  roue.querySelectorAll(".segment button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === a[1])); });
  $("roue-cameleon").setAttribute("aria-checked", String(cam));
  apercuRoue(a[0]);
}
function apercuRoue(slug) {
  var a = A.l[slug]; if (!a || !roue) return;
  var c = roue.querySelector(".roue-coeur"); c.style.setProperty("--o1", a.g[0]); c.style.setProperty("--o2", a.g[1]);
  roue.querySelector(".roue-nom").textContent = a.n;
}
function construireRoue() {
  var n = A.ordre.length, nbD = A.ordre.filter(function (k) { return A.l[k].p; }).length, nbI = n - nbD, h = "";
  A.ordre.forEach(function (slug, k) {
    var a = A.l[slug], dehors = !!a.p, j = dehors ? k : k - nbD, nb = dehors ? nbD : nbI, ang = j / nb * 360 + (dehors ? 0 : 180 / nb) - 90;
    h += "<button type=\"button\" class=\"orbe " + (dehors ? "dehors" : "dedans") + "\" data-amb=\"" + slug + "\" style=\"--a:" + ang.toFixed(2) + "deg;--o1:" + a.g[0] + ";--o2:" + a.g[1] +
      "\" aria-label=\"" + esc(a.n) + "\" aria-pressed=\"false\"></button>";
  });
  roue = dialogue("roue", "roue-titre", "<div class=\"roue-boite\">" + FERMER +
    "<h2 id=\"roue-titre\" class=\"dlg-titre\">Thèmes <small>" + nbD + " palettes (dehors) et " + nbI + " graines (dedans) × jour / nuit</small></h2>" +
    "<div class=\"roue-cercle\"><div class=\"roue-coeur\" aria-hidden=\"true\"></div><div class=\"roue-anneau\">" + h + "</div></div>" +
    "<div class=\"roue-commandes\"><p class=\"roue-nom\" aria-live=\"polite\"></p>" +
    "<div class=\"segment\" role=\"group\" aria-label=\"Clarté\">" + [["jour", "☀ Jour"], ["nuit", "☾ Nuit"], ["auto", "◑ Auto"]].map(function (m) { return "<button type=\"button\" data-mode=\"" + m[0] + "\" aria-pressed=\"false\">" + m[1] + "</button>"; }).join("") + "</div>" +
    "<button type=\"button\" class=\"interrupteur\" role=\"switch\" id=\"roue-cameleon\" aria-checked=\"false\"><i aria-hidden=\"true\"></i>Caméléon : chaque pièce prend sa couleur</button>" +
    "<button type=\"button\" class=\"bouton\" id=\"roue-hasard\">⚄ Au hasard</button></div></div>");
  roue.addEventListener("click", function (e) {
    var o = e.target.closest(".orbe"), m = e.target.closest(".segment button");
    if (o) { var r = o.getBoundingClientRect(), s = o.getAttribute("data-amb"); changerAmbiance(s, ambianceActive()[1], r.left + r.width / 2, r.top + r.height / 2); toast("Thème «\xa0" + A.l[s].n + "\xa0»", A.l[s].g[0]); return; }
    if (m) { var rm = m.getBoundingClientRect(); changerAmbiance(null, m.getAttribute("data-mode"), rm.left + rm.width / 2, rm.top + rm.height / 2); return; }
    if (e.target.closest("#roue-cameleon")) { basculerCameleon(); return; }
    if (e.target.closest("#roue-hasard")) { var h2 = A.ordre[Math.floor(Math.random() * A.ordre.length)]; changerAmbiance(h2, ambianceActive()[1]); roue.querySelector(".orbe[data-amb=\"" + h2 + "\"]").focus(); }
  });
  var survol = function (e) { var o = e.target.closest && e.target.closest(".orbe"); if (o) apercuRoue(o.getAttribute("data-amb")); };
  roue.addEventListener("mouseover", survol); roue.addEventListener("focusin", survol);
  roue.querySelector(".roue-cercle").addEventListener("mouseleave", function () { apercuRoue(ambianceActive()[0]); });
  roue.addEventListener("keydown", function (e) {
    var os = [].slice.call(roue.querySelectorAll(".orbe")), i = os.indexOf(D.activeElement);
    if (i >= 0 && /^(Arrow(Right|Down|Left|Up)|Home|End)$/.test(e.key)) {
      e.preventDefault();
      os[e.key === "Home" ? 0 : e.key === "End" ? os.length - 1 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + os.length) % os.length].focus();
    }
  });
}
function basculerCameleon() { ecrire("cameleon", lire("cameleon") === "1" ? "0" : "1"); var v = window.ambianceVoulue(); changerAmbiance(v[0], v[1], null, null, false); toast("Caméléon " + (lire("cameleon") === "1" ? "actif" : "coupé")); }
function ouvrirRoue() {
  if (!roue) construireRoue();
  majRoue(); ouvrirDlg(roue, $("btn-ambiances"), $("btn-ambiances"));
  (roue.querySelector(".orbe[aria-pressed=\"true\"]") || roue.querySelector(".orbe")).focus({ preventScroll: true });
}
function fermerRoue() { if (roue && roue.open) roue.close(); }

/* Galaxie des sites (« ✦ Mes sites ») */
var gx = null;
function surBureau(p) { return /^[a-z][a-z0-9+.-]*:/i.test(p) ? p : BUREAU + String(p).split("/").map(encodeURIComponent).join("/"); }
console.assert(surBureau("file:///I:/a%20b") === "file:///I:/a%20b" && surBureau("x y/z") === BUREAU + "x%20y/z", "site.js : surBureau");
function relatif(date) {
  var j = Math.round((new Date(date + "T00:00:00") - new Date(new Date().toDateString())) / 864e5);
  try { return new Intl.RelativeTimeFormat("fr", { numeric: "auto" }).format(j, "day"); } catch (e) { return date; }
}
function carteSite(s, ici, k) {
  var nouveau = s.date && (Date.now() - new Date(s.date + "T00:00:00").getTime()) < 7 * 864e5;
  var img = s.apercu ? "<img src=\"" + esc(surBureau(s.apercu)) + "\" alt=\"\" loading=\"lazy\" decoding=\"async\">" : "<span class=\"gx-vide\" aria-hidden=\"true\">✦</span>";
  return "<li style=\"--k:" + Math.min(k, 30) + "\"><a class=\"gx-carte" + (ici ? " ici" : "") + "\" href=\"" + esc(surBureau(s.chemin) + "/index.html") + "\"" + (ici ? " aria-current=\"page\"" : "") + ">" +
    "<span class=\"gx-apercu\">" + img + "</span><span class=\"gx-titre\">" + esc(s.titre) + "</span>" +
    "<span class=\"gx-meta\">" + (s.medias != null ? esc((+s.medias).toLocaleString("fr-FR")) + " médias ·\xa0" : "") + esc(s.date ? relatif(s.date) : "") + "</span>" +
    (nouveau ? "<span class=\"gx-badge\">Nouveau</span>" : "") + (ici ? "<span class=\"gx-ici\">Vous êtes ici</span>" : "") + "</a></li>";
}
function remplirGalaxie() {
  var reg = window.SITES_PASCAL, zone = gx.querySelector(".gx-liste"), info = gx.querySelector(".gx-info");
  if (!reg || !reg.sites) { zone.innerHTML = ""; info.textContent = "Registre des sites introuvable : lancez actualiser_sites.py"; return; }
  var q = sansAccent(gx.querySelector("#gx-recherche").value), tri = gx.querySelector("#gx-tri").value, ici = new URL(R, location.href).href;
  var l = reg.sites.filter(function (s) { return sansAccent(s.titre + " " + s.chemin).indexOf(q) >= 0; });
  l.sort(tri === "nom" ? function (a, b) { return a.titre.localeCompare(b.titre, "fr"); } : function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
  zone.innerHTML = l.map(function (s, k) { return carteSite(s, new URL(surBureau(s.chemin) + "/", location.href).href === ici, k); }).join("");
  info.textContent = l.length + " site" + (l.length > 1 ? "s" : "") + " sur " + reg.sites.length + (reg.maj ? " ·\xa0registre du " + reg.maj.replace(/(\d+)-(\d+)-(\d+)T(\d+:\d+).*/, "$3/$2/$1 à $4") : "");
}
function ouvrirGalaxie(depuis) {
  if (!gx) {
    gx = dialogue("galaxie", "gx-titre", "<div class=\"gx-boite\">" + FERMER + "<h2 id=\"gx-titre\" class=\"dlg-titre\">✦ Mes sites</h2>" +
      "<div class=\"gx-outils\"><label>Rechercher <input id=\"gx-recherche\" type=\"search\" autocomplete=\"off\"></label>" +
      "<label>Trier <select id=\"gx-tri\"><option value=\"date\">par date</option><option value=\"nom\">par nom</option></select></label></div>" +
      "<p class=\"gx-info\" aria-live=\"polite\"></p><ul class=\"gx-liste\"></ul></div>");
    gx.querySelector("#gx-recherche").addEventListener("input", remplirGalaxie);
    gx.querySelector("#gx-tri").addEventListener("change", remplirGalaxie);
    gx.addEventListener("keydown", function (e) {
      var cartes = [].slice.call(gx.querySelectorAll(".gx-carte")), i = cartes.indexOf(D.activeElement);
      if (i >= 0 && /^Arrow(Right|Down|Left|Up)$/.test(e.key)) { e.preventDefault(); cartes[(i + (/Right|Down/.test(e.key) ? 1 : -1) + cartes.length) % cartes.length].focus(); }
    });
    gx.addEventListener("mousemove", function (e) { // parallaxe
      if (reduit()) return;
      var dx = (e.clientX / innerWidth - 0.5) * 14, dy = (e.clientY / innerHeight - 0.5) * 14;
      gx.style.setProperty("--gx", dx.toFixed(1) + "px"); gx.style.setProperty("--gy", dy.toFixed(1) + "px");
    });
  }
  remplirGalaxie(); ouvrirDlg(gx, depuis || $("btn-mes-sites"));
  gx.querySelector("#gx-recherche").focus();
}

/* Console de bord (Ctrl+K, « / », ⌘) : recherche floue + commandes en français */
var cs = null, csSel = 0, csRes = [], NOMS = null;
function aller(page) { naviguer(new URL(R + page, location.href).href, couleurDe(), innerWidth / 2, innerHeight / 2); }
function commandes() { // faire : une fonction, ou la page où aller
  function clarte(m) { return function () { changerAmbiance(null, m); }; }
  var c = [
    ["☾", "nuit", "Passer en nuit", clarte("nuit")],
    ["☀", "jour", "Passer en jour", clarte("jour")],
    ["◑", "auto", "Suivre le système (jour / nuit)", clarte("auto")],
    ["◐", "thèmes", "Ouvrir la roue des thèmes", ouvrirRoue],
    ["⚄", "hasard", "Une pièce au hasard", hasard],
    ["♫", "musique", "Ouvrir le lecteur en fenêtre", function () { fenetre("musique.html", "lecteurPascal", "width=420,height=640"); }],
    ["⌂", "accueil", "Aller à l’accueil", "index.html"],
    ["✦", "carte", "La carte des ressemblances", "pages/carte.html"],
    ["✎", "poinçon", "Le poinçon : graver un texte sur un bouton", "pages/poincon.html"],
    ["◉", "tourbillon", "Le tourbillon des pièces", "index.html#four"],
    ["▦", "mur", "Le mur des émaux", "index.html#mur"],
    ["◎", "écoute", "La salle d’écoute", "pages/ecoute.html"],
    ["✺", "spectacle", "Spectacle plein écran", function () { if (window.EFFETS && EFFETS.spectacle) EFFETS.spectacle.ouvrir(); }],
    ["◌", "veille", "Lancer la veille du four", function () { if (window.EFFETS && EFFETS.veille && EFFETS.veille.lancer) EFFETS.veille.lancer(); else aller("index.html"); }],
    ["◈", "caméléon", "Caméléon : activer ou couper", basculerCameleon],
    ["♪", "son", "Sons d’interface : activer ou couper", function () { if (window.EFFETS && EFFETS.sons) EFFETS.sons.basculer(); }],
    ["✦", "mes sites", "Ouvrir la galaxie des sites", ouvrirGalaxie]
  ].map(function (t) { return { ico: t[0], cle: t[1], lib: t[2], faire: t[3], cmd: true }; });
  FAM.forEach(function (f) { c.push({ ico: "▦", cle: "famille " + f[1].toLowerCase(), lib: "Famille «\xa0" + f[1] + "\xa0»", cmd: true, couleur: f[3], faire: "pages/" + f[0] + "-01.html" }); });
  A.ordre.forEach(function (k) { c.push({ ico: "●", cle: "thème " + A.l[k].n.toLowerCase(), lib: "Thème «\xa0" + A.l[k].n + "\xa0»", cmd: true, couleur: A.l[k].g[0], faire: function () { changerAmbiance(k, ambianceActive()[1]); toast("Thème «\xa0" + A.l[k].n + "\xa0»", A.l[k].g[0]); } }); });
  POLICES.forEach(function (p, i) { c.push({ ico: "Aa", cle: "police " + p[0].toLowerCase(), lib: "Police " + p[0], cmd: true, faire: function () { ecrire("police", p[0]); appliquerPolice(i); toast("Police : " + p[0]); } }); });
  c.forEach(function (x) { var p = x.faire; if (typeof p === "string") x.faire = function () { aller(p); }; });
  return c;
}
var CMDS = null;
function damerau1(a, b) { // distance de Damerau-Levenshtein ≤ 1 ?
  if (a === b) return true;
  var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
console.assert(damerau1("tronconneuse", "troncoonneuse") && damerau1("orgae", "orage") && !damerau1("pluie", "plage"), "site.js : damerau1");
function score(q, t) { // → [score, positions] ; sous-chaîne > sous-séquence ; null si aucun
  var i = t.indexOf(q);
  if (i >= 0) { var p = []; for (var k = 0; k < q.length; k++) p.push(i + k); return [1000 - i * 2 + (i === 0 || t[i - 1] === " " ? 200 : 0) - t.length * 0.5, p]; }
  var pos = [], j = 0, s = 0, suite = 0;
  for (var c = 0; c < t.length && j < q.length; c++) if (t[c] === q[j]) { pos.push(c); suite = pos.length > 1 && pos[pos.length - 2] === c - 1 ? suite + 1 : 0; s += 10 + suite * 8 + (c === 0 || t[c - 1] === " " ? 12 : 0); j++; }
  s -= t.length * 0.5; return j === q.length ? [s < 900 ? s : 1000 - 90000 / s, pos] : null; // lâche : sous 1000
}
console.assert(score("pluie", "pluie et orage")[0] > score("plie", "pluie et orage")[0], "site.js : score");
function historique() { try { return JSON.parse(lire("console") || "[]"); } catch (e) { return []; } }
function chercher(q) {
  var res = [];
  if (!CMDS) CMDS = commandes();
  if (!q) {
    var hist = historique();
    hist.forEach(function (h) { var c = CMDS.filter(function (x) { return x.cle === h; })[0]; if (c) res.push({ o: c, pos: [] }); else if (PAR_ID[h]) res.push({ o: PAR_ID[h], pos: [] }); });
    return res.concat(CMDS.slice(0, 15).filter(function (c) { return hist.indexOf(c.cle) < 0; }).map(function (c) { return { o: c, pos: [] }; }));
  }
  var qn = sansAccent(q.trim()), hex = /^#?([0-9a-f]{6})$/.exec(qn);
  CMDS.forEach(function (c) { var s = score(qn, sansAccent(c.cle)); if (s) res.push({ o: c, pos: [], s: s[0] + ([qn, qn + "s"].indexOf(sansAccent(c.cle)) >= 0 ? 2000 : 400) }); });
  if (hex) { // couleur : les pièces dont une dominante est la plus proche
    ICONES.forEach(function (i) { var d = Math.min(dist2(hex[1], i.c1), dist2(hex[1], i.c2), dist2(hex[1], i.c3)); res.push({ o: i, pos: [], s: 3000 - Math.sqrt(d) }); });
    res.sort(function (a, b) { return b.s - a.s; }); return res.slice(0, 40);
  }
  if (!NOMS) NOMS = ICONES.map(function (i) { return sansAccent([i.nom, i.fichier.replace(/[_.-]+/g, " "), famille(i), i.nb > 1 ? "animé" : ""].join(" · ")); }).concat(MUSIQUES.map(function (m) { return sansAccent(m.nom); }));
  var num = /^(n°\s*)?(\d{1,5})$/.exec(qn), tousMots = qn.split(/\s+/), mots = qn.split(/\s+/).filter(function (m) { return m.length >= 5; }), tous = ICONES.concat(MUSIQUES);
  tous.forEach(function (i, k) {
    if (num && !i.musique && String(i.num) === num[2]) { res.push({ o: i, pos: [], s: 5000 }); return; }
    var r = score(qn, NOMS[k]);
    if (r && r[0] < 900 && tousMots.length > 1 && tousMots.every(function (m) { return NOMS[k].indexOf(m) >= 0; })) r[0] = 880; // tous les mots, dans n'importe quel ordre
    else if (r && r[0] < 900 && qn.length > 3) r = null; // une sous-séquence lâche dans un texte long n'est pas une réponse
    else if (!r && tousMots.every(function (m) { return NOMS[k].indexOf(m) >= 0; })) r = [880, []];
    if (r) { res.push({ o: i, pos: r[0] === 880 ? [] : r[1], s: (sansAccent(i.nom) === qn ? 2500 : r[0]) + (i.musique ? 60 : 0) }); return; } // titre exact devant les commandes approchantes
    if (mots.length && mots.every(function (m) { return NOMS[k].split(/[\s'’(),:-]+/).some(function (w) { return w.length >= 4 && damerau1(m, w); }); })) res.push({ o: i, pos: [], s: 50 });
  });
  res.sort(function (a, b) { return b.s - a.s; });
  return res.slice(0, 40);
}
function afficherConsole() {
  var q = $("cs-saisie").value, ul = $("cs-liste");
  csRes = chercher(q); csSel = 0;
  ul.innerHTML = csRes.map(function (r, k) {
    var o = r.o, med = !o.cmd;
    var nom = med ? o.nom : o.lib, ico = med ? (o.musique ? "<i class=\"pastille\" aria-hidden=\"true\" style=\"background:" + esc(o.c1) + "\"></i>" : "<img class=\"cs-img\" src=\"" + esc(src(o)) + "\" alt=\"\" width=\"40\" height=\"25\" loading=\"lazy\">") : "<i>" + esc(o.ico) + "</i>";
    var meta = med ? (o.musique ? "musique ·\xa0" + duree(o.d) : famille(o) + " ·\xa0" + degres(o)) : (o.cle.indexOf(" ") < 0 ? o.cle : "");
    return "<li id=\"cs-o" + k + "\" role=\"option\" aria-selected=\"" + (k === 0) + "\" data-k=\"" + k + "\">" + ico + "<span class=\"cs-nom\">" + esc(nom) + "</span><small>" + esc(meta) + "</small></li>";
  }).join("") || "<li role=\"option\" aria-disabled=\"true\" aria-selected=\"false\"><i>∅</i><span>Aucune pièce ne répond. Essayez «\xa0bananes\xa0», «\xa0turbo\xa0», «\xa042\xa0», «\xa0#ff7a1a\xa0», «\xa0nuit\xa0»…</span><small></small></li>";
  $("cs-saisie").setAttribute("aria-activedescendant", csRes.length ? "cs-o0" : "");
  $("cs-compte").textContent = csRes.length + " résultat" + (csRes.length > 1 ? "s" : "");
  surligner();
}
function surligner() { // lettres trouvées : CSS Custom Highlight API, repli <mark>
  var lis = $("cs-liste").querySelectorAll("li[data-k]"), ranges = [];
  lis.forEach(function (li) {
    var r = csRes[+li.getAttribute("data-k")]; if (!r || !r.pos.length) return;
    var span = li.querySelector(".cs-nom"), txt = span.firstChild; if (!txt) return;
    if (window.Highlight && CSS.highlights) r.pos.forEach(function (p) { if (p < txt.length) { var g = new Range(); g.setStart(txt, p); g.setEnd(txt, p + 1); ranges.push(g); } });
    else { var t = txt.textContent; span.innerHTML = t.split("").map(function (ch, i) { return r.pos.indexOf(i) >= 0 ? "<mark>" + esc(ch) + "</mark>" : esc(ch); }).join(""); }
  });
  if (window.Highlight && CSS.highlights) { var h = new Highlight(); ranges.forEach(function (g) { h.add(g); }); CSS.highlights.set("trouve", h); }
}
function choisirConsole(k) {
  var r = csRes[k]; if (!r) return;
  var hist = historique();
  var cle = r.o.cmd ? r.o.cle : r.o.id; hist = [cle].concat(hist.filter(function (h) { return h !== cle; })).slice(0, 8); ecrire("console", JSON.stringify(hist));
  cs._origine = null; cs.close();
  if (r.o.cmd) r.o.faire();
  else voir(r.o);
}
function selection(k) {
  var lis = $("cs-liste").querySelectorAll("li[data-k]"); if (!lis.length) return;
  csSel = (k + lis.length) % lis.length;
  lis.forEach(function (li, i) { li.setAttribute("aria-selected", i === csSel ? "true" : "false"); });
  lis[csSel].scrollIntoView({ block: "nearest" }); $("cs-saisie").setAttribute("aria-activedescendant", lis[csSel].id);
}
function ouvrirConsole(depuis) {
  if (!cs) {
    cs = dialogue("console", "cs-titre", "<div class=\"cs-boite\"><h2 id=\"cs-titre\" class=\"visuellement-cache\">Console de bord</h2>" +
      "<div class=\"cs-champ\"><span aria-hidden=\"true\">⌘</span><input id=\"cs-saisie\" type=\"text\" role=\"combobox\" aria-expanded=\"true\" aria-controls=\"cs-liste\" aria-autocomplete=\"list\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Un titre, une série, un numéro, une #couleur, une commande (nuit, hasard…)\" aria-label=\"Commande ou recherche\"></div>" +
      "<ul id=\"cs-liste\" role=\"listbox\" aria-label=\"Résultats\"></ul><p class=\"cs-aide\"><span id=\"cs-compte\" aria-live=\"polite\"></span> ·\xa0↑ ↓ pour choisir ·\xa0Entrée pour lancer ·\xa0Échap pour fermer</p></div>");
    var inp = $("cs-saisie");
    inp.addEventListener("input", afficherConsole);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); selection(csSel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selection(csSel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); choisirConsole(csSel); }
    });
    $("cs-liste").addEventListener("click", function (e) { var li = e.target.closest("li[data-k]"); if (li) choisirConsole(+li.getAttribute("data-k")); });
  }
  $("cs-saisie").value = ""; afficherConsole();
  ouvrirDlg(cs, depuis || D.activeElement, $("btn-console")); $("cs-saisie").focus();
}

/* Clics délégués (survivent au innerHTML de menu.js) */
function surClic(e) {
  var c = e.target.closest ? e.target.closest("button, a") : null;
  if (!c) return;
  switch (c.id) {
    case "btn-musique": case "btn-musique-page": fenetre("musique.html", "lecteurPascal", "width=420,height=640"); return;
    case "btn-police": {
      var i = (indicePolice() + 1) % POLICES.length;
      ecrire("police", POLICES[i][0]); appliquerPolice(i);
      c.classList.remove("morph"); void c.offsetWidth; c.classList.add("morph"); toast("Police : " + POLICES[i][0]); return;
    }
    case "btn-ambiances": if (roue && roue.open) fermerRoue(); else ouvrirRoue(); return;
    case "btn-console": ouvrirConsole(c); return;
    case "btn-hasard": hasard(c); return;
    case "btn-spectacle": if (window.EFFETS && EFFETS.spectacle) EFFETS.spectacle.ouvrir(c); return;
    case "btn-mes-sites": e.preventDefault(); ouvrirGalaxie(c); return;
  }
  if (c.hasAttribute("data-copier")) { copier(c.getAttribute("data-copier"), c.getAttribute("data-quoi")); return; }
  if (c.hasAttribute("data-adopter")) {
    var s = c.getAttribute("data-adopter"), r = c.getBoundingClientRect();
    ecrire("cameleon", "0"); changerAmbiance(s, ambianceActive()[1], r.left + r.width / 2, r.top + r.height / 2);
    toast("Thème adopté : " + (A.l[s] ? A.l[s].n : s), A.l[s] && A.l[s].g[0]);
  }
}
function surTouche(e) {
  var champ = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !e.altKey) { e.preventDefault(); if (cs && cs.open) cs.close(); else ouvrirConsole(); }
  else if (e.key === "/" && !champ && !e.ctrlKey && !e.metaKey && !D.querySelector("dialog[open]")) { e.preventDefault(); ouvrirConsole(); }
}

/* Curseur « goutte d'émail » (univers.md) */
var CAPS = null;

function lumL(c) { var p = [0.2126, 0.7152, 0.0722]; return c.reduce(function (s, x, j) { x /= 255; return s + p[j] * (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); }, 0); }
function versCouleur(h, but, ok) { var c = hexRgb(h), r = hexRgb(but); for (var k = 0; k < 12 && !ok(lumL(c)); k++) c = c.map(function (v, j) { return Math.round(v + (r[j] - v) * 0.2); }); return "#" + c.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
function lumineux(h) { return versCouleur(h, BLANC, function (l) { return l >= 0.24; }); } // lisible sur la nuit
function lisible(h) { return H.getAttribute("data-mode") === "jour" && !D.querySelector("dialog.spectacle[open]") ? versCouleur(h, NUIT, function (l) { return l <= 0.16; }) : lumineux(h); } // lisible sur le fond du moment
console.assert(lumineux("#ffffff") === "#ffffff" && lumineux("#1b1614") !== "#1b1614", "site.js : lumineux");
function libelle(el) {
  var c = el && el.closest ? el.closest("a, button, [role=option], [role=slider], input, select, textarea, summary, audio, canvas#carte, .ruban-piste") : null;
  if (!c) return "";
  if (c.matches("textarea, input:not([type=range]):not([type=color]):not([type=checkbox]):not([type=radio]), select")) return "saisie";
  if (c.hasAttribute("data-copier")) return "⧉ Copier";
  if (c.hasAttribute("download")) return "⇩ Télécharger";
  if (c.classList.contains("orbe")) return "◐ Choisir";
  if (c.matches("[role=slider], input[type=range]")) return "↔ Régler";
  if (c.id === "carte" && !c.getAttribute("data-i")) return "⌖ Sonder";
  if (c.tagName === "AUDIO" || c.id === "btn-musique" || c.classList.contains("son-jouer")) return "♫ Écouter";
  if (c.closest("[data-i]") || c.matches("canvas, .ruban-piste")) return "◉ Regarder";
  if (c.tagName === "A") return "→ Ouvrir";
  return "presse";
}
var remonterCurseur = function () {};
function goutte() {
  if (!MOD.curseur || !window.matchMedia || !matchMedia("(pointer: fine)").matches || matchMedia("(forced-colors: active)").matches) return;
  H.classList.add("curseur-actif");
  function couche(t, id) { var e = D.createElement(t); e.id = id; e.setAttribute("aria-hidden", "true"); return e; }
  var f = couche("div", "pointe"), p = couche("div", "goutte"), al = couche("div", "filets"), cv = couche("canvas", "coulure"), etq = couche("span", "telemetrie");
  var corps = "M0 3C1.6 11 8.5 14.5 8.5 21.5A8.5 8.5 0 0 1-8.5 21.5C-8.5 14.5-1.6 11 0 3Z";
  f.innerHTML = "<svg viewBox=\"-6 -6 12 12\" width=\"12\" height=\"12\" focusable=\"false\"><circle r=\"5\" fill=\"" + NUIT + "\"/><circle r=\"2.6\" fill=\"" + BLANC + "\"/></svg>"; // pointe de pyromètre : son centre est le point visé
  p.innerHTML = "<svg viewBox=\"-14 0 28 34\" width=\"28\" height=\"34\" focusable=\"false\"><defs><linearGradient id=\"gt-couches\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\".5\"/><stop class=\"b\" offset=\".53\"/><stop class=\"b\" offset=\".73\"/><stop class=\"c\" offset=\".76\"/></linearGradient></defs>" +
    "<g><path class=\"gt-nuit\" d=\"" + corps + "\"/><path fill=\"url(#gt-couches)\" d=\"" + corps + "\"/><path class=\"gt-bord\" d=\"" + corps + "\"/><ellipse class=\"gt-lustre\" cx=\"-3.4\" cy=\"18\" rx=\"1.5\" ry=\"3.4\" transform=\"rotate(18 -3.4 18)\"/></g></svg>";
  al.innerHTML = "<svg width=\"100%\" height=\"100%\" focusable=\"false\"><path class=\"ft-nuit\" pathLength=\"1\"/><path class=\"ft-nuit\" pathLength=\"1\"/><path class=\"ft-email\" pathLength=\"1\"/><path class=\"ft-email\" pathLength=\"1\"/></svg>";
  var pendule = p.querySelector("g"), fils = al.querySelectorAll("path");
  // calque popover (couche du dessus) remonté sur chaque fenêtre : curseur toujours visible, survol effacé
  var k = couche("div", "calque-curseur"), pop = HTMLElement.prototype.hasOwnProperty("popover");
  k.append(cv, al, p, etq, f); D.body.appendChild(k);
  remonterCurseur = function () { sur = null; viser(null); if (!pop || !k.isConnected) return; if (k.matches(":popover-open")) k.hidePopover(); k.showPopover(); };
  if (pop) { k.popover = "manual"; k.showPopover(); } D.addEventListener("fullscreenchange", remonterCurseur);
  var ctx = cv.getContext("2d"), mx = -100, my = -100, x = -100, y = -100, boucle = false, calme = 0, sur = null, iSur = null, icSur = null, cible = null, cols = [], taillee = "";
  var ang = 0, va = 0, etire = 1, ve = 0, perles = [], fentes = [], px = -100, py = -100, avant = 0;
  function taille() { var r = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
  taille(); addEventListener("resize", taille);
  function actif() { return !REDUIT && !H.classList.contains("effets-reduits"); }
  function teinter(c) { if (c.join() === cols.join()) return; cols = c; for (var j = 0; j < 3; j++) p.style.setProperty("--v" + (j + 1), c[j]); [al, etq].forEach(function (e) { e.style.setProperty("--v1", lumineux(c[3])); }); }
  function lancer() { calme = 0; if (!boucle) { boucle = true; avant = performance.now(); requestAnimationFrame(pas); } }
  function braise(u) { return u < 0.25 ? "#ffe9a8" : u < 0.5 ? "#ffb02e" : u < 0.75 ? "#e3261c" : "#7a130a"; } // une perle refroidit : jaune, orange, rouge, rouge sombre
  function filer(w, h) { var m = w / 2, g = "M" + m + " 1H14Q1 1 1 14V" + (h - 14) + "Q1 " + (h - 1) + " 14 " + (h - 1) + "H" + m, d = "M" + m + " 1H" + (w - 14) + "Q" + (w - 1) + " 1 " + (w - 1) + " 14V" + (h - 14) + "Q" + (w - 1) + " " + (h - 1) + " " + (w - 14) + " " + (h - 1) + "H" + m; fils.forEach(function (c, j) { c.setAttribute("d", j % 2 ? d : g); }); }
  function pas(t) {
    var dt = Math.min(0.04, (t - avant) / 1000) || 0.016, am = REDUIT ? 1 : 0.42, dx = (mx - x) * am, dy = (my - y) * am, v = Math.hypot(dx, dy); avant = t; x += dx; y += dy;
    if (actif()) { // pendule amorti : la goutte pend, se balance et s'étire
      va += (-ang * 190 - va * 9 + Math.max(-60, Math.min(60, dx)) * 46) * dt; ang += va * dt; ve += ((1 + Math.min(0.55, v * 0.03) - etire) * 260 - ve * 15) * dt; etire += ve * dt;
    } else { ang = 0; etire = 1; va = ve = 0; }
    pendule.setAttribute("transform", "rotate(" + Math.max(-75, Math.min(75, ang)).toFixed(1) + ") scale(" + (1 / Math.sqrt(Math.max(0.6, etire))).toFixed(3) + " " + etire.toFixed(3) + ")");
    p.style.transform = "translate(" + mx + "px," + my + "px)";
    etq.style.transform = "translate(" + Math.max(4, Math.min(x + 20, innerWidth - etq.offsetWidth - 8)).toFixed(1) + "px," + Math.min(y + 40, innerHeight - 34).toFixed(1) + "px)";
    ctx.clearRect(0, 0, innerWidth, innerHeight); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (actif() && p.classList.contains("visible") && Math.hypot(mx - px, my - py) > 16) { px = mx; py = my; perles.push({ x: mx, y: my + 24, vx: dx * 1.5, vy: 10 + Math.random() * 40, t: t, r: 1.8 + Math.random() * 2.6 }); if (perles.length > 90) perles.shift(); }
    perles = perles.filter(function (g) { var u = Math.max(0, (t - g.t) / 720); if (u >= 1) return false; // coulure : les perles tombent sous leur poids
      g.vy += 900 * dt; g.x += g.vx * dt; g.y += g.vy * dt; ctx.globalAlpha = Math.min(1, (1 - u) * 2.2); ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r * (1 - u * 0.4), g.r * (1 + Math.min(0.9, g.vy / 700)), 0, 0, 6.2832); ctx.fillStyle = braise(u); ctx.strokeStyle = NUIT; ctx.lineWidth = 1.4; ctx.stroke(); ctx.fill(); return true; });
    fentes = fentes.filter(function (g) { var u = Math.max(0, (t - g.t) / 820); if (u >= 1) return false; // tressaillage : la craquelure court, puis s'efface
      var n = Math.min(g.pts.length - 1, u * 5 * (g.pts.length - 1)), e = Math.floor(n); ctx.globalAlpha = Math.min(1, (1 - u) * 1.8); ctx.beginPath(); ctx.moveTo(g.pts[0][0], g.pts[0][1]);
      for (var j = 1; j <= e; j++) ctx.lineTo(g.pts[j][0], g.pts[j][1]);
      if (e < g.pts.length - 1) ctx.lineTo(g.pts[e][0] + (g.pts[e + 1][0] - g.pts[e][0]) * (n - e), g.pts[e][1] + (g.pts[e + 1][1] - g.pts[e][1]) * (n - e));
      ctx.strokeStyle = NUIT; ctx.lineWidth = 4.4; ctx.stroke(); ctx.strokeStyle = g.c; ctx.lineWidth = 2; ctx.stroke(); return true; });
    ctx.globalAlpha = 1;
    if (cible) { var r = cible.getBoundingClientRect(), w = Math.round(r.width) + 8, h = Math.round(r.height) + 8; al.style.transform = "translate(" + (r.left - 4) + "px," + (r.top - 4) + "px)"; if (taillee !== w + "," + h) { taillee = w + "," + h; al.style.width = w + "px"; al.style.height = h + "px"; filer(w, h); } }
    calme = v < 0.2 && Math.abs(va) < 1 && Math.abs(ang) < 0.4 && !perles.length && !fentes.length ? calme + 1 : 0;
    if (calme < 12) requestAnimationFrame(pas); else boucle = false;
  }
  function viser(t) {
    if (D.querySelector("dialog[open]") && !(t && t.closest("dialog[open]"))) t = null; // hors du dialogue : inerte
    var lib = libelle(t), el = t && t.closest ? t.closest("[data-i], [data-son]") : null, i = null;
    if (el) { var n = el.getAttribute("data-i"); i = n ? icone(+n) : el.hasAttribute("data-son") ? son(el.getAttribute("data-son")) : null; }
    icSur = i; teinter(i ? [i.c1, i.c2, i.c3, i.vif || i.c1] : ["#ff7a1a", FEU, "#e3261c", "#ff7a1a"]); // les vraies couleurs de la pièce : le liseré ivoire et nuit garde la goutte visible
    var saisie = lib === "saisie", act = lib && lib !== "presse" && !saisie ? lib : "", txt = act;
    f.classList.toggle("saisie", saisie); p.classList.toggle("saisie", saisie); p.classList.toggle("presse", !!lib && !saisie);
    if (i && i.musique) txt = (act || "♫ Écouter") + " · " + i.nom.slice(0, 26) + " · " + duree(i.d);
    else if (i && (lib || el)) txt = (act || "◉ Regarder") + " · " + i.nom + " · " + degres(i);
    etq.textContent = txt; etq.classList.toggle("visible", !!txt && !saisie);
    var c = t && t.closest ? t.closest(".piece, .piste, .porte, .gx-carte") : null;
    if (c !== cible) { cible = c; taillee = ""; al.classList.remove("actif"); if (c) { void al.offsetWidth; al.classList.add("actif"); } }
  }
  function cacher() { [p, f, etq].forEach(function (z) { z.classList.remove("visible"); }); al.classList.remove("actif"); cible = null; sur = null; }
  D.addEventListener("mousemove", function (e) {
    if (!p.classList.contains("visible")) { x = px = mx = e.clientX; y = py = my = e.clientY; p.classList.add("visible"); f.classList.add("visible"); }
    if (Math.hypot(e.clientX - mx, e.clientY - my) > 260) { x = px = e.clientX; y = py = e.clientY; }
    mx = e.clientX; my = e.clientY;
    f.style.transform = p.style.transform = "translate(" + mx + "px," + my + "px)"; // la pointe ne traîne jamais
    var n = e.target.getAttribute && e.target.getAttribute("data-i");
    if (e.target !== sur || n !== iSur) { sur = e.target; iSur = n; viser(sur); }
    lancer();
  }, { passive: true });
  addEventListener("scroll", function () { if (sur) viser(sur); lancer(); }, { passive: true });
  D.addEventListener("mouseout", function (e) { if (!e.relatedTarget) cacher(); });
  D.addEventListener("mousedown", function (e) {
    if (e.button !== 0 || !actif() || (e.target.closest && e.target.closest("input, textarea, select"))) return;
    var nb = 7 + Math.floor(Math.random() * 5), t = performance.now();
    for (var n = 0; n < nb; n++) { var a = (n + Math.random() * 0.7) / nb * 6.2832, qx = e.clientX, qy = e.clientY, pts = [[qx, qy]], s = 3 + Math.floor(Math.random() * 3); while (s--) { a += (Math.random() - 0.5) * 1.1; var l = 9 + Math.random() * 15; qx += Math.cos(a) * l; qy += Math.sin(a) * l; pts.push([qx, qy]); } fentes.push({ pts: pts, t: t, c: n % 2 ? FEU : BLANC }); }
    lancer();
  });
  viser(null);
  CAPS = { element: p, centre: f, calque: k, perles: function () { return perles.length; }, craquelures: function () { return fentes.length; }, couleurs: function () { return cols.slice(); }, balance: function () { return [ang, etire]; },
    etiquette: function () { return etq.classList.contains("visible") ? etq.textContent : ""; }, contour: function () { return al.classList.contains("actif"); }, icone: function () { return icSur && icSur.id; } };
}

/* Ruban de coulures : une goutte d'émail par image, aussi longue que sa température ; un seul arrêt de tabulation */
function ruban() {
  var f = D.querySelector("footer.ruban");
  if (!f || !MOD.ruban || !ICONES.length) return;
  var n = ICONES.length, PX = 8, W = n * PX, cv = D.createElement("canvas"); cv.width = W; cv.height = 46;
  var ctx = cv.getContext("2d"); ctx.fillStyle = NUIT; ctx.fillRect(0, 0, W, 46);
  ICONES.forEach(function (i, k) {
    var h = 8 + (i.T - 700) / 600 * 30; ctx.fillStyle = i.vif; ctx.fillRect(k * PX, 0, PX, 5); ctx.fillRect(k * PX + 1, 0, PX - 2, h); ctx.beginPath(); ctx.arc(k * PX + PX / 2, h, PX / 2 - 0.5, 0, 6.2832); ctx.fill();
  });
  var url = cv.toDataURL("image/png"), sel = 0;
  f.innerHTML = "<h2 class=\"ruban-titre\">Ruban de coulures ·\xa0" + n.toLocaleString("fr-FR") + " images ·\xa0← → pour parcourir</h2><div class=\"ruban-piste\"><div class=\"ruban-bande\" style=\"--w:" + W + "px;background-image:url(" + url + ")\"></div>" +
    "<span class=\"ruban-marque\" aria-hidden=\"true\"></span><span class=\"ruban-loupe\" aria-hidden=\"true\"><img alt=\"\" width=\"64\" height=\"40\"><b></b></span></div>" +
    "<a class=\"ruban-lien\" data-voir data-i=\"0\" href=\"" + esc(lien(ICONES[0])) + "\">" + esc(ICONES[0].nom) + "</a>";
  var piste = f.querySelector(".ruban-piste"), bande = f.querySelector(".ruban-bande"), loupe = f.querySelector(".ruban-loupe"), lk = f.querySelector(".ruban-lien"), marque = f.querySelector(".ruban-marque");
  function indice(x) { var r = bande.getBoundingClientRect(); return ((Math.floor((x - r.left) / PX) % n) + n) % n; }
  function titre(i) { return "n° " + i.num + " ·\xa0" + i.nom + " ·\xa0" + degres(i); }
  function montrer(k, x) {
    var i = ICONES[k]; loupe.querySelector("img").src = src(i); loupe.querySelector("b").textContent = titre(i);
    loupe.style.setProperty("--x", x + "px"); loupe.style.setProperty("--c", i.gaz); loupe.classList.add("vue");
  }
  piste.addEventListener("mousemove", function (e) { var r = piste.getBoundingClientRect(); montrer(indice(e.clientX), e.clientX - r.left); });
  piste.addEventListener("mouseleave", function () { loupe.classList.remove("vue"); });
  piste.addEventListener("click", function (e) { voir(ICONES[indice(e.clientX)]); });
  function choisir(k) { // clavier : la bande s'arrête sur l'image choisie
    sel = (k + n) % n; var i = ICONES[sel], w = piste.clientWidth;
    lk.href = lien(i); lk.setAttribute("data-i", sel); lk.textContent = titre(i); lk.style.setProperty("--c", i.c1);
    piste.classList.add("arret"); bande.style.transform = "translateX(" + Math.round(w / 2 - sel * PX - PX / 2) + "px)";
    marque.style.setProperty("--c", i.c1); montrer(sel, w / 2);
  }
  lk.addEventListener("keydown", function (e) {
    if (!/^(ArrowRight|ArrowLeft|Home|End)$/.test(e.key)) return;
    e.preventDefault(); var pas_ = e.shiftKey ? 10 : 1;
    choisir(e.key === "Home" ? 0 : e.key === "End" ? n - 1 : sel + (e.key === "ArrowRight" ? pas_ : -pas_));
  });
  lk.addEventListener("focus", function () { choisir(sel); });
  lk.addEventListener("blur", function () { piste.classList.remove("arret"); bande.style.transform = ""; loupe.classList.remove("vue"); });
}

/* Synchronisation entre pages et fenêtres */
addEventListener("storage", function (e) {
  if (e.key === "ambiance" || e.key === "mode" || e.key === "cameleon") { var v = window.ambianceVoulue(); window.appliquerAmbiance(v[0], v[1]); majRoue(); D.dispatchEvent(new CustomEvent("ambiance")); }
  else if (e.key === "police") appliquerPolice(indicePolice());
  else if (e.key === "lecture") etatMusique();
});

window.SITE = {
  R: R, icones: ICONES, musiques: MUSIQUES, icone: icone, son: son, spectre: spectre, bandesA: bandesA, script: script, src: src, chemin: chemin, lien: lien, duree: duree, famille: famille, degres: degres, series: SERIES, rosaceSon: rosaceSon, lumineux: lumineux, lisible: lisible,
  hexRgb: hexRgb, dist2: dist2, esc: esc, sansAccent: sansAccent, couleurDe: couleurDe,
  changerAmbiance: changerAmbiance, ambianceActive: ambianceActive, themeProche: themeProche, appliquerPolice: function (i) { if (POLICES[i]) { ecrire("police", POLICES[i][0]); appliquerPolice(i); } },
  ouvrirRoue: ouvrirRoue, fermerRoue: fermerRoue, ouvrirGalaxie: function () { ouvrirGalaxie($("btn-mes-sites")); }, ouvrirConsole: ouvrirConsole, chercher: chercher,
  dialogue: dialogue, ouvrirDlg: ouvrirDlg, naviguer: naviguer, voir: voir, hasard: hasard, toast: toast, copier: copier, fenetre: fenetre, lire: lire, ecrire: ecrire,
  curseur: function () { return CAPS; }, capacites: CAP, reduit: reduit, REDUIT: REDUIT, FERMER: FERMER
};

function init() {
  reparerMenus();
  if (LECTEUR) { appliquerPolice(indicePolice()); return; }
  dock(); goutte(); inondation(); etatMusique();
  D.addEventListener("click", surClic); D.addEventListener("keydown", surTouche);
  addEventListener("load", reparerMenus); setTimeout(reparerMenus, 800);
  var oisif = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  oisif(ruban); oisif(function () { if (!roue) construireRoue(); }, { timeout: 3000 }); // roue construite d'avance : 1er clic rapide
}
if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
