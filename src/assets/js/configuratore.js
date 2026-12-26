// Configuratore di quaderni e album: anteprima realistica disegnata nel browser.
// La copertina si compone distesa, con le foto dei materiali veri e la scritta in lamina, poi si stende
// sul libro (assets/libro/*.webp: luci, riflessi e sagome già calcolate). Il logo scelto non lascia il dispositivo.
(function () {
  "use strict";
  var form = document.getElementById("configuratore"), tela = document.getElementById("anteprima");
  if (!form || !tela) return;
  var DATI = JSON.parse(document.getElementById("dati-configuratore").textContent);
  var LIBRI = "assets/libro/", FOTO = "assets/foto/", W = 1500, H = 1200;
  var LAMINE = {
    "Oro": ["#8d6420", "#e6c36c", "#fff0b8", "#cf9f42", "#96702a"], "Oro rosa": ["#8f4f3f", "#e2a48c", "#ffdccd", "#c98468", "#95543f"],
    "Argento": ["#73787d", "#cfd4d8", "#ffffff", "#b4babf", "#7f858a"], "Bronzo": ["#4f3217", "#a87444", "#dcae7c", "#8a5a30", "#54351a"]
  };
  var CARATTERI = { "Lineare": '500 {c}px "Libre Franklin", sans-serif', "Classico": '500 {c}px "Garamond VLC", Georgia, serif', "Corsivo": 'italic 500 {c}px "Garamond VLC", Georgia, serif' };
  var vista = "chiuso", logo = null, giro = 0;
  var riga = document.querySelector(".anteprima__riga"), attesa = document.querySelector(".anteprima__attesa");

  function valore(nome) { var c = form.querySelector('[name="' + nome + '"]:checked') || form.querySelector('[name="' + nome + '"]'); return !c || c.closest("[hidden]") ? "" : c.type === "checkbox" ? c.checked : c.value; }
  function foglio(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  var magazzino = {};
  function immagine(via) {
    return magazzino[via] = magazzino[via] || new Promise(function (ok, no) {
      var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete magazzino[via]; no(new Error(via)); }; i.src = via;
    });
  }
  function scena(nome) {
    return magazzino[":" + nome] = magazzino[":" + nome] || fetch(LIBRI + nome + ".json").then(function (r) { if (!r.ok) throw new Error(nome); return r.json(); }).catch(function (e) { delete magazzino[":" + nome]; throw e; });
  }

  // ---- Che cosa è stato scelto ----
  function materiale(nome) { return DATI.materiali.find(function (m) { return m.nome === nome; }) || DATI.materiali[0]; }
  function stato() {
    var album = valore("prodotto") === "Album di fotografie", f = DATI.formati.find(function (x) { return x.nome === valore("formato"); }) || DATI.formati[0];
    var m = materiale(valore("materiale")), m2 = materiale(valore("materiale2"));
    var c = m.colori.find(function (x) { return x.nome === valore("colore"); }) || m.colori[0], c2 = m2.colori.find(function (x) { return x.nome === valore("colore2"); }) || m2.colori[0];
    return { album: album, f: f, m: m, c: c, m2: m2, c2: c2, veste: valore("rivestimento"), elastico: !album && valore("elastico") === true, tassello: valore("tassello") === true, scritta: valore("scritta").trim(), carattere: valore("carattere"),
      finitura: valore("finitura"), posizione: valore("posizione"), interno: valore(album ? "interno-album" : valore("prodotto") === "Agenda" ? "interno-agenda" : "interno"), libro: (album ? "a" : "") + (Math.abs(f.l / f.h - 1) < 0.12 ? "q" : "v") };
  }

  // ---- Copertina distesa ----
  function motivo(x, foto, m, R) { // il campione si ripete a specchio, così le giunte non si vedono
    var cm = m.cm || 16, lw = cm * R, lh = lw * foto.height / foto.width, t = foglio(lw * 2, lh * 2), g = t.getContext("2d");
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) { g.setTransform(s[0], 0, 0, s[1], s[0] < 0 ? t.width : 0, s[1] < 0 ? t.height : 0); g.drawImage(foto, 0, 0, t.width / 2, t.height / 2); });
    return x.createPattern(t, "repeat");
  }
  function distesa(s, d, foto, foto2, R, aperta) {
    var c = foglio(d.L * R, (d.h + 0.6) * R), x = c.getContext("2d"), dietro = aperta ? d.w : d.dorso[0], davanti = aperta ? d.w + d.t : d.dorso[1];
    x.fillStyle = motivo(x, foto, s.m, R); x.fillRect(0, 0, c.width, c.height);
    if (s.veste !== "Tutta dello stesso materiale" && foto2) {
      var o = Math.min(4.2, d.w * 0.2), a = Math.min(6, d.w * 0.27), alto = c.height, base = 0.3 * R;
      var zone = new Path2D(); zone.rect((dietro - o) * R, 0, (davanti - dietro + 2 * o) * R, alto);
      if (s.veste === "Dorso e angoli") [[c.width, 0, -1, 1], [c.width, alto, -1, -1], [0, 0, 1, 1], [0, alto, 1, -1]].forEach(function (q) {
        var p = (a + 0.3) * R; zone.moveTo(q[0], q[1]); zone.lineTo(q[0] + q[2] * p, q[1]); zone.lineTo(q[0], q[1] + q[3] * (p + base)); zone.closePath();
      });
      x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 0.12 * R; x.fillStyle = motivo(x, foto2, s.m2, R); x.fill(zone); x.restore();
    }
    return c;
  }
  function righe(x, testo, largo, font, corpo) { // va a capo tra le parole e rimpicciolisce finché ci sta
    var parole = testo.split(/\s+/), scala = corpo;
    for (; scala > corpo * 0.35; scala *= 0.93) {
      x.font = font.replace("{c}", scala.toFixed(1));
      var l = [""], ok = true;
      parole.forEach(function (p) { var u = l[l.length - 1], v = u ? u + " " + p : p; if (x.measureText(v).width <= largo) l[l.length - 1] = v; else { if (x.measureText(p).width > largo) ok = false; if (u) l.push(p); else l[0] = p; } });
      if (ok && l.length <= 3) break;
    }
    return { righe: l, corpo: scala };
  }
  function lamina(s, c, d, R, foto2) {
    if (!s.scritta && !logo) return;
    var f = foglio(c.width, c.height), x = f.getContext("2d"), da = d.davanti, largo = d.L - da, cx = (da + largo / 2) * R, k = d.h / 24;
    if (s.veste !== "Tutta dello stesso materiale") { var o = Math.min(4.2, d.w * 0.2) - 0.4; cx += o / 2 * R; largo -= o; }
    if (s.elastico) { cx -= 1.3 * R; largo -= 2.6; } // la scritta non finisce sotto il nastro
    var max = largo * R * 0.74, testo = s.scritta && righe(x, s.scritta, max, CARATTERI[s.carattere] || CARATTERI.Lineare, 1.75 * k * R), alt = testo ? testo.righe.length * testo.corpo * 1.18 : 0, la = 0, lb = 0;
    if (logo) { var q = Math.min(max * 0.62 / logo.width, d.h * R * 0.2 / logo.height); lb = logo.width * q; la = logo.height * q; }
    var tutto = alt + la + (alt && la ? 0.8 * k * R : 0), centro = { "In alto": 0.24, "Al centro": 0.44, "In basso": 0.8 }[s.posizione] || 0.44, y = c.height * centro - tutto / 2;
    if (logo) { x.drawImage(logo, cx - lb / 2, y, lb, la); y += la + 0.8 * k * R; }
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#000";
    if (testo) testo.righe.forEach(function (r, i) { x.fillText(r, cx, y + (i + 0.5) * testo.corpo * 1.18); });
    var tinta = function (riempi) { var t = foglio(f.width, f.height), g = t.getContext("2d"); g.drawImage(f, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = riempi; g.fillRect(0, 0, t.width, t.height); return t; };
    var z = c.getContext("2d"), p = Math.max(1, R * 0.028), secco = s.finitura === "A secco", g, L0 = (LAMINE[s.finitura] || LAMINE.Oro);
    if (s.tassello && foto2) { // etichetta di pelle incollata, con un filetto della stessa lamina
      var larga = Math.max(lb, testo ? Math.max.apply(null, testo.righe.map(function (r) { x.font = (CARATTERI[s.carattere] || CARATTERI.Lineare).replace("{c}", testo.corpo.toFixed(1)); return x.measureText(r).width; })) : 0) + 2 * k * R, alta = tutto + 1.5 * k * R, ex = cx - larga / 2, ey = c.height * centro - alta / 2, f1 = 0.28 * k * R;
      z.save(); z.shadowColor = "rgba(0,0,0,.6)"; z.shadowBlur = 0.14 * R; z.shadowOffsetX = z.shadowOffsetY = 0.04 * R; z.fillStyle = motivo(z, foto2, s.m2, R); z.fillRect(ex, ey, larga, alta); z.restore();
      if (!secco) { z.strokeStyle = L0[1]; z.lineWidth = Math.max(1.2, 0.045 * R); z.strokeRect(ex + f1, ey + f1, larga - 2 * f1, alta - 2 * f1); }
    }
    // Il bordo dell'impressione: ombra in alto a sinistra, luce in basso a destra
    var orlo = function (colore, dx) { var t = foglio(f.width, f.height), g = t.getContext("2d"); g.drawImage(tinta(colore), dx, dx); if (secco) { g.globalCompositeOperation = "destination-out"; g.drawImage(f, 0, 0); } return t; };
    if (secco) { z.globalCompositeOperation = "multiply"; z.drawImage(tinta("#c9c3ba"), 0, 0); z.globalCompositeOperation = "source-over"; }
    z.globalAlpha = secco ? 0.6 : 0.5; z.drawImage(orlo("#000", -p), 0, 0); z.globalAlpha = secco ? 0.55 : 0.35; z.drawImage(orlo("#fff", p), 0, 0); z.globalAlpha = 1;
    if (secco) return;
    g = z.createLinearGradient(cx - max / 2, y - tutto, cx + max / 2, y + alt * 0.4);
    [0, 0.28, 0.46, 0.68, 1].forEach(function (t, i) { g.addColorStop(t, L0[i]); });
    z.drawImage(tinta(g), 0, 0);
  }

  // ---- Pagine interne ----
  var GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
  function pagina(s, d, lato, foto) {
    var w = d[lato][0], h = d[lato][1], R = d.pxcm * 1.15, c = foglio(w * R, h * R), x = c.getContext("2d"), m = 1.3 * R, sx = lato === "sin", i, y;
    var linea = function (x1, y1, x2, y2) { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
    x.fillStyle = s.album ? "#fbf3e2" : "#fffdf8"; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = "rgba(70,95,125,.42)"; x.fillStyle = "#3c4754"; x.lineWidth = Math.max(2, R * 0.03); x.textBaseline = "alphabetic";
    var passo = R * h / 24 * 0.8;
    if (/^Righe/.test(s.interno)) for (y = 2.4 * passo; y < c.height - passo; y += passo) linea(0, y, c.width, y);
    else if (/^Quadretti/.test(s.interno)) { passo *= 0.62; for (y = passo; y < c.height; y += passo) linea(0, y, c.width, y); for (i = passo; i < c.width; i += passo) linea(i, 0, i, c.height); }
    else if (/giorno per pagina|Tracciato/.test(s.interno)) {
      x.font = '600 ' + 2.1 * passo + 'px "Libre Franklin", sans-serif'; x.fillText(sx ? "12" : "13", m, 3.1 * passo);
      x.font = '500 ' + 0.75 * passo + 'px "Libre Franklin", sans-serif'; x.fillText(GIORNI[sx ? 0 : 1] + " · gennaio", m + 3.2 * passo, 3.1 * passo);
      for (i = 0, y = 5.2 * passo; y < c.height - 1.5 * passo; y += passo * 1.05, i++) { linea(m, y, c.width - m, y); if (i % 2 === 0 && 8 + i / 2 < 20) { x.font = '500 ' + 0.55 * passo + 'px "Libre Franklin", sans-serif'; x.fillText(8 + i / 2, m, y - 0.22 * passo); } }
    } else if (/settimana/.test(s.interno)) {
      var g = sx ? [0, 1, 2] : [3, 4, 5], q = (c.height - 2 * m) / 3;
      g.forEach(function (n, k) { var t = m + k * q; x.lineWidth *= 1; linea(m, t, c.width - m, t); x.font = '600 ' + 1.1 * passo + 'px "Libre Franklin", sans-serif'; x.fillText(12 + n, m, t + 1.35 * passo); x.font = '500 ' + 0.62 * passo + 'px "Libre Franklin", sans-serif'; x.fillText(GIORNI[n] + (n === 5 ? " e domenica" : ""), m + 1.9 * passo, t + 1.35 * passo); x.save(); x.globalAlpha = 0.45; for (y = t + 2.5 * passo; y < t + q - 0.3 * passo; y += passo) linea(m, y, c.width - m, y); x.restore(); });
    } else if (s.album && foto) {
      var stampate = /stampate/.test(s.interno), bordo = stampate ? 0 : 0.22 * R, pose = sx ? [[0.12, 0.12, 0.76, 0.76]] : [[0.12, 0.09, 0.76, 0.38], [0.12, 0.53, 0.76, 0.38]];
      if (stampate) pose = sx ? [[0, 0, 1, 1]] : [[0.1, 0.08, 0.8, 0.4], [0.1, 0.52, 0.8, 0.4]];
      pose.forEach(function (p, k) {
        var f = foto[sx ? 0 : k + 1], a = p[0] * c.width, b = p[1] * c.height, l = p[2] * c.width, t = p[3] * c.height, z = Math.max(l / f.width, t / f.height), fw = l / z, fh = t / z;
        if (!stampate) { x.save(); x.shadowColor = "rgba(40,30,15,.45)"; x.shadowBlur = 0.25 * R; x.shadowOffsetY = 0.08 * R; x.fillStyle = "#fff"; x.fillRect(a - bordo, b - bordo, l + 2 * bordo, t + 2 * bordo); x.restore(); }
        x.drawImage(f, (f.width - fw) / 2, (f.height - fh) / 2, fw, fh, a, b, l, t);
      });
    }
    return { c: c, R: R, h: h };
  }

  // ---- Dalla copertina distesa al libro: ogni maglia della griglia è un quadrilatero ----
  function triangolo(x, img, a, b, c, A, B, C) {
    var det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 0.01) return;
    // Un filo più largo su ogni lato: altrimenti tra una maglia e l'altra resta una riga chiara
    var giro = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? 1 : -1;
    var fuori = function (p, q) { var dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l * giro, -dx / l * giro]; };
    var largo = function (p, n, m) { var k = 1 / Math.max(0.2, 1 + n[0] * m[0] + n[1] * m[1]); return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k]; };
    var ab = fuori(A, B), bc = fuori(B, C), ca = fuori(C, A), x1 = largo(A, ca, ab), x2 = largo(B, ab, bc), x3 = largo(C, bc, ca);
    x.save(); x.beginPath(); x.moveTo(x1[0], x1[1]); x.lineTo(x2[0], x2[1]); x.lineTo(x3[0], x3[1]); x.closePath(); x.clip();
    var m = function (k) { return [((B[k] - A[k]) * (c[1] - a[1]) - (C[k] - A[k]) * (b[1] - a[1])) / det, ((C[k] - A[k]) * (b[0] - a[0]) - (B[k] - A[k]) * (c[0] - a[0])) / det]; }, u = m(0), v = m(1);
    x.transform(u[0], v[0], u[1], v[1], A[0] - u[0] * a[0] - u[1] * a[1], A[1] - v[0] * a[0] - v[1] * a[1]);
    var l = Math.max(0, Math.min(a[0], b[0], c[0]) - 3), t = Math.max(0, Math.min(a[1], b[1], c[1]) - 3), r = Math.min(img.width, Math.max(a[0], b[0], c[0]) + 3), s = Math.min(img.height, Math.max(a[1], b[1], c[1]) + 3);
    if (r > l && s > t) x.drawImage(img, l, t, r - l, s - t, l, t, r - l, s - t);
    x.restore();
  }
  function stendi(x, img, maglia, R, h) {
    var area = function (p) { var a = 0; p.forEach(function (q, i) { var n = p[(i + 1) % 4]; a += q[0] * n[1] - n[0] * q[1]; }); return a; };
    for (var i = 0; i < maglia.length - 1; i++) for (var j = 0; j < maglia[0].length - 1; j++) {
      var q = [maglia[i][j], maglia[i][j + 1], maglia[i + 1][j + 1], maglia[i + 1][j]];
      if (area(q) >= 0) continue; // dietro: non si vede
      var s = q.map(function (p) { return [p[2] * R, (h - p[3]) * R]; });
      triangolo(x, img, s[0], s[1], s[2], q[0], q[1], q[2]); triangolo(x, img, s[0], s[2], s[3], q[0], q[2], q[3]);
    }
  }

  function strato(maschera, riempi) { var c = foglio(W, H), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; riempi(x); x.globalCompositeOperation = "destination-in"; x.drawImage(maschera, 0, 0, W, H); return c; }

  function disegna() {
    var s = stato(), mio = ++giro, aperto = vista === "aperto", n = s.libro + (aperto ? "-aperto" : ""), via = LIBRI + n;
    scriviRiga(s);
    var serve = [scena(n), scena("penna"), immagine(LIBRI + "penna.webp"), immagine(FOTO + s.c.foto), s.veste === "Tutta dello stesso materiale" && !s.tassello ? null : immagine(FOTO + s.c2.foto), immagine(via + (s.elastico && !aperto ? "-elastico" : "") + ".webp"), immagine(via + "-copertina.webp"),
      aperto ? immagine(via + "-pagine.webp") : immagine(via + "-lucido.webp"), s.elastico && !aperto ? immagine(via + "-nastro.webp") : null, aperto && s.album ? Promise.all(DATI.pagine_album.map(function (f) { return immagine(FOTO + f); })) : null,
      document.fonts && s.scritta ? document.fonts.load((CARATTERI[s.carattere] || CARATTERI.Lineare).replace("{c}", "40"), s.scritta).catch(function () {}) : null];
    var lento = setTimeout(function () { if (mio === giro) attesa.hidden = false; }, 250);
    Promise.all(serve).then(function (r) {
      clearTimeout(lento);
      if (mio !== giro) return; // intanto è cambiata un'altra scelta
      attesa.hidden = true;
      componi(s, aperto, r);
    }).catch(function () { clearTimeout(lento); if (mio !== giro) return; attesa.hidden = false; attesa.textContent = "L'anteprima non si è caricata. Controlla la connessione e cambia una scelta per riprovare."; });
  }

  function componi(s, aperto, r) {
    var d = r[0], R = d.pxcm * 1.1, fuori = foglio(W, H), x = fuori.getContext("2d");
    var c = distesa(s, d, r[3], r[4], R, aperto);
    if (!aperto) lamina(s, c, d, R, r[4]);
    x.drawImage(r[5], 0, 0, W, H);
    x.globalCompositeOperation = "multiply";
    x.drawImage(strato(r[6], function (g) { stendi(g, c, d.maglie.cop, R, d.h + 0.3); }), 0, 0);
    if (aperto) x.drawImage(strato(r[7], function (g) { ["sin", "des"].forEach(function (l) { var p = pagina(s, d, l, r[9]); stendi(g, p.c, d.maglie[l], p.R, p.h); }); }), 0, 0);
    if (r[8]) x.drawImage(strato(r[8], function (g) { g.fillStyle = "#3a3a3f"; g.fillRect(0, 0, W, H); }), 0, 0);
    if (!aperto) { // riflessi: la pelle brilla, la carta quasi per niente; sotto il nastro no
      var l = foglio(W, H), g = l.getContext("2d"); g.drawImage(r[7], 0, 0, W, H); g.globalCompositeOperation = "destination-in"; g.drawImage(r[6], 0, 0, W, H);
      if (r[8]) { g.globalCompositeOperation = "destination-out"; g.drawImage(r[8], 0, 0, W, H); }
      x.globalCompositeOperation = "screen"; x.globalAlpha = { Opaco: 0.12, Satinato: 0.5, Lucido: 0.7 }[s.m.superficie] || 0.3; x.drawImage(l, 0, 0); x.globalAlpha = 1;
    }
    x.globalCompositeOperation = "source-over";
    // Le misure contano: il libro cresce con il formato e la penna, lunga 14 cm, resta in proporzione
    var k = aperto ? Math.min(1, 0.62 + 0.0125 * s.f.h) : Math.min(0.98, 0.5 + 0.0165 * s.f.h), t = tela.getContext("2d"), pc = d.pxcm * d.h / s.f.h * k / r[1].pxcm;
    var sfondo = t.createLinearGradient(0, 0, W, H); sfondo.addColorStop(0, "#f3f1ec"); sfondo.addColorStop(1, "#dcd8d0");
    t.fillStyle = sfondo; t.fillRect(0, 0, W, H);
    if (!aperto) t.drawImage(r[2], W * 0.87 - W * pc / 2, H * 0.72 - H * pc / 2, W * pc, H * pc);
    var sposta = aperto ? 0 : -W * 0.045;
    t.drawImage(fuori, W / 2 - W * k / 2 + sposta, aperto ? H / 2 - H * k / 2 : H - H * k, W * k, H * k); // in basso: il segnalibro esce dal bordo
  }

  function scriviRiga(s) {
    var pezzi = [valore("prodotto"), s.f.nome + (s.f.misure && s.f.misure !== s.f.nome ? ", " + s.f.misure : ""), (s.m.nome + " " + s.c.nome).toLowerCase() + (s.veste === "Tutta dello stesso materiale" ? "" : ", " + s.veste.toLowerCase() + " in " + (s.m2.nome + " " + s.c2.nome).toLowerCase())];
    if (s.scritta) pezzi.push((s.tassello ? "etichetta in " + (s.m2.nome + " " + s.c2.nome).toLowerCase() + " con " : "") + "«" + s.scritta + "» " + (s.finitura === "A secco" ? "a secco" : "in " + s.finitura.toLowerCase()));
    riga.textContent = pezzi.join(" · ");
    tela.setAttribute("aria-label", "Anteprima" + (vista === "aperto" ? " aperta: " : ": ") + riga.textContent);
  }

  // ---- Scelte che dipendono da altre scelte ----
  function campioni(quale) { // le foto dei colori di quel materiale
    var box = form.querySelector('[data-campioni="' + quale + '"]'), m = materiale(valore("materiale" + quale)), prima = valore("colore" + quale);
    if (box.dataset.di === m.nome) return;
    box.dataset.di = m.nome; box.textContent = "";
    var scelto = m.colori.some(function (c) { return c.nome === prima; }) ? prima : m.colori[0].nome;
    m.colori.forEach(function (c) {
      var l = document.createElement("label"), i = document.createElement("input"), f = document.createElement("img"), t = document.createElement("span");
      i.type = "radio"; i.name = "colore" + quale; i.value = c.nome; i.checked = c.nome === scelto; i.dataset.etichetta = quale ? "Colore di dorso o angoli" : "Colore";
      f.src = FOTO + c.foto; f.alt = ""; t.textContent = c.nome; l.append(i, f, t); box.append(l);
    });
  }
  function formati() {
    var box = form.querySelector('[name="formato"]'), p = valore("prodotto"), prima = box.value;
    if (box.dataset.di === p) return;
    box.dataset.di = p; box.textContent = "";
    DATI.formati.filter(function (f) { return f.per.indexOf(p === "Album di fotografie" ? "album" : "quaderni") !== -1; }).forEach(function (f, i) {
      var o = new Option(f.misure && f.misure !== f.nome ? f.nome + " (" + f.misure + ")" : f.nome, f.nome, false, f.nome === prima || (!i && !!f.primo)); box.add(o);
    });
    if (prima && Array.from(box.options).some(function (o) { return o.value === prima; })) box.value = prima; else if (Array.from(box.options).some(function (o) { return o.value === "A5"; })) box.value = "A5";
  }
  function mostra(quale) {
    vista = quale;
    document.querySelectorAll("[data-vista]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.vista === quale); });
  }
  var prossimo;
  function aggiorna(e) {
    formati(); campioni(""); campioni("2");
    var n = e && e.target && e.target.name;
    // Sulle carte molto disegnate la lamina si legge male: si propone l'etichetta, che resta facoltativa
    var carta = valore("materiale") + valore("colore"), t = form.querySelector('[name="tassello"]');
    if (carta !== t.dataset.di) { var fitta = /^Carta decorata|Canapa$/.test(carta); if (fitta || t.dataset.auto) { t.checked = fitta; t.dataset.auto = fitta ? "1" : ""; } t.dataset.di = carta; }
    if (n === "scritta" || n === "finitura" || n === "carattere" || n === "posizione" || n === "tassello" || n === "elastico") mostra("chiuso"); else if (/^interno/.test(n || "")) mostra("aperto");
    cancelAnimationFrame(prossimo); prossimo = requestAnimationFrame(disegna);
  }
  form.addEventListener("input", aggiorna); form.addEventListener("change", aggiorna);
  document.querySelectorAll("[data-vista]").forEach(function (b) { b.addEventListener("click", function () { mostra(b.dataset.vista); disegna(); }); });

  // Il logo: si ritaglia, si tiene la sola sagoma e si stampa in lamina come la scritta
  var file = form.querySelector('[name="logo-file"]'), detto = form.querySelector("[data-logo]");
  file.addEventListener("change", function () {
    var f = file.files[0];
    if (!f) { logo = null; detto.value = ""; return aggiorna(); }
    var via = URL.createObjectURL(f), i = new Image();
    i.onload = function () {
      var k = Math.min(1, 900 / Math.max(i.naturalWidth || 900, i.naturalHeight || 900)), c = foglio((i.naturalWidth || 900) * k, (i.naturalHeight || 900) * k), x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(via);
      var p = x.getImageData(0, 0, c.width, c.height), q = p.data, n, vuoti = 0, l = c.width, t = c.height, r = 0, b = 0;
      for (n = 3; n < q.length; n += 4) if (q[n] < 128) vuoti++;
      var trasparente = vuoti > q.length / 4 * 0.05, fondo = (q[0] * 299 + q[1] * 587 + q[2] * 114) / 1000;
      for (n = 0; n < q.length; n += 4) {
        var a = trasparente ? q[n + 3] : Math.min(255, Math.max(0, Math.abs((q[n] * 299 + q[n + 1] * 587 + q[n + 2] * 114) / 1000 - fondo) * 1.8 - 25));
        q[n] = q[n + 1] = q[n + 2] = 0; q[n + 3] = a;
        if (a > 60) { var X = n / 4 % c.width, Y = Math.floor(n / 4 / c.width); if (X < l) l = X; if (X > r) r = X; if (Y < t) t = Y; if (Y > b) b = Y; }
      }
      if (r <= l || b <= t) return i.onerror();
      x.putImageData(p, 0, 0);
      logo = foglio(r - l + 1, b - t + 1); logo.getContext("2d").drawImage(c, -l, -t);
      detto.value = "sì, lo allego all'email"; mostra("chiuso"); aggiorna();
    };
    i.onerror = function () { logo = null; detto.value = "sì, lo allego all'email"; attesa.hidden = false; attesa.textContent = "Questo file non si vede nell'anteprima, ma puoi allegarlo all'email."; };
    i.src = via;
  });
  var togli = form.querySelector("[data-senza-logo]");
  file.addEventListener("change", function () { togli.hidden = !file.files.length; });
  togli.addEventListener("click", function () { file.value = ""; logo = null; detto.value = ""; togli.hidden = true; file.focus(); aggiorna(); });

  document.querySelector("[data-salva]").addEventListener("click", function () {
    tela.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "anteprima-volta-la-carta.jpg"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }, "image/jpeg", 0.9);
  });

  // Dalle schede dei prodotti: ?oggetto=Quaderno&materiale=Tela&colore=Blu… apre il configuratore già impostato
  var par = new URLSearchParams(location.search);
  function imposta(nome, v) {
    var tondo = v && form.querySelector('[name="' + nome + '"][value="' + CSS.escape(v) + '"]'), c = form.querySelector('[name="' + nome + '"]');
    if (tondo && tondo.type === "radio") tondo.checked = true;
    else if (v && c && c.type === "checkbox") c.checked = v === "1";
    else if (v && c && c.tagName === "SELECT" && Array.from(c.options).some(function (o) { return o.value === v; })) c.value = v;
  }
  imposta("prodotto", par.get("oggetto")); formati();
  ["formato", "materiale", "rivestimento", "materiale2", "elastico", "posizione", "finitura"].forEach(function (n) { imposta(n, par.get(n)); });
  form.dispatchEvent(new Event("change")); // mostra i campi del dorso
  imposta("colore", par.get("colore")); imposta("colore2", par.get("colore2"));
  if (par.get("idea")) form.querySelector('[name="note"]').value = "Mi interessa: " + par.get("idea").slice(0, 80) + ".\n";
  aggiorna();
})();
