/* Grand Feu — WebGL2 « tressaillage ». Dans #zone-plaque : la gueule du four. Ailleurs : craquelures incandescentes, ≤ 16 % au-dessus du fond. Repli : aurore CSS. */
(function () {
"use strict";
var D = document, H = D.documentElement, E = window.EFFETS = window.EFFETS || {}, MOD = window.MODULES || {}, cv = D.getElementById("lumiere");
var REDUIT = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches), api = E.lumiere = { mode: "aurore", echelle: 1, ips: 0, couleurs: [], images: 0, fige: false, figer: function () {}, reprendre: function () {} };
function aurore(raison) { H.classList.add("lumiere-aurore"); api.mode = "aurore"; api.raison = raison; }
if (!cv || !MOD.lumiere) { aurore("module absent"); return; }
if (window.matchMedia && (matchMedia("(prefers-contrast: more)").matches || matchMedia("(forced-colors: active)").matches)) { aurore("contraste renforcé"); return; }
if (window.CAPACITES && window.CAPACITES.webgl2 === false) { aurore("WebGL2 absent"); return; }

var VS = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
var FS = [
  "#version 300 es",
  "precision highp float;",
  "uniform vec2 res;uniform float temps,defil,niveau,veille,intens,dpr;uniform vec2 ptr;uniform vec3 clic;",
  "uniform vec3 fond,c1,c2,c3,o1,o2;uniform vec4 zone;uniform float bandes[16];",
  "out vec4 o;",
  "float h1(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}",
  "vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}",
  "float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}",
  "float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*bruit(p);p=p*2.03+1.7;a*=.5;}return v;}",
  // tressaillage : distance au bord de la plus proche cellule de Voronoï ; id = l'écaille
  "float craquele(vec2 p,out float id){vec2 n=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=8.;",
  "  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}",
  "  id=h1(n+mg);md=8.;",
  "  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+h2(n+g)-f,e=r-mr;if(dot(e,e)>1e-5)md=min(md,dot(.5*(mr+r),normalize(e)));}",
  "  return md;}",
  "void main(){",
  "  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);float t=temps,s=min(res.x,res.y),hb=px.y/res.y;",
  "  vec2 zc=zone.xy+zone.zw*.5;float ry=15.*dpr;bool dedans=zone.z>0.&&length(max(abs(px-zc)-zone.zw*.5+ry,0.))<ry;",
  "  float onde=0.;if(clic.z<1.)onde=(1.-clic.z)*exp(-pow((length(px-clic.xy)-clic.z*.7*s)/(.06*s),2.));",
  "  vec3 col;",
  "  if(dedans){", // la gueule du four : toujours de braise ; sa flamme prend les couleurs de la pièce, comme un oxyde colore le feu
  "    vec2 p=vec2(px.x-zc.x,zone.y+zone.w-px.y)/zone.w;const float a=.5,h0=.34;",
  "    float d=p.y<h0?abs(p.x)-a:length(vec2(p.x,p.y-h0))-a,v=.9+.1*sin(t*2.3+sin(t*1.1)*2.);",
  "    float b=bandes[int(clamp((p.x/a*.5+.5)*15.,0.,15.))],n=fbm(vec2(p.x*4.+sin(t*.7+p.y*5.)*.12,p.y*2.6-t*1.25));",
  "    float feu=smoothstep(0.,.62,n*1.15+.42+niveau*.3+b*.35-p.y*1.25-pow(abs(p.x)/a,2.)*.5);",
  "    vec3 k=mix(o1,o2,clamp(p.y*1.5+n*.7-.35,0.,1.));k=clamp(mix(vec3(dot(k,vec3(.333))),k,1.9),0.,1.);k=mix(k,mix(c2,c1,p.y),.42);",
  "    if(d<0.){",
  "      col=vec3(.1,.024,.016)+k*(feu*v*1.15+.1)+vec3(1.,.9,.66)*pow(feu,3.)*.55*(1.-p.y);",
  "      vec2 g=vec2(p.x*26.,p.y*14.-t*1.6);col+=mix(k,vec3(1.,.9,.6),.6)*step(.965,h1(floor(g)))*smoothstep(.24,0.,length(fract(g)-.5))*(1.-p.y);", // braises
  "    }else{", // claveaux de la voûte, puis briques du mur
  "      bool cl=d<.105;float u=p.y<h0?p.y/.115:(h0+atan(p.y-h0,abs(p.x))*a)/.115;",
  "      vec2 m=cl?vec2(u,d/.105):vec2(p.x/.2+.5*mod(floor(p.y/.085),2.),p.y/.085),w=abs(fract(m)-.5);",
  "      float joint=smoothstep(.5,.43,max(w.x,w.y)),r=h1(floor(m)+(cl?7.:0.));",
  "      col=mix(vec3(.07,.022,.018),mix(vec3(.3,.085,.05),vec3(.47,.16,.09),r)*(cl?1.15:.62),joint)*(.75+.5*bruit(px/(4.*dpr)));",
  "      col+=k*exp(-d*6.)*v*(.14+.2*joint)*(1.+niveau);}",
  "    col+=k*onde*.6;col=col/(1.+col*.3);",
  "  }else{", // ailleurs : une croûte d'émail craquelée, voile ≤ intens au-dessus du fond
  "    float id,d=craquele(px/(s*.17)+vec2(0.,defil*1.6),id);",
  "    float ouv=.22+.14*sin(t*.5+id*6.283)+(ptr.x>0.?exp(-length(px-ptr)/(s*.22))*.8:0.)+onde+bandes[int(id*15.99)]*.9+hb*.25;",
  "    float l=.012+.045*ouv,fente=smoothstep(l,l*.25,d)*clamp(.35+ouv,0.,1.)+exp(-d*(16.-7.*min(ouv,1.)))*.34*ouv;",
  "    float fl=fbm(vec2(px.x/s*2.6,hb*2.2-t*.3));float flamme=clamp((fl-(1.-hb)*1.5+.15+niveau*.35)*2.2,0.,1.)*hb;",
  "    float I=clamp(fente+flamme*.7+.1*fbm(px/(s*.3)),0.,1.);",
  "    vec3 lueur=mix(mix(c1,c3,id),c2,clamp(fente*.6+flamme*.5,0.,1.));",
  "    col=mix(fond,lueur,intens*(1.+veille*2.5)*I);",
  "  }",
  "  o=vec4(col,1.);}"
].join("\n");

var gl = null;
try { gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", preserveDrawingBuffer: false }); } catch (e) { gl = null; }
if (!gl) { aurore("contexte WebGL2 refusé"); return; }
var prog, U = {}, buf;
function compiler() {
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var l = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  "res temps defil niveau veille intens dpr ptr clic fond c1 c2 c3 o1 o2 zone bandes".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
}
try { compiler(); } catch (e) { console.warn("lumiere.js : shader refusé", e.message); aurore("shader refusé"); return; }
api.mode = "webgl2"; H.classList.remove("lumiere-aurore");
var dbg = gl.getExtension("WEBGL_debug_renderer_info"); api.rendu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "";

function rgb(h) { h = String(h || "#000000").trim(); if (h.charAt(0) !== "#") { var m = h.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255]; } return [1, 3, 5].map(function (j) { return parseInt(h.substr(j, 2), 16) / 255; }); }
var c1 = [0.89, 0.15, 0.11], c2 = [1, 0.48, 0.1], c3 = [1, 0.82, 0.25], o1 = c2.slice(), o2 = c3.slice(), fond = [0.1, 0.024, 0.016], niv = 0, veil = 0, ptr = [-999, -999], ptrV = [-999, -999], clic = [-999, -999, 9];
var t0 = performance.now(), tFige = REDUIT ? 0 : null, raf = 0, dernier = 0, k = 0, visible = true, echelle = 1, W = 0, Hh = 0;
function lireFond() { fond = rgb(getComputedStyle(H).getPropertyValue("--fond")); }
function taille() {
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5) * echelle;
  W = Math.max(1, Math.round(innerWidth * dpr)); Hh = Math.max(1, Math.round(innerHeight * dpr));
  if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
  api.echelle = echelle;
}
function palier() { var p = E.palier || 0; echelle = p >= 2 ? 0.5 : p === 1 ? 0.75 : 1; taille(); if (api.perdu) return; if (!raf && k) image(performance.now()); if (p >= 3) aurore("garde-fou P3"); else if (api.mode === "aurore" && api.raison === "garde-fou P3") { H.classList.remove("lumiere-aurore"); api.mode = "webgl2"; demarrer(); } }
D.addEventListener("palier", palier);
addEventListener("resize", function () { taille(); if (!raf) image(performance.now()); });
D.addEventListener("pointermove", function (e) { ptr = [e.clientX, e.clientY]; }, { passive: true });
D.addEventListener("pointerdown", function (e) { clic = [e.clientX, e.clientY, 0]; clic.t = performance.now(); }, { passive: true });
D.addEventListener("ambiance", function () { var fin = performance.now() + 700; (function f() { lireFond(); if (!raf && api.mode === "webgl2") image(performance.now()); if (performance.now() < fin) requestAnimationFrame(f); })(); }); // --fond glisse en 500 ms
function vers(a, b, v) { for (var i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * v; }
function image(now) {
  var et = E.etat, t = tFige != null ? tFige : (now - t0) / 1000, dt = Math.min(0.1, (now - (dernier || now)) / 1000);
  if (et) {
    var cs = et.couleurs(), lisse = tFige != null || REDUIT || !k ? 1 : Math.min(1, dt * 6); // fondu des couleurs ≈ 500 ms ; 1re image : couleurs exactes
    vers(c1, rgb(cs[0]), lisse); vers(c2, rgb(cs[1]), lisse); vers(c3, rgb(cs[2] || cs[0]), lisse);
    niv += ((REDUIT ? 0 : et.niveau || 0) - niv) * 0.3; veil += ((et.veille || 0) - veil) * (tFige != null ? 1 : 0.05);
    if (et.clic && et.clic.t > (clic.t || 0)) { clic = [et.clic.x, et.clic.y, 0]; clic.t = et.clic.t; }
    api.couleurs = cs;
    var pl = et.plaque; vers(o1, rgb(pl ? pl.vif : cs[1]), lisse < 1 ? lisse * 0.6 : 1); vers(o2, rgb(pl ? pl.autre : cs[2]), lisse < 1 ? lisse * 0.6 : 1);
  }
  if (!REDUIT) vers(ptrV, ptr, 0.15);
  var z = D.getElementById("zone-plaque"), zr = [0, 0, 0, 0];
  if (z && !(et && et.veille)) { var r = z.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) zr = [r.left, r.top, r.width, r.height]; }
  var sx = W / innerWidth, sy = Hh / innerHeight;
  gl.viewport(0, 0, W, Hh);
  gl.uniform2f(U.res, W, Hh); gl.uniform1f(U.temps, t); gl.uniform1f(U.dpr, sx);
  var hs = D.documentElement.scrollHeight - innerHeight; gl.uniform1f(U.defil, hs > 0 && !REDUIT ? scrollY / hs : 0);
  gl.uniform1f(U.niveau, niv); gl.uniform1f(U.veille, veil); gl.uniform1f(U.intens, 0.16);
  gl.uniform2f(U.ptr, ptrV[0] * sx, ptrV[1] * sy);
  var age = clic.t ? (now - clic.t) / 900 : 9; gl.uniform3f(U.clic, clic[0] * sx, clic[1] * sy, tFige != null ? 9 : age);
  gl.uniform3fv(U.fond, fond); gl.uniform3fv(U.c1, c1); gl.uniform3fv(U.c2, c2); gl.uniform3fv(U.c3, c3);
  gl.uniform4f(U.zone, zr[0] * sx, zr[1] * sy, zr[2] * sx, zr[3] * sy);
  gl.uniform1fv(U.bandes, et && et.niveau && !REDUIT ? et.bandes : new Float32Array(16));
  gl.uniform3fv(U.o1, o1); gl.uniform3fv(U.o2, o2);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  api.images = ++k; dernier = now;
}
var mesures = [];
function boucle(now) {
  raf = 0;
  if (D.hidden || !visible || api.mode !== "webgl2") return;
  var veilleOn = E.etat && E.etat.veille;
  if (!veilleOn || now - dernier >= 32) { // 30 i/s en veille
    image(now);
    mesures.push(now); while (mesures.length && now - mesures[0] > 1000) mesures.shift(); api.ips = mesures.length;
  }
  raf = requestAnimationFrame(boucle);
}
function demarrer() { if (!raf && !api.fige && !REDUIT && api.mode === "webgl2") raf = requestAnimationFrame(boucle); }
D.addEventListener("visibilitychange", function () { if (!D.hidden) demarrer(); });
if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) demarrer(); }).observe(cv);
cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; aurore("contexte perdu"); api.perdu = true; });
cv.addEventListener("webglcontextrestored", function () { try { compiler(); H.classList.remove("lumiere-aurore"); api.mode = "webgl2"; api.perdu = false; taille(); image(performance.now()); demarrer(); palier(); } catch (e) { aurore("restauration impossible"); } });

api.figer = function (t) { api.fige = true; tFige = t; if (raf) cancelAnimationFrame(raf); raf = 0; if (api.mode === "webgl2") image(performance.now()); };
api.reprendre = function () { api.fige = false; tFige = null; demarrer(); };
api.perdre = function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) { x.loseContext(); api.retrouver = function () { x.restoreContext(); }; } };

lireFond(); palier(); taille();
image(performance.now()); // mouvement réduit : image figée, repeinte seulement au défilement (la zone suit sa section) et au changement de thème
if (REDUIT) { api.fige = true; setTimeout(function () { lireFond(); image(performance.now()); }, 300); addEventListener("scroll", function () { if (api.mode === "webgl2") image(performance.now()); }, { passive: true }); } else demarrer();
})();
