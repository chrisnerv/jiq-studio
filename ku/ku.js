/* JiQ Studio — Kū : le bouton de la barre, le passage et sa voix.
   Sa pièce est une page à part, posée dans un cadre transparent au-dessus du ciel du site. Rien n’est téléchargé
   avant que le visiteur s’approche du bouton. Le portrait est une création de JiQ Studio, animée par le moteur Iki (voir LICENCES.txt) */
(function () {
  'use strict';

  var J = window.JIQ && window.JIQ.ku, bouton = J && J.bouton;
  if (!bouton || !window.Promise || !window.fetch) return;
  var ICI = document.currentScript.src.replace(/[^\/]*$/, '');
  var racine = document.documentElement, reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bSon = document.getElementById('son');
  function anglais() { return racine.lang === 'en'; }
  var MOTS = {
    fr: { titre: 'Rencontrer Kū', retour: 'Retour', arrive: 'Kū arrive', reseau: 'La connexion a coupé avant l’arrivée de Kū', panne: 'Ce navigateur n’arrive pas à afficher Kū', local: 'Kū ne s’ouvre que depuis une page en ligne', encore: 'Réessayer' },
    en: { titre: 'Meet Kū', retour: 'Back', arrive: 'Kū is on her way', reseau: 'The connection dropped before Kū arrived', panne: 'This browser can’t display Kū', local: 'Kū only opens from an online page', encore: 'Try again' }
  };
  function mot(c) { return MOTS[anglais() ? 'en' : 'fr'][c]; }

  /* ———————————————————————————— 1. L’atelier ————————————————————————————
     Télécharger, lire, décompresser : tout ce qui est long se fait à côté de la page, dans un second fil. L’étoile et le ciel ne s’arrêtent
     donc jamais pendant que Kū arrive. Cette fonction ne connaît que son port : si le navigateur refuse un second fil, elle tourne dans la page.
     Un paquet est un fichier .js : une ligne d’en-tête, puis des données. L’hébergeur compresse ces fichiers, l’atelier les lit comme du texte
     et sait donc où il en est. Une coupure est reprise deux fois avant de renoncer, un arrêt de quinze secondes compte pour une coupure */
  var VERSION = '06c71ea1f7', POIDS = {reelle: 2176555, modele: 1978992, textures: 2870190, 'voix-accueil': 258976, 'voix-mots': 1054123, 'voix-scenes': 1648641, 'voix-ralenti': 3745439};   // le poids de chaque paquet une fois décompressé, pour l’avancée
  function atelier(port, ici, version, seul) {
    'use strict';
  /* Un décodeur FLAC pour une voix seule, en 16 bits. Les prises voyagent compressées sans perte et ressortent au bit près,
     de la même façon dans tous les navigateurs */
  function deFlac(o) {
    var p = 4, fin = 0, hz = 44100, total = 0;
    while (!fin) {
      fin = o[p] & 128;
      if ((o[p] & 127) === 0) { hz = (o[p + 14] << 12) | (o[p + 15] << 4) | (o[p + 16] >> 4); total = ((o[p + 18] << 24) | (o[p + 19] << 16) | (o[p + 20] << 8) | o[p + 21]) >>> 0; }
      p += 4 + ((o[p + 1] << 16) | (o[p + 2] << 8) | o[p + 3]);
    }
    var sortie = new Int16Array(total), q = p * 8, bout = o.length * 8, fait = 0;
    function voir() { var i = q >>> 3, s = q & 7; return (((o[i] << 24) | (o[i + 1] << 16) | (o[i + 2] << 8) | o[i + 3]) << s) | (o[i + 4] >>> (8 - s)); }   // les 32 bits qui suivent
    function lire(n) { if (!n) return 0; var v = voir() >>> (32 - n); q += n; return v; }
    function signe(n) { var v = voir() >> (32 - n); q += n; return v; }
    while (fait < total && q < bout) {
      if (lire(14) !== 0x3ffe) throw new Error('FLAC');
      q += 2;
      var cb = lire(4), ch = lire(4); q += 8;                       // canal, finesse, bit réservé
      var u = lire(8); if (u & 128) while (u & 64) { q += 8; u <<= 1; }        // le numéro de l’image, dont on n’a pas besoin
      var n = cb === 1 ? 192 : cb === 6 ? lire(8) + 1 : cb === 7 ? lire(16) + 1 : cb < 6 ? 576 << (cb - 2) : 256 << (cb - 8);
      if (ch === 12) q += 8; else if (ch > 12) q += 16;
      q += 9;                                                       // contrôle, puis un bit à zéro
      var genre = lire(6), perdus = 0, bits = 16, s = new Int32Array(n), i, j;
      if (lire(1)) { perdus = 1; while (!lire(1)) perdus++; bits -= perdus; }
      if (genre === 0) s.fill(signe(bits));
      else if (genre === 1) for (i = 0; i < n; i++) s[i] = signe(bits);
      else {
        var ordre = genre >= 32 ? genre - 31 : genre & 7, coefs = null, pas = 1;
        for (i = 0; i < ordre; i++) s[i] = signe(bits);
        if (genre >= 32) {
          var fin1 = lire(4) + 1, dec = signe(5); pas = Math.pow(2, dec); coefs = [];
          for (i = 0; i < ordre; i++) coefs.push(signe(fin1));
        }
        var large = lire(2) ? 5 : 4, parts = 1 << lire(4), taille = n / parts, a = ordre;
        for (j = 0; j < parts; j++) {
          var k = lire(large), z = (j + 1) * taille;
          if (k === (1 << large) - 1) { k = lire(5); for (; a < z; a++) s[a] = k ? signe(k) : 0; }
          else for (; a < z; a++) {
            var x = 0, w;
            while (!(w = voir())) { x += 32; q += 32; }
            w = Math.clz32(w); x += w; q += w + 1;
            if (k) { x = (x << k) | (voir() >>> (32 - k)); q += k; }
            s[a] = (x >>> 1) ^ -(x & 1);
          }
        }
        if (coefs) for (i = ordre; i < n; i++) { var som = 0; for (j = 0; j < ordre; j++) som += coefs[j] * s[i - 1 - j]; s[i] += Math.floor(som / pas); }
        else if (ordre === 1) for (i = 1; i < n; i++) s[i] += s[i - 1];
        else if (ordre === 2) for (i = 2; i < n; i++) s[i] += 2 * s[i - 1] - s[i - 2];
        else if (ordre === 3) for (i = 3; i < n; i++) s[i] += 3 * s[i - 1] - 3 * s[i - 2] + s[i - 3];
        else if (ordre === 4) for (i = 4; i < n; i++) s[i] += 4 * s[i - 1] - 6 * s[i - 2] + 4 * s[i - 3] - s[i - 4];
      }
      for (i = 0; i < n && fait < total; i++) sortie[fait++] = s[i] << perdus;
      q = ((q + 7) & ~7) + 16;                                      // on se recale sur l’octet, puis le contrôle de fin
    }
    return { hz: hz, son: sortie };
  }
    var tete = null, vues = [], toutes = false, reveil = null, banques = {}, file = [], occupe = false;
    function dire(m, objets) { try { port.postMessage(m, objets || []); } catch (e) { port.postMessage(m); } }
    /* Le contenu d’un paquet, sans son en-tête. Un paquet d’une autre version, gardé par le navigateur, est redemandé une fois à la source */
    function charger(nom, essai) {
      function corps(t) { return t.slice(t.indexOf('\n') + 1); }
      return tenter(nom, essai, false).then(function (t) { return t.slice(0, t.indexOf('\n')).indexOf(version) >= 0 ? corps(t) : tenter(nom, essai, true).then(corps); });
    }
    function tenter(nom, essai, frais) {
      var arret = typeof AbortController === 'function' ? new AbortController() : null, garde = 0, recu = 0, dit = 0, options = {}, morceaux = [], fil = nom === 'textures' ? devider() : null;
      function garder(t) { if (!fil) morceaux.push(t); else fil(t); }
      function veiller() { clearTimeout(garde); garde = setTimeout(function () { if (arret) arret.abort(); }, 15000); }
      if (arret) options.signal = arret.signal;
      if (frais) options.cache = 'reload';
      dire({ genre: 'avancee', nom: nom, recu: 0 }); veiller();
      return fetch(ici + nom + '.js?v=' + version, options).then(function (r) {
        if (!r.ok) throw new Error(nom + ' ' + r.status);
        if (!r.body || !r.body.getReader) return r.text().then(garder);
        var lecteur = r.body.getReader(), dec = new TextDecoder();
        function suite() {
          return lecteur.read().then(function (m) {
            if (m.done) return garder(dec.decode());
            veiller(); recu += m.value.length; garder(dec.decode(m.value, { stream: true }));
            if (recu - dit > 1.5e5) { dit = recu; dire({ genre: 'avancee', nom: nom, recu: recu }); }
            return suite();
          });
        }
        return suite();
      }).then(function () {
        clearTimeout(garde);
        return fil ? fil() : morceaux.join('');
      }).catch(function (e) {
        clearTimeout(garde);
        if (essai >= 2) throw e;
        return new Promise(function (oui) { setTimeout(oui, 500 + 900 * essai); }).then(function () { return tenter(nom, essai + 1, frais); });
      });
    }
    /* Les images se lisent au fil du téléchargement : chacune part se décompresser dès qu’elle est complète, sans attendre les autres.
       Appelé sans rien, le dévidoir rend l’en-tête, et vérifie que la liste est arrivée jusqu’au bout */
    function devider() {
      var reste = '', tete = null, bonne = false, rang = 0;
      return function (t) {
        var a, b, c;
        if (t === undefined) { if (tete !== null && bonne && reste.indexOf(']') < 0) throw new Error('incomplet'); toutes = bonne; return tete + '\n'; }
        reste += t;
        if (tete === null) { a = reste.indexOf('\n'); if (a < 0) return; tete = reste.slice(0, a); bonne = tete.indexOf(version) >= 0; reste = reste.slice(a + 1); }
        if (!bonne) return;
        for (c = 0; (a = reste.indexOf('"', c)) >= 0 && (b = reste.indexOf('"', a + 1)) >= 0; c = b + 1) {
          if (rang++ >= vues.length) vues.push(new Blob([octets(reste.slice(a + 1, b))], { type: reste.substr(a + 1, 5) === 'iVBOR' ? 'image/png' : 'image/webp' }));
        }
        reste = reste.slice(c);
        if (reveil) { a = reveil; reveil = null; a(); }
      };
    }
    function octets(b64) { var s = atob(b64), n = s.length, o = new Uint8Array(n); for (var i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o; }
    /* Les longues listes de nombres du portrait voyagent serrées (voir compact.cjs) : des entiers, notés par différence avec le point d’avant,
       les suites de zéros réunies. Elles se déplient dans deux blocs que la page reçoit sans les recopier */
    function deplier(d) {
      var LISTES = { offsets: 1, vertices: 1, uvs: 1, points: 1, indices: 1 }, o = octets(d.listes), p = 0, n = 0, ni = 0, i = 0, j = 0, f, u;
      function nombre() { var r = 0, k = 1, b; do { b = o[p++]; r += (b & 127) * k; k *= 128; } while (b > 127); return r; }
      function suivre(q, faire) { for (var c in q) { if (LISTES[c]) faire(q, c, q[c]); else if (q[c] && typeof q[c] === 'object') suivre(q[c], faire); } }
      suivre(d.modele, function (q, c, l) { if (c === 'indices') ni += l; else n += l; });
      f = new Float32Array(n); u = new Uint16Array(ni);
      suivre(d.modele, function (q, c, l) {
        var entier = c === 'indices', t = entier ? u.subarray(j, j + l) : f.subarray(i, i + l), div = Math.pow(10, nombre()), avant = [0, 0], z = 0, k, a, x;
        if (entier) j += l; else i += l;
        for (k = 0; k < l; k++) {
          a = entier ? 0 : k & 1;
          if (z) z--; else { x = nombre(); if (!x) z = nombre() - 1; else avant[a] += x & 1 ? -(x + 1) / 2 : x / 2; }
          t[k] = avant[a] / div;
        }
        q[c] = t;
      });
      return [f.buffer, u.buffer];
    }
    /* Les images d’une visite, décompressées à mesure qu’elles arrivent et remises dans l’ordre, par petits lots */
    var courante = 0;
    function donner(visite) {
      if (visite === courante) return;
      var peut = typeof createImageBitmap === 'function', faites = [], i = 0, lot = [], poids = 0;
      courante = visite; reveil = null;
      function ouvrir(b) { return (peut ? createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'none' }) : Promise.resolve(b)).catch(function () { return b; }); }
      function envoyer() { if (lot.length) dire({ genre: 'images', visite: visite, premier: i - lot.length, images: lot }, lot.filter(function (b) { return !(b instanceof Blob); })); lot = []; poids = 0; }
      (function suite() {
        if (visite !== courante) return;
        while (faites.length < vues.length) faites.push(ouvrir(vues[faites.length]));
        if (i >= faites.length) { envoyer(); if (!toutes) reveil = suite; return; }
        faites[i].then(function (b) { lot.push(b); poids += (b.width || 300) * (b.height || 300); i++; if (poids > 4e5) envoyer(); suite(); });
      })();
    }
    /* Les photos de Kū réelle, décompressées toutes ensemble à chaque visite */
    function ouvrirTete() {
      var peut = typeof createImageBitmap === 'function';
      Promise.all(tete.vues.map(function (b) { return (peut ? createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'none' }) : Promise.resolve(b)).catch(function () { return b; }); }))
        .then(function (l) { dire({ genre: 'tete', noms: tete.noms, images: l, donnees: tete.donnees }, l.filter(function (b) { return !(b instanceof Blob); })); });
    }
    /* Les prises de voix, une par une. Celle qu’on réclame passe devant */
    function avancer() {
      if (occupe || !file.length) return;
      occupe = true;
      setTimeout(function () {
        occupe = false;
        var id = file.shift(), c = id.split('/'), b = banques[c[0]], t = b && b[c[1]], r;
        if (typeof t === 'string') { b[c[1]] = true; try { r = deFlac(octets(t)); dire({ genre: 'prise', id: id, hz: r.hz, son: r.son }, [r.son.buffer]); } catch (e) {} }
        avancer();
      }, seul ? 60 : 0);
    }
    function lire(nom, t) {
      if (nom === 'textures') { dire({ genre: 'lu', nom: nom, prises: [] }); return; }   // déjà lues en chemin
      if (nom === 'reelle') { t = JSON.parse(t); tete = { noms: Object.keys(t.images), donnees: t.donnees }; tete.vues = tete.noms.map(function (n) { return new Blob([octets(t.images[n])], { type: 'image/webp' }); }); dire({ genre: 'lu', nom: nom, prises: [] }); return; }
      var d = JSON.parse(t), prises = [];
      if (nom === 'modele') { t = deplier(d); dire({ genre: 'lu', nom: nom, prises: prises, modele: d.modele }, t); return; }
      Object.keys(d).forEach(function (b) {
        var v = banques[b] || (banques[b] = {});
        Object.keys(d[b]).forEach(function (n) { v[n] = d[b][n]; prises.push(b + '/' + n); if (!/Lent/.test(b)) file.push(b + '/' + n); });   // le ralenti se prépare à la demande
      });
      dire({ genre: 'lu', nom: nom, prises: prises }); avancer();
    }
    port.onmessage = function (ev) {
      var m = ev.data, i;
      if (m.genre === 'images') donner(m.visite);
      else if (m.genre === 'tete') ouvrirTete();
      else if (m.genre === 'prise') { i = file.indexOf(m.id); if (i >= 0) file.splice(i, 1); file.unshift(m.id); avancer(); }
      else charger(m.nom, m.essai || 0).then(function (t) { lire(m.nom, t); }).catch(function (e) { dire({ genre: 'erreur', nom: m.nom, message: String(e) }); });
    };
    dire({ genre: 'pret' });
  }

  var ouverture = null, port = null, dansPage = null, attentes = {}, lectures = {}, recu = {}, modele = null, venu = false;
  function atelierDansLaPage() {
    if (dansPage) return dansPage;
    var elle = { postMessage: function (m) { setTimeout(function () { recevoir({ data: m }); }, 0); } };
    atelier(elle, ICI, VERSION, true);
    port = dansPage = { postMessage: function (m) { setTimeout(function () { elle.onmessage({ data: m }); }, 0); } };
    if (vues) port.postMessage({ genre: 'images', visite: visite });          // la visite en cours attend déjà ses images
    return port;
  }
  function ouvrirAtelier() {
    if (ouverture) return ouverture;
    ouverture = new Promise(function (oui) {
      var garde = 0, second = null;
      function renoncer() { if (port) return; clearTimeout(garde); if (second) second.terminate(); oui(atelierDansLaPage()); }
      try {
        var adresse = URL.createObjectURL(new Blob(['(' + atelier + ')(self, ' + JSON.stringify(ICI) + ', ' + JSON.stringify(VERSION) + ', false);'], { type: 'text/javascript' }));
        second = new Worker(adresse);
        second.onmessage = function (ev) {
          if (ev.data.genre === 'lu') venu = true;                            // le second fil sait télécharger
          if (ev.data.genre !== 'pret') return recevoir(ev);
          if (port) return; clearTimeout(garde); URL.revokeObjectURL(adresse); port = second; oui(second);
        };
        second.onerror = renoncer; garde = setTimeout(renoncer, 3000);
      } catch (e) { renoncer(); }
    });
    return ouverture;
  }
  function recevoir(ev) {
    var m = ev.data, a = attentes[m.nom];
    if (m.genre === 'images') rangerVues(m);
    else if (m.genre === 'tete') { if (attendTete) { attendTete(m); attendTete = null; } else m.images.forEach(rendre); }
    else if (m.genre === 'prise') voix.pcm[m.id] = { hz: m.hz, son: m.son };
    else if (m.genre === 'avancee') recu[m.nom] = m.recu;
    else if (a) {
      delete attentes[m.nom];
      if (m.genre === 'erreur') return a[1](new Error(m.message));
      recu[m.nom] = POIDS[m.nom];
      if (m.modele) modele = m.modele;
      m.prises.forEach(function (id) { voix.connues[id] = true; });
      a[0]();
    }
  }
  function confier(a, nom, essai) { return new Promise(function (oui, non) { attentes[nom] = [oui, non]; a.postMessage({ genre: 'paquet', nom: nom, essai: essai }); }); }
  /* Un paquet entier, téléchargé puis lu. Si le second fil n’a jamais rien pu télécharger, la page essaie une fois elle-même */
  function lire(nom) {
    if (lectures[nom]) return lectures[nom];
    var p = lectures[nom] = ouvrirAtelier().then(function () {
      var a = port;
      return confier(a, nom, 0).catch(function (e) {
        if (a === dansPage || venu || navigator.onLine === false) throw e;
        return confier(atelierDansLaPage(), nom, 2);
      });
    });
    p.catch(function () { if (lectures[nom] === p) { delete lectures[nom]; delete recu[nom]; } });   // après un échec, on pourra redemander
    return p;
  }
  function avancee(noms) {
    var fait = 0, total = 0;
    noms.forEach(function (n) { total += POIDS[n]; fait += Math.min(recu[n] || 0, POIDS[n]); });
    return total ? fait / total : 1;
  }
  /* Deux portraits, et un seul téléchargé : celui du dernier passage, ou celui qui accueille les nouveaux venus */
  var ACCUEIL = 'reelle', PORTRAITS = { reelle: ['reelle'], dessin: ['modele', 'textures'] }, choix = null, attendTete = null;
  function lequel() {
    if (!choix) { try { choix = localStorage.getItem('jiq.ku.portrait'); } catch (e) {} if (!PORTRAITS[choix]) choix = ACCUEIL; }
    return choix;
  }
  function portrait() { return Promise.all(PORTRAITS[lequel()].map(lire)); }

  /* Les images de la visite en cours. Une image arrivée trop tard, ou après un départ, est rendue tout de suite */
  var visite = 0, vues = null, premieres = null;
  function rendre(b) { if (b) Promise.resolve(b).then(function (i) { if (i && i.close) i.close(); }, function () {}); }
  function enImage(b) {   // l’atelier n’a pas pu la décompresser : la page s’en charge
    if (!(b instanceof Blob)) return Promise.resolve(b);
    if (window.createImageBitmap) return createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'none' });
    var i = new Image(), a = URL.createObjectURL(b); i.src = a;
    return i.decode().then(function () { URL.revokeObjectURL(a); return i; });
  }
  function laisserVues() { visite++; if (vues) vues.recues.forEach(rendre); vues = premieres = null; }
  function rangerVues(m) {
    m.images.forEach(function (b, j) {
      var k = m.premier + j;
      if (!vues || m.visite !== visite) return rendre(b);
      b = enImage(b); b.catch(function () {});                                // si c’est à la page de décompresser, toutes partent ensemble
      if (vues.attend[k]) { vues.attend[k](b); delete vues.attend[k]; } else vues.recues[k] = b;
    });
  }
  function demanderVues() {
    laisserVues();
    var v = visite, ici = vues = { recues: [], attend: [] };
    lire('textures').catch(function () {});
    ouvrirAtelier().then(function () { if (v === visite) port.postMessage({ genre: 'images', visite: v }); });
    return function (k) {
      return new Promise(function (oui) { var b = ici.recues[k]; if (b) { delete ici.recues[k]; oui(b); } else ici.attend[k] = oui; });
    };
  }

  /* ———————————————————————————— 2. Sa voix ————————————————————————————
     Une seule sortie, partagée d’une visite à l’autre : le clic sur le bouton l’ouvre avant même que le portrait soit là.
     Les prises arrivent par petits paquets : d’abord l’accueil, puis le reste, et le ralenti seulement si on s’en sert */
  var CtxAudio = window.AudioContext || window.webkitAudioContext;
  var voix = { ctx: null, sortie: null, lent: false, connues: {}, reclamees: {}, pcm: {}, tampons: {} };
  var parole = null, geste = null, cle = '', debut = 0, depuis = 0;

  function creerSon() {   // dès que le doigt se pose : l’ouverture de la sortie ne retient pas l’envol de l’étoile
    if (!CtxAudio || voix.ctx) return;
    try { voix.ctx = new CtxAudio({ sampleRate: 44100 }); } catch (e) { voix.ctx = new CtxAudio(); }   // la fréquence des prises : aucune conversion
    voix.sortie = voix.ctx.createGain(); voix.sortie.gain.value = 0.77; voix.sortie.connect(voix.ctx.destination);
  }
  function ouvrirSon() { try { creerSon(); if (voix.ctx && voix.ctx.state !== 'running') voix.ctx.resume().catch(function () {}); } catch (e) {} }
  function enSon() { return !!bSon && !bSon.hidden && bSon.getAttribute('aria-pressed') === 'true'; }
  /* Une prise décompressée par l’atelier devient un son au moment de s’en servir. Si elle n’est pas encore là, elle passe devant les autres */
  function venue(id) {
    if (voix.tampons[id] || voix.pcm[id]) return true;
    if (voix.connues[id] && !voix.reclamees[id]) { voix.reclamees[id] = true; port.postMessage({ genre: 'prise', id: id }); }
    return false;
  }
  function tampon(banque, nom) {
    var id = banque + '/' + nom;
    if (voix.tampons[id]) return voix.tampons[id];
    if (!venue(id)) return null;
    var o = voix.pcm[id], n = o.son.length, t = voix.ctx.createBuffer(1, n, o.hz), d = t.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = o.son[i] / 32768;
    delete voix.pcm[id];
    return (voix.tampons[id] = t);
  }
  /* Ce qu’il faut télécharger, dans l’ordre où elle risque d’en avoir besoin */
  function approvisionner() {
    if (phase === 'site' || !enSon()) return;
    var ordre = ['voix-accueil', 'voix-mots', 'voix-scenes'];
    if (voix.lent) ordre.splice(1, 0, 'voix-ralenti');
    ordre.reduce(function (p, nom) { return p.then(function () { return phase === 'site' ? null : lire(nom); }); }, Promise.resolve()).catch(function () {});
  }

  function fondre(n, duree) {   // une coupure sans clic
    var t = voix.ctx.currentTime, g = n.gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(t < n.quand ? 0 : g.value, t); g.linearRampToValueAtTime(0, t + duree);
    try { n.source.stop(t + duree + 0.004); } catch (e) {}
  }
  function emettre(tamp, quand, depart, attaque, fini) {
    var s = voix.ctx.createBufferSource(), g = voix.ctx.createGain(), n = { source: s, gain: g, quand: quand };
    s.buffer = tamp; s.connect(g); g.connect(voix.sortie);
    g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(1, quand + attaque);
    s.onended = function () { s.disconnect(); g.disconnect(); fini(n); };
    s.start(quand, depart);
    return n;
  }
  function signaler() { J.parle(!!(parole || geste && !geste.fini)); }   // le fond du site s’efface pendant qu’elle parle
  function taireParole() { if (parole) fondre(parole, 0.027); parole = null; cle = ''; debut = 0; signaler(); }
  function taireGeste() { if (!geste) return; var n = geste; geste = null; if (!n.fini) fondre(n, 0.012); signaler(); }

  window.KuSpeech = {
    activate: ouvrirSon,
    accord: function (i, x, force) { J.accord(i, x, force); },   // l’étoile du filet se pose : un accord du site, voir greffer.py
    available: function () { return !!voix.ctx && voix.ctx.state === 'running'; },
    lent: function (oui) { voix.lent = oui; if (oui) approvisionner(); },
    pret: function (nom, scene) { return venue((scene ? (voix.lent ? 'scenesLentes' : 'scenes') : 'mots') + '/' + nom); },
    current: function () { return cle ? debut + Math.max(0, voix.ctx.currentTime - depuis) : 0; },   // continue après la dernière syllabe : c’est ce qui efface le sous-titre
    play: function (nom, depart) {
      taireGeste(); taireParole();
      if (!voix.ctx || voix.ctx.state !== 'running') return false;
      var t = tampon('mots', nom);
      if (!t || depart >= t.duration) return false;
      cle = nom; debut = depart || 0; depuis = voix.ctx.currentTime;
      parole = emettre(t, depuis, debut, 0.012, function (n) { if (parole === n) { parole = null; signaler(); } });
      signaler();
      return true;
    },
    stop: function () { taireGeste(); taireParole(); },
    stopVoice: taireParole,
    quiet: taireGeste,
    /* Les sons d’un geste et les répliques de l’histoire suivent l’horloge de la scène. Chaque prise ne part qu’une fois :
       une image en retard ne répète jamais une syllabe */
    gesture: function (g) {
      if (!g || !voix.ctx || voix.ctx.state !== 'running') return taireGeste();
      var banque = g.story ? (g.slow ? 'scenesLentes' : 'scenes') : (/-slow$/.test(g.name) ? 'gestesLents' : 'gestes');
      if (geste && geste.nom === g.name && geste.banque === banque) return;
      var t = tampon(banque, g.name);
      taireGeste();
      if (!t || g.offset >= t.duration - 0.008) return;
      var quand = voix.ctx.currentTime + Math.max(0, -g.offset), depart = Math.max(0, g.offset);
      // Un bruit arrivé au bout reste noté jusqu’à la fin du geste : l’image peut être en retard sur le son, et sa dernière miette ne doit pas repartir
      geste = emettre(t, quand, depart, 0.009, function (n) { n.fini = true; if (geste === n) signaler(); });
      geste.nom = g.name; geste.banque = banque; geste.depart = depart; geste.echelle = g.slow ? 2 : 1;
      signaler();
    },
    storyTime: function (nom) {
      if (!geste || geste.fini || geste.nom !== nom || !/^scenes/.test(geste.banque) || voix.ctx.state !== 'running') return null;
      return (geste.depart + voix.ctx.currentTime - geste.quand) / geste.echelle;
    }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) window.KuSpeech.stop(); });
  window.addEventListener('pagehide', window.KuSpeech.stop);

  /* ———————————————————————————— 3. Le passage ————————————————————————————
     L’étoile du bouton s’envole jusqu’au milieu du ciel, attend le portrait s’il le faut, puis devient sa boucle d’oreille.
     Au retour, elle refait le chemin et se repose dans la barre. Pendant ce temps, le ciel du site continue */
  document.body.insertAdjacentHTML('beforeend',
    '<section id="passageKu" role="dialog" aria-modal="true" tabindex="-1" hidden><canvas id="kuVol" aria-hidden="true"></canvas>' +
    '<p id="kuEtat" class="lu" role="status"></p><p id="kuPanne" role="alert" hidden><span></span><button class="ep-btn" id="kuEncore" type="button"></button></p>' +
    '<button class="ep-link" id="kuSortie" type="button" hidden></button></section>');
  var boite = document.getElementById('passageKu'), toile = document.getElementById('kuVol'), etat = document.getElementById('kuEtat');
  var panne = document.getElementById('kuPanne'), encore = document.getElementById('kuEncore'), sortie = document.getElementById('kuSortie');
  var c = toile.getContext('2d'), etoile = bouton.querySelector('svg');
  var phase = 'site', cadre = null, piece = null, tour = 0, image = 0, p = 0, source = null;
  var t0 = 0, tPret = 0, tRetour = 0, origine = 0, lance = false, historique = false, L = 0, H = 0, montre = 0, orbite = 0, tAvant = 0, relais = 0.52, pRelais = 0.52;

  function borner(x) { return Math.max(0, Math.min(1, x)); }
  function entre(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, t) { t = borner((t - a) / (b - a)); return t * t * (3 - 2 * t); }
  var pied = document.querySelector('.pied'), filet = 0;
  function caler() { filet = Math.round(pied.getBoundingClientRect().top * (window.devicePixelRatio || 1)) / (window.devicePixelRatio || 1); boite.style.setProperty('--ku-filet', filet + 'px'); }
  function placeEtoile() { var r = etoile.getBoundingClientRect(); return { x: (r.x + r.width / 2) / innerWidth, y: (r.y + r.height / 2) / innerHeight }; }

  function ouvrir(parHistorique) {
    if (phase !== 'site') return;
    phase = 'aller'; tour++;
    source = placeEtoile(); p = 0; montre = 0; orbite = 0; piece = null; lance = false; tPret = 0; tAvant = 0; relais = 0.52;
    if (enSon()) ouvrirSon();
    racine.classList.add('ku-vol');
    J.aller(true);
    caler(); boite.hidden = false; boite.classList.remove('la'); boite.setAttribute('aria-label', mot('titre'));
    etat.textContent = mot('arrive'); panne.hidden = true; sortie.hidden = true; sortie.textContent = mot('retour');
    boite.focus({ preventScroll: true });
    historique = !!parHistorique;
    if (!parHistorique) { try { history.pushState(Object.assign({}, history.state, { jiqKu: true }), '', location.href); historique = true; } catch (e) {} }
    amener();
    t0 = performance.now(); image = requestAnimationFrame(bouger);
  }
  /* Le cadre se charge en même temps que le portrait. Sa page n’attend plus que les données pour s’animer */
  function amener() {
    var f = cadre = document.createElement('iframe'), ce = tour;
    f.id = 'kuPiece'; f.title = 'Kū · JiQ Studio'; f.tabIndex = -1; f.src = ICI + (anglais() ? 'piece-en.html' : 'piece-fr.html') + '?v=8a462973';
    f.onload = function () {                                                // une page d’erreur du navigateur n’est pas la pièce
      var bonne = false; try { bonne = !!f.contentDocument.getElementById('frame'); } catch (e) {}
      if (!bonne && ce === tour) echouer(location.protocol === 'file:' ? 'local' : 'reseau');
    };
    boite.insertBefore(f, toile);
    premieres = lequel() === 'dessin' ? demanderVues() : null;                                             // ses images se décompressent déjà, pendant que la pièce s’ouvre
    portrait().then(function () { if (ce === tour) approvisionner(); }, function () { if (ce === tour) echouer(location.protocol === 'file:' ? 'local' : 'reseau'); });
  }
  function echouer(genre) {
    if (phase !== 'aller') return;
    phase = 'panne'; cancelAnimationFrame(image); c.clearRect(0, 0, L, H);
    if (cadre) { cadre.remove(); cadre = null; }
    laisserVues();
    etat.textContent = ''; panne.firstChild.textContent = mot(genre); encore.textContent = mot('encore');
    panne.hidden = false; sortie.hidden = false; encore.hidden = genre !== 'reseau';
    (encore.hidden ? sortie : encore).focus({ preventScroll: true });
  }
  function reprendre() {
    if (phase !== 'panne') return;
    phase = 'aller'; tour++; piece = null; lance = false; montre = 0; relais = 0.52; panne.hidden = true; sortie.hidden = true; etat.textContent = mot('arrive');
    boite.focus({ preventScroll: true });
    amener(); t0 = performance.now() - 900; image = requestAnimationFrame(bouger);
  }
  function fermer(parLaPage) {
    if (phase === 'site' || phase === 'retour') return;
    var chezElle = phase === 'piece';
    cancelAnimationFrame(image); tour++;
    phase = 'retour'; sortie.hidden = true; panne.hidden = true; etat.textContent = '';
    caler();
    if (piece) piece.leave();
    window.KuSpeech.stop();
    boite.classList.remove('la'); boite.focus({ preventScroll: true });
    if (parLaPage !== false && historique && history.state && history.state.jiqKu) history.back();
    historique = false;
    J.aller(false);                                                         // le logo et les textes reviennent pendant que l’étoile rentre
    if (reduit || (!chezElle && p < 0.05)) { finir(); return; }
    origine = p; tRetour = performance.now(); source = placeEtoile(); if (chezElle) relais = 0.3;   // le retour se fait d’un seul geste
    image = requestAnimationFrame(bouger);
  }
  function finir() {
    if (cadre) cadre.remove();
    laisserVues();
    cadre = piece = null; phase = 'site';
    toile.width = toile.height = 1; L = H = 0;
    boite.hidden = true; racine.classList.remove('ku-vol');
    bouton.focus({ preventScroll: true });
  }

  function ajuster() {
    if (L === innerWidth && H === innerHeight) return;
    L = innerWidth; H = innerHeight; caler();
    var d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / Math.max(1, L * H)));
    toile.width = Math.round(L * d); toile.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0);
    if (phase !== 'retour') source = placeEtoile();
  }
  function lueur(x, y, r, a, teinte) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    [[0, 1], [0.12, 0.66], [0.3, 0.27], [0.52, 0.085], [0.76, 0.018], [1, 0]].forEach(function (e) { g.addColorStop(e[0], 'rgba(' + teinte + ',' + (a * e[1]).toFixed(4) + ')'); });
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function branches(x, y, r, angle, teinte, a) {
    c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha = a; c.fillStyle = teinte; c.beginPath(); c.moveTo(0, -r);
    for (var i = 0; i < 4; i++) { c.quadraticCurveTo(r * 0.106, -r * 0.106, r, 0); c.rotate(Math.PI / 2); }
    c.fill(); c.restore();
  }
  var hasard = (function (g) { return function () { g = g * 16807 % 2147483647; return g / 2147483647; }; })(626);
  var brins = Array.apply(null, { length: 160 }).map(function () { return [hasard(), hasard() * 6.283, hasard(), hasard(), hasard()]; });
  /* L’attente : une orbite se trace autour de l’étoile à mesure que le portrait arrive, avec l’inclinaison et le spectre du logo */
  var SPECTRE = (getComputedStyle(racine).getPropertyValue('--q-spectre').match(/#[0-9a-f]{6}/gi) || ['#ededeb', '#ededeb']);
  function arc(r, de, a, devant) {   // la moitié de derrière ou de devant d’un arc de l’orbite, comprise entre deux angles
    var n = 120, pose = false;
    c.beginPath();
    for (var i = 0; i <= n; i++) {
      var u = entre(de, a, i / n), ici = (Math.sin(u) > 0) === devant;
      if (!ici) { pose = false; continue; }
      if (pose) c.lineTo(Math.cos(u) * r, Math.sin(u) * r * 0.293); else c.moveTo(Math.cos(u) * r, Math.sin(u) * r * 0.293);
      pose = true;
    }
    c.stroke();
  }
  function anneau(x, y, r, part, a, devant) {
    var de = -0.6, fin = de + part * 2 * Math.PI, g = null;
    c.save(); c.translate(x, y); c.rotate(-0.4702); c.lineCap = 'round'; c.globalCompositeOperation = 'source-over';
    c.globalAlpha = a * 0.2; c.lineWidth = 1; c.strokeStyle = '#9a9a98'; arc(r, de, de + 2 * Math.PI, devant);
    if (part > 0.004) {
      if (c.createConicGradient) { g = c.createConicGradient(0, 0, 0); SPECTRE.forEach(function (t, i) { g.addColorStop(i / (SPECTRE.length - 1), t); }); }
      c.globalAlpha = a; c.lineWidth = 1.8; c.strokeStyle = g || '#ededeb'; arc(r, de, fin, devant);
      if ((Math.sin(fin) > 0) === devant) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(Math.cos(fin) * r, Math.sin(fin) * r * 0.293, 2.6, 0, 6.29); c.fill(); }
    }
    c.restore();
  }
  function dessiner(v, t, attente) {
    c.clearRect(0, 0, L, H);
    var petit = Math.min(L, H), fin = { x: 0.63 * L, y: 0.493 * H }, mx = L * 0.5, my = H * 0.448;
    if (piece) { var r = piece.frame.getBoundingClientRect(); var bj = piece.bijou || [0.7255, 0.495]; fin = { x: r.x + r.width * bj[0], y: r.y + r.height * bj[1] }; }
    /* Deux élans qui se passent le relais : du bouton au milieu du ciel, puis du milieu à sa boucle d’oreille. Quand le portrait est là à temps,
       le second part avant la fin du premier, et l’étoile ne marque aucun arrêt */
    function chemin(u) {
      u = borner(u);
      var a = lisse(0, 0.52, u), f = lisse(relais, 0.903, u), sa = Math.sin(Math.PI * a) * petit, sf = Math.sin(Math.PI * f) * petit;
      return [entre(source.x * L, mx, a) + sa * 0.165 * (source.x > 0.5 ? -1 : 1) + (fin.x - mx) * f + sf * 0.055, entre(source.y * H, my, a) - sa * 0.118 + (fin.y - my) * f - sf * 0.114];
    }
    var pt = chemin(v), x = pt[0], y = pt[1], s = Math.min(1.55, Math.max(0.78, petit / 616)), bat = 1 + 0.073 * Math.sin(t * 0.004);
    var vie = 1 - lisse(0.881, 1, v), force = lisse(0.002, 0.34, v) * (1 - lisse(0.55, 0.88, v));
    var taille = s * (7 + force * 15 * bat + Math.sin(Math.PI * lisse(0.8, 1, v)) * 9) * vie, sens = phase === 'retour' ? -1 : 1, i;
    c.globalCompositeOperation = 'lighter';
    if (attente > 0.004) anneau(mx, my, 58 * s, montre, attente, false);
    for (i = 0; i < brins.length; i++) {
      var b = brins[i], q = chemin(v - sens * b[0] * b[0] * 0.197), ecart = b[0] * (0.4 + b[3] * 0.75) * s * (12 + force * 48) * lisse(0, 0.15, v);
      var ax = q[0] + Math.sin(b[1] + t * 0.00044) * ecart, ay = q[1] + Math.cos(b[1] + t * 0.00044) * ecart;
      var al = (1 - b[0] * 0.86) * lisse(0, 0.17, v) * vie * (0.3 + 0.64 * b[3]), teinte = b[4] < 0.36 ? '#ffa18b' : b[4] < 0.7 ? '#ffceb0' : b[4] < 0.87 ? '#fff0de' : '#bb9bff';
      if (b[2] > 0.95) branches(ax, ay, (2 + b[2]) * s, 0, teinte, al);
      else { c.beginPath(); c.globalAlpha = al; c.arc(ax, ay, (0.3 + b[3] * 0.85) * s, 0, 6.29); c.fillStyle = teinte; c.fill(); }
    }
    c.globalAlpha = 1;
    if (taille > 0.01) {
      var angle = Math.PI / 2 * (lisse(0.064, 0.5, v) + lisse(relais + 0.02, 0.894, v));   // droite pendant l’attente
      lueur(x, y, taille * 6.4, 0.34 * vie, '255,61,41'); lueur(x, y, taille * 1.82, 0.52 * vie, '255,117,66');
      branches(x, y, taille * 1.18, angle, '#ff4d3d', vie); branches(x, y, taille * 0.73, angle, '#ffe6c5', vie);
    }
    if (attente > 0.004) anneau(mx, my, 58 * s, montre, attente, true);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  function bouger(t) {
    if (phase !== 'aller' && phase !== 'retour') return;
    var retour = phase === 'retour', dt = tAvant ? Math.min(0.05, (t - tAvant) / 1000) : 0.016, attente = t - t0 - (reduit ? 0 : 900);
    tAvant = t;
    ajuster();
    if (retour) p = origine * (1 - borner((t - tRetour) / 940));
    else {
      var brut = (t - t0) / 900, a = brut < 0.68 ? borner(brut) : 1 - 0.32 * Math.exp((0.68 - brut) / 0.32), voulu = piece ? 1 : 0.94 * avancee(PORTRAITS[lequel()]);
      montre += (Math.max(montre, voulu) - montre) * (1 - Math.exp(-dt * (piece ? 16 : 5)));
      if (attente > 240 && !lance) orbite = Math.min(1, orbite + dt / 0.45);
      // L’étoile ralentit en approchant du milieu, sans jamais s’y arrêter net. Dès que le portrait est là, elle enchaîne. Un tour commencé se referme d’abord
      if (!lance && piece && (a >= 0.68 || reduit) && (orbite < 0.05 || montre > 0.985)) {
        lance = true; tPret = t; pRelais = relais = reduit ? 0.52 : 0.52 * a; piece.prepare();
        if (attente > 700) J.elan(); etat.textContent = '';
      }
      if (lance) orbite = Math.max(0, orbite - dt / 0.35);
      p = lance ? (reduit ? 1 : pRelais + (1 - pRelais) * borner((t - tPret) / 920)) : 0.52 * (reduit ? 1 : a);
    }
    if (cadre) cadre.style.opacity = lisse(0.551, 0.9, p);
    sortie.hidden = retour || lance || attente < 1550;
    if (!reduit || !lance) dessiner(p, reduit ? 0 : t, retour ? 0 : orbite);
    if (retour && p === 0) { finir(); return; }
    if (!retour && lance && p >= 1) {
      boite.classList.add('la'); phase = 'piece'; c.clearRect(0, 0, L, H);
      cadre.tabIndex = 0; cadre.contentWindow.focus(); piece.play(); J.pose();
      return;
    }
    image = requestAnimationFrame(bouger);
  }

  /* Ce que la pièce demande à la page */
  window.KuPortal = {
    pret: function (f) { lire('modele').then(function () { f(); }, function () {}); },   // les images peuvent encore être en route
    model: function () { return modele; },
    lequel: lequel,
    apporter: function (q) { return Promise.all((PORTRAITS[q] || []).map(lire)); },         // l’autre portrait, demandé depuis les réglages. Échoue si le réseau coupe
    retenir: function (q) { if (!PORTRAITS[q]) return; choix = q; try { localStorage.setItem('jiq.ku.portrait', q); } catch (e) {} },
    reelle: function (f) {                                                    // les photos et les repères de Kū réelle, pour la pièce ouverte en ce moment
      if (!cadre || f !== cadre.contentWindow) return new Promise(function () {});
      return lire('reelle').then(function () { return new Promise(function (oui) { attendTete = oui; port.postMessage({ genre: 'tete' }); }); }).then(function (m) {
        return Promise.all(m.images.map(enImage)).then(function (l) { var o = {}; m.noms.forEach(function (n, i) { o[n] = l[i]; }); return { images: o, donnees: m.donnees }; });
      });
    },
    images: function (f) {                                                    // une pièce déjà refermée n’obtient plus rien
      if (!cadre || f !== cadre.contentWindow) return function () { return new Promise(function () {}); };
      var l = premieres || demanderVues(); premieres = null; return l;
    },
    ready: function (f) { if (cadre && f === cadre.contentWindow && phase === 'aller') piece = f.kuStage; },
    fail: function (f, genre) { if (cadre && f === cadre.contentWindow) echouer(genre || 'panne'); },
    close: function () { fermer(); },
    soundState: function () { return !bSon || bSon.hidden ? null : bSon.getAttribute('aria-pressed') === 'true'; },
    sound: function () { if (!enSon()) ouvrirSon(); if (bSon) bSon.click(); approvisionner(); },
    pointeur: J.pointeur,
    filet: function () { return filet; },                                      // la hauteur du filet de la page : c’est de là que part le sien
    bords: function () { var s = getComputedStyle(boite); return ['g', 'd', 'b'].map(function (c) { return parseFloat(s.getPropertyValue('--bord-' + c)) || 0; }); }   // les marges des écrans à encoche, qu’un cadre ne connaît pas
  };

  bouton.hidden = false;
  bouton.addEventListener('click', function () { ouvrir(); });
  /* La souris s’approche, ou le doigt se pose : le portrait part déjà. Rien de tel si le visiteur économise ses données */
  ['pointerenter', 'pointerdown', 'focus'].forEach(function (g) {
    bouton.addEventListener(g, function () { if (!(navigator.connection && navigator.connection.saveData)) portrait().catch(function () {}); }, { once: true, passive: true });
  });
  bouton.addEventListener('pointerdown', function () { if (enSon()) try { creerSon(); } catch (e) {} }, { passive: true });
  sortie.addEventListener('click', function () { fermer(); });
  encore.addEventListener('click', reprendre);
  window.addEventListener('keydown', function (ev) {
    if (phase === 'site') return;
    if (ev.key === 'Escape') { ev.preventDefault(); fermer(); }
    else if (ev.key === 'Tab' && phase === 'piece') { ev.preventDefault(); cadre.contentWindow.focus(); cadre.contentDocument.getElementById('back').focus(); }
    ev.stopImmediatePropagation();
  }, true);
  ['wheel', 'touchmove'].forEach(function (g) {
    window.addEventListener(g, function (ev) { if (phase !== 'site') { ev.stopImmediatePropagation(); ev.preventDefault(); } }, { capture: true, passive: false });
  });
  /* Le bouton « précédent » du navigateur ferme la pièce, « suivant » y retourne */
  window.addEventListener('popstate', function (ev) {
    var chezElle = !!(ev.state && ev.state.jiqKu);
    if (phase === 'site' && chezElle) ouvrir(true);
    else if (!chezElle && phase !== 'site') fermer(false);
  });
  if (history.state && history.state.jiqKu) { try { var reste = Object.assign({}, history.state); delete reste.jiqKu; history.replaceState(reste, '', location.href); } catch (e) {} }
})();
