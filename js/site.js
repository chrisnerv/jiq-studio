/* JiQ Studio — le site.
   Script simple, sans dépendance ni étape de construction.
   1. Textes et langues   2. Géométrie du Q orbital   3. Le ciel (WebGL 2)   4. La mise en scène   5. Le son   6. La page */
(function () {
  'use strict';

  var racine = document.documentElement;
  var reduit = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var filme = /[?&]film\b/.test(location.search);   // horloge pilotée à la main, pour les contrôles
  var N_ETATS = 5;

  /* ———————————————————————————— 1. Textes et langues ———————————————————————————— */

  var JA = function (s) { return '<span lang="ja">' + s + '</span>'; };
  var TEXTES = {
    fr: {
      'genre': 'Design et logiciels', 'action': 'La suite', 'actionFin': 'Revoir', 'autreLangue': 'English', 'sommaire': 'Sommaire', 'son': 'Son', 'ku': '<span class="ku-long">Rencontrer </span>Kū', 'kuTitre': 'Rencontrer Kū', 'entrer': 'Entrer', 'sonEchec': 'Son indisponible',
      'etiq.0': JA('時空') + ' · jikū · espace-temps', 'etiq.1': 'Le nom', 'etiq.2': JA('時') + ' · ji', 'etiq.3': JA('空') + ' · kū', 'etiq.4': 'JiQ Studio',
      'titre.2': 'Le temps', 'titre.3': 'L’espace', 'titre.4': 'Bientôt',
      'texte.0.0': 'Studio de logiciels indépendant', 'texte.0.1': 'Des applications pour Windows', 'meta.0': 'Défiler pour la suite',
      'texte.1.0': JA('時空') + ' se lit jikū, l’espace-temps en japonais', 'texte.1.1': 'À l’origine de JiQ Studio',
      'texte.2.0': JA('時') + ' se lit ji', 'texte.2.1': 'Celui que l’on gagne en simplifiant chaque geste',
      'texte.3.0': JA('空') + ' se lit kū', 'texte.3.1': 'Celui que l’on libère en retirant le superflu',
      'texte.4.0': 'Les premières applications arrivent', 'texte.4.1': 'Pour Windows 10 et 11', 'meta.4': '© 2026 JiQ Studio',
      'rang.0': 'JiQ Studio', 'rang.1': 'Le nom', 'rang.2': 'Le temps', 'rang.3': 'L’espace', 'rang.4': 'Bientôt'
    },
    en: {
      'genre': 'Design and software', 'action': 'Next', 'actionFin': 'Replay', 'autreLangue': 'Français', 'sommaire': 'Contents', 'son': 'Sound', 'ku': '<span class="ku-long">Meet </span>Kū', 'kuTitre': 'Meet Kū', 'entrer': 'Enter', 'sonEchec': 'Sound unavailable',
      'etiq.0': JA('時空') + ' · jikū · space-time', 'etiq.1': 'The name', 'etiq.2': JA('時') + ' · ji', 'etiq.3': JA('空') + ' · kū', 'etiq.4': 'JiQ Studio',
      'titre.2': 'Time', 'titre.3': 'Space', 'titre.4': 'Soon',
      'texte.0.0': 'Independent software studio', 'texte.0.1': 'Applications for Windows', 'meta.0': 'Scroll for more',
      'texte.1.0': JA('時空') + ' reads jikū, space-time in Japanese', 'texte.1.1': 'The origin of JiQ Studio',
      'texte.2.0': JA('時') + ' reads ji', 'texte.2.1': 'The kind you gain by simplifying every gesture',
      'texte.3.0': JA('空') + ' reads kū', 'texte.3.1': 'The kind you free up by removing the superfluous',
      'texte.4.0': 'The first applications are on their way', 'texte.4.1': 'For Windows 10 and 11', 'meta.4': '© 2026 JiQ Studio',
      'rang.0': 'JiQ Studio', 'rang.1': 'The name', 'rang.2': 'Time', 'rang.3': 'Space', 'rang.4': 'Soon'
    }
  };

  var langue = 'fr';
  function lireLangue() {
    var choix = null;
    try { choix = localStorage.getItem('jiq-langue'); } catch (e) {}
    if (choix === 'fr' || choix === 'en') return choix;
    return /^fr\b/i.test(navigator.language || 'fr') ? 'fr' : 'en';
  }
  /* Un grand titre est découpé lettre par lettre : chaque lettre entre et sort à son tour */
  function decouper(el) {
    var texte = el.getAttribute('data-lettres') || el.textContent, n = 0;
    el.setAttribute('data-lettres', texte);
    el.textContent = '';
    var lu = document.createElement('span');
    lu.className = 'lu'; lu.textContent = texte;   // le texte entier, pour les lecteurs d’écran
    el.appendChild(lu);
    texte.split(' ').forEach(function (mot, m) {
      if (m) el.appendChild(document.createTextNode(' '));
      var boite = document.createElement('span');
      boite.className = 'mot'; boite.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(mot, function (c) {
        var l = document.createElement('span');
        l.className = 'l'; l.style.setProperty('--i', n++); l.textContent = c;
        boite.appendChild(l);
      });
      el.appendChild(boite);
    });
  }
  /* Les lettres séparées perdent le crénage de la police : on le remesure paire par paire */
  var CRENAGE = { 'Ti': 0.04 };   // à cette taille, le crénage de la police pose le point du i sur la barre du T : on écarte la paire
  function crener() {
    var c = document.createElement('canvas').getContext('2d'), T = 200;
    c.font = T + 'px Gloock';
    document.querySelectorAll('.noms .mot').forEach(function (mot) {
      var ls = mot.children;
      for (var i = 1; i < ls.length; i++) {
        var a = ls[i - 1].textContent, b = ls[i].textContent;
        if (a.length !== 1 || b.length !== 1) continue;
        var k = CRENAGE[a + b] != null ? CRENAGE[a + b] : (c.measureText(a + b).width - c.measureText(a).width - c.measureText(b).width) / T;
        ls[i].style.marginLeft = Math.abs(k) > 0.0005 ? k.toFixed(4) + 'em' : '';
      }
    });
  }
  var policesPretes = false;
  function appliquerLangue(l) {
    langue = l;
    racine.lang = l;
    var t = TEXTES[l];
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var v = t[el.getAttribute('data-t')];
      if (v == null) return;
      if (el.hasAttribute('data-lettres')) { el.setAttribute('data-lettres', v); decouper(el); }
      else el.innerHTML = v;
    });
    document.querySelectorAll('[data-t-aria]').forEach(function (el) { el.setAttribute('aria-label', t[el.getAttribute('data-t-aria')]); });
    document.querySelectorAll('[data-langue]').forEach(function (b) {
      b.textContent = t.autreLangue;
      b.lang = l === 'fr' ? 'en' : 'fr';
    });
    if (policesPretes) crener();
  }

  /* ———————————————————————————— 2. Géométrie du Q orbital ————————————————————————————
     Le Q orbital est fait de formes simples : un anneau entre deux ellipses, une queue, une étoile, une planète.
     Elles sont calculées ici au lieu d’être dessinées : le logo reste net à toute taille, et sa planète peut suivre l’anneau.
     Le logo lui-même ne se déforme jamais. Planète posée, l’image se superpose au tracé d’origine. */

  var TAU = 2 * Math.PI;
  var CENTRE = [838.5, 613.4];                                   // centre de l’orbite et du spectre
  var AXE_U = [0.891464, -0.453091], AXE_V = [0.453133, 0.891443], APLAT = 0.293006;
  var BOITE = { x: 24, y: 24, w: 1629.07, h: 1296 };             // boîte du tracé
  var EXT = { c: [838.525, 613.422], a: 903.758, b: 264.782, u: [0.891467, -0.453086] };   // bord extérieur de l’anneau
  var INT = { c: [773.969, 610.291], a: 703.504, b: 216.717, u: [0.885899, -0.463878] };   // bord intérieur
  var ETOILE = [763.86, 329], PLANETE = [260.82, 748.63], R_PLANETE = 115.4;
  var REFLET = { c: [26.095, -67.05], a: 20.303, b: 17.904, u: [0.93185, 0.36285] };       // le reflet de la planète
  var QUEUE = { a: [1196.24, 714.82], t: [695.36, 1320], b: [987.78, 834.37], c1: [943.97, 1015.5], c2: [843.8, 1077.86] };

  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function scal(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function versPlan(p) {
    var qx = p[0] - CENTRE[0], qy = p[1] - CENTRE[1];
    return [qx * AXE_U[0] + qy * AXE_U[1], (qx * AXE_V[0] + qy * AXE_V[1]) / APLAT];
  }
  function versTrace(x, y) { return [CENTRE[0] + AXE_U[0] * x + AXE_V[0] * y * APLAT, CENTRE[1] + AXE_U[1] * x + AXE_V[1] * y * APLAT]; }
  function toursDe(p) { var q = versPlan(p), t = Math.atan2(q[1], q[0]) / TAU; return t - Math.floor(t); }
  var DEPART = toursDe(ETOILE), MAISON = toursDe(PLANETE);

  /* Rayon du bord intérieur de l’anneau dans une direction de l’orbite */
  function rayonInterieur(tours) {
    var th = tours * TAU, c = Math.cos(th), s = Math.sin(th);
    var dx = AXE_U[0] * c + AXE_V[0] * APLAT * s, dy = AXE_U[1] * c + AXE_V[1] * APLAT * s;
    var wx = CENTRE[0] - INT.c[0], wy = CENTRE[1] - INT.c[1], u = INT.u, v = [-u[1], u[0]];
    var X = [(wx * u[0] + wy * u[1]) / INT.a, (wx * v[0] + wy * v[1]) / INT.b];
    var D = [(dx * u[0] + dy * u[1]) / INT.a, (dx * v[0] + dy * v[1]) / INT.b];
    var A = D[0] * D[0] + D[1] * D[1], B = X[0] * D[0] + X[1] * D[1], C = X[0] * X[0] + X[1] * X[1] - 1;
    return (-B + Math.sqrt(Math.max(0, B * B - A * C))) / A;
  }
  /* La planète suit le bord intérieur de l’anneau, sans jamais s’en détacher. Elle grossit à peine du côté épais */
  var PROFONDEUR = 0.14;
  var planMaison = versPlan(PLANETE), R_MAISON = Math.sqrt(planMaison[0] * planMaison[0] + planMaison[1] * planMaison[1]);
  var RETRAIT = rayonInterieur(MAISON) - R_MAISON;
  function placePlanete(tours) {
    var th = tours * TAU;
    var e = (1 + PROFONDEUR * Math.sin(th)) / (1 + PROFONDEUR * Math.sin(MAISON * TAU));
    var r = rayonInterieur(tours) - RETRAIT * e;
    return { x: r * Math.cos(th), y: r * Math.sin(th), echelle: e };
  }

  /* Le profil d’une branche de l’étoile, lu le long de chaque axe.
     La branche est une courbe du bout horizontal (254, 0) au bout vertical (0, 305) */
  var BRANCHE = { n: 512, la: 280, lb: 330 };
  function profilEtoile() {
    var N = BRANCHE.n, d = new Float32Array(N * 4), pts = [], n = 6000, i, k;
    for (i = 0; i <= n; i++) { var t = i / n, u = 1 - t; pts.push([254 * u * u * u + 127.02 * u * t * t, 97.56 * u * u * t + 305 * t * t * t]); }
    var g = new Float32Array(N), h = new Float32Array(N);
    for (i = 0, k = n; i < N; i++) {           // g : demi-épaisseur de la branche horizontale à la distance a
      var a = (i + 0.5) / N * BRANCHE.la;
      if (a >= 254) { g[i] = -(a - 254) * (32.52 / 254); continue; }
      while (k > 0 && pts[k - 1][0] < a) k--;
      var p0 = pts[k], p1 = pts[Math.max(0, k - 1)], f = p1[0] === p0[0] ? 0 : (a - p0[0]) / (p1[0] - p0[0]);
      g[i] = p0[1] + (p1[1] - p0[1]) * f;
    }
    for (i = 0, k = 0; i < N; i++) {           // h : demi-épaisseur de la branche verticale à la hauteur b
      var b = (i + 0.5) / N * BRANCHE.lb;
      if (b >= 305) { h[i] = -(b - 305) * (42.34 / 305); continue; }
      while (k < n && pts[k + 1][1] < b) k++;
      var q0 = pts[k], q1 = pts[Math.min(n, k + 1)], e = q1[1] === q0[1] ? 0 : (b - q0[1]) / (q1[1] - q0[1]);
      h[i] = q0[0] + (q1[0] - q0[0]) * e;
    }
    for (i = 0; i < N; i++) {
      var i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
      var pg = (g[i1] - g[i0]) / ((i1 - i0) * BRANCHE.la / N), ph = (h[i1] - h[i0]) / ((i1 - i0) * BRANCHE.lb / N);
      d[i * 4] = g[i]; d[i * 4 + 1] = h[i]; d[i * 4 + 2] = 1 / Math.sqrt(1 + pg * pg); d[i * 4 + 3] = 1 / Math.sqrt(1 + ph * ph);
    }
    return d;
  }

  // Le spectre tournant de JiQ Studio : les 360 teintes du fichier d’origine, une par degré d’orbite
  // Le spectre du fichier du logo, chroma portée à 130 % (OKLCH), puis lissé en OKLab : le dégradé d’origine est fait de segments droits
  // entre neuf repères, et chaque repère dessinait une ligne sur l’anneau. Ramené en douceur dans les couleurs affichables
  var SPECTRE = 'f39d17f49c16f49a16f59816f59716f69516f79416f79216f89016f98f16fa8d17fb8b18fb8a19fc881cfc871ffd8622fd8426fd8329fd822dfd8130fd8033fd7f36fd7e39fd7d3bfd7c3efd7b40fd7a43fd7845fd7747fd7649fd754bfd744dfd734ffd7251fd7153fd7155fd7057fd6f59fd6e5bfd6d5dfd6c5efd6b60fd6a62fd6964fd6866fd6768fd666afd656dfd646ffd6371fd6273fd6175fd6077fd5f79fd5f7bfd5e7dfd5d7ffd5c82fd5b84fd5a86fd5988fd588afd578cfd568efd5590fd5493fd5395fd5297fd5199fd519bfd509dfd4f9ffd4ea1fd4da4fd4ca6fd4ba8fd4aaafd49acfd48aefd47b0fd46b3fd45b5fd44b7fd43b9fd42bbfd40bdfd3ec0fd3cc2fd3ac4fd37c6fd34c9fc31cbfc2dcdfc29cffb25d1fa22d3f91fd5f81dd7f61bd9f51adaf31adcf119ddef19dfee18e1ec18e2ea18e4e818e5e618e7e418e9e218eae018ecde18eedc18efda18f1d818f3d619f4d419f6d21bf7d01cf9cd1ffacb22fac825fbc529fbc32dfcc030fcbd33fcbb36fcb839fcb63bfcb33efcb040fcae42fcab44fca945fca747fca449fca24afc9f4bfc9d4cfc9b4dfc984efc964ffc9450fc9150fc8f51fc8d51fc8a52fc8852fc8653fc8353fc8153fc7f54fc7c54fb7a54fb7855fb7555fb7355fb7155fb6e56fb6c56fb6a56fb6757fb6557fb6357fb6058fb5e58fb5c58fb5a59fb5759fb5559fb535afb515afb4e5bfb4c5bfb4a5cfb485dfb465efb445ffb4360fb4161fb4063fb3e65fb3d67fb3c69fb3b6cfb3a6efb3871fb3774fb3676fc3579fc347cfc337ffc3182fc3085fc2e88fc2d8bfc2b8efc2991fc2695fc2498fc219bfc1e9efc1ba1fc19a4fb17a8fb16abfa16aef916b1f816b4f716b7f617baf517bcf418bff318c1f218c3f019c6ef19c8ee1ac9ec1acbeb1acde91bcee71bcfe51bd1e41bd2e21bd3e01bd4de1bd6dc1bd7da1cd8d81cd9d51cdbd31cdcd11cddcf1ddecc1ddfca1de1c71ee2c51ee3c21fe5c01fe6bd20e7ba21e8b822eab524ebb226ecaf28edac2beea92fefa633f0a337f1a03af29d3ef39a41f39743f49445f49147f48e48f48b48f48948f48648f48348f38047f37e46f37b45f27844f27643f17341f17040f06d3ef06b3def683bef653aee6238ee5f37ed5c35ec5934ec5632eb5330eb502fea4d2dea4a2ce9472be9432ae8402ae73c2ae7392be6352de63230e52e34e42b39e4283fe32545e3224ce22153e21f59e11e60e11d67e01c6de01c73df1c7adf1b80df1b86de1b8bde1b91dd1b96dd1b9cdc1ba1dc1ba6dc1babdb1bb0db1bb5da1bbada1bbfda1bc3d91bc8d91bcdd91bd1d81cd5d81cdad71cddd71ce1d61ce5d61de8d51debd41dedd31defd21ef1d11ef2d01ef3cf1ef4ce1ef5cc1df5cb1df5c91df5c81df5c61df5c51cf5c31cf5c21cf5c01cf5bf1cf5bd1bf5bb1bf5ba1bf4b81bf4b71af4b51af4b31af4b21af4b01af3af19f3ad19f3ab19f3aa19f3a818f3a718f3a518f3a318f3a217f3a017f39f17';
  function fabriquerTeintes() {
    var L = 512, d = new Uint8Array(L * 4), s = [], i, j, k;
    for (i = 0; i < 360; i++) s.push([parseInt(SPECTRE.substr(i * 6, 2), 16), parseInt(SPECTRE.substr(i * 6 + 2, 2), 16), parseInt(SPECTRE.substr(i * 6 + 4, 2), 16)]);
    for (j = 0; j < L; j++) {
      // La teinte k du fichier couvre le degré k : son milieu est à k + 0,5
      var deg = 360 * (j + 0.5) / L - 0.5, k0 = Math.floor(deg), f = deg - k0;
      var c0 = s[(k0 + 360) % 360], c1 = s[(k0 + 361) % 360];
      for (k = 0; k < 3; k++) d[j * 4 + k] = Math.round(c0[k] + (c1[k] - c0[k]) * f);
      d[j * 4 + 3] = 255;
    }
    return d;
  }

  /* ———————————————————————————— 3. Le ciel ————————————————————————————
     Trois dessins par image : les étoiles du fond, la poussière qui suit l’anneau, puis le logo. */

  function nb(x) { var s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(7); return s.indexOf('.') < 0 ? s + '.0' : s; }
  function v2(a) { return 'vec2(' + nb(a[0]) + ', ' + nb(a[1]) + ')'; }
  function v3(a) { return 'vec3(' + nb(a[0]) + ', ' + nb(a[1]) + ', ' + nb(a[2]) + ')'; }
  function normale2(d, vers) { var l = Math.sqrt(d[0] * d[0] + d[1] * d[1]), n = [-d[1] / l, d[0] / l]; return n[0] * vers[0] + n[1] * vers[1] > 0 ? n : [-n[0], -n[1]]; }
  function moins(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  var Q1N = normale2(moins(QUEUE.t, QUEUE.a), moins(QUEUE.b, QUEUE.a)), Q2N = normale2(moins(QUEUE.b, QUEUE.t), moins(QUEUE.a, QUEUE.t)), Q3N = normale2(moins(QUEUE.b, QUEUE.a), moins(QUEUE.t, QUEUE.a));
  var W1 = moins(QUEUE.c1, [(QUEUE.a[0] + QUEUE.t[0]) / 2, (QUEUE.a[1] + QUEUE.t[1]) / 2]), W2 = moins(QUEUE.c2, [(QUEUE.t[0] + QUEUE.b[0]) / 2, (QUEUE.t[1] + QUEUE.b[1]) / 2]);

  var COMMUN =
    'const float TAU = 6.2831853;\n' +
    'const vec2 CENTRE = ' + v2(CENTRE) + ';\n' +
    'const vec2 AXE_U = ' + v2(AXE_U) + ';\n' +
    'const vec2 AXE_V = ' + v2(AXE_V) + ';\n' +
    'const float APLAT = ' + nb(APLAT) + ';\n' +
    'const float DEPART = ' + nb(DEPART) + ';\n' +
    'const vec2 EXT_C = ' + v2(EXT.c) + '; const vec2 EXT_U = ' + v2(EXT.u) + '; const vec2 EXT_V = ' + v2([-EXT.u[1], EXT.u[0]]) + '; const float EXT_A = ' + nb(EXT.a) + '; const float EXT_B = ' + nb(EXT.b) + ';\n' +
    'const vec2 INT_C = ' + v2(INT.c) + '; const vec2 INT_U = ' + v2(INT.u) + '; const vec2 INT_V = ' + v2([-INT.u[1], INT.u[0]]) + '; const float INT_A = ' + nb(INT.a) + '; const float INT_B = ' + nb(INT.b) + ';\n';

  var Q_SOMMETS = '#version 300 es\n' +
    'layout(location = 0) in vec2 aPos;\n' +
    'void main() { gl_Position = vec4(aPos, 0.0, 1.0); }\n';

  var Q_FRAGMENTS = '#version 300 es\n' +
    'precision highp float;\n' +
    'out vec4 sortie;\n' +
    'uniform sampler2D uTeintes;   // le spectre, une teinte par direction de l’orbite\n' +
    'uniform sampler2D uBranche;   // profil d’une branche de l’étoile\n' +
    'uniform vec2 uRes;            // taille de la toile\n' +
    'uniform float uVoile;         // 1 : le logo entier. 0 : effacé, chez Kū\n' +
    'uniform vec2 uOrigine;        // centre de l’orbite à l’écran, y vers le bas\n' +
    'uniform float uZoom;          // pixels par unité du tracé\n' +
    'uniform vec3 uCamX, uCamY, uCamZ;   // inclinaison de la plaque\n' +
    'uniform float uFuite;         // perspective\n' +
    'uniform float uPhase;         // rotation du spectre, en tours\n' +
    'uniform float uFront;         // avancée du tracé d’arrivée, de 0 à 1\n' +
    'uniform vec3 uTete;           // sur l’orbite : angle en tours, force de la tête blanche de l’arrivée, lumière de la planète\n' +
    'uniform vec3 uEtoile;         // échelle, rotation, présence\n' +
    'uniform vec2 uEtoileEtat;     // éclat, rayons\n' +
    'uniform vec4 uPlanete;        // centre sur le tracé, rayon, présence\n' +
    'uniform vec4 uPlaneteEtat;    // éclat, aura, rayon de fusion avec l’anneau, lumière\n' +
    'uniform vec2 uOnde;           // onde partie de l’étoile : rayon, force\n' +
    'uniform float uLueur, uGraine;\n' +
    'uniform vec4 uContour;        // avant l’entrée, le logo au trait : centre et rayon de la planète à sa place, force\n' +
    'uniform float uTrait;         // demi-largeur de ce trait, en pixels\n' +
    COMMUN +
    'const vec2 ETOILE = ' + v2(ETOILE) + ';\n' +
    'const vec2 REFLET = ' + v2(REFLET.c) + '; const vec2 REFLET_U = ' + v2(REFLET.u) + '; const vec2 REFLET_V = ' + v2([-REFLET.u[1], REFLET.u[0]]) + ';\n' +
    'const vec2 QA = ' + v2(QUEUE.a) + '; const vec2 QT = ' + v2(QUEUE.t) + '; const vec2 QB = ' + v2(QUEUE.b) + ';\n' +
    'const vec2 N1 = ' + v2(Q1N) + '; const vec2 N2 = ' + v2(Q2N) + '; const vec2 N3 = ' + v2(Q3N) + ';\n' +
    'const float F1 = ' + nb(W1[0] * Q1N[0] + W1[1] * Q1N[1]) + '; const float F2 = ' + nb(W2[0] * Q2N[0] + W2[1] * Q2N[1]) + ';\n' +
    'const vec3 BLANC = vec3(1.0, 0.985, 0.955);\n' +
    'const float DOUX = 0.012;\n' +
    'vec3 spectre(float tours) { return textureLod(uTeintes, vec2(fract(tours - uPhase), 0.5), 0.0).rgb; }\n' +
    'float orbite(vec2 p) { vec2 q = p - CENTRE; return fract(atan(dot(q, AXE_V) / APLAT, dot(q, AXE_U)) / TAU); }\n' +
    'float passe(float c, float w) { return smoothstep(0.0, DOUX, w * (1.0 + DOUX) - c); }\n' +
    'float hasard(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
    '// part du pixel couverte par un bord : d est la distance au bord en pixels, positive dedans\n' +
    'float couvert(float d) { return clamp(0.5 + d, 0.0, 1.0); }\n' +
    'void main() {\n' +
    '  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);\n' +
    '  // Le logo est une plaque rigide, à peine inclinée : on retrouve le point du tracé que montre ce pixel\n' +
    '  vec2 s = (px - uOrigine) / uZoom;\n' +
    '  vec3 Q = uCamX * s.x + uCamY * s.y;\n' +
    '  vec3 dir = uCamZ + Q * uFuite;\n' +
    '  float t = -Q.z / (abs(dir.z) < 1e-4 ? 1e-4 : dir.z);\n' +
    '  vec2 pl = (Q + dir * t).xy;\n' +
    '  vec2 L = CENTRE + pl;\n' +
    '  vec2 Lx = dFdx(L), Ly = dFdy(L);\n' +
    '  float ech = 1.0 / max(0.5 * (length(Lx) + length(Ly)), 1e-9);   // pixels par unité du tracé\n' +
    '  float visible = smoothstep(-0.999, -0.9, uFuite * t);\n' +
    '  if (dot(pl, pl) > 3.4e6 && uOnde.y < 0.002) discard;\n' +
    '  vec2 ve = L - ETOILE, vp = L - uPlanete.xy;\n' +
    '  float rE2 = dot(ve, ve), lp = length(vp), rp = uPlanete.z;\n' +
    '  float tours = orbite(L);\n' +
    '  float trace = passe(fract(tours - DEPART), uFront);\n' +
    '\n' +
    '  // L’anneau : ce qui est dans l’ellipse extérieure et hors de l’ellipse intérieure\n' +
    '  vec2 qe = L - EXT_C; vec2 me = vec2(dot(qe, EXT_U) / EXT_A, dot(qe, EXT_V) / EXT_B); float ne = max(length(me), 1e-6);\n' +
    '  vec2 ge = (EXT_U * (me.x / EXT_A) + EXT_V * (me.y / EXT_B)) / ne;\n' +
    '  float dExt = (1.0 - ne) / max(length(vec2(dot(Lx, ge), dot(Ly, ge))), 1e-9);\n' +
    '  vec2 qi = L - INT_C; vec2 mi = vec2(dot(qi, INT_U) / INT_A, dot(qi, INT_V) / INT_B); float ni = max(length(mi), 1e-6);\n' +
    '  vec2 gi = (INT_U * (mi.x / INT_A) + INT_V * (mi.y / INT_B)) / ni;\n' +
    '  float dInt = (ni - 1.0) / max(length(vec2(dot(Lx, gi), dot(Ly, gi))), 1e-9);\n' +
    '  float anneau = clamp(couvert(dExt) + couvert(dInt) - 1.0, 0.0, 1.0);\n' +
    '\n' +
    '  // La queue : deux bords à peine courbes, de l’anneau à la pointe\n' +
    '  vec2 a1 = L - QA, a2 = L - QT;\n' +
    '  float u1 = dot(a1, QT - QA) / dot(QT - QA, QT - QA), u2 = dot(a2, QB - QT) / dot(QB - QT, QB - QT);\n' +
    '  float t1 = clamp(u1, 0.0, 1.0), t2 = clamp(u2, 0.0, 1.0);\n' +
    '  float d1 = (dot(a1, N1) - 2.0 * t1 * (1.0 - t1) * F1) / max(length(vec2(dot(Lx, N1), dot(Ly, N1))), 1e-9);\n' +
    '  float d2 = (dot(a2, N2) - 2.0 * t2 * (1.0 - t2) * F2) / max(length(vec2(dot(Lx, N2), dot(Ly, N2))), 1e-9);\n' +
    '  float d3 = dot(a1, N3) / max(length(vec2(dot(Lx, N3), dot(Ly, N3))), 1e-9);\n' +
    '  float queue = clamp(couvert(d1) + couvert(d2) - 1.0, 0.0, 1.0) * couvert(d3);\n' +
    '  float corps = max(anneau, queue) * trace * visible;\n' +
    '  float dq = min(min(d1, d2), d3);\n' +
    '  if (dq < 0.0 && (u1 > 1.0 || u2 < 0.0)) dq = min(dq, -length(a2) * ech);   // au-delà de la pointe\n' +
    '\n' +
    '  // La planète fait corps avec l’anneau. En orbite elle s’y fond comme une goutte : la jonction s’arrondit.\n' +
    '  // À sa place d’origine le rayon de fusion est nul, et le tracé est celui du logo\n' +
    '  float dForme = max(min(dExt, dInt), dq), dPlan = (rp - lp) * ech;\n' +
    '  float kf = uPlaneteEtat.z * ech;\n' +
    '  float hf = max(kf - abs(dForme - dPlan), 0.0) / max(kf, 1e-5);\n' +
    '  float dTout = max(dForme, dPlan) + hf * hf * kf * 0.25;\n' +
    '  float lien = clamp(couvert(dTout) - couvert(max(dForme, dPlan)), 0.0, 1.0) * trace * visible * uPlanete.w;\n' +
    '  float dehors = max(-mix(dForme, dTout, uPlanete.w), 0.0) / ech;      // distance au tracé, en unités\n' +
    '\n' +
    '  // L’étoile\n' +
    '  float ce = cos(uEtoile.y), se = sin(uEtoile.y);\n' +
    '  vec2 le = vec2(ce * ve.x + se * ve.y, -se * ve.x + ce * ve.y) / max(uEtoile.x, 1e-5);\n' +
    '  vec2 ab = abs(le);\n' +
    '  float etoile = 0.0, etoileD = 0.0;\n' +
    '  if (ab.x < ' + nb(BRANCHE.la - 1) + ' && ab.y < ' + nb(BRANCHE.lb - 1) + ') {\n' +
    '    vec4 ta = textureLod(uBranche, vec2(ab.x / ' + nb(BRANCHE.la) + ', 0.5), 0.0), tb = textureLod(uBranche, vec2(ab.y / ' + nb(BRANCHE.lb) + ', 0.5), 0.0);\n' +
    '    float k1 = ta.b * ech * uEtoile.x, k2 = tb.a * ech * uEtoile.x;\n' +
    '    float h1 = couvert((ta.r - ab.y) * k1) + couvert((ta.r + ab.y) * k1) - 1.0;\n' +
    '    float h2 = couvert((tb.g - ab.x) * k2) + couvert((tb.g + ab.x) * k2) - 1.0;\n' +
    '    etoile = clamp(ab.y * 254.0 > ab.x * 305.0 ? h2 : h1, 0.0, 1.0) * uEtoile.z * visible;\n' +
    '    float g1 = couvert((ta.r - ab.y) * k1 + uTrait) + couvert((ta.r + ab.y) * k1 + uTrait) - 1.0;\n' +
    '    float g2 = couvert((tb.g - ab.x) * k2 + uTrait) + couvert((tb.g + ab.x) * k2 + uTrait) - 1.0;\n' +
    '    etoileD = clamp(ab.y * 254.0 > ab.x * 305.0 ? g2 : g1, 0.0, 1.0) * uEtoile.z * visible;\n' +
    '  }\n' +
    '\n' +
    '  // La planète et son reflet\n' +
    '  float kp = max(rp, 1e-4) / ' + nb(R_PLANETE) + ';\n' +
    '  float planete = couvert(dPlan) * uPlanete.w * visible;\n' +
    '  vec2 lr = vp / kp - REFLET;\n' +
    '  float nr = length(vec2(dot(lr, REFLET_U) / ' + nb(REFLET.a) + ', dot(lr, REFLET_V) / ' + nb(REFLET.b) + '));\n' +
    '  float reflet = couvert((1.0 - nr) * ' + nb((REFLET.a + REFLET.b) / 2) + ' * kp * ech) * uPlanete.w;\n' +
    '  float a = clamp(max(max(corps, etoile), planete) + lien, 0.0, 1.0) * (1.0 - reflet);\n' +
    '\n' +
    '  // Avant l’entrée : le logo entier au trait. La couleur le recouvre à mesure que l’arrivée le dessine\n' +
    '  float contour = 0.0;\n' +
    '  if (uContour.w > 0.001) {\n' +
    '    float h = uTrait;\n' +
    '    // l’anneau et la queue d’un seul tenant : leur jonction ne fait pas de trait\n' +
    '    // la queue part d’un rien à l’intérieur de l’anneau : on la prolonge dedans pour que le bord de l’anneau ne se dessine pas à travers\n' +
    '    float dqC = min(min(d1, d2), d3 + 30.0 * ech);\n' +
    '    if (dqC < 0.0 && (u1 > 1.0 || u2 < 0.0)) dqC = min(dqC, -length(a2) * ech);\n' +
    '    float dFC = max(min(dExt, dInt), dqC);\n' +
    '    float fO = couvert(dFC + h), fI = couvert(dFC - h);\n' +
    '    float eO = 0.0, eI = 0.0;\n' +
    '    vec2 ab0 = abs(ve);\n' +
    '    if (ab0.x < ' + nb(BRANCHE.la - 1) + ' && ab0.y < ' + nb(BRANCHE.lb - 1) + ') {\n' +
    '      vec4 ta0 = textureLod(uBranche, vec2(ab0.x / ' + nb(BRANCHE.la) + ', 0.5), 0.0), tb0 = textureLod(uBranche, vec2(ab0.y / ' + nb(BRANCHE.lb) + ', 0.5), 0.0);\n' +
    '      float m1 = ta0.b * ech, m2 = tb0.a * ech;\n' +
    '      bool cote = ab0.y * 254.0 > ab0.x * 305.0;\n' +
    '      eO = clamp(cote ? couvert((tb0.g - ab0.x) * m2 + h) + couvert((tb0.g + ab0.x) * m2 + h) - 1.0 : couvert((ta0.r - ab0.y) * m1 + h) + couvert((ta0.r + ab0.y) * m1 + h) - 1.0, 0.0, 1.0);\n' +
    '      eI = clamp(cote ? couvert((tb0.g - ab0.x) * m2 - h) + couvert((tb0.g + ab0.x) * m2 - h) - 1.0 : couvert((ta0.r - ab0.y) * m1 - h) + couvert((ta0.r + ab0.y) * m1 - h) - 1.0, 0.0, 1.0);\n' +
    '    }\n' +
    '    vec2 vc = L - uContour.xy; float dC = (uContour.z - length(vc)) * ech, kc = uContour.z / ' + nb(R_PLANETE) + ';\n' +
    '    vec2 lc = vc / kc - REFLET;\n' +
    '    float dR = (1.0 - length(vec2(dot(lc, REFLET_U) / ' + nb(REFLET.a) + ', dot(lc, REFLET_V) / ' + nb(REFLET.b) + '))) * ' + nb((REFLET.a + REFLET.b) / 2) + ' * kc * ech;\n' +
    '    float tO = max(max(fO, eO), couvert(dC + h)) * (1.0 - couvert(dR - h));\n' +
    '    float tI = max(max(fI, eI), couvert(dC - h)) * (1.0 - couvert(dR + h));\n' +
    '    // ce que l’arrivée a déjà dessiné, élargi d’un demi-trait : le contour disparaît dessous\n' +
    '    float dessine = max(max(fO * trace * visible, etoileD), couvert(dPlan + h) * uPlanete.w * visible) * (1.0 - couvert((1.0 - nr) * ' + nb((REFLET.a + REFLET.b) / 2) + ' * kp * ech - h) * uPlanete.w);\n' +
    '    contour = clamp(tO - tI, 0.0, 1.0) * (1.0 - dessine) * uContour.w * visible;\n' +
    '  }\n' +
    '\n' +
    '  // Couleur : chaque point prend la teinte de sa direction sur l’orbite\n' +
    '  vec3 colA = spectre(tours);\n' +
    '  vec3 colE = spectre(orbite(ETOILE + le));\n' +
    '  vec3 col = mix(colA, colE, etoile);\n' +
    '  // À l’arrivée, la tête de la comète est blanche et son sillage refroidit vers la couleur\n' +
    '  float dh = fract(uTete.x - tours), dt = min(dh, 1.0 - dh);\n' +
    '  float tete = exp(-(dt * dt) / (0.018 * 0.018)) * uTete.y;\n' +
    '  float chaleur = (exp(-dh / 0.07) * uTete.y + tete) * 0.92;\n' +
    '  // La planète est une lumière douce : elle éclaire l’anneau autour d’elle sans aucun bord, les couleurs se fondent\n' +
    '  float rond = exp(-lp * lp / max(rp * rp * 1.7, 1.0)) * uPlanete.w;\n' +
    '  float clair = rond * (uPlaneteEtat.w + uPlaneteEtat.x * 0.9);\n' +
    '  col = mix(col, BLANC, clamp(chaleur * (1.0 - etoile) + clair, 0.0, 1.0));\n' +
    '  col = mix(col, BLANC, clamp(uEtoileEtat.x * etoile, 0.0, 1.0));\n' +
    '\n' +
    '  // Lumière autour : le halo de l’anneau, les rayons de l’étoile, l’aura de la planète, l’onde\n' +
    '  vec3 lueur = colA * (exp(-dehors / 10.0) * 0.28 + exp(-dehors / 36.0) * 0.24) * uLueur * trace * visible;\n' +
    '  lueur += BLANC * tete * (exp(-dehors / 12.0) * 0.9 + exp(-dehors / 44.0) * 0.4) * visible;\n' +
    '  float portee = min(210.0 + 640.0 * uEtoileEtat.y, 0.46 * min(uRes.x, uRes.y) / uZoom);   // les rayons ne traversent jamais tout l’écran\n' +
    '  vec2 aE = abs(ve), rE = aE / vec2(portee, portee * 1.2);\n' +
    '  float rayons = exp(-aE.y / (1.4 + 7.0 * exp(-aE.x / 150.0))) * exp(-rE.x * rE.x) + exp(-aE.x / (1.4 + 7.0 * exp(-aE.y / 180.0))) * exp(-rE.y * rE.y);\n' +
    '  lueur += (BLANC * (0.7 * uEtoileEtat.x * exp(-rE2 / 22500.0) + rayons * (0.9 * uEtoileEtat.y)) + colE * 0.32 * (1.0 - uFront) * exp(-rE2 / 12100.0)) * uEtoile.z * visible;\n' +
    '  lueur += (BLANC * 0.4 * uPlaneteEtat.x * exp(-lp * lp / 14400.0) + colA * uPlaneteEtat.y * exp(-lp * lp / 26000.0)) * uPlanete.w * visible;\n' +
    '  float ro = sqrt(rE2) - uOnde.x;\n' +
    '  lueur += mix(BLANC, colA, 0.45) * uOnde.y * exp(-ro * ro / 420.0) * visible;\n' +
    '\n' +
    '  vec3 rgb = col * a + lueur * (1.0 - a);\n' +
    '  float c = contour * 0.9 * (1.0 - a);\n' +
    '  rgb += vec3(0.604, 0.604, 0.596) * c; a += c;\n' +
    '  if (a < 0.002 && max(rgb.r, max(rgb.g, rgb.b)) < 0.0015) discard;\n' +
    '  rgb += (hasard(gl_FragCoord.xy + uGraine) - 0.5) / 255.0;\n' +
    '  sortie = vec4(max(rgb, 0.0), a) * uVoile;\n' +
    '}\n';

  /* Les étoiles du fond : des points nets dans un cube qui se répète autour de nous. Quand on avance, elles s’étirent.
     Trois plans : le même dessin dans trois cubes de tailles différentes. Plus le cube est grand, plus ses étoiles sont loin et bougent peu */
  var E_SOMMETS = '#version 300 es\n' +
    'precision highp float;\n' +
    'layout(location = 0) in vec2 aCoin;\n' +
    'layout(location = 1) in vec3 aPos;\n' +
    'layout(location = 2) in vec4 aAlea;     // taille, éclat, scintillement, teinte\n' +
    'uniform vec3 uCamX, uCamY, uCamZ, uVoyage, uVitesse;\n' +
    'uniform vec2 uRes, uDecal;\n' +
    'uniform float uFocale, uPose, uTemps, uEclat, uGrain, uCube, uTaille, uProche, uPrisme;\n' +
    'uniform sampler2D uTeintes;\n' +
    'out vec2 vUV; out vec3 vCol; out vec3 vForme;\n' +
    'void main() {\n' +
    '  vec3 p = fract((aPos - uVoyage) * 0.5 + 0.5) * 2.0 - 1.0;   // uVoyage : le voyage propre à ce plan, déjà ramené dans son cube\n' +
    '  vec3 q = vec3(dot(p, uCamX), dot(p, uCamY), dot(p, uCamZ)) * uCube - vec3(uDecal, 0.0);   // le pointeur déplace un peu la caméra\n' +
    '  float zr = q.z / uCube;   // profondeur rapportée à la taille du plan\n' +
    '  float z = max(q.z, 0.02 * uCube);\n' +
    '  vec2 c = q.xy / z * uFocale;\n' +
    '  // hors du champ (derrière, ou loin sur les côtés, traînée comprise) : rien à calculer de plus\n' +
    '  if (zr <= uProche || abs(c.x) > uRes.x * 0.5 + uFocale * 0.32 + 40.0 || abs(c.y) > uRes.y * 0.5 + uFocale * 0.32 + 40.0) { vCol = vec3(0.0); vUV = vec2(0.0); vForme = vec3(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }\n' +
    '  vec3 vc = -vec3(dot(uVitesse, uCamX), dot(uVitesse, uCamY), dot(uVitesse, uCamZ));\n' +
    '  vec2 v = (vc.xy * z - q.xy * vc.z) / (z * z) * uFocale * uPose;\n' +
    '  float lg = min(length(v), uFocale * 0.6);\n' +
    '  vec2 ax = lg > 1e-4 ? normalize(v) : vec2(1.0, 0.0);\n' +
    '  float r = max(0.55, (0.42 + 1.05 * aAlea.x * aAlea.x) * clamp(0.5 / max(zr, 0.02), 0.7, 2.0)) * uGrain * uTaille;   // rayon en pixels\n' +
    '  float feu = 0.14 + 0.95 * pow(aAlea.y, 3.0);\n' +
    '  // Une étoile proche et peu brillante ferait un disque gris : on la serre, à lumière presque égale\n' +
    '  float serre = mix(1.0, mix(0.42, 1.0, smoothstep(0.2, 0.9, feu)), smoothstep(0.9, 1.6, r / uGrain));\n' +
    '  r *= serre * (1.0 + 0.7 * uPrisme);\n' +
    '  float rd = max(r, 0.8);   // une étoile de moins d’un pixel s’allumerait et s’éteindrait en glissant : on l’élargit, à lumière égale\n' +
    '  vec2 e = vec2(aCoin.x * (rd + 1.0 + lg * 0.5), aCoin.y * (rd + 1.0));\n' +
    '  float vis = smoothstep(uProche, uProche + 0.12, zr) * (1.0 - smoothstep(0.8, 0.98, length(p)));   // le plan lointain ne garde que ses étoiles lointaines\n' +
    '  float sc = 0.7 + 0.3 * sin(uTemps * (0.5 + 2.6 * aAlea.z) + aAlea.z * 40.0);\n' +
    '  float file = smoothstep(0.6, 3.5, lg / rd);   // 0 : un point. 1 : une étoile qui file\n' +
    '  float eclat = feu / pow(serre, 1.5) * sc * vis * uEclat * (r / (r + lg * 0.02)) * (r * r) / (rd * rd) * (1.0 + 2.4 * file);   // la lumière de la traînée se rassemble dans la tête\n' +
    '  vec3 teinte = aAlea.w < 0.72 ? vec3(1.0, 0.985, 0.955) : (aAlea.w < 0.86 ? vec3(0.74, 0.83, 1.0) : vec3(1.0, 0.84, 0.7));\n' +
    '  // En traversant l’anneau, chaque étoile prend la couleur de sa direction\n' +
    '  if (uPrisme > 0.0) teinte = mix(teinte, textureLod(uTeintes, vec2(fract(atan(c.y, c.x) / 6.2831853), 0.5), 0.0).rgb * 1.15, 0.8 * uPrisme);\n' +
    '  vCol = teinte * eclat * (1.0 + 1.5 * uPrisme * file); vUV = e; vForme = vec3(rd, lg * 0.5, file);\n' +
    '  gl_Position = zr > uProche ? vec4((c + ax * e.x + vec2(-ax.y, ax.x) * e.y) / (uRes * 0.5) * vec2(1.0, -1.0), 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);\n' +
    '}\n';
  var E_FRAGMENTS = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vUV; in vec3 vCol; in vec3 vForme;\n' +
    'out vec4 sortie;\n' +
    'void main() {\n' +
    '  // t : 0 au bout de la traînée, 1 à la tête. Vers la queue, l’étoile s’affine et s’éteint\n' +
    '  float t = clamp(0.5 + 0.5 * vUV.x / max(vForme.y, 0.001), 0.0, 1.0);\n' +
    '  float fin = mix(1.0, 0.18 + 0.82 * t * t, vForme.z), feu = mix(1.0, t * t * (0.35 + 0.65 * t), vForme.z);\n' +
    '  float d = length(vec2(max(abs(vUV.x) - vForme.y, 0.0), vUV.y));\n' +
    '  sortie = vec4(vCol * feu * clamp(vForme.x * fin - d + 0.5, 0.0, 1.0), 0.0);   // bord franc, lissé sur un pixel\n' +
    '}\n';

  /* La poussière : des grains nets qui suivent la forme de l’anneau, et quelques étincelles à quatre branches */
  var P_SOMMETS = '#version 300 es\n' +
    'precision highp float;\n' +
    'layout(location = 0) in vec4 aOrb;      // angle de départ, voie, hauteur, allure\n' +
    'layout(location = 1) in vec4 aAlea;     // taille, éclat, scintillement, genre\n' +
    'layout(location = 2) in vec3 aEcart;    // écart à sa place, en pixels, et vivacité : le passage de la souris\n' +
    'uniform sampler2D uTeintes;\n' +
    'uniform vec3 uCamX, uCamY, uCamZ;\n' +
    'uniform vec2 uRes, uOrigine;\n' +
    'uniform vec3 uTete;\n' +
    'uniform float uZoom, uFuite, uPhase, uFront, uCourse, uTemps, uGrain, uEclat;\n' +
    COMMUN +
    'out vec3 vCol; out vec2 vForme;\n' +
    'void main() {\n' +
    '  float tours = fract(aOrb.x + uCourse * aOrb.w);\n' +
    '  float th = tours * TAU;\n' +
    '  vec2 d = vec2(cos(th), sin(th));\n' +
    '  vec2 dl = AXE_U * d.x + AXE_V * (APLAT * d.y), w = CENTRE - INT_C;\n' +
    '  vec2 X = vec2(dot(w, INT_U) / INT_A, dot(w, INT_V) / INT_B), D = vec2(dot(dl, INT_U) / INT_A, dot(dl, INT_V) / INT_B);\n' +
    '  float A = dot(D, D), B = dot(X, D), C = dot(X, X) - 1.0;\n' +
    '  float rInt = (-B + sqrt(max(B * B - A * C, 0.0))) / A;\n' +
    '  float r = max(mix(rInt, EXT_A, aOrb.y), 60.0);\n' +
    '  vec3 P = vec3(dl * r, aOrb.z);\n' +
    '  vec3 c = vec3(dot(P, uCamX), dot(P, uCamY), dot(P, uCamZ));\n' +
    '  float k = 1.0 / max(1.0 + c.z * uFuite, 0.05);\n' +
    '  vec2 px = uOrigine + c.xy * k * uZoom + aEcart.xy;\n' +
    '  float dh = fract(uTete.x - tours), dt = min(dh, 1.0 - dh);\n' +
    '  float sillage = 1.0 + 3.0 * exp(-dh / 0.055) * uTete.y + 2.4 * exp(-dt * dt / 0.0036) * uTete.z;\n' +
    '  float paru = smoothstep(0.0, 0.03, uFront * 1.04 - fract(tours - DEPART));\n' +
    '  float sc = 0.6 + 0.4 * sin(uTemps * (0.8 + 3.0 * aAlea.z) + aAlea.z * 50.0);\n' +
    '  float etincelle = step(0.968, aAlea.w);\n' +
    '  vec3 teinte = mix(textureLod(uTeintes, vec2(fract(tours - uPhase), 0.5), 0.0).rgb, vec3(1.0, 0.985, 0.955), 0.25 + 0.55 * etincelle);\n' +
    '  float loupe = clamp(sqrt(uZoom * 2.2 / uGrain), 0.8, 1.7);\n' +
    '  float rayon = mix(0.5 + 0.8 * aAlea.x * aAlea.x, (2.0 + 2.8 * aAlea.x) * (0.45 + 0.55 * sc), etincelle) * uGrain * loupe * (1.0 + 0.45 * aEcart.z);\n' +
    '  vCol = teinte * mix((0.2 + 0.65 * aAlea.y * aAlea.y) * sc, 0.5 + 0.5 * sc, etincelle) * min(sillage, 2.2) * paru * uEclat * (1.0 + 1.5 * aEcart.z);\n' +
    '  vForme = vec2(rayon, etincelle);\n' +
    '  gl_PointSize = 2.0 * rayon + 2.0;\n' +
    '  gl_Position = vec4(px / uRes * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);\n' +
    '}\n';
  var P_FRAGMENTS = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec3 vCol; in vec2 vForme;\n' +
    'out vec4 sortie;\n' +
    'void main() {\n' +
    '  vec2 p = (gl_PointCoord - 0.5) * (2.0 * vForme.x + 2.0);       // en pixels, depuis le centre du grain\n' +
    '  float grain = clamp(vForme.x - length(p) + 0.5, 0.0, 1.0);\n' +
    '  vec2 q = abs(p) / vForme.x;\n' +
    '  float branches = clamp((1.0 - pow(q.x, 0.6) - pow(q.y, 0.6)) * vForme.x * 0.55 + 0.5, 0.0, 1.0);\n' +
    '  sortie = vec4(vCol * mix(grain, branches, vForme.y), 0.0);\n' +
    '}\n';

  function hasardeur(graine) {   // tirage reproductible : le ciel est le même à chaque visite
    return function () { graine |= 0; graine = graine + 0x6D2B79F5 | 0; var t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  function CreerCiel(toile) {
    var gl = null;
    try { gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: filme }); } catch (e) {}
    if (!gl) return null;

    function programme(sommets, fragments) {
      var p = gl.createProgram(), U = {};
      [[gl.VERTEX_SHADER, sommets], [gl.FRAGMENT_SHADER, fragments]].forEach(function (n) {
        var s = gl.createShader(n[0]); gl.shaderSource(s, n[1]); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'nuanceur');
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'programme');
      var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var nom = gl.getActiveUniform(p, i).name; U[nom] = gl.getUniformLocation(p, nom); }
      return { p: p, U: U };
    }
    var pQ, pE, pP;
    try { pQ = programme(Q_SOMMETS, Q_FRAGMENTS); pE = programme(E_SOMMETS, E_FRAGMENTS); pP = programme(P_SOMMETS, P_FRAGMENTS); }
    catch (e) { if (window.console) console.warn('JiQ : WebGL indisponible, Q fixe à la place', e); return null; }

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    function texture(unite, filtre) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtre);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
      return t;
    }
    texture(0, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, fabriquerTeintes());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    texture(1, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, BRANCHE.n, 1, 0, gl.RGBA, gl.FLOAT, profilEtoile());

    // Le Q : un seul triangle qui couvre la toile
    var vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var petit = Math.min(window.innerWidth, window.innerHeight) < 620;
    var nEtoiles = petit ? 5200 : 9000, nGrains = petit ? 1400 : 2600, i, h = hasardeur(20260919);

    var vaoE = gl.createVertexArray(); gl.bindVertexArray(vaoE);
    var coin = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, coin);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var de = new Float32Array(nEtoiles * 7);
    for (i = 0; i < nEtoiles * 7; i++) de[i] = i % 7 < 3 ? h() * 2 - 1 : h();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, de, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(2, 1);

    /* Deux plans de plus autour de celui du milieu : le lointain, minuscule et serré, presque immobile ; le proche, rare et plus brillant, qui glisse */
    var couches = [];
    function plan(x, cube) { var u = x / cube * 0.5; return (u - Math.floor(u)) * 2; }   // le parcours, en tours de ce cube : sans saut quand il en fait un
    function couche(n, cube, taille, eclat, proche, graine) {
      var hc = hasardeur(graine), vao = gl.createVertexArray(), d = new Float32Array(n * 7), k;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, coin); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (k = 0; k < n * 7; k++) d[k] = k % 7 < 3 ? hc() * 2 - 1 : hc();
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(2, 1);
      couches.push({ vao: vao, n: n, cube: cube, taille: taille, eclat: eclat, proche: proche });
    }
    couche(petit ? 30000 : 60000, 5, 0.85, 0.9, 0.3, 20261220);   // le lointain : rien à moins d’un tiers de sa profondeur
    couche(petit ? 300 : 600, 0.32, 1.25, 2.4, 0.02, 20261221);   // le proche

    var vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
    var dp = new Float32Array(nGrains * 8);
    for (i = 0; i < nGrains; i++) {
      var u = h(), voie;
      if (u < 0.5) voie = 1 + Math.pow(h(), 1.7) * 1.9;             // frange extérieure
      else if (u < 0.86) voie = -Math.pow(h(), 1.5) * 1.4;         // frange intérieure
      else voie = -2 + h() * 6.5;                                  // disque diffus
      dp[i * 8] = h(); dp[i * 8 + 1] = voie; dp[i * 8 + 2] = (h() - 0.5) * (8 + 30 * Math.abs(voie - 0.5));
      dp[i * 8 + 3] = Math.max(0.35, 1.2 - 0.3 * voie) * (0.8 + 0.4 * h());
      dp[i * 8 + 4] = h(); dp[i * 8 + 5] = h(); dp[i * 8 + 6] = h(); dp[i * 8 + 7] = h();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, dp, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    var tEcarts = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tEcarts); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nGrains * 3), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 12, 0);
    gl.bindVertexArray(null);

    var perdu = false;
    toile.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); perdu = true; });
    toile.addEventListener('webglcontextrestored', function () { location.reload(); });

    /* v : tout ce qu’il faut pour une image, déjà en pixels de la toile */
    function dessiner(v) {
      if (perdu) return;
      var W = toile.width, H = toile.height, c = v.cam, U;
      gl.viewport(0, 0, W, H);
      gl.clearColor(10 / 255, 10 / 255, 10 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);

      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(pE.p); U = pE.U; gl.bindVertexArray(vaoE);
      gl.uniform3fv(U.uCamX, c.x); gl.uniform3fv(U.uCamY, c.y); gl.uniform3fv(U.uCamZ, c.z);
      gl.uniform3fv(U.uVoyage, v.voyage); gl.uniform3fv(U.uVitesse, v.vitesse);
      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uDecal, v.decal[0], v.decal[1]);
      gl.uniform1f(U.uFocale, 0.95 * Math.max(W, H)); gl.uniform1f(U.uPose, 0.085);
      gl.uniform1f(U.uTemps, v.temps); gl.uniform1f(U.uEclat, v.etoiles); gl.uniform1f(U.uGrain, v.grain);
      gl.uniform1i(U.uTeintes, 0); gl.uniform1f(U.uPrisme, v.prisme);
      gl.uniform1f(U.uCube, 1); gl.uniform1f(U.uTaille, 1); gl.uniform1f(U.uProche, 0.02);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nEtoiles);
      couches.forEach(function (k) {
        gl.bindVertexArray(k.vao);
        gl.uniform3f(U.uVoyage, plan(v.parcours[0], k.cube), plan(v.parcours[1], k.cube), plan(v.parcours[2], k.cube));
        gl.uniform1f(U.uCube, k.cube); gl.uniform1f(U.uTaille, k.taille); gl.uniform1f(U.uProche, k.proche); gl.uniform1f(U.uEclat, v.etoiles * k.eclat);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k.n);
      });

      if (v.voile <= 0.002) { gl.bindVertexArray(null); return; }   // chez Kū : le ciel seul, la poussière et le logo ne coûtent plus rien

      gl.useProgram(pP.p); U = pP.U; gl.bindVertexArray(vaoP);
      if (v.ecarts) { gl.bindBuffer(gl.ARRAY_BUFFER, tEcarts); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.ecarts); }
      gl.uniform1i(U.uTeintes, 0);
      gl.uniform3fv(U.uCamX, c.x); gl.uniform3fv(U.uCamY, c.y); gl.uniform3fv(U.uCamZ, c.z);
      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uOrigine, v.ox, v.oy); gl.uniform3f(U.uTete, v.tete, v.forceTete, v.sillage);
      gl.uniform1f(U.uZoom, v.zoom); gl.uniform1f(U.uFuite, v.fuite); gl.uniform1f(U.uPhase, v.phase); gl.uniform1f(U.uFront, v.front);
      gl.uniform1f(U.uCourse, v.course); gl.uniform1f(U.uTemps, v.temps); gl.uniform1f(U.uGrain, v.grain); gl.uniform1f(U.uEclat, v.poussiere * v.voile);
      gl.drawArrays(gl.POINTS, 0, nGrains);

      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pQ.p); U = pQ.U; gl.bindVertexArray(vaoQ);
      gl.uniform1i(U.uTeintes, 0); gl.uniform1i(U.uBranche, 1);
      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uOrigine, v.ox, v.oy);
      gl.uniform1f(U.uZoom, v.zoom); gl.uniform1f(U.uFuite, v.fuite); gl.uniform1f(U.uVoile, v.voile);
      gl.uniform3fv(U.uCamX, c.x); gl.uniform3fv(U.uCamY, c.y); gl.uniform3fv(U.uCamZ, c.z);
      gl.uniform1f(U.uPhase, v.phase); gl.uniform1f(U.uFront, v.front);
      gl.uniform3f(U.uTete, v.tete, v.forceTete, v.sillage);
      gl.uniform3f(U.uEtoile, v.etoile[0], v.etoile[1], v.etoile[2]);
      gl.uniform2f(U.uEtoileEtat, v.etoileEtat[0], v.etoileEtat[1]);
      gl.uniform4f(U.uPlanete, v.planete[0], v.planete[1], v.planete[2], v.planete[3]);
      gl.uniform4f(U.uPlaneteEtat, v.planeteEtat[0], v.planeteEtat[1], v.planeteEtat[2], v.planeteEtat[3]);
      gl.uniform2f(U.uOnde, v.onde[0], v.onde[1]);
      gl.uniform1f(U.uLueur, v.lueur); gl.uniform1f(U.uGraine, (v.temps * 61.7) % 97);
      gl.uniform4f(U.uContour, v.contour[0], v.contour[1], v.contour[2], v.contour[3]); gl.uniform1f(U.uTrait, v.trait);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }
    return { dessiner: dessiner, grains: dp, nGrains: nGrains };
  }

  /* ———————————————————————————— 4. La mise en scène ————————————————————————————
     Cinq vues du même logo. Le défilement choisit la vue, le logo y va avec de l’élan. */

  var toile = document.getElementById('ciel'), scene = document.getElementById('scene'), app = document.getElementById('app');
  var pistes = document.getElementById('pistes');
  var LARG = Math.max(window.innerWidth, 1), HAUT = Math.max(window.innerHeight, 1), densite = 1, qualite = 1, pasPiste = 1;

  var S = {
    temps: 0, p: 0, pv: 0, cible: 0, force: 0,
    phase: 0, vitesse: 0, repos: reduit ? 0 : 0.035,
    tours: MAISON, allure: 0, mode: reduit ? 'pose' : 'attente', libre: 0, course: 0,
    front: reduit ? 1 : 0, uFront: 0, traceActif: false, tIntro: -1, attente: false, contour: 0, marches: [], tMarche: 0,
    etoile: reduit ? 1 : 0, vEtoile: 0, rot: 0, presence: reduit ? 1 : 0, eclatE: 0,
    planete: reduit ? 1 : 0, vPlanete: 0, presenceP: reduit ? 1 : 0, lancee: reduit, eclatP: 0,
    onde: 0, forceOnde: 0, elan: 0, voyage: [0, 0, 0],
    inclX: 0, inclY: 0, vInclX: 0, vInclY: 0, cibleX: 0, cibleY: 0, dernierGeste: -10,
    lacet: 0, vLacet: 0, cibleLacet: 0, croise: false
  };
  S.saut = null; S.vit = 0; S.traverse = null; S.prisme = 0; S.cielPlein = false; S.ku = false; S.voile = 1; S.patience = 0;
  var D_TRACE = 1.35, T_ETOILE = 0.12, T_TRACE = 0.5;

  function douceur(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function lisse(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function entre(a, b, t) { return a + (b - a) * t; }
  function ressort(x, v, cible, raideur, frein, dt) {
    var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (var i = 0; i < n; i++) { v += (-raideur * (x - cible) - frein * v) * h; x += v * h; }
    return [x, v];
  }
  function tourner(v, axe, angle) {
    var c = Math.cos(angle), s = Math.sin(angle), d = scal(axe, v), x = croix(axe, v);
    return [v[0] * c + x[0] * s + axe[0] * d * (1 - c), v[1] * c + x[1] * s + axe[1] * d * (1 - c), v[2] * c + x[2] * s + axe[2] * d * (1 - c)];
  }
  /* Le logo est une plaque rigide : ses proportions ne changent jamais. On l’incline à peine, comme une carte qu’on tient */
  function reperer(bascule, lacet) {
    return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(function (v) { return tourner(tourner(v, [0, 1, 0], lacet), [1, 0, 0], bascule); });
  }

  /* Les cinq vues, pour la fenêtre du moment : où se tient le logo, à quelle taille, à quelle allure tout tourne.
     Le logo est toujours entier dans la zone de travail. Les distances sont en pixels CSS */
  var vues = [];
  var DX = BOITE.x + BOITE.w / 2 - CENTRE[0], DY = BOITE.y + BOITE.h / 2 - CENTRE[1];
  function composer() {
    var r = scene.getBoundingClientRect(), z = { x: r.left, y: r.top, w: r.width, h: r.height };
    var etroit = LARG < 760;
    var e0 = Math.min(z.w * (etroit ? 0.92 : 0.8) / BOITE.w, z.h * 0.8 / BOITE.h, 1150 / BOITE.w);
    function vue(x, y, zoom, allure, ciel, derive, calme) {
      return { cx: z.x + z.w * x, cy: z.y + z.h * y, zoom: e0 * zoom, allure: allure, ciel: ciel, derive: derive, calme: calme || 0 };
    }
    vues = etroit ? [
      vue(0.5, 0.5, 1, 1, 1, 0),
      vue(0.5, 0.62, 0.84, 1, 1, 0),
      vue(0.5, 0.6, 1, 2.6, 1.2, 0.07),
      vue(0.6, 0.62, 0.5, 0.5, 1.6, 0),
      vue(0.5, 0.5, 1, 1, 1, 0, 1)
    ] : [
      vue(0.5, 0.5, 1, 1, 1, 0),
      vue(0.68, 0.5, 0.82, 1, 1, 0),
      vue(0.6, 0.5, 1.06, 2.6, 1.2, 0.07),   // le temps : grand, sans que la queue touche le filet
      vue(0.72, 0.5, 0.44, 0.5, 1.6, 0),
      vue(0.5, 0.5, 1, 1, 1, 0, 1)
    ];
  }
  var CLES = ['cx', 'cy', 'allure', 'calme', 'ciel', 'derive'];
  function vueA(p) {
    var i = Math.max(0, Math.min(N_ETATS - 2, Math.floor(p))), f = Math.max(0, Math.min(1, p - i));
    var e = f * f * (3 - 2 * f), a = vues[i], b = vues[i + 1], v = {};
    CLES.forEach(function (k) { v[k] = entre(a[k], b[k], e); });
    v.zoom = Math.exp(entre(Math.log(a.zoom), Math.log(b.zoom), e));
    return v;
  }

  function lancerIntro() {
    racine.classList.add('verrou');   // pendant l’arrivée, la page reste sur la première vue
    S.tIntro = 0; S.front = 0; S.uFront = 0; S.traceActif = false;
    S.etoile = 0; S.vEtoile = 0; S.rot = -1.35; S.presence = 0;
    S.planete = 0; S.vPlanete = 0; S.presenceP = 0; S.lancee = false;
    S.eclatE = 0; S.eclatP = 0; S.tours = MAISON; S.allure = 0; S.mode = 'attente'; S.libre = 0;
    S.elan = 3.2; S.onde = 0; S.forceOnde = 0; S.sonTrace = false;
  }
  function toutPoser() {   // le logo entier, sans mouvement
    racine.classList.remove('verrou');
    S.tIntro = -1; S.front = 1; S.uFront = 1; S.traceActif = false;
    S.etoile = 1; S.vEtoile = 0; S.rot = 0; S.presence = 1;
    S.planete = 1; S.vPlanete = 0; S.presenceP = 1; S.lancee = true;
    S.tours = MAISON; S.allure = 0; S.libre = 0; S.elan = 0;
    S.mode = reduit ? 'pose' : 'orbite';
  }
  function secousse(forceEtoile) { S.eclatE = Math.max(S.eclatE, forceEtoile); S.onde = 0; S.forceOnde = Math.max(S.forceOnde, 0.5 * forceEtoile); }

  /* La traversée : depuis la dernière vue, on plonge dans l’anneau. Le logo grandit autour de nous jusqu’à sortir de l’écran,
     les étoiles s’étirent et prennent les couleurs du spectre, puis l’arrivée se rejoue au bout du voyage */
  var D_TRAVERSE = 1.45, PASSAGE = [577, 712];   // le plus grand vide de l’anneau, entre la planète et l’étoile
  function traverser() {
    ['arrive-2', 'arrive-3', 'pret'].forEach(function (c) { racine.classList.remove(c); });
    racine.classList.add('entree', 'verrou', 'traverse');
    son.dernierSouffle = performance.now();
    S.traverse = { t: 0, souffle: false }; S.marches = []; S.saut = null; S.cielPlein = true;
    visee = 0; tVisee = performance.now(); halte = 0; enVoyage = false;
    if (filme) S.force = 0; else window.scrollTo({ top: 0, behavior: 'auto' });
    S.p = 0; S.pv = 0; S.cible = 0;
  }
  function plongee(q) {   // la distance au logo diminue, de plus en plus vite. Un léger recul d’abord, pour prendre l’élan
    return (1 - 0.045 * Math.sin(Math.PI * Math.min(1, q / 0.42))) / (1 - 0.945 * Math.pow(q, 2.7));
  }

  var vue = null;
  function avancer(dt) {
    S.temps += dt;
    var r;
    // Vers Kū, le logo s’efface en venant vers nous. Au retour, il laisse d’abord partir le portrait, puis se repose. Les étoiles ne s’arrêtent jamais
    if (S.ku) { S.voile = Math.max(0, S.voile - dt / 0.55); S.patience = 0.3; }
    else if (S.patience > 0) S.patience -= dt;
    else S.voile = Math.min(1, S.voile + dt / 0.85);
    // La progression suit le défilement avec de l’élan
    if (reduit) { S.p = S.cible; S.pv = 0; }
    else { r = ressort(S.p, S.pv, S.cible, 34, 11.4, dt); S.p = r[0]; S.pv = r[1]; }
    vue = vueA(S.p);
    S.vit = S.pv;
    // Un saut par-dessus plusieurs vues : le logo va droit de là où il était à la vue demandée, sans passer par celles du milieu
    if (S.saut) {
      var st = S.saut;
      r = ressort(st.u, st.v, 1, 34, 11.4, dt); st.u = r[0]; st.v = r[1];
      var fs = Math.max(0, Math.min(1, st.u)), es = fs * fs * (3 - 2 * fs);
      CLES.forEach(function (k) { vue[k] = entre(st.de[k], vue[k], es); });
      vue.zoom = Math.exp(entre(Math.log(st.de.zoom), Math.log(vue.zoom), es));
      S.vit = S.pv + st.v * st.sens;      // le voyage se sent comme pour une seule vue
      if (st.u > 0.9995 && Math.abs(st.v) < 0.01) S.saut = null;
    }

    if (S.traverse) {
      S.traverse.t += dt;
      if (!S.traverse.souffle && S.traverse.t > 0.5) { S.traverse.souffle = true; jouer('souffle', NIVEAU.souffle * 1.4, 0.58, 0); }   // le souffle, long et grave, culmine quand l’anneau passe
      var qt = Math.min(1, S.traverse.t / D_TRAVERSE);
      S.elan = 0.5 * qt + 7.5 * qt * qt * qt; S.prisme = lisse(0.3, 0.92, qt);
      if (qt >= 1) {
        S.traverse = null; revoir = false; racine.classList.remove('traverse');
        lancerIntro(); S.elan = 7;
        marcher([[1.25, function () { etape(2); }], [1.75, function () { etape(3); }], [3, pret]]);
      }
    } else if (S.prisme > 0) { S.prisme *= Math.exp(-dt / 0.42); if (S.prisme < 0.004) S.prisme = 0; }

    // Écran d’entrée : le logo au trait respire, l’arrivée attend le premier geste. Ensuite le trait s’efface sous la couleur
    if (S.attente) S.contour = 0.82 + 0.18 * Math.sin(S.temps * 1.7);
    else if (S.contour > 0) S.contour = S.tIntro >= 0 && S.tIntro < T_TRACE + D_TRACE - 0.2 ? Math.max(S.contour, 0.9) : Math.max(0, S.contour - dt / 0.45);
    // Arrivée : l’étoile s’allume, la comète trace l’orbite, la planète se pose à son passage puis part
    if (S.marches.length && !S.attente && !S.retenue) {
      S.tMarche += dt;
      while (S.marches.length && S.tMarche >= S.marches[0][0]) S.marches.shift()[1]();
    }
    if (S.tIntro >= 0 && !S.attente && !S.retenue) {
      S.tIntro += dt;
      var t = S.tIntro;
      if (t >= T_ETOILE) {
        if (S.presence === 0) { S.presence = 1; S.eclatE = 1; S.onde = 0; S.forceOnde = 0.7; tinter(-2, 1); }
        r = ressort(S.etoile, S.vEtoile, 1, 170, 16, dt); S.etoile = r[0]; S.vEtoile = r[1];
        S.rot *= Math.exp(-dt * 7);
      }
      if (!S.sonTrace && t >= T_TRACE - 0.12) { S.sonTrace = true; jouer('trace', NIVEAU.trace, 1, cote()); }
      if (t >= T_TRACE) {
        S.traceActif = S.uFront < 1;
        S.uFront = Math.min(1, S.uFront + dt / D_TRACE);
        S.front = douceur(S.uFront);
        if (!S.lancee && S.front >= fraction(MAISON - DEPART) - 0.03) { S.lancee = true; S.presenceP = 1; S.eclatP = 1; tinter(-7, 0.4); }
        if (S.uFront >= 1 && S.traceActif) { S.traceActif = false; S.eclatE = Math.max(S.eclatE, 0.85); S.vitesse += 0.12; tinter(5, 0.75); }
      }
      if (S.lancee) { r = ressort(S.planete, S.vPlanete, 1, 230, 18, dt); S.planete = r[0]; S.vPlanete = r[1]; }
      if (S.uFront >= 1 && t > T_TRACE + D_TRACE + 0.45) {
        S.tIntro = -1; S.etoile = 1; S.vEtoile = 0; S.rot = 0; S.planete = 1; S.vPlanete = 0;
        S.mode = 'orbite'; S.cielPlein = false;
        racine.classList.remove('verrou');
      }
    }

    // La planète : en orbite, ou qui rentre se poser à sa place pour reformer le logo
    var rentre = (vue.calme > 0.5 || !!S.traverse) && S.tIntro < 0;
    if (S.mode === 'orbite' && rentre) S.mode = 'rentre';
    else if ((S.mode === 'rentre' || S.mode === 'pose') && !rentre && !reduit && S.tIntro < 0) S.mode = 'orbite';
    if (S.mode === 'orbite') {
      S.allure += ((0.085 * vue.allure + Math.min(0.5, Math.abs(S.vit) * 0.16)) - S.allure) * (1 - Math.exp(-dt / 0.6));
      S.libre = Math.min(1, S.libre + dt / 0.5);
    } else if (S.mode === 'rentre') {
      var reste = fraction(MAISON - S.tours);
      if (reste > 0.997 || reste < 0.0015) { S.tours = MAISON; S.allure = 0; S.mode = 'pose'; S.libre = 0; S.eclatP = Math.max(S.eclatP, 0.7); tinter(-9, 0.7); }
      else { S.allure = Math.max(0.03, Math.min(0.55, reste * 2.6)); S.libre = Math.min(S.libre, lisse(0, 0.1, reste)); }
    } else { S.allure = 0; S.libre = Math.max(0, S.libre - dt / 0.3); }
    var avant = S.tours;
    S.tours = fraction(S.tours + S.allure * dt);
    // Elle passe devant l’étoile : un éclat
    if (S.mode === 'orbite') {
      var d0 = fraction(avant - DEPART + 0.5) - 0.5, d1 = fraction(S.tours - DEPART + 0.5) - 0.5;
      if (d0 < 0 && d1 >= 0 && d1 < 0.2) { S.eclatE = Math.max(S.eclatE, 0.55); tinter(-2, 0.18); }
    }
    S.course += (0.035 + S.allure * 0.5) * dt;

    // Le spectre tourne, le voyage l’entraîne
    S.vitesse += (S.repos + Math.abs(S.vit) * 0.05 - S.vitesse) * (1 - Math.exp(-dt / 1.2));
    S.phase = fraction(S.phase + S.vitesse * dt);
    S.eclatE *= Math.exp(-dt / 0.32); S.eclatP *= Math.exp(-dt / 0.28);
    S.onde += dt * 1500; S.forceOnde *= Math.exp(-dt / 0.42);
    S.elan *= Math.exp(-dt / 0.38);

    // Le pointeur fait pencher la vue, un glissement la fait pivoter, puis tout revient
    var repos = S.temps - S.dernierGeste > 1.6;
    r = ressort(S.inclX, S.vInclX, repos ? 0 : S.cibleX, 46, 12, dt); S.inclX = r[0]; S.vInclX = r[1];
    r = ressort(S.inclY, S.vInclY, repos ? 0 : S.cibleY, 46, 12, dt); S.inclY = r[0]; S.vInclY = r[1];
    r = ressort(S.lacet, S.vLacet, S.cibleLacet, 30, 8, dt); S.lacet = r[0]; S.vLacet = r[1];
    if (!S.saisi) S.cibleLacet *= Math.exp(-dt / 0.5);
  }
  function fraction(x) { return x - Math.floor(x); }

  var FUSION = 26;   // rayon de l’arrondi entre la planète et l’anneau, en unités du tracé
  var image = { cam: null, voyage: S.voyage, parcours: null, vitesse: [0, 0, 0], decal: [0, 0], prisme: 0, ecarts: null, etoile: [1, 0, 0], etoileEtat: [0, 0], voile: 1, planete: [0, 0, 1, 0], planeteEtat: [0, 0, 0, 0], onde: [0, 0], contour: [0, 0, 1, 0], trait: 0.5 };
  function dessiner() {
    if (!ciel || !vue) return;
    var k = toile.width / LARG, t = S.temps, i;
    var vivant = reduit ? 0 : S.libre * (1 - vue.calme);
    // Le logo penche un peu pendant le voyage et sous le pointeur, puis revient à plat
    var penche = Math.max(-0.3, Math.min(0.3, S.vit * 0.11));
    var bascule = S.inclX + vivant * 0.018 * Math.sin(t * 0.37) - penche * 0.3;
    var lacet = S.inclY + S.lacet + vivant * 0.028 * Math.sin(t * 0.29 + 1.3) + penche;
    var qt = S.traverse ? Math.min(1, S.traverse.t / D_TRAVERSE) : 0;
    if (qt) { var droit = 1 - lisse(0, 0.6, qt); bascule *= droit; lacet *= droit; }   // on arrive bien en face
    var b = reperer(bascule, lacet), cam = { x: b[0], y: b[1], z: b[2] };
    var pp = placePlanete(S.tours), tr = versTrace(pp.x, pp.y);

    var parti = 1 - lisse(0, 1, S.voile), zv = vue.zoom * (1 + 0.55 * parti * parti);   // en s’effaçant, le logo grandit autour de son centre
    image.voile = 1 - parti;
    image.cam = cam; image.zoom = zv * k; image.fuite = 1 / 4200; image.parcours = S.parcours;
    image.ox = (vue.cx - DX * zv) * k; image.oy = (vue.cy - DY * zv) * k;
    if (qt) {   // le vide de l’anneau vient au milieu de l’écran, et tout grandit autour de lui
      var z = vue.zoom * plongee(qt), g = lisse(0, 0.75, qt), hx = PASSAGE[0] - CENTRE[0], hy = PASSAGE[1] - CENTRE[1];
      image.zoom = z * k;
      image.ox = (entre(vue.cx + (hx - DX) * vue.zoom, LARG / 2, g) - hx * z) * k; image.oy = (entre(vue.cy + (hy - DY) * vue.zoom, HAUT / 2, g) - hy * z) * k;
    }
    image.prisme = S.prisme;
    image.temps = t; image.phase = S.phase; image.front = S.front; image.course = S.course;
    image.grain = Math.max(1, densite * qualite);
    // La tête chaude : la comète de l’arrivée. Ensuite, la planète éclaire la poussière autour d’elle
    if (S.traceActif) { image.tete = fraction(DEPART + S.front * 1.012); image.forceTete = lisse(0, 0.05, S.uFront) * (1 - lisse(0.9, 1, S.uFront)); image.sillage = 0; }
    else { image.tete = S.tours; image.forceTete = 0; image.sillage = 0.5 * S.libre; }
    image.etoile[0] = Math.max(0.0001, S.etoile) * (1 + vivant * 0.02 * Math.sin(t * 1.7)); image.etoile[1] = S.rot; image.etoile[2] = S.presence;
    image.etoileEtat[0] = S.eclatE; image.etoileEtat[1] = S.presence * (S.eclatE * 0.9 + vivant * (0.05 + 0.03 * Math.sin(t * 1.3) + 0.02 * Math.sin(t * 2.9 + 1)));
    image.planete[0] = tr[0]; image.planete[1] = tr[1]; image.planete[2] = R_PLANETE * pp.echelle * Math.max(0.0001, S.planete); image.planete[3] = S.presenceP;
    image.planeteEtat[0] = S.eclatP; image.planeteEtat[1] = 0.14 * S.libre;
    // En orbite, la planète se fond dans l’anneau. Elle redevient le tracé exact du logo quand elle se pose
    image.planeteEtat[2] = FUSION * S.libre * S.planete * pp.echelle; image.planeteEtat[3] = 0.14 * S.libre;
    image.onde[0] = S.onde; image.onde[1] = S.forceOnde;
    // Le logo au trait de l’écran d’entrée : un trait d’un pixel, la planète à sa place
    image.contour[0] = tr[0]; image.contour[1] = tr[1]; image.contour[2] = R_PLANETE * pp.echelle; image.contour[3] = S.contour;
    image.trait = Math.max(0.5, 0.55 * k);
    image.lueur = 0.5;
    // Les étoiles filent quand on change de vue et à l’arrivée. Dans la vue du temps, elles ne s’arrêtent pas
    var allant = 0.02 + S.vit * 0.55 + S.elan;   // le ciel avance lentement : les étoiles proches passent, les lointaines restent
    for (i = 0; i < 3; i++) image.vitesse[i] = reduit ? 0 : cam.z[i] * allant + cam.x[i] * vue.derive;   // mouvement réduit : rien ne file, rien ne s’étire
    image.etoiles = vue.ciel * (reduit ? 0.8 : Math.min(1, S.tIntro >= 0 && !S.cielPlein ? S.tIntro / 0.5 : 1));
    image.poussiere = reduit ? 0 : 1;
    // Le pointeur déplace un peu la caméra : les étoiles proches glissent plus que les lointaines
    image.decal[0] = -S.inclY * 0.06; image.decal[1] = S.inclX * 0.06;
    if (S.nu) { image.etoiles = 0; image.poussiere = 0; image.lueur = 0; image.etoileEtat[1] = 0; image.planeteEtat[1] = 0; }   // pour comparer au tracé d’origine
    ciel.dessiner(image);
  }
  /* Le voyage : un parcours qui ne repart jamais à zéro (les plans en tirent chacun leur position), et sa forme ramenée dans le cube du milieu */
  S.parcours = [0, 0, 0];
  function voyager(dt) {
    for (var i = 0; i < 3; i++) { S.parcours[i] += image.vitesse[i] * dt; S.voyage[i] = fraction((S.voyage[i] + image.vitesse[i] * dt) * 0.5) * 2; }
  }

  /* La poussière s’écarte au passage de la souris ou du doigt, puis chaque grain revient à sa place.
     Chaque grain est tenu par un ressort. Le calcul ne tourne que quand quelque chose bouge */
  var main = { x: -1e4, y: -1e4, ax: -1e4, ay: -1e4, vx: 0, vy: 0, t: -10, souris: false };
  function toucher(x, y) {
    if (S.temps - main.t > 0.4) { main.ax = x; main.ay = y; }   // une nouvelle visite : pas d’élan depuis l’ancienne place
    main.x = x; main.y = y; main.t = S.temps;
  }
  var grains = null;
  function bousculer(dt) {
    if (!ciel || !image.cam || reduit) return;
    if (!grains) grains = { ecarts: new Float32Array(ciel.nGrains * 3), v: new Float32Array(ciel.nGrains * 2), actif: false };
    var age = S.temps - main.t, force = S.traverse || S.attente ? 0 : 1 - lisse(0.25, 1.1, age);
    if (force <= 0 && !grains.actif) { image.ecarts = null; return; }
    var k = toile.width / LARG, R = (LARG < 760 ? 92 : 135) * k, mx = main.x * k, my = main.y * k, lim = 2400 * k;
    var vx = (main.x - main.ax) / dt * k, vy = (main.y - main.ay) / dt * k, vm = Math.sqrt(vx * vx + vy * vy);
    if (vm > lim) { vx *= lim / vm; vy *= lim / vm; }
    main.ax = main.x; main.ay = main.y;
    var g = ciel.grains, E = grains.ecarts, V = grains.v, n = ciel.nGrains, c = image.cam, zoom = image.zoom, agite = 0;
    var iu0 = INT.u[0], iu1 = INT.u[1], wx = CENTRE[0] - INT.c[0], wy = CENTRE[1] - INT.c[1];
    var X = (wx * iu0 + wy * iu1) / INT.a, Y = (-wx * iu1 + wy * iu0) / INT.b, C = X * X + Y * Y - 1;
    var rep = 3400 * k * force, frein = Math.exp(-3.4 * dt);
    for (var i = 0; i < n; i++) {
      var a = i * 8, th = (g[a] + S.course * g[a + 3]) * TAU, co = Math.cos(th), si = Math.sin(th) * APLAT;
      var dx = AXE_U[0] * co + AXE_V[0] * si, dy = AXE_U[1] * co + AXE_V[1] * si;      // la même place que dans le nuanceur
      var Dx = (dx * iu0 + dy * iu1) / INT.a, Dy = (-dx * iu1 + dy * iu0) / INT.b, A = Dx * Dx + Dy * Dy, B = X * Dx + Y * Dy;
      var ri = (-B + Math.sqrt(Math.max(B * B - A * C, 0))) / A, r = Math.max(ri + (EXT.a - ri) * g[a + 1], 60);
      var px = dx * r, py = dy * r, pz = g[a + 2];
      var q = zoom / Math.max(1 + (px * c.z[0] + py * c.z[1] + pz * c.z[2]) * image.fuite, 0.05);
      var j = i * 3, l = i * 2;
      var ex = image.ox + (px * c.x[0] + py * c.x[1] + pz * c.x[2]) * q + E[j] - mx, ey = image.oy + (px * c.y[0] + py * c.y[1] + pz * c.y[2]) * q + E[j + 1] - my;
      var d2 = ex * ex + ey * ey, leger = 0.55 + 0.9 * g[a + 6];                          // tous les grains n’ont pas le même poids
      if (force > 0 && d2 < R * R) {
        var d = Math.sqrt(d2) + 0.001, f = 1 - d / R, p = rep * f * f * leger * dt / d, w = 7 * f * leger * dt * force;
        V[l] += ex * p + vx * w; V[l + 1] += ey * p + vy * w;
      }
      V[l] = (V[l] - 13 * E[j] * dt) * frein; V[l + 1] = (V[l + 1] - 13 * E[j + 1] * dt) * frein;
      E[j] += V[l] * dt; E[j + 1] += V[l + 1] * dt;
      var vif = Math.min(1, (Math.abs(V[l]) + Math.abs(V[l + 1])) / (300 * k) + (Math.abs(E[j]) + Math.abs(E[j + 1])) / (150 * k));
      E[j + 2] = vif; if (vif > agite) agite = vif;
    }
    grains.actif = agite > 0.004;
    if (!grains.actif && force <= 0) { E.fill(0); V.fill(0); }
    image.ecarts = E;
  }

  /* La toile couvre la fenêtre. Sa finesse baisse d’un cran si la machine peine */
  function mesurer() {
    LARG = Math.max(window.innerWidth, 1); HAUT = Math.max(window.innerHeight, 1);
    pasPiste = pistes.firstElementChild.offsetHeight || HAUT;
    densite = Math.min(window.devicePixelRatio || 1, 2);
    densite *= Math.min(1, Math.sqrt(3.2e6 / (LARG * HAUT * densite * densite)));
    var w = Math.max(8, Math.round(LARG * densite * qualite)), h = Math.max(8, Math.round(HAUT * densite * qualite));
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
    composer();
    regler();
  }

  /* ———————————————————————————— 5. Le son ————————————————————————————
     Cinq sons d’Epidemic Sound, joués par Web Audio. Le son est actif dès l’ouverture, sauf si le visiteur l’a coupé
     lors d’une visite précédente. Un navigateur ne joue pourtant rien avant un geste : tout est chargé d’avance,
     et le premier clic, le premier toucher ou la première touche ouvre la sortie.
     Deux fonds tournent en boucle sous le reste : le drone, grave, et la note tenue.
     Le souffle accompagne chaque voyage, la trace suit la comète de l’arrivée, le tintement marque l’étoile et la planète.
     Le drone est en ré. La note tenue, en la à l’origine, est jouée une quinte plus bas : elle tombe en ré elle aussi.
     Le tintement d’origine sonne sol, do, ré, mi : transposé de −10, −8, −3, +2 ou +4 demi-tons,
     toutes ses notes tombent dans leur gamme */

  var CtxAudio = window.AudioContext || window.webkitAudioContext;
  var SONS = { eclat: 'sons/accord.mp3', accords: 'sons/accords.mp3', souffle: 'sons/souffle.mp3', trace: 'sons/trace.mp3', fond: 'sons/fond.mp3', nappe: 'sons/nappe.mp3' };
  var LITS = {                                        // les deux fonds : où la boucle commence dans le fichier, sa durée, sa cadence
    fond: { debut: 0.3, duree: 45.43, cadence: 1 },
    nappe: { debut: 0.3, duree: 47.14, cadence: 0.6674 }          // une quinte plus bas
  };
  var RECUL = [1, 0.4, 0.2];                          // le fond du site : sur la page, chez Kū, quand elle parle
  var NIVEAU = { fond: 0.8, nappe: 0.4, souffle: 0.5, trace: 0.6, eclat: 0.922 };   // volume de chaque son, pour 1 au plus fort
  var TON_VUE = [-2, 3, 5, -7, 5];                    // l’accord de chaque vue, en demi-tons : la, ré, mi, mi grave, mi
  /* L’accord est une quinte (si et fa dièse) enregistrée en quatre prises : chaque coup en joue une, à tour de rôle.
     La première, seule dans accord.mp3, arrive avec les sons courts. Les trois autres, dans accords.mp3, arrivent avec les fonds :
     d’ici là, la première les remplace. Les morceaux débordent de 30 ms sur le silence qui les sépare, pour qu’aucun décodeur n’en rogne l’attaque */
  var MORCEAUX = { accords: [[0, 1.585], [1.625, 1.765], [3.43, 1.555]] };
  var son = { voulu: true, actif: false, ctx: null, g: null, tampons: {}, morceaux: {}, prise: 0, attente: {}, lits: {}, journal: [], retenus: [], tGeste: -1e9, elan: -1, dernierSouffle: -1e9, parBouton: false, rejoue: false, tClic: 0, veille: 0, minuterieEchec: 0 };
  var bSon = document.getElementById('son'), libelleSon = bSon ? bSon.firstElementChild : null;

  function ton(demiTons) { return Math.pow(2, demiTons / 12); }

  /* Le montage : les effets et les fonds, le volume général, puis un écrêtage doux au cas où plusieurs sons se cumulent */
  function monter(ctx) {
    var sortie = ctx.createGain(), moitie = ctx.createGain(), garde = ctx.createWaveShaper();
    var n = 2049, courbe = new Float32Array(n), i, x, a;
    for (i = 0; i < n; i++) {                          // la courbe couvre −2 à 2 : droite jusqu’à 0,7, puis elle plafonne sous 1
      x = (i / (n - 1)) * 4 - 2; a = Math.abs(x);
      courbe[i] = (a <= 0.7 ? a : 0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)) * (x < 0 ? -1 : 1);
    }
    garde.curve = courbe; moitie.gain.value = 0.5;
    sortie.connect(moitie); moitie.connect(garde); garde.connect(ctx.destination);
    var lits = ctx.createGain(), effets = ctx.createGain();
    lits.connect(sortie); effets.connect(sortie);
    return { sortie: sortie, fin: garde, lits: lits, effets: effets };
  }
  /* Un fond en boucle. Il entre en douceur, pris à l’endroit qu’on veut de sa boucle */
  function boucler(ctx, vers, tampon, lit, gain, depart) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = tampon; s.loop = true; s.loopStart = lit.debut; s.loopEnd = lit.debut + lit.duree; s.playbackRate.value = lit.cadence;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 2.4);
    s.connect(g); g.connect(vers);
    s.start(0, lit.debut + depart * lit.duree);
    return s;
  }
  function emettre(ctx, vers, tampon, quand, gain, cadence, cote) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), p;
    s.buffer = tampon; s.playbackRate.value = cadence; g.gain.value = gain;
    s.connect(g);
    if (cote && ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = cote; g.connect(p); p.connect(vers); }
    else g.connect(vers);
    s.start(quand);
    return s;
  }
  function prisesDe(tampon, morceaux) {               // un tampon par prise
    return morceaux.map(function (m) {
      var fr = tampon.sampleRate, a = Math.min(tampon.length - 1, Math.round(m[0] * fr)), n = Math.max(1, Math.min(tampon.length - a, Math.round(m[1] * fr)));
      var b = son.ctx.createBuffer(tampon.numberOfChannels, n, fr);
      for (var k = 0; k < tampon.numberOfChannels; k++) b.getChannelData(k).set(tampon.getChannelData(k).subarray(a, a + n));
      return b;
    });
  }
  function charger(nom) {
    if (son.attente[nom]) return son.attente[nom];
    var p = fetch(SONS[nom]).then(function (rep) { if (!rep.ok) throw new Error(SONS[nom] + ' ' + rep.status); return rep.arrayBuffer(); })
      .then(function (octets) { return new Promise(function (oui, non) { var d = son.ctx.decodeAudioData(octets, oui, non); if (d && d.catch) d.catch(non); }); })
      .then(function (tampon) { if (MORCEAUX[nom]) son.morceaux[nom] = prisesDe(tampon, MORCEAUX[nom]); son.tampons[nom] = tampon; return tampon; });
    son.attente[nom] = p;
    p.catch(function () { son.attente[nom] = null; });   // après un échec, on pourra réessayer
    return p;
  }

  function jouer(nom, gain, cadence, cote, prise) {
    if (!son.voulu || (S.ku && !son.passage)) return;   // chez Kū, la planète et les vues ne sonnent plus
    var ligne = { t: +S.temps.toFixed(3), nom: nom, gain: +gain.toFixed(3), cadence: +(cadence || 1).toFixed(4), cote: +(cote || 0).toFixed(2), emis: 0 };
    son.journal.push(ligne);
    if (son.journal.length > 300) son.journal.shift();
    if (son.actif) {
      if (son.tampons[nom]) { emettre(son.ctx, son.g.effets, tamponDe(nom, prise), son.ctx.currentTime + 0.005, gain, cadence || 1, cote || 0); ligne.emis = 1; }
      return;
    }
    /* Le geste qui ouvre le son garde les siens : ils partent dès que le navigateur a ouvert la sortie.
       Rien n’est programmé sur un contexte à l’arrêt : tout sortirait d’un coup, bien plus tard */
    var t = performance.now();
    if (t - son.tGeste > 400) return;
    if (son.retenus.length > 7) son.retenus.shift();
    son.retenus.push([t, nom, gain, cadence || 1, cote || 0, ligne, prise]);
  }
  /* Le son vient d’où se trouve le logo : à peine à gauche, à peine à droite */
  function cote() { return vue ? Math.max(-0.5, Math.min(0.5, (vue.cx / LARG - 0.5) * 1.2)) : 0; }
  function tamponDe(nom, prise) {
    var k = prise % 4, autres = son.morceaux.accords;
    return nom === 'eclat' && k > 0 && autres ? autres[k - 1] : son.tampons[nom];
  }
  function tinter(demiTons, force) { jouer('eclat', NIVEAU.eclat * force, ton(demiTons), cote(), son.prise++); }
  /* Le souffle d’un voyage : plus grave et plus long pour un grand saut, un peu plus grave au retour */
  function souffler(saut, sens) {
    var t = performance.now();
    if (t - son.dernierSouffle < 380) return;
    son.dernierSouffle = t;
    jouer('souffle', NIVEAU.souffle * (saut > 1 ? 1.15 : 1), (sens < 0 ? 0.9 : 1) * (saut > 1 ? 0.84 : 1) * (0.97 + 0.06 * Math.random()), 0);
  }
  /* L’ordre des téléchargements : rien avant que la page démarre, puis les trois sons courts, puis les deux fonds et le grain.
     Sur une connexion lente, rien ne prend plus la bande passante des sons de l’arrivée */
  var sonsAutorises = false, sonsLances = false;
  function chargerSons() {
    if (!sonsAutorises || sonsLances || !son.ctx) return null;
    sonsLances = true;
    var courts = Promise.all(['eclat', 'trace', 'souffle'].map(function (nom) { return charger(nom).catch(function () {}); }));
    courts.then(function () {
      ['fond', 'nappe'].forEach(function (nom) { charger(nom).then(lancerLits, function () {}); });
      charger('accords').catch(function () {});
    });
    return courts;
  }
  function lancerLits() {
    if (!son.actif) return;
    Object.keys(LITS).forEach(function (nom) {       // chaque visite prend les fonds à un autre endroit
      if (!son.lits[nom] && son.tampons[nom]) son.lits[nom] = boucler(son.ctx, son.g.lits, son.tampons[nom], LITS[nom], NIVEAU[nom], Math.random());
    });
  }
  /* Les fonds respirent avec le voyage */
  function animerSon() {
    if (!son.actif) return;
    var v = (1 + 0.3 * Math.min(1, Math.abs(S.vit) / 2.2)) * RECUL[S.ku ? (son.kuParle ? 2 : 1) : 0];
    if (Math.abs(v - son.elan) > 0.004) { var lent = Math.abs(v - son.elan) > 0.05 && (S.ku || son.elan < 0.9); son.elan = v; son.g.lits.gain.setTargetAtTime(v, son.ctx.currentTime, lent ? (son.kuParle ? 0.12 : 0.45) : 0.14); }
  }

  function garderSon() { try { localStorage.setItem('jiq-son', son.voulu ? '1' : '0'); } catch (e) {} }
  function marquerSon() { if (bSon) bSon.setAttribute('aria-pressed', son.voulu ? 'true' : 'false'); }
  function sansRetour(p) { if (p && p.catch) p.catch(function () {}); }

  /* Le contexte et son montage. Créé avant tout geste, il reste à l’arrêt jusqu’à ce que le navigateur l’autorise */
  function preparerSon() {
    if (son.ctx) return true;
    try {
      var ctx = new CtxAudio(), g = monter(ctx);
      g.sortie.gain.value = 0;
      ctx.onstatechange = suivreSon;
      son.ctx = ctx; son.g = g;
    } catch (e) { return false; }
    return true;
  }
  function reprendre() { try { sansRetour(son.ctx.resume()); } catch (e) { return false; } return true; }
  function allumer(parBouton) {
    if (!CtxAudio) return;
    son.voulu = true; garderSon(); marquerSon();
    if (parBouton) son.parBouton = true;
    son.tGeste = performance.now();
    if (!preparerSon() || !reprendre()) { echecSon(); return; }
    suivreSon();
  }
  /* Dès que le contexte tourne, on ouvre le volume et on charge. S’il s’arrête, on attend qu’il reparte */
  function suivreSon() {
    var ctx = son.ctx;
    if (!ctx || !son.voulu || document.hidden) return;
    if (ctx.state !== 'running') { son.actif = false; return; }
    if (son.actif) return;
    son.actif = true;
    var t = ctx.currentTime, g = son.g.sortie.gain, maintenant = performance.now();
    var retenus = son.retenus.splice(0).filter(function (r) { return maintenant - r[0] < 500 && son.tampons[r[1]]; });
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(1, t + (retenus.length ? 0.08 : 0.3));
    retenus.forEach(function (r) { emettre(ctx, son.g.effets, tamponDe(r[1], r[6]), t + 0.005, r[2], r[3], r[4]); r[5].emis = 2; });
    Promise.all([charger('eclat'), charger('souffle'), charger('trace')]).then(accueillirSon, echecSon);
    chargerSons();
    lancerLits();
  }
  /* Le premier clic sur « Son » se fait entendre : l’arrivée se rejoue si l’on est en haut de page, sinon la vue tinte */
  function accueillirSon() {
    if (!son.actif || !son.parBouton) return;
    son.parBouton = false;
    if (S.ku) return;
    var posee = courant === 0 && Math.abs(S.p) < 0.05 && S.tIntro < 0;
    if (!son.rejoue && posee && ciel && !reduit && performance.now() - son.tClic < 3000) { son.rejoue = true; rejouer(); }
    else tinter(TON_VUE[courant], 0.6);
  }
  function taire(duree) {   // baisse le volume général, puis met le contexte en veille
    if (!son.ctx) return;
    son.actif = false;
    var ctx = son.ctx, t = ctx.currentTime, g = son.g.sortie.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + duree);
    clearTimeout(son.veille);
    son.veille = setTimeout(function () { if (!son.actif && ctx.state === 'running') sansRetour(ctx.suspend()); }, duree * 1000 + 80);
  }
  function eteindre() { son.voulu = false; garderSon(); marquerSon(); taire(0.35); }
  function echecSon() {                               // une panne ne vaut pas un choix : elle n’est pas gardée pour la prochaine visite
    son.voulu = false; marquerSon(); taire(0.1);
    if (!libelleSon) return;
    libelleSon.textContent = TEXTES[langue].sonEchec;
    clearTimeout(son.minuterieEchec);
    son.minuterieEchec = setTimeout(function () { libelleSon.textContent = TEXTES[langue].son; }, 4000);
  }

  if (bSon && CtxAudio) {
    bSon.hidden = false;
    try { son.voulu = localStorage.getItem('jiq-son') !== '0'; } catch (e) {}
    marquerSon();
    /* Le son est préparé dès l’ouverture et chargé dès que la page démarre. Là où le navigateur le permet, il part avec l’arrivée */
    if (son.voulu && preparerSon()) { reprendre(); suivreSon(); }
    /* Tant que le navigateur retient le son, un clic sur « Son » le lance. Une fois qu’il joue, le clic le coupe */
    bSon.addEventListener('click', function () {
      son.tClic = performance.now();
      if (son.voulu && son.actif) eteindre(); else allumer(true);
    });
    /* Le premier geste ouvre la sortie : un clic, un toucher ou une touche. Défiler ne compte pas pour un navigateur */
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (g) {
      window.addEventListener(g, function (ev) {
        if (!son.voulu || son.actif || document.hidden) return;
        // le bouton « Son » gère lui-même son clic et ses touches Entrée et Espace ; une autre touche sur lui ouvre le son comme ailleurs
        if (ev.target && ev.target.closest && ev.target.closest('#son') && (g !== 'keydown' || ev.key === 'Enter' || ev.key === ' ')) return;
        if (ev.button > 0) return;                    // le clic droit ouvre un menu, pas le son
        /* Une touche qui ne s’adresse pas à la page ne lance rien : Tab, Échap, une touche de combinaison seule, un raccourci du navigateur */
        if (g === 'keydown' && (ev.ctrlKey || ev.metaKey || ev.altKey || /^(Tab|Escape|Shift|Control|Alt|AltGraph|Meta|OS|CapsLock|Dead|Unidentified)$/.test(ev.key))) return;
        allumer(false);
      }, true);
    });
    document.addEventListener('visibilitychange', function () {
      if (!son.ctx || !son.voulu) return;
      if (document.hidden) taire(0.12);
      else { sansRetour(son.ctx.resume()); suivreSon(); }
    });
  }

  /* ———————————————————————————— 6. La page ———————————————————————————— */

  var etiquettes = document.getElementById('etiquettes'), noms = document.getElementById('noms'), textes = document.getElementById('textes');
  var actionTextes = document.getElementById('action-textes'), action = document.getElementById('action');
  var rangs = Array.prototype.slice.call(document.querySelectorAll('.rang'));
  var mue = document.getElementById('mue'), kanji = document.getElementById('kanji');
  var courant = 0, minuterieMue = 0;

  function choisir(i, options) {
    options = options || {};
    if (i < 0 || i >= N_ETATS) return;
    var change = i !== courant; courant = i;
    [etiquettes, noms, textes].forEach(function (pile) {
      Array.prototype.forEach.call(pile.children, function (el, n) {
        var pos = n === i ? '0' : (n < i ? '-1' : '1'), avant = el.getAttribute('data-pos');
        // Un état qui passe d’un côté à l’autre sans s’arrêter ne traverse pas l’écran
        if (avant !== pos && avant !== '0' && pos !== '0') { el.classList.add('saute'); el.setAttribute('data-pos', pos); void el.offsetWidth; el.classList.remove('saute'); }
        else el.setAttribute('data-pos', pos);
        if (n === i) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
        el.inert = n !== i;   // l’adresse de la dernière vue n’est atteignable que là
      });
    });
    Array.prototype.forEach.call(actionTextes.children, function (el, n) {
      var actif = (i === N_ETATS - 1) === (n === 1);
      el.setAttribute('data-pos', actif ? '0' : (n === 0 ? '-1' : '1'));
      if (actif) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
    });
    action.setAttribute('data-sens', i === N_ETATS - 1 ? 'retour' : 'suite');
    rangs.forEach(function (b, n) { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    app.setAttribute('data-etat', i);
    // Le nom : « jikū » se pose, puis devient « JiQ »
    clearTimeout(minuterieMue);
    if (i === 1) { if (options.sansMouvement || reduit) { mue.classList.add('mue'); noms.classList.add('ample'); } else minuterieMue = setTimeout(function () { noms.classList.add('ample'); mue.classList.add('mue'); jouer('souffle', NIVEAU.souffle * 0.45, 1.7, cote()); }, 1900); }
    else { noms.classList.remove('ample'); minuterieMue = setTimeout(function () { mue.classList.remove('mue'); }, 700); }
    if (change && !options.sansMouvement && !reduit && !S.traverse && S.tIntro < 0) secousse(0.75);
    // La vue où l’on arrive tinte. Les vues traversées en route restent muettes
    if (change && !options.sansMouvement && S.tIntro < 0 && !revoir && (i === visee || performance.now() - tVisee > 1500)) tinter(TON_VUE[i], 0.55);
  }

  /* Mesures qui dépendent des polices et de la fenêtre */
  function regler() {
    // Le trait des kanji fait 0,75 px, quelle que soit leur taille
    var r = kanji.firstElementChild.getBoundingClientRect();
    if (r.width > 0) kanji.style.setProperty('--trait', (1000 / r.width * 0.75).toFixed(2));
  }
  function mesurerMue() {
    // Largeur de chaque fente du nom, avant et après, pour que les lettres glissent au lieu de sauter
    var c = document.createElement('canvas').getContext('2d'), T = 200, serre = -0.03;
    c.font = T + 'px Gloock';
    function l(s) { return c.measureText(s).width / T + serre * s.length; }
    mue.style.setProperty('--f1a', l('j').toFixed(4)); mue.style.setProperty('--f1b', l('J').toFixed(4));
    mue.style.setProperty('--f3a', l('kū').toFixed(4)); mue.style.setProperty('--f3b', l('Q').toFixed(4));
  }

  var visee = 0, tVisee = -1e9, revoir = false;
  function aller(i) {
    if (S.traverse || S.ku) return;
    i = Math.max(0, Math.min(N_ETATS - 1, i));
    var d = depuis();
    if (i !== d) souffler(Math.abs(i - d), i > d ? 1 : -1);
    visee = i; tVisee = performance.now();
    // Plus d’une vue d’écart : on y va droit. La page saute à la vue demandée et le logo fait le trajet d’un seul trait
    var direct = i !== d && (Math.abs(i - d) > 1 || !!S.saut);
    if (direct && vue && ciel && !reduit) { S.saut = { de: vue, u: 0, v: 0, sens: i > d ? 1 : -1 }; S.p = i; S.pv = 0; }
    if (filme) { S.force = i; return; }
    window.scrollTo({ top: i * pasPiste, behavior: reduit || direct ? 'auto' : 'smooth' });
  }
  /* La vue d’où l’on part : celle qu’on vient de demander si la page est encore en route */
  function depuis() { return performance.now() - tVisee < 900 ? visee : Math.round(S.cible); }

  racine.classList.add('js');
  document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  appliquerLangue(lireLangue());
  document.querySelectorAll('[data-lettres]:not([data-t])').forEach(decouper);

  var ciel = CreerCiel(toile);
  if (!ciel) racine.classList.add('sans-gl');

  rangs.forEach(function (b, n) { b.addEventListener('click', function () { aller(n); }); });
  /* Au bout de la page, la suite ramène au début et rejoue l’arrivée : par le bouton comme par la molette */
  function recommencer() {
    if (S.traverse || S.ku) return;
    revoir = !!ciel && !reduit;   // l’arrivée va se rejouer : la première vue ne tinte pas deux fois
    if (revoir) traverser(); else aller(0);
  }
  action.addEventListener('click', function () {
    if (depuis() < N_ETATS - 1) { aller(depuis() + 1); return; }
    recommencer();
  });
  /* Changer de langue comme on change de vue : les lettres du titre repartent par le haut et les nouvelles montent,
     les petits textes s’effacent en montant puis arrivent d’un peu plus bas. Seuls les textes qui changent bougent */
  var enBascule = false;
  function basculer(l) { appliquerLangue(l); choisir(courant, { sansMouvement: true }); }
  function changeants(l) {
    var a = TEXTES[langue], b = TEXTES[l], res = [];
    document.querySelectorAll('.barre .genre, #meetKu > [data-t], #son > [data-t], [data-langue], #action-textes > [data-pos="0"], #etiquettes > [data-pos="0"], #textes > [data-pos="0"], #noms > [data-pos="0"][data-t]').forEach(function (e) {
      var cles = e.hasAttribute('data-t') ? [e] : Array.prototype.slice.call(e.querySelectorAll('[data-t]'));
      if (e.hasAttribute('data-langue') || cles.some(function (k) { var c = k.getAttribute('data-t'); return a[c] !== b[c]; })) res.push(e);
    });
    return res;
  }
  function classeEn(els, c) { els.forEach(function (e) { e.classList.add(c); }); }
  function classeHors(els, c) { els.forEach(function (e) { e.classList.remove(c); }); }
  function changerLangue(l) {
    if (enBascule) return;
    try { localStorage.setItem('jiq-langue', l); } catch (e) {}
    if (reduit) { basculer(l); return; }
    enBascule = true;
    var els = changeants(l), titre = els.filter(function (e) { return e.parentNode === noms; }), petits = els.filter(function (e) { return titre.indexOf(e) < 0; });
    classeEn(petits, 'lg-part'); classeEn(titre, 'lg-lettres-part');
    setTimeout(function () {
      basculer(l);
      classeHors(petits, 'lg-part'); classeEn(petits, 'lg-arrive');
      classeHors(titre, 'lg-lettres-part'); classeEn(titre, 'lg-lettres-arrive');
      void document.body.offsetWidth;   // les nouveaux textes partent d’en bas
      classeHors(petits, 'lg-arrive'); classeEn(petits, 'lg-pose'); classeHors(titre, 'lg-lettres-arrive');
      setTimeout(function () { classeHors(petits, 'lg-pose'); enBascule = false; }, 1000);
    }, titre.length ? 560 : 260);
  }
  document.querySelectorAll('[data-langue]').forEach(function (b) {
    b.addEventListener('click', function () { changerLangue(langue === 'fr' ? 'en' : 'fr'); });
  });
  document.addEventListener('keydown', function (ev) {
    if (S.ku) return;
    if (S.attente) {
      if (!ev.altKey && !ev.ctrlKey && !ev.metaKey && !/^(Tab|Escape|Shift|Control|Alt|AltGraph|Meta|OS|CapsLock|Dead|Unidentified)$/.test(ev.key)) { ev.preventDefault(); entrer(); }
      return;
    }
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if ((S.tIntro >= 0 || S.traverse) && /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|PageUp|PageDown|Home|End| |[1-5])$/.test(ev.key)) { ev.preventDefault(); return; }
    var c = ev.target;
    if (c && c.closest && c.closest('button, a, input, textarea, select') && (ev.key === ' ' || ev.key === 'Enter')) return;
    var vers = -1;
    if (ev.key === 'ArrowUp' || ev.key === 'PageUp' || ev.key === 'ArrowLeft' || (ev.key === ' ' && ev.shiftKey)) vers = depuis() - 1;
    else if (ev.key === 'ArrowDown' || ev.key === 'PageDown' || ev.key === ' ' || ev.key === 'ArrowRight') vers = depuis() + 1;
    else if (ev.key === 'Home') vers = 0;
    else if (ev.key === 'End') vers = N_ETATS - 1;
    else if (/^[1-5]$/.test(ev.key)) vers = +ev.key - 1;
    if (vers === N_ETATS && ev.key !== 'End') { ev.preventDefault(); if (!ev.repeat) recommencer(); }   // la suite, depuis la dernière vue : retour au début
    else if (vers >= 0 && vers < N_ETATS) { ev.preventDefault(); aller(vers); }
    else if (vers !== -1 || /^(ArrowDown|ArrowUp|PageDown|PageUp| )$/.test(ev.key)) ev.preventDefault();
  });

  /* La molette : une vue par geste. Sans cela, un cran de molette ne suffirait pas à quitter la vue */
  var roue = { cumul: 0, dernier: 0, attend: false, pas: 0, force: 0 };
  window.addEventListener('wheel', function (ev) {
    if (ev.ctrlKey) return;
    ev.preventDefault();
    if (S.ku) return;
    // Devant la porte et pendant l’arrivée, la molette ne fait pas changer de vue. Le geste en cours est consommé jusqu’au bout,
    // élan compris : il faut un nouveau geste pour descendre
    if (S.attente || S.traverse || S.tIntro >= 0) {
      if (S.attente) entrer();
      roue.dernier = roue.pas = ev.timeStamp; roue.attend = true; roue.cumul = 0;
      return;
    }
    var t = ev.timeStamp, d = ev.deltaY * (ev.deltaMode === 1 ? 32 : 1), f = Math.abs(d);
    if (t - roue.dernier > 200 || (roue.attend && t - roue.pas > 420 && f > roue.force * 2.5 + 20)) { roue.cumul = 0; roue.attend = false; }   // un nouveau geste
    roue.dernier = t; roue.force = f;
    if (roue.attend || t - roue.pas < 450) return;   // jamais deux vues coup sur coup
    roue.cumul += d;
    if (Math.abs(roue.cumul) > 36) {
      roue.attend = true; roue.pas = t;
      if (roue.cumul > 0 && depuis() === N_ETATS - 1) recommencer();   // descendre encore depuis la dernière vue : retour au début
      else aller(depuis() + (roue.cumul > 0 ? 1 : -1));
      roue.cumul = 0;
    }
  }, { passive: false });

  /* Gestes : la souris fait pencher la vue, un glissement de côté la fait pivoter */
  var geste = null;
  function deCote(x, taille) { return taille > 0 ? Math.max(-1, Math.min(1, x / taille * 2 - 1)) : 0; }   // −1 au bord gauche, 0 au milieu, 1 au bord droit
  if (!reduit) {
    window.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'mouse') { main.souris = true; toucher(ev.clientX, ev.clientY); }
      if (ev.pointerType === 'mouse') {
        // La taille est relue ici et la place bornée : la souris peut bouger avant que la page soit mesurée
        S.cibleY = -deCote(ev.clientX, window.innerWidth) * 0.07; S.cibleX = deCote(ev.clientY, window.innerHeight) * 0.045;
        S.dernierGeste = S.temps;
      }
      if (geste && ev.pointerId === geste.id && !S.ku) {
        var dx = (ev.clientX - geste.x) / Math.max(window.innerWidth, 320); geste.x = ev.clientX;
        S.cibleLacet = Math.max(-0.7, Math.min(0.7, S.cibleLacet - dx * 1.5));
        S.vitesse -= Math.max(-1, Math.min(1, dx)) * 0.5;
      }
    }, { passive: true });
    window.addEventListener('pointerdown', function (ev) { if (S.ku || ev.button > 0 || (ev.target.closest && ev.target.closest('button, a'))) return; geste = { id: ev.pointerId, x: ev.clientX }; S.saisi = true; }, { passive: true });
    var lacher = function (ev) { if (geste && ev.pointerId === geste.id) { geste = null; S.saisi = false; } };
    window.addEventListener('pointerup', lacher, { passive: true });
    window.addEventListener('pointercancel', lacher, { passive: true });
    document.addEventListener('mouseleave', function () { S.cibleX = S.cibleY = 0; main.souris = false; });
    // Au doigt : la poussière suit le contact, même quand il fait défiler la page
    ['touchstart', 'touchmove'].forEach(function (nom) { window.addEventListener(nom, function (ev) { var t = ev.touches[0]; if (t && !S.attente && !S.ku) toucher(t.clientX, t.clientY); }, { passive: true }); });
  }
  /* Le curseur devient une main au-dessus du logo, qui se referme quand on le tient */
  function surLogo(x, y) {
    if (!vue || S.attente || S.tIntro >= 0 || S.traverse) return false;
    var tx = CENTRE[0] + (x - (vue.cx - DX * vue.zoom)) / vue.zoom, ty = CENTRE[1] + (y - (vue.cy - DY * vue.zoom)) / vue.zoom;
    var ax = tx - EXT.c[0], ay = ty - EXT.c[1], u = (ax * EXT.u[0] + ay * EXT.u[1]) / EXT.a, v = (-ax * EXT.u[1] + ay * EXT.u[0]) / EXT.b;
    if (u * u + v * v < 1.06) return true;                                                                      // l’anneau et son intérieur
    if (Math.abs(tx - ETOILE[0]) / 250 + Math.abs(ty - ETOILE[1]) / 310 < 1) return true;                        // l’étoile
    var s = (ty - 720) / 600; return s > 0 && s < 1.02 && Math.abs(tx - entre(1090, QUEUE.t[0], s)) < entre(130, 40, s);   // la queue
  }
  var etatMain = '';
  function saisirMain() {
    var e = main.souris && !reduit ? (S.saisi ? 'tenu' : (surLogo(main.x, main.y) ? 'sur-logo' : '')) : '';
    if (e === etatMain) return;
    if (etatMain) racine.classList.remove(etatMain);
    if (e) racine.classList.add(e);
    etatMain = e;
  }

  /* ——— Arrivée ——— */
  function etape(n) { racine.classList.add('arrive-' + n); }
  /* L’arrivée attend que ses deux premiers sons soient chargés, une seconde et demie au plus.
     Le logo au trait reste à l’écran pendant ce temps */
  function retenir() {
    var parti = false;
    function lacher() { if (parti) return; parti = true; S.retenue = false; arriver(); }
    if (!son.voulu || !son.ctx || (son.tampons.eclat && son.tampons.trace)) { lacher(); return; }
    S.retenue = true;
    Promise.all([charger('eclat'), charger('trace')]).then(lacher, lacher);
    setTimeout(lacher, 1500);
  }
  function pret() { racine.classList.add('pret'); racine.classList.remove('entree'); }
  function toutMontrer() { S.marches = []; etape(1); etape(2); etape(3); pret(); }
  /* Les textes arrivent pendant que le logo se trace, réglés sur son horloge et non sur la pendule :
     si les images tardent ou que l’onglet est en arrière-plan, ils l’attendent au lieu de le devancer */
  function marcher(liste) { S.tMarche = 0; S.marches = liste; }
  function arriver() {
    marcher([[0.15, function () { etape(1); }], [1.25, function () { etape(2); }], [1.75, function () { etape(3); }], [3, pret]]);
    // Garde-fou : si les images s’arrêtent net alors que la page est visible, les textes viennent quand même
    var garde = setInterval(function () {
      if (!S.marches.length) { clearInterval(garde); return; }
      if (!document.hidden && performance.now() - derniereImage > 2500) { clearInterval(garde); toutMontrer(); }
    }, 1000);
  }

  /* ——— L’écran d’entrée : le logo au trait, que le visiteur touche pour entrer.
     Ce geste ouvre aussi le son, qu’un navigateur ne laisse jamais partir tout seul ——— */
  var porte = document.getElementById('porte');
  function porteUtile(enRoute) {
    return !!porte && !!ciel && !reduit && !filme && !enRoute && son.voulu && !!CtxAudio && !(son.ctx && son.ctx.state === 'running');
  }
  function placerPorte() {
    if (!porte || porte.hidden || !vues[0]) return;
    var v = vues[0], bas = v.cy + BOITE.h / 2 * v.zoom;
    porte.style.setProperty('--porte-x', v.cx.toFixed(1) + 'px');
    porte.style.setProperty('--porte-y', Math.min(window.innerHeight - 44, bas + 22).toFixed(1) + 'px');
  }
  function attendre() {
    S.attente = true; S.contour = 1;
    racine.classList.add('attente');
    porte.hidden = false; placerPorte();   // pas de focus d’office : le clavier entre par n’importe quelle touche
    // Derrière la porte, rien n’est atteignable : la touche Tab ne mène qu’à « Entrer »
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== porte && el.tagName !== 'SCRIPT') { el.inert = true; el.setAttribute('data-derriere', ''); }
    });
  }
  function entrer() {
    if (!S.attente) return;
    S.attente = false;
    racine.classList.remove('attente');
    if (window.scrollY) window.scrollTo(0, 0);
    document.querySelectorAll('[data-derriere]').forEach(function (el) { el.inert = false; el.removeAttribute('data-derriere'); });
    porte.classList.add('partie');
    setTimeout(function () { porte.hidden = true; }, 520);
    retenir();
  }
  if (porte) {
    porte.addEventListener('click', entrer);
    // Défiler ne donne pas le son, mais ouvre la porte : personne ne reste bloqué devant
    window.addEventListener('touchmove', function (ev) {
      if (S.attente) { ev.preventDefault(); entrer(); }
      else if (S.tIntro >= 0 || S.traverse || S.ku) ev.preventDefault();
    }, { passive: false });
  }

  /* Au doigt, la page s’arrête à la dernière vue : un glissement vers le haut commencé là ramène au début */
  var doigt = null;
  window.addEventListener('touchstart', function (ev) {
    var t = ev.touches[0];
    doigt = ev.touches.length === 1 && !S.attente && !S.ku && S.tIntro < 0 && depuis() === N_ETATS - 1 && !(ev.target.closest && ev.target.closest('button, a')) ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  window.addEventListener('touchend', function (ev) {
    if (!doigt) return;
    var t = ev.changedTouches[0], dx = t.clientX - doigt.x, dy = t.clientY - doigt.y;
    doigt = null;
    if (dy < -70 && Math.abs(dy) > Math.abs(dx) * 1.5 && depuis() === N_ETATS - 1) recommencer();
  }, { passive: true });
  window.addEventListener('touchcancel', function () { doigt = null; }, { passive: true });

  function rejouer() {
    lancerIntro();
    ['arrive-2', 'arrive-3', 'pret'].forEach(function (c) { racine.classList.remove(c); });
    racine.classList.add('entree');
    marcher([[1.25, function () { etape(2); }], [1.75, function () { etape(3); }], [3, pret]]);
  }

  var dernier = 0, derniereImage = 0, enMarche = false, lentes = 0, comptees = 0;
  var planche = (window.devicePixelRatio || 1) >= 1.5 ? 0.5 : 0.66;   // finesse minimale de la toile
  var halte = 0, enVoyage = false;
  function lire() {
    S.cible = filme ? S.force : Math.max(0, Math.min(N_ETATS - 1, window.scrollY / pasPiste));
    // Un défilement au doigt ne passe pas par aller() : le souffle part quand la vue quitte sa place
    if (!enVoyage && Math.abs(S.cible - halte) > 0.03) { enVoyage = true; souffler(1, S.cible > halte ? 1 : -1); }
    else if (enVoyage && Math.abs(S.cible - Math.round(S.cible)) < 0.004 && (!ciel || Math.abs(S.p - S.cible) < 0.03)) { enVoyage = false; halte = Math.round(S.cible); }
    var e = Math.round(S.cible);
    if (e !== courant) choisir(e);
  }
  function boucle(ms) {
    if (!enMarche) return;
    var t = ms / 1000, brut = dernier ? t - dernier : 0.016, dt = Math.min(0.05, Math.max(0, brut));
    dernier = t; derniereImage = performance.now();
    if (S.ku) { avancer(dt); dessiner(); voyager(dt); animerSon(); requestAnimationFrame(boucle); return; }   // chez Kū : le ciel et le fond sonore, rien d’autre
    lire(); avancer(dt); bousculer(dt || 0.001); dessiner(); voyager(dt); animerSon(); saisirMain();
    // Si les images tardent, la toile perd un cran de finesse : la fluidité passe avant
    if (brut < 0.2) { comptees++; if (brut > 0.024) lentes++; }
    if (comptees >= 90) {
      if (lentes > 40 && qualite > planche) { qualite = Math.max(planche, qualite - 0.17); mesurer(); dessiner(); }   // redessinée aussitôt : sinon l’image d’après montrerait une toile vide
      comptees = 0; lentes = 0;
    }
    requestAnimationFrame(boucle);
  }

  var minuterie = 0;
  window.addEventListener('resize', function () { clearTimeout(minuterie); minuterie = setTimeout(function () { mesurer(); if (S.ku) reposer(); else lire(); placerPorte(); if (!enMarche) { avancer(0); dessiner(); } }, 60); });
  document.addEventListener('visibilitychange', function () { dernier = 0; });

  function demarrer() {
    var tard = performance.now() > 7600;   // le filet de sécurité de la feuille de style a déjà tout montré
    if (tard) racine.classList.add('figer');   // la page reste telle quelle : aucun texte ne repart de zéro
    racine.classList.add('vivant');
    sonsAutorises = true;
    var courts = son.voulu ? chargerSons() : null, grain = function () { racine.classList.add('grain'); };
    if (courts) { courts.then(grain); setTimeout(grain, 2500); } else grain();   // le grain vient après les sons de l’arrivée
    policesPretes = true; crener();
    mesurerMue(); mesurer(); lire();
    var enRoute = S.cible > 0.5 || tard;
    choisir(Math.round(S.cible), { sansMouvement: true });
    S.p = S.cible; halte = Math.round(S.cible);
    if (!ciel) { toutMontrer(); window.addEventListener('scroll', lire, { passive: true }); return; }
    if (reduit || enRoute || filme) { toutPoser(); toutMontrer(); avancer(0); dessiner(); }
    else {
      lancerIntro();
      if (porteUtile(enRoute)) attendre(); else retenir();
    }
    if (tard) { void document.body.offsetWidth; requestAnimationFrame(function () { racine.classList.remove('figer'); }); }
    if (!filme && !reduit) { enMarche = true; requestAnimationFrame(boucle); }
    else if (reduit) window.addEventListener('scroll', function () { if (S.ku) return; lire(); avancer(0); dessiner(); }, { passive: true });
  }

  /* ——— Chez Kū ———
     Le ciel est commun aux deux : ses étoiles continuent pendant que le logo et les textes s’effacent, puis tout revient à la même vue.
     Le trajet a l’élan et le souffle d’un changement de vue, en avant pour y aller, en arrière pour revenir */
  function reposer() {   // la page reste calée sur sa vue, même si la fenêtre a changé de taille
    if (!filme) window.scrollTo({ top: courant * pasPiste, behavior: 'instant' });
    S.force = S.cible = S.p = courant; S.pv = 0; S.saut = null; halte = visee = courant; enVoyage = false; tVisee = -1e9;
  }
  function passer(nom, gain, cadence, cote) { son.passage = true; jouer(nom, gain, cadence, cote || 0, son.prise); son.passage = false; }
  function chezKu(oui) {
    oui = !!oui;
    if (S.ku === oui) return;
    if (oui) {
      if (S.traverse || S.tIntro >= 0 || S.attente) { S.traverse = null; revoir = false; racine.classList.remove('traverse'); toutPoser(); toutMontrer(); }   // parti en pleine arrivée : au retour, tout est en place
      geste = doigt = null; S.saisi = false; S.cibleLacet = 0; main.t = -10; main.souris = false; saisirMain();
      roue.attend = true; roue.cumul = 0;
    }
    S.ku = oui; son.kuParle = false;
    racine.classList.toggle('chez-ku', oui);
    app.inert = oui;
    reposer();
    if (!oui) { S.cibleX = S.cibleY = 0; mesurer(); choisir(courant, { sansMouvement: true }); roue.attend = false; roue.dernier = roue.pas = -1e9; dernier = 0; }
    if (reduit || !ciel) { S.voile = oui ? 0 : 1; S.patience = 0; avancer(0); dessiner(); return; }
    S.elan = oui ? 1.5 : -1.1;
    passer('souffle', NIVEAU.souffle, oui ? 1 : 0.9);
  }
  var bKu = document.getElementById('meetKu');

  /* Contrôles : avancer l’horloge à la main */
  window.JIQ = {
    ku: { aller: chezKu, parle: function (oui) { son.kuParle = !!oui; }, pose: function () { passer('eclat', NIVEAU.eclat * 0.42, ton(5)); son.prise++; },
      // Le filet : à chaque réplique choisie, l’accord d’une des cinq vues, en plus doux, du côté où l’étoile se pose
      accord: function (i, x, force) { passer('eclat', NIVEAU.eclat * 0.28 * force, ton(TON_VUE[i % N_ETATS]), (x - 0.5) * 0.6); son.prise++; },
      elan: function () { if (reduit) return; S.elan = 1; passer('souffle', NIVEAU.souffle * 0.55, 1.2); },
      // La souris chez Kū déplace le ciel comme sur la page
      pointeur: function (x, y) { if (reduit) return; S.cibleY = -deCote(x, window.innerWidth) * 0.07; S.cibleX = deCote(y, window.innerHeight) * 0.045; S.dernierGeste = S.temps; },
      voulu: function () { return son.voulu; }, bouton: bKu },
    pas: function (ms) { var n = Math.max(1, Math.round(ms / 8)); for (var i = 0; i < n; i++) { lire(); avancer(ms / 1000 / n); voyager(ms / 1000 / n); } bousculer(Math.min(0.05, ms / 1000)); dessiner(); saisirMain(); },
    aller: function (i) { S.force = i; }, choisir: choisir, etat: S, intro: lancerIntro, poser: toutPoser, vues: function () { return vues; },
    image: image, dessiner: dessiner, mesurer: mesurer, allerVrai: aller, vue: function () { return vue; }, attendre: attendre, entrer: entrer, recommencer: recommencer, toucher: toucher, main: main,
    son: { journal: son.journal, tampons: son.tampons, monter: monter, emettre: emettre, boucler: boucler, niveau: NIVEAU, lits: LITS,
      etat: function () { var d = {}; Object.keys(son.tampons).forEach(function (k) { d[k] = +son.tampons[k].duration.toFixed(3); }); return { voulu: son.voulu, actif: son.actif, contexte: son.ctx ? son.ctx.state : null, frequence: son.ctx ? son.ctx.sampleRate : 0, fonds: Object.keys(son.lits).length, retenus: son.retenus.length, tampons: d }; },
      graphe: function () { return son.g; }, contexte: function () { return son.ctx; } }
  };

  if (!reduit && !filme) racine.classList.add('entree');
  var polices = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var parti = false;
  function partir() { if (parti) return; parti = true; demarrer(); }
  polices.then(partir);
  setTimeout(partir, 1400);
})();
