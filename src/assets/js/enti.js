// Sito per enti e aziende: inoltro all'ufficio acquisti, modulo guidato, ricerca, uso senza rete.
(function () {
  var radice = document.currentScript.dataset.radice;
  function assoluto(percorso) { return new URL(radice + percorso, location.href).href; }
  function decodifica(v) {
    var s = atob(v), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return new TextDecoder().decode(b).split("").reverse().join("");
  }

  // Inoltra all'ufficio acquisti
  document.querySelectorAll("[data-inoltra]").forEach(function (box) {
    var d = box.dataset, documenti = JSON.parse(d.documenti);
    var esito = box.querySelector("[data-inoltra-esito]");
    var oggetto = "Fornitura: " + d.lavoro + " · Volta la carta, Ferrara";
    var testo = ["Buongiorno,", "vi inoltro la scheda di un lavoro che ci interessa.", "",
      "Lavoro: " + d.lavoro].concat(d.codice ? ["Codice MePA: " + d.codice] : [], [d.risposta, "Scheda e prezzi: " + location.href.split(/[?#]/)[0], "",
      "Documenti per l'ordine, da scaricare:"],
      documenti.map(function (x) { return "- " + x.nome + ": " + assoluto(x.file); }),
      ["", "Come acquistare (MePA, ordine diretto o preventivo): " + assoluto("acquisti-pa.html"),
        "Contatto della bottega: " + decodifica(d.v), "", "Cordiali saluti"]).join("\n");
    box.querySelector("[data-inoltra-posta]").href = "mailto:?subject=" + encodeURIComponent(oggetto) + "&body=" + encodeURIComponent(testo);
    box.querySelector("[data-inoltra-posta]").addEventListener("click", function () {
      esito.textContent = "Se il programma di posta non si apre, usa «Copia il testo» e incollalo in una nuova email.";
    });
    box.querySelector("[data-inoltra-copia]").addEventListener("click", function () {
      (navigator.clipboard ? navigator.clipboard.writeText(testo) : Promise.reject()).then(function () {
        esito.textContent = "Testo copiato: incollalo in una nuova email.";
      }, function () { esito.textContent = "Il browser non permette di copiare. Usa «Inoltra all'ufficio acquisti»."; });
    });
    // Dove il dispositivo lo permette, i PDF partono come allegati veri
    var allega = box.querySelector("[data-inoltra-file]");
    var prova = new File([""], "prova.pdf", { type: "application/pdf" });
    if (!navigator.canShare || !navigator.canShare({ files: [prova] })) return;
    allega.hidden = false;
    var file = null;
    // I PDF si caricano prima del clic: alcuni browser rifiutano la condivisione se passa troppo tempo
    function carica() {
      file = file || Promise.all(documenti.map(function (x) {
        return fetch(assoluto(x.file)).then(function (r) {
          if (!r.ok) throw new Error(x.file);
          return r.blob();
        }).then(function (b) { return new File([b], x.file.split("/").pop(), { type: "application/pdf" }); });
      }));
      return file;
    }
    ["pointerenter", "focus"].forEach(function (e) { allega.addEventListener(e, function () { carica().catch(function () {}); }); });
    allega.addEventListener("click", function () {
      carica().then(function (f) { return navigator.share({ title: oggetto, text: testo, files: f }); }).catch(function (e) {
        if (e.name === "AbortError") return;
        file = null;
        esito.textContent = "Gli allegati non sono partiti. Usa «Inoltra all'ufficio acquisti»: nell'email ci sono i collegamenti agli stessi documenti.";
      });
    });
  });

  // Aziende o enti: la scelta mette in testa i lavori più adatti e vale finché la scheda del browser resta aperta
  function profilo(nuovo) {
    try { if (nuovo !== undefined) sessionStorage.setItem("profilo", nuovo); return sessionStorage.getItem("profilo") || ""; } catch (e) { return nuovo || ""; }
  }
  function ordina(chi) {
    var posto = function (x) { var n = chi && x.dataset[chi]; return n ? Number(n) : 1000; };
    document.querySelectorAll("[data-ordina]").forEach(function (l) {
      l.voci = l.voci || Array.from(l.children).map(function (x) { return [x, x.hidden]; });
      var fila = l.voci.map(function (v) { return v[0]; }), quante = Number(l.dataset.ordina) || Infinity;
      if (chi) fila = fila.map(function (x, i) { return [posto(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (v) { return v[2]; });
      fila.forEach(function (x, i) { l.append(x); x.hidden = chi ? i >= quante : l.voci[i][1]; });
    });
    document.querySelectorAll("[data-profilo]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.profilo === chi); });
    var menu = chi && document.querySelector('form#preventivo select[name="prodotto"]');
    if (menu) Array.from(menu.options).filter(function (o) { return o.dataset[chi]; }).sort(function (a, b) { return a.dataset[chi] - b.dataset[chi]; }).reverse().forEach(function (o) { menu.options[0].after(o); });
  }
  var chiesto = new URLSearchParams(location.search).get("per"), segna = document.querySelector("[data-segna]");
  if (segna) profilo(segna.dataset.segna); else if (chiesto === "aziende" || chiesto === "enti") profilo(chiesto);
  document.querySelectorAll("[data-perchi]").forEach(function (box) { box.hidden = false; });
  document.querySelectorAll("[data-profilo]").forEach(function (b) { b.addEventListener("click", function () { ordina(profilo(b.dataset.profilo)); }); });
  ordina(profilo());

  // Modulo guidato: ?prodotto=<slug>&tipo=campione lo apre già compilato
  var modulo = document.querySelector("form#preventivo");
  if (modulo) {
    var par = new URLSearchParams(location.search);
    var scelta = modulo.querySelector('select[name="prodotto"]');
    var opzione = par.get("prodotto") && scelta.querySelector('option[data-slug="' + CSS.escape(par.get("prodotto")) + '"]');
    if (opzione) opzione.selected = true;
    var idea = modulo.querySelector('[name="descrizione"]');
    if (par.get("idea") && !idea.value) idea.value = "Mi interessa: " + par.get("idea").slice(0, 80) + ".\n";
    var tipo = par.get("tipo") && modulo.querySelector('input[name="tipo"][data-tipo="' + CSS.escape(par.get("tipo")) + '"]');
    if (tipo) tipo.checked = true;
    if (par.get("prodotto") === "consegna-urgente") modulo.querySelector('[name="consegna"]').value = "Urgente";
    var titolo = document.querySelector("h1"), TITOLI = { preventivo: "Chiedi un preventivo", campione: "Chiedi un campione", informazioni: "Chiedi un'informazione" };
    var intitola = function () { titolo.textContent = TITOLI[modulo.querySelector('input[name="tipo"]:checked').dataset.tipo]; };
    modulo.addEventListener("change", intitola); intitola();
    modulo.dispatchEvent(new Event("change"));
  }

  // Ricerca nel sito
  var risultati = document.getElementById("risultati");
  if (risultati) {
    var campo = document.getElementById("q"), stato = document.getElementById("stato-ricerca");
    var piana = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
    campo.value = new URLSearchParams(location.search).get("q") || "";
    fetch(radice + "indice.json").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (pagine) {
      var cerca = function () {
        var parole = piana(campo.value).split(/\s+/).filter(function (p) { return p.length > 1; });
        risultati.textContent = "";
        if (!parole.length) { stato.textContent = ""; return; }
        var trovate = pagine.map(function (p) {
          var t = piana(p.t), tutto = t + " " + piana(p.d + " " + p.x);
          if (!parole.every(function (w) { return tutto.indexOf(w) !== -1; })) return null;
          return { p: p, punti: parole.filter(function (w) { return t.indexOf(w) !== -1; }).length };
        }).filter(Boolean).sort(function (a, b) { return b.punti - a.punti; }).slice(0, 12);
        stato.textContent = trovate.length ? (trovate.length === 1 ? "Una pagina trovata." : trovate.length + " pagine trovate.")
          : "Nessuna pagina contiene queste parole. Prova con una parola sola, per esempio «registro», oppure scrivici.";
        trovate.forEach(function (x) {
          var li = document.createElement("li"), a = document.createElement("a"), d = document.createElement("p");
          a.href = radice + x.p.u; a.textContent = x.p.t; a.className = "collegamento"; d.textContent = x.p.d;
          li.append(a, d); risultati.append(li);
        });
      };
      campo.addEventListener("input", cerca);
      cerca();
    }).catch(function () { stato.textContent = "La ricerca non si è caricata. Ricarica la pagina, oppure parti dai collegamenti qui sotto."; });
  }

  // GIF esplicative: partono quando si vedono e si possono fermare; con «riduci movimento» partono solo al clic
  var fermo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-gif]").forEach(function (box) {
    var img = box.querySelector("img"), ferma = img.getAttribute("src"), b = document.createElement("button"), scelto = fermo;
    b.type = "button";
    var metti = function (va) { img.src = va ? box.dataset.gif : ferma; b.textContent = va ? "Ferma" : "Rivedi"; b.setAttribute("aria-label", (va ? "Ferma" : "Rivedi") + " l'animazione"); box.dataset.va = va ? "1" : ""; };
    b.addEventListener("click", function () { scelto = true; metti(!box.dataset.va); });
    box.append(b); metti(false);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (v) { if (!scelto) metti(v[0].isIntersecting); }, { threshold: 0.6 }).observe(box);
  });

  // Lavori: la foto si apre in grande, con i dati e le frecce per passare agli altri
  var gruppi = document.querySelectorAll("[data-lavori]");
  if (gruppi.length && window.HTMLDialogElement) {
    var f = document.createElement("dialog"), voci = [], qui = 0;
    f.className = "vetrina";
    f.setAttribute("aria-label", "Lavoro in grande");
    f.innerHTML = '<button type="button" class="vetrina__chiudi">Chiudi</button><div class="vetrina__foto"></div><div class="vetrina__testo" aria-live="polite"></div>' +
      '<div class="vetrina__passi"><button type="button" data-passa="-1">Precedente</button><span></span><button type="button" data-passa="1">Successivo</button></div>';
    document.body.append(f);
    var mostra = function (n) {
      qui = (n + voci.length) % voci.length;
      var a = voci[qui], li = a.closest("li"), foto = f.querySelector(".vetrina__foto"), testo = f.querySelector(".vetrina__testo"), base = a.href.replace(/[^/]*$/, "");
      foto.textContent = ""; testo.textContent = "";
      [a.href].concat(a.dataset.altre ? a.dataset.altre.split("|").map(function (x) { return base + x; }) : []).forEach(function (u) {
        var i = new Image(); i.src = u; i.alt = a.querySelector("img").alt; foto.append(i);
      });
      var h = document.createElement("h2"), c = document.createElement("a");
      h.textContent = li.querySelector("h3").textContent;
      c.className = "bottone"; c.textContent = "Chiedi un lavoro simile";
      c.href = li.parentNode.dataset.lavori + (a.dataset.servizio ? "?prodotto=" + a.dataset.servizio : "");
      testo.append(h, li.querySelector(".lavoro__dati").cloneNode(true), c);
      f.querySelector(".vetrina__passi span").textContent = (qui + 1) + " di " + voci.length;
      f.querySelector(".vetrina__passi").hidden = voci.length < 2;
      f.scrollTop = 0;
    };
    gruppi.forEach(function (g) {
      g.addEventListener("click", function (e) {
        var a = e.target.closest(".ingrandisci");
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        voci = Array.from(g.querySelectorAll(".ingrandisci"));
        mostra(voci.indexOf(a));
        f.showModal();
      });
    });
    f.addEventListener("click", function (e) {
      if (e.target === f || e.target.closest(".vetrina__chiudi")) f.close();
      else if (e.target.dataset.passa) mostra(qui + Number(e.target.dataset.passa));
    });
    f.addEventListener("keydown", function (e) {
      if (voci.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) mostra(qui + (e.key === "ArrowLeft" ? -1 : 1));
    });
  }

  // Avviso di chiusura: con le date compare solo in quei giorni
  var chiusura = document.querySelector(".chiusura");
  if (chiusura) {
    var d = new Date(), oggi = [d.getFullYear(), ("0" + (d.getMonth() + 1)).slice(-2), ("0" + d.getDate()).slice(-2)].join("-");
    chiusura.hidden = (chiusura.dataset.dal && oggi < chiusura.dataset.dal) || (chiusura.dataset.al && oggi > chiusura.dataset.al) || false;
  }

  // Un collegamento che porta a una tendina la apre
  function apri() { var t = location.hash && document.getElementById(location.hash.slice(1)); if (t && t.tagName === "DETAILS") t.open = true; }
  addEventListener("hashchange", apri); apri();

  try { navigator.serviceWorker.register(radice + "sw.js").catch(function () {}); } catch (e) { /* browser o cornice senza service worker */ }
})();
