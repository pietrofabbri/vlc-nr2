// Pannello del titolare per i siti di Volta la carta: aziende ed enti, casa editrice, tesi.
// Con il servizio /api (vedi _worker.js) legge e pubblica i dati della repo; senza, funziona in prova con dati.js.
// Le modifiche restano in bozza nel browser (IndexedDB) finché non si preme «Pubblica».
(function () {
  "use strict";
  var GIORNI = [["lun", "Lunedì"], ["mar", "Martedì"], ["mer", "Mercoledì"], ["gio", "Giovedì"], ["ven", "Venerdì"], ["sab", "Sabato"], ["dom", "Domenica"]];
  var ENTI = [["biblioteche", "Biblioteche"], ["archivi", "Archivi"], ["comuni", "Comuni"], ["universita", "Università"], ["musei", "Musei"]];
  var TEMPI = [["programmata", "Programmata"], ["normale", "Normale"], ["urgente", "Urgente"]];
  var MENU = [ // [gruppo, sito, voci]
    ["", "", [["inizio", "Inizio"]]],
    ["Aziende ed enti", "istituzioni", [["servizi", "Servizi e prezzi"], ["prodotti", "Quaderni, doni e aziende"], ["lavori", "Lavori eseguiti"], ["materiali", "Configuratore"], ["documenti", "Documenti"], ["testi", "Testi delle pagine"], ["ordine", "Ordine nelle pagine"], ["sezioni", "Sezioni aggiunte"]]],
    ["Casa editrice", "edizioni", [["libri", "Libri"], ["ordine-libri", "Ordine dei libri"], ["adottati", "Libri dei corsi"], ["collane", "Collane"], ["edizioni", "Spedizione e prezzi"], ["sezioni-edizioni", "Sezioni aggiunte"]]],
    ["Tesi", "tesi", [["tesi-prezzi", "Prezzi"], ["copertine", "Materiali e colori"], ["tesi-tempi", "Tempi e chiusure"], ["sezioni-tesi", "Sezioni aggiunte"]]],
    ["Per tutti", "", [["orari", "Orari di apertura"], ["versioni", "Versioni"], ["aiuto", "Aiuto"]]],
  ];
  var API = "../api/";

  var S = { orig: null, dati: null, base: "", file: {}, prova: true, invio: false, stato: "" };
  var corpo = document.getElementById("corpo"), barra = document.getElementById("barra"), menu = document.getElementById("menu"), siti = document.getElementById("siti");
  var indirizzi = {}; // foto appena caricate: nome -> blob:

  // ---- Attrezzi ----
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function copia(x) { return JSON.parse(JSON.stringify(x)); }
  function uguale(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function prendi(p, da) { return p.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, da || S.dati); }
  function metti(p, v) { var k = p.split("."), u = k.pop(); prendi(k.join("."))[u] = v; }
  function slug(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50); }
  function caso() { return Array.from(crypto.getRandomValues(new Uint8Array(4)), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function oggi() { var d = new Date(); return [d.getFullYear(), ("0" + (d.getMonth() + 1)).slice(-2), ("0" + d.getDate()).slice(-2)].join("-"); }
  function data(x) { return x ? x.split("-").reverse().join("/") : ""; }
  function euro(n) { return (Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")) + " €"; }
  function quanti(n, uno, tanti) { return n + " " + (n === 1 ? uno : tanti); }

  var FOTO_TESI = "https://pietrofabbri.github.io/rt-nr2/assets/img/copertine/"; // foto delle copertine già nel sito delle tesi; se manca si vede la tinta
  var FORMA_BOZZA = "ora-6"; // cambia quando cambia la forma dei dati: le bozze vecchie non si riaprono
  function bozza(scrivi) { // una sola voce in IndexedDB: con un argomento la scrive, senza la legge
    return new Promise(function (ok, no) {
      var a = indexedDB.open("pannello-enti", 1);
      a.onupgradeneeded = function () { a.result.createObjectStore("bozza"); };
      a.onerror = function () { no(a.error); };
      a.onsuccess = function () {
        var t = a.result.transaction("bozza", scrivi === undefined ? "readonly" : "readwrite"), s = t.objectStore("bozza"), r;
        r = scrivi === undefined ? s.get(FORMA_BOZZA) : scrivi === null ? s.delete(FORMA_BOZZA) : s.put(scrivi, FORMA_BOZZA);
        t.oncomplete = function () { a.result.close(); ok(r.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      };
    });
  }
  var attesa, avvisato;
  function salvaBozza() {
    clearTimeout(attesa);
    attesa = setTimeout(function () {
      bozza({ orig: S.orig, dati: S.dati, base: S.base, file: S.file }).catch(function () {
        if (!avvisato) messaggio("Questo browser non conserva la bozza: pubblica prima di chiudere la pagina.");
        avvisato = true;
      });
    }, 300);
  }

  function messaggio(testo, azione, fai) {
    var box = document.getElementById("messaggi"), d = document.createElement("div"), s = document.createElement("span");
    s.textContent = testo; d.append(s);
    if (azione) { var b = document.createElement("button"); b.type = "button"; b.textContent = azione; b.onclick = function () { d.remove(); fai(); }; d.append(b); }
    box.replaceChildren(d);
    setTimeout(function () { d.remove(); }, azione ? 12000 : 7000);
  }
  function conAnnulla(testo, fai) { // ogni eliminazione si può annullare
    var prima = copia(S.dati);
    fai(); cambiato(); disegna();
    messaggio(testo, "Annulla", function () { S.dati = prima; cambiato(); disegna(); });
  }

  function api(via, corpoRichiesta) {
    var o = corpoRichiesta ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpoRichiesta) } : {};
    return fetch(API + via, o).catch(function () { throw new Error("Non c'è collegamento a internet. Le modifiche restano in questo browser."); }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok) return d;
        var e = new Error(d.errore || "Il pannello non risponde (" + r.status + "). Riprova tra qualche minuto.");
        e.stato = r.status;
        throw e;
      });
    });
  }

  // ---- Che cosa è cambiato ----
  var NOMI = { nome: "Nome", titolo: "Titolo", breve: "Descrizione breve", risposta: "Presentazione", voci: "Che cosa comprende", foto: "Foto", nascosto: "Nascosto", mepa: "Sul MePA", aziende: "Per le aziende", enti: "Per gli enti", configura: "Nel configuratore", senza_tempi: "Senza tempi di consegna", domande: "Domande del modulo", faq: "Domande frequenti",
    codice: "Codice MePA", da: "Prezzo di partenza", programmata: "Consegna programmata", normale: "Consegna normale", urgente: "Consegna urgente", testo: "Testo", quantita: "Quantità", tempi: "Tempi", per: "Cliente senza nome", ente: "Tipo di cliente", autorizzato: "Nome autorizzato", prodotto: "Servizio", file: "File", scadenza: "Scadenza", pubblico: "Scaricabile dal sito", consiglio: "Consiglio",
    attivo: "Attivo", dal: "Dal", al: "Al", sotto: "Sottotitolo", rapidi: "Rapidi e flessibili", in_evidenza: "Servizi in evidenza", intro: "Introduzione", punti: "Punti", fine_anno: "Date di fine anno", materiali: "Materiali", formati: "Formati", prima: "Chi viene prima", lavori: "Lavori nella pagina iniziale", campi: "Campi aggiunti", ordine: "Primi libri della collana", pagina: "Pagina", visibile: "Visibile", scritta: "Scritta del collegamento", vai: "Pagina collegata", confermato: "Nel sito pubblico", servizio: "Servizio collegato",
    autori: "Autori", anno: "Anno", prezzo: "Prezzo", collana: "Collana", direzione: "Direzione", descrizione: "Descrizione", disponibile: "Disponibile", nascosta: "Nascosto dal sito", tipo: "Tipo di copertina", famiglia: "Gruppo di colore", colore: "Tinta", piu_scelto: "Tra i più scelti", isbn: "ISBN" };
  function inBreve(v, k) {
    if (v === null || v === undefined || v === "") return "vuoto";
    if (v === true) return "sì"; if (v === false) return "no";
    if (/^(da|prezzo)$/.test(k) && typeof v === "number") return euro(v);
    if (k === "foto") return quanti(v.length, "foto", "foto");
    if (k === "campi") return v.map(function (x) { return (x.nome || "senza nome") + ": " + (x.valore || "vuoto"); }).join("; ") || "nessuno";
    if (Array.isArray(v) && /^(prima|in_evidenza|lavori|ordine)$/.test(k)) return v.map(nomeDi).join("; ") || "vuoto";
    if (Array.isArray(v)) return v.length ? v.map(function (x) { return typeof x === "string" ? x : x.domanda || x.etichetta || x.titolo || x.nome || "voce"; }).join("; ") : "vuoto";
    if (typeof v === "object") return "giorni" in v ? [v.giorni ? v.giorni + " giorni" : "", v.da != null ? "da " + euro(v.da) : "", v.a != null ? "a " + euro(v.a) : ""].filter(Boolean).join(", ") || "vuoto" : Object.values(v).filter(Boolean).map(function (x) { return /^\d{4}-/.test(x) ? data(x) : x; }).join("; ") || "vuoto";
    return /^\d{4}-\d\d-\d\d$/.test(v) ? data(v) : String(v);
  }
  function differenze(a, b) {
    return Object.keys(Object.assign({}, a, b)).filter(function (k) { return NOMI[k] && !uguale(a[k], b[k]); }).map(function (k) { return { nome: NOMI[k], prima: inBreve(a[k], k), dopo: inBreve(b[k], k) }; });
  }
  function nomeDi(s) { // il nome di ciò che sta in un elenco: servizio, prodotto, lavoro o libro
    var x = [S.dati, S.orig].reduce(function (t, d) { return t || d.forniture.prodotti.concat(d.prodotti.prodotti, d.lavori.lavori, d.libri.libri).find(function (y) { return s && (y.slug === s || y.isbn === s || !y.isbn && y.id === s); }); }, null);
    return x ? x.nome || x.titolo : s;
  }
  function nomeServizio(s) { var p = S.dati.forniture.prodotti.concat(S.orig.forniture.prodotti).find(function (x) { return x.slug === s; }); return p ? p.nome : s; }
  function cambi() {
    var fuori = [];
    [["forniture.prodotti", "slug", "Servizio", function (x) { return x.nome; }, "servizio-"], ["prodotti.prodotti", "slug", "Prodotto", function (x) { return x.nome || "senza nome"; }, "prodotto-"], ["prezzi.prodotti", "slug", "Prezzi", function (x) { return nomeServizio(x.slug); }, "servizio-"],
      ["lavori.lavori", "id", "Lavoro", function (x) { return x.titolo || "senza titolo"; }, "lavoro-"], ["documenti.documenti", "id", "Documento", function (x) { return x.nome; }, "documenti"], ["enti.enti", "slug", "Pagina per", function (x) { return x.nome.toLowerCase(); }, "testi-enti"],
      ["libri.libri", "id", "Libro", function (x) { return x.titolo || "senza titolo"; }, "libro-"], ["collane", "slug", "Collana", function (x) { return x.nome; }, "collane"], ["tesi.finiture", "id", "Tesi, materiale", function (x) { return x.nome; }, "copertine-"], ["tesi.copertine", "codice", "Tesi, colore", function (x) { return x.nome || "senza nome"; }, "copertine-"], ["sezioni.sezioni", "id", "Sezione", function (x) { return x.titolo || "senza titolo"; }, "sezione-"], ["tesi.sezioni", "id", "Tesi, sezione", function (x) { return x.titolo || "senza titolo"; }, "sezione-"]].forEach(function (r) {
      var a = prendi(r[0], S.orig), b = prendi(r[0]), chiave = r[1];
      if (r[0] === "tesi.sezioni" && b) a = a || [];
      if (!a || !b) return;
      if (r[0] === "tesi.copertine") { // il colore segue il suo materiale: rinominarlo o eliminarlo conta come una modifica sola
        var ora = {}, allora = {}; S.dati.tesi.finiture.forEach(function (f) { ora[f.id] = f.nome; }); S.orig.tesi.finiture.forEach(function (f) { allora[f.nome] = f.id; });
        a = a.filter(function (c) { return ora[allora[c.finitura]]; }).map(function (c) { c = copia(c); c.finitura = ora[allora[c.finitura]]; return c; });
      }
      var trova = function (l, x) { return l.findIndex(function (y) { return y[chiave] === x[chiave]; }); };
      var vai = function (x) { return r[4] === "copertine-" ? r[4] + slug(x.finitura || x.nome) : r[4].endsWith("-") ? r[4] + x[chiave] : r[4]; }, nuovoMateriale = function (x) { return r[0] === "tesi.copertine" && !S.orig.tesi.finiture.some(function (f) { return f.id === idMateriale(x.finitura); }); };
      b.forEach(function (x) {
        var i = trova(a, x);
        if (i < 0) { if (r[0] !== "prezzi.prodotti" && !nuovoMateriale(x)) fuori.push({ titolo: r[2] + (/ezione$/.test(r[2]) ? " nuova: " : " nuovo: ") + r[3](x), vai: vai(x), campi: r[0] === "tesi.finiture" ? [{ nome: "Colori", prima: "—", dopo: String(S.dati.tesi.copertine.filter(function (c) { return c.finitura === x.nome; }).length) }] : [], annulla: function () { b.splice(trova(b, x), 1); if (r[0] === "tesi.finiture") S.dati.tesi.copertine = S.dati.tesi.copertine.filter(function (c) { return c.finitura !== x.nome; }); if (r[0] === "forniture.prodotti") pulisciServizio(x.slug); if (r[0] === "prodotti.prodotti") pulisciFila(x.slug); if (r[0] === "libri.libri") pulisciLibro(x.isbn); if (r[0] === "lavori.lavori") pulisciLavoro(x.id); } }); }
        else if (!uguale(a[i], x)) fuori.push({ titolo: r[2] + ": " + r[3](x), vai: vai(x), campi: differenze(a[i], x), annulla: function () { if (r[0] === "tesi.finiture") rinomina(x, a[i].nome); b[trova(b, x)] = copia(a[i]); } });
      });
      a.forEach(function (x, i) {
        if (trova(b, x) < 0 && r[0] !== "prezzi.prodotti") fuori.push({ titolo: r[2] + (/ezione$/.test(r[2]) ? " eliminata: " : " eliminato: ") + r[3](x), campi: [], annulla: function () {
          b.splice(i, 0, copia(x));
          if (r[0] === "tesi.finiture") S.orig.tesi.copertine.forEach(function (c, n) { if (c.finitura === x.nome && !S.dati.tesi.copertine.some(function (y) { return y.codice === c.codice; })) S.dati.tesi.copertine.splice(n, 0, copia(c)); });
          if (r[0] === "libri.libri" && S.dati["libri-extra"]) ["adottati", "esauriti", "primi", "vetrina"].forEach(function (k) { var o = S.orig["libri-extra"], d = S.dati["libri-extra"]; if ((o[k] || []).includes(x.isbn) && !(d[k] || []).includes(x.isbn)) (d[k] = d[k] || []).push(x.isbn); });
          if (r[0] === "libri.libri" && prendi("libri-extra.campi." + x.isbn, S.orig)) { S.dati["libri-extra"].campi = S.dati["libri-extra"].campi || {}; S.dati["libri-extra"].campi[x.isbn] = copia(S.orig["libri-extra"].campi[x.isbn]); }
          if (/^(forniture|prodotti)/.test(r[0]) && S.orig.testi.aziende.prima.includes(x.slug) && !S.dati.testi.aziende.prima.includes(x.slug)) S.dati.testi.aziende.prima.push(x.slug);
          if (r[0] === "lavori.lavori" && (S.orig.testi.home.lavori || []).includes(x.id)) S.dati.testi.home.lavori.push(x.id);
          if (r[0] === "forniture.prodotti" && (S.orig.testi.pa.prima || []).includes(x.slug)) S.dati.testi.pa.prima.push(x.slug);
          if (r[0] !== "forniture.prodotti") return;
          var z = S.orig.prezzi.prodotti.find(function (y) { return y.slug === x.slug; });
          if (z) S.dati.prezzi.prodotti.push(copia(z));
          S.orig.lavori.lavori.forEach(function (l) { var m = S.dati.lavori.lavori.find(function (y) { return y.id === l.id; }); if (m && l.prodotto === x.slug) m.prodotto = x.slug; });
          if (S.orig.testi.home.in_evidenza.includes(x.slug)) S.dati.testi.home.in_evidenza.push(x.slug);
        } });
      });
      var ordine = function (l, altra) { return l.filter(function (x) { return trova(altra, x) >= 0; }).map(function (x) { return x[chiave]; }); };
      if (r[0] !== "prezzi.prodotti" && !uguale(ordine(a, b), ordine(b, a))) fuori.push({ titolo: "Nuovo ordine: " + { "forniture.prodotti": "servizi", "prodotti.prodotti": "prodotti", "lavori.lavori": "lavori", "documenti.documenti": "documenti", "enti.enti": "pagine", "libri.libri": "libri", collane: "collane", "tesi.finiture": "materiali delle copertine", "tesi.copertine": "colori delle copertine", "sezioni.sezioni": "sezioni", "tesi.sezioni": "sezioni delle tesi" }[r[0]], campi: [], annulla: function () {
        var pos = a.map(function (x) { return x[chiave]; });
        b.sort(function (x, y) { return (pos.indexOf(x[chiave]) + 1 || 999) - (pos.indexOf(y[chiave]) + 1 || 999); });
      } });
    });
    var singolo = function (p, titolo, vai) {
      var a = prendi(p, S.orig), b = prendi(p);
      if (uguale(a, b)) return;
      var campi = a && typeof a === "object" && !Array.isArray(a) ? differenze(a, b) : [{ nome: titolo, prima: inBreve(a), dopo: inBreve(b) }];
      fuori.push({ titolo: titolo, vai: vai, campi: campi, annulla: function () { metti(p, copia(a)); } });
    };
    singolo("forniture.ordine_minimo", "Ordine minimo (€)", "testi-condizioni"); singolo("forniture.risposta", "Tempo di risposta", "testi-condizioni"); singolo("forniture.tempi", "Descrizione dei tempi di consegna", "testi-condizioni");
    singolo("testi.home", "Pagina iniziale", "testi-home"); singolo("testi.aziende", "Pagina Aziende", "testi-aziende"); singolo("testi.servizi", "Pagina Servizi", "testi-servizi"); singolo("testi.pa", "Acquisti per la PA", "testi-pa"); singolo("testi.chi_siamo", "Chi siamo", "testi-chi-siamo"); singolo("configuratore", "Configuratore", "materiali");
    if (!uguale(S.orig.bottega.orari, S.dati.bottega.orari)) fuori.push({ titolo: "Orari di apertura", vai: "orari", campi: GIORNI.filter(function (g) { return !uguale(S.orig.bottega.orari[g[0]], S.dati.bottega.orari[g[0]]); }).map(function (g) { return { nome: g[1], prima: S.orig.bottega.orari[g[0]].join(" e ") || "chiuso", dopo: S.dati.bottega.orari[g[0]].join(" e ") || "chiuso" }; }), annulla: function () { S.dati.bottega.orari = copia(S.orig.bottega.orari); } });
    singolo("avviso", "Avviso di chiusura", "inizio");
    if (S.orig.ordini && S.dati.ordini) {
      S.dati.ordini.consegna.forEach(function (c, i) { singolo("ordini.consegna." + i + ".prezzo", c.nome + ", un libro", "edizioni"); singolo("ordini.consegna." + i + ".prezzo_max", c.nome + ", due o più libri", "edizioni"); });
      EDITORIA.forEach(function (x) { singolo("ordini.pubblicare." + x[0], "Casa editrice: " + x[1].toLowerCase(), "edizioni"); });
    }
    if (S.orig["libri-extra"] && S.dati["libri-extra"]) [["adottati", "Libri dei corsi", "adottati"], ["esauriti", "Libri esauriti", "libri"], ["primi", "Libri in cima al catalogo", "ordine-libri"], ["vetrina", "Libri nella pagina iniziale", "ordine-libri-vetrina"]].forEach(function (k) {
      var p = "libri-extra." + k[0], a = prendi(p, S.orig) || [], b = prendi(p) || [], titoli = function (l) { return l.map(titoloLibro).join("; ") || "nessuno"; };
      if (!uguale(a, b)) fuori.push({ titolo: k[1], vai: k[2], campi: [{ nome: "Elenco", prima: titoli(a), dopo: titoli(b) }], annulla: function () { metti(p, copia(a)); } });
    });
    if (S.dati["libri-extra"]) S.dati.libri.libri.forEach(function (l) {
      var p = "libri-extra.campi." + l.isbn, a = l.isbn && prendi(p, S.orig), b = l.isbn && prendi(p);
      if (l.isbn && !uguale(a || [], b || [])) fuori.push({ titolo: "Campi aggiunti: " + l.titolo, vai: "libro-" + l.id, campi: differenze({ campi: a || [] }, { campi: b || [] }), annulla: function () { if (a) metti(p, copia(a)); else delete S.dati["libri-extra"].campi[l.isbn]; } });
    });
    if (S.orig.tesi && S.dati.tesi) {
      S.dati.tesi.stampa.forEach(function (s, i) { singolo("tesi.stampa." + i + ".prezzo", "Tesi, stampa da " + s.da + " a " + s.a + " facciate", "tesi-prezzi"); });
      if (S.orig.tesi.senza_pdf && S.dati.tesi.senza_pdf) singolo("tesi.senza_pdf.prezzo", "Tesi: stampa, se il PDF arriva dopo", "tesi-prezzi");
      TESI.forEach(function (x) { singolo(x[0], "Tesi: " + x[1].toLowerCase(), x[2]); });
      var chiusi = function (l) { return l.map(function (c) { return data(c.dal) + " – " + data(c.al); }).join("; ") || "nessuna"; };
      if (!uguale(S.orig.tesi.chiusure, S.dati.tesi.chiusure)) fuori.push({ titolo: "Tesi: giorni di chiusura", vai: "tesi-tempi", campi: [{ nome: "Chiusure", prima: chiusi(S.orig.tesi.chiusure), dopo: chiusi(S.dati.tesi.chiusure) }], annulla: function () { S.dati.tesi.chiusure = copia(S.orig.tesi.chiusure); } });
    }
    return fuori;
  }
  function pulisciFila(s) { ["aziende", "pa"].forEach(function (k) { var t = S.dati.testi[k]; if (t.prima) t.prima = t.prima.filter(function (x) { return x !== s; }); }); }
  function pulisciLavoro(id) { var h = S.dati.testi.home; if (h.lavori) h.lavori = h.lavori.filter(function (x) { return x !== id; }); }
  var INIZIO = [ // [sito, foto, [[pagina, testo, azione]]]
    ["Aziende ed enti", "prodotto-quaderni-coordinati.jpg", [["listino", "Cambiare i prezzi"], ["servizi", "Modificare un servizio"], ["fila", "Scegliere che cosa vedono le aziende"], ["lavori", "Aggiungere un lavoro", "nuovo-lavoro"], ["documenti", "Caricare un documento"]]],
    ["Casa editrice", "libro-rubrica.jpg", [["libri", "Aggiungere o cambiare un libro"], ["adottati", "Segnare i libri dei corsi"], ["edizioni", "Cambiare la spedizione"]]],
    ["Tesi", "incisione-blu.jpg", [["tesi-prezzi", "Cambiare i prezzi"], ["copertine", "Aggiungere o togliere un materiale o un colore"], ["tesi-tempi", "Segnare le chiusure"]]],
  ];
  var EDITORIA = [["prezzo_base", "Prezzo di partenza per pubblicare", "€"], ["libro_ricerca_completo", "Libro di ricerca completo", "€"], ["risposta_giorni", "Giorni per rispondere a una proposta", "gg"]];
  var TESI = [["tesi.decoro.prezzo", "Cornice decorativa", "tesi-prezzi"], ["tesi.abbinamento.prezzo_hex", "Colore esatto del vestito", "tesi-prezzi"], ["tesi.spedizione.prezzo", "Spedizione", "tesi-prezzi"], ["tesi.ordini.ora_limite", "Ora limite", "tesi-tempi"], ["tesi.ordini.giorni_massimi_lavorazione", "Giorni massimi di lavorazione", "tesi-tempi"], ["tesi.bottega.orari", "Orari di ritiro", "tesi-tempi"]];
  // Materiali e colori delle copertine. Ogni materiale ha un «id» che non cambia, così si può rinominare
  var FANTASIE = "Fantasie", PROPOSTE = ["Leggera", "Floreale"];
  function idMateriale(nome) { var f = S.dati.tesi.finiture.find(function (x) { return x.nome === nome; }); return f && f.id; }
  function preparaTesi(d) { if (d && d.tesi) d.tesi.finiture.forEach(function (f) { ["id", slug(f.nome), "tipo", "rigida", "testo", "", "nascosta", false].forEach(function (v, i, l) { if (!(i % 2) && f[v] === undefined) f[v] = l[i + 1]; }); }); }
  function rinomina(f, nome) {
    var t = S.dati.tesi, prima = f.nome;
    t.copertine.forEach(function (c) { if (c.finitura === prima) c.finitura = nome; });
    if (t.abbinamento.finitura_base_hex === prima) t.abbinamento.finitura_base_hex = nome;
    f.nome = nome;
  }
  function nomeLibero(nome, tranne) { return slug(nome) && !S.dati.tesi.finiture.some(function (x) { return x !== tranne && slug(x.nome) === slug(nome); }); }
  function nuovoMateriale(nome) {
    if (!nomeLibero(nome)) return messaggio("C'è già un materiale che si chiama così. Scegli un altro nome.");
    S.dati.tesi.finiture.push({ id: caso(), nome: nome, prezzo: null, tipo: nome === "Leggera" ? "leggera" : "rigida", testo: "", nascosta: true });
    cambiato(); vaiA("copertine-" + slug(nome)); messaggio("«" + nome + "» aggiunto, ancora nascosto. Scrivi il prezzo, aggiungi i colori e poi accendi «Sul sito».");
  }
  function vaiA(pagina) { if (location.hash === "#" + pagina) disegna(); else location.hash = pagina; }
  function codiceLibero() { var n, preso = function (c) { return c.codice === n; }; do n = "CP-" + (1000 + Math.floor(Math.random() * 9000)); while (S.dati.tesi.copertine.concat(S.orig.tesi.copertine).some(preso)); return n; } // a caso: un codice tolto non torna su un altro colore
  function fotoSito(c) { return /^CP-0\d\d$/.test(c.codice); } // le prime copertine hanno la foto nel sito delle tesi, con il loro codice
  function campione(c) {
    var n = (/^assets\/img\/copertine\/(tesi-cp-[a-z0-9-]+\.jpg)$/.exec(c.foto) || [])[1], u = n && (indirizzi[n] || S.file[n] && (indirizzi[n] = URL.createObjectURL(S.file[n]))) || (n ? FOTO_TESI + n : fotoSito(c) ? FOTO_TESI + c.codice + ".webp" : "");
    return '<span class="mini" style="background:' + (/^#[0-9a-f]{6}$/i.test(c.colore) ? c.colore : "#E9ECEF") + '">' + (u ? '<img src="' + esc(u) + '" alt="" loading="lazy" data-campione' + (n ? ' data-foto="' + n + '"' : "") + ">" : "") + "</span>";
  }
  function allineaTesi() { // nel sito delle tesi spedizione e orari sono scritti in due punti
    var t = S.dati.tesi; if (!t) return;
    var usa = t.copertine.some(function (c) { return c.famiglia === FANTASIE; }), k = t.famiglie.indexOf(FANTASIE);
    if (usa && k < 0) t.famiglie.push(FANTASIE); else if (!usa && k >= 0 && !S.orig.tesi.famiglie.includes(FANTASIE)) t.famiglie.splice(k, 1);
    t.consegna.forEach(function (c) { if (c.id === "corriere") c.prezzo = t.spedizione.prezzo; if (c.id === "ritiro") c.nota = t.bottega.indirizzo.split(",")[0] + ", orari " + t.bottega.orari; });
  }
  function titoloLibro(n) { var x = S.dati.libri.libri.concat(S.orig.libri.libri).find(function (y) { return y.isbn === n; }); return x ? x.titolo : n; }
  function pulisciLibro(n) {
    var e = S.dati["libri-extra"], senza = function (o, k) { if (o[k] && o[k].includes(n)) o[k] = o[k].filter(function (x) { return x !== n; }); };
    if (e) { ["adottati", "esauriti", "primi", "vetrina"].forEach(function (k) { senza(e, k); }); if (n && e.campi) delete e.campi[n]; }
    S.dati.collane.forEach(function (c) { senza(c, "ordine"); });
  }
  function isbnGiusto(n) { return /^97[89]\d{10}$/.test(n) && n.split("").reduce(function (s, c, i) { return s + c * (i % 2 ? 3 : 1); }, 0) % 10 === 0; }
  function pulisciServizio(s) {
    pulisciFila(s);
    S.dati.prodotti.prodotti.forEach(function (a) { if (a.servizio === s) a.servizio = "altro"; });
    S.dati.prezzi.prodotti = S.dati.prezzi.prodotti.filter(function (x) { return x.slug !== s; });
    S.dati.lavori.lavori.forEach(function (l) { if (l.prodotto === s) l.prodotto = ""; });
    S.dati.testi.home.in_evidenza = S.dati.testi.home.in_evidenza.filter(function (x) { return x !== s; });
  }

  function problemi() { // blocca la pubblicazione, con il collegamento al punto da correggere
    var e = [], aggiungi = function (t, v) { e.push({ testo: t, vai: v }); };
    S.dati.forniture.prodotti.forEach(function (p) {
      var v = "servizio-" + p.slug, z = prezzoDi(p.slug, true) || {};
      if (!p.nome.trim()) aggiungi("Un servizio non ha il nome.", v);
      if (!p.nascosto && (!p.breve.trim() || !p.risposta.trim())) aggiungi("«" + p.nome + "» è visibile ma manca la descrizione.", v + "-descrizione");
      TEMPI.forEach(function (t) { var f = z[t[0]] || {}; if (f.a != null && (f.da == null || f.a < f.da)) aggiungi("«" + p.nome + "», consegna " + t[1].toLowerCase() + ": il prezzo massimo è più basso di quello minimo, o manca il minimo.", v); });
    });
    S.dati.lavori.lavori.forEach(function (l) { if (!l.titolo.trim()) aggiungi("Un lavoro eseguito non ha il titolo.", "lavoro-" + l.id); });
    S.dati.documenti.documenti.forEach(function (d) { if (!d.nome.trim()) aggiungi("Un documento non ha il nome.", "documenti"); });
    GIORNI.forEach(function (g) { S.dati.bottega.orari[g[0]].forEach(function (f) { var x = f.split("-"); if (!x[0] || !x[1] || x[0] >= x[1]) aggiungi(g[1] + ": l'orario non è completo, o la chiusura viene prima dell'apertura.", "orari"); }); });
    if (!(S.dati.forniture.ordine_minimo >= 0)) aggiungi("Manca l'importo dell'ordine minimo.", "testi-condizioni");
    S.dati.prodotti.prodotti.forEach(function (a) { if (!a.nome.trim()) aggiungi("Un prodotto non ha il nome.", "prodotto-" + a.slug); });
    var cf = S.dati.configuratore;
    if (!cf.materiali.length) aggiungi("Il configuratore ha bisogno di almeno un materiale.", "materiali");
    ["quaderni", "album"].forEach(function (k) { if (!cf.formati.some(function (f) { return f.per.includes(k); })) aggiungi("Il configuratore ha bisogno di almeno un formato per " + (k === "album" ? "gli album" : "i quaderni") + ".", "materiali-formati"); });
    cf.formati.forEach(function (f) { if (!f.nome.trim() || !(f.l > 0) || !(f.h > 0)) aggiungi("Un formato non ha nome, larghezza o altezza.", "materiali-formati"); });
    cf.materiali.forEach(function (m, i) {
      if (!m.nome.trim()) aggiungi("Un materiale non ha il nome.", "materiali");
      if (cf.materiali.findIndex(function (x) { return x.nome === m.nome; }) < i) aggiungi("Due materiali si chiamano «" + m.nome + "».", "materiali");
      if (!m.colori.length) aggiungi("«" + m.nome + "» non ha colori.", "materiali");
      m.colori.forEach(function (c) { if (!c.nome.trim() || !c.foto) aggiungi("«" + m.nome + "», " + (c.nome || "colore senza nome") + ": mancano il nome o la foto.", "materiali"); });
    });
    S.dati.libri.libri.forEach(function (l, i) {
      var v = "libro-" + l.id, nome = l.titolo.trim() || "Un libro";
      if (!l.titolo.trim()) aggiungi("Un libro non ha il titolo.", v);
      if (l.isbn && !isbnGiusto(l.isbn)) aggiungi("«" + nome + "»: l'ISBN non è giusto. Sono 13 cifre, senza trattini.", v);
      else if (l.isbn && S.dati.libri.libri.findIndex(function (x) { return x.isbn === l.isbn; }) < i) aggiungi("«" + nome + "» ha lo stesso ISBN di un altro libro.", v);
      if (l.anno && !/^(\d{4}|n\.d\.)$/.test(l.anno)) aggiungi("«" + nome + "»: l'anno va scritto con quattro cifre.", v);
    });
    if (S.dati.ordini) {
      S.dati.ordini.consegna.forEach(function (c) { if (c.prezzo_max != null && (c.prezzo == null || c.prezzo_max < c.prezzo)) aggiungi(c.nome + ": il costo per due o più libri è più basso di quello per un libro, o manca il primo.", "edizioni"); });
      EDITORIA.forEach(function (x) { if (!(S.dati.ordini.pubblicare[x[0]] >= 1)) aggiungi("Casa editrice: manca «" + x[1] + "».", "edizioni"); });
    }
    var t = S.dati.tesi;
    if (t) {
      t.finiture.forEach(function (f) {
        if (f.nascosta) return;
        if (!(f.prezzo >= 1)) aggiungi("Tesi: manca il prezzo della copertina «" + f.nome + "».", "copertine-" + slug(f.nome));
        if (!t.copertine.some(function (c) { return c.finitura === f.nome && c.disponibile; })) aggiungi("Tesi: «" + f.nome + "» non ha nessun colore disponibile. Accendine almeno uno, oppure spegni «Sul sito».", "copertine-" + slug(f.nome));
      });
      t.copertine.forEach(function (c) { if (!c.nome.trim()) aggiungi("Tesi: un colore di «" + c.finitura + "» non ha il nome.", "copertine-" + slug(c.finitura)); if (!c.famiglia) aggiungi("Tesi: scegli il gruppo di colore di «" + (c.nome || "colore senza nome") + "».", "copertine-" + slug(c.finitura)); });
      t.stampa.forEach(function (s) { if (s.prezzo == null) aggiungi("Tesi: manca il prezzo della stampa da " + s.da + " a " + s.a + " facciate.", "tesi-prezzi"); });
      if (t.senza_pdf && t.senza_pdf.prezzo == null) aggiungi("Tesi: manca il prezzo della stampa quando il PDF arriva dopo.", "tesi-prezzi");
      TESI.slice(0, 3).forEach(function (x) { if (prendi(x[0]) == null) aggiungi("Tesi: manca il prezzo di «" + x[1] + "». Se è gratis scrivi 0.", x[2]); });
      if (!(Number.isInteger(t.ordini.ora_limite) && t.ordini.ora_limite >= 1 && t.ordini.ora_limite <= 23)) aggiungi("Tesi: l'ora limite è un numero intero da 1 a 23.", "tesi-tempi");
      if (!(Number.isInteger(t.ordini.giorni_massimi_lavorazione) && t.ordini.giorni_massimi_lavorazione >= 1)) aggiungi("Tesi: i giorni di lavorazione sono almeno 1.", "tesi-tempi");
      if (!t.bottega.orari.trim()) aggiungi("Tesi: mancano gli orari di ritiro.", "tesi-tempi");
      t.chiusure.forEach(function (c) { if (!c.dal || !c.al || c.al < c.dal) aggiungi("Tesi: una chiusura non ha tutte e due le date, o la fine viene prima dell'inizio.", "tesi-tempi"); });
    }
    tuttiICampi(function (l, dove, nome) { l.forEach(function (c) { if (!c.nome.trim() && c.valore.trim()) aggiungi("«" + nome + "»: un campo aggiunto ha il valore ma non il nome.", dove); }); });
    [["sezioni.sezioni"], ["tesi.sezioni"]].forEach(function (r) { (prendi(r[0]) || []).forEach(function (x) {
      if (!x.visibile) return;
      if (!x.titolo.trim()) aggiungi("Una sezione visibile non ha il titolo.", "sezione-" + x.id);
      else if (!x.testo.trim() && !(x.foto || []).length && !(x.campi || []).some(function (c) { return c.valore; })) aggiungi("La sezione «" + x.titolo + "» è visibile ma vuota.", "sezione-" + x.id);
      if (!!(x.scritta || "").trim() !== !!x.vai) aggiungi("Sezione «" + x.titolo + "»: il collegamento vuole sia la scritta sia la pagina.", "sezione-" + x.id);
    }); });
    return e.concat(problemiAvviso());
  }
  function tuttiICampi(fai) { // ogni elenco di campi aggiunti, con la pagina del pannello in cui si scrive
    var D = S.dati, su = function (l, dove, nome) { (l || []).forEach(function (x) { if (x.campi) fai(x.campi, dove(x), nome(x)); }); }, n = function (x) { return x.nome || x.titolo || "Senza nome"; };
    su(D.forniture.prodotti, function (x) { return "servizio-" + x.slug + "-descrizione"; }, n); su(D.prodotti.prodotti, function (x) { return "prodotto-" + x.slug; }, n); su(D.lavori.lavori, function (x) { return "lavoro-" + x.id; }, n); su(D.collane, function () { return "collane"; }, n);
    su(D.sezioni && D.sezioni.sezioni, function (x) { return "sezione-" + x.id; }, n);
    if (D.tesi) { su(D.tesi.finiture, function (x) { return "copertine-" + slug(x.nome); }, n); su(D.tesi.copertine, function (x) { return "copertine-" + slug(x.finitura); }, n); su(D.tesi.sezioni, function (x) { return "sezione-" + x.id; }, n); }
    var c = D["libri-extra"] && D["libri-extra"].campi;
    if (c) D.libri.libri.forEach(function (l) { if (c[l.isbn]) fai(c[l.isbn], "libro-" + l.id, l.titolo); });
  }
  function problemiAvviso() { var a = S.dati.avviso; return a.attivo && a.dal && a.al && a.al < a.dal ? [{ testo: "Avviso di chiusura: la data di fine viene prima di quella di inizio.", vai: "inizio" }] : a.attivo && !a.testo.trim() ? [{ testo: "Avviso di chiusura: manca il testo.", vai: "inizio" }] : []; }

  // ---- Spiegazioni: una «i» accanto alla voce apre il testo di guida.js ----
  var GUIDA = window.GUIDA || {}, AIUTO = window.AIUTO || [], viste = {}, aperte = {}, contaGuida = 0;
  function chiave(p) { return p.replace(/\.\d+(?=\.|$)/g, ".*"); }
  function aiuto(k, sempre) { // la stessa spiegazione compare una volta per pagina, tranne dove serve sempre
    if (!GUIDA[k] || viste[k] && !sempre) return "";
    viste[k] = true;
    return '<button type="button" class="aiuto" data-a="spiega" data-p="' + k + '" aria-expanded="false" aria-label="Spiegazione: ' + esc(GUIDA[k][0]) + '">i</button>';
  }
  function capo(html, k, sempre) { var i = aiuto(k, sempre); return i ? '<div class="capo">' + html + i + "</div>" : html; }
  function spiega(x, apri) {
    var g = GUIDA[x.dataset.p], posto = x.closest("[data-gruppo]"), riga = x.closest(".capo"), id = x.getAttribute("aria-controls"), d = id && document.getElementById(id);
    x.setAttribute("aria-expanded", apri);
    if (!apri) { if (d) d.remove(); x.removeAttribute("aria-controls"); return; }
    if (d) return;
    d = document.createElement("div"); d.className = "spiega"; d.id = "guida-" + (++contaGuida); d.dataset.di = x.dataset.p;
    d.innerHTML = "<p><strong>" + esc(g[0]) + ".</strong> " + esc(g[1]) + "</p>" + (g[2] ? "<dl>" + g[2].map(function (c) { return "<dt>" + esc(c[0]) + "</dt><dd>" + esc(c[1]) + "</dd>"; }).join("") + "</dl>" : "") + '<button type="button" class="b b2" data-a="capito" data-p="' + d.id + '">Ho capito</button>';
    x.setAttribute("aria-controls", d.id);
    if (posto) posto.append(d); else riga.after(d);
  }
  function riapri(dentro) { dentro.querySelectorAll(".aiuto").forEach(function (x) { if (aperte[x.dataset.p]) { spiega(x, true); } }); }

  // ---- Campi ----
  var conta = 0;
  function campo(tipo, p, nome, o) {
    o = o || {};
    var v = prendi(p), id = "c" + (++conta), att = ' id="' + id + '" data-p="' + p + '" data-t="' + tipo + '"' + (o.largo ? ' maxlength="' + o.largo + '"' : "") + (o.es ? ' placeholder="' + esc(o.es) + '"' : "") + (o.elenco ? ' list="' + o.elenco + '"' : ""), c;
    var k = o.guida || chiave(p), guida = aiuto(k, o.sempre);
    if (tipo === "si") return '<div class="capo capo--int"><label class="int"><input type="checkbox" role="switch"' + att + (o.rovescio ? ' data-r="1"' : "") + ((o.rovescio ? !v : v) ? " checked" : "") + "><span><b>" + esc(nome) + "</b>" + (o.nota ? "<small>" + esc(o.nota) + "</small>" : "") + "</span></label>" + guida + "</div>";
    if (tipo === "area") c = "<textarea rows=\"1\"" + att + ">" + esc(v) + "</textarea>";
    else if (tipo === "scelta") c = "<select" + att + ">" + o.voci.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + "</select>";
    else if (tipo === "numero") c = '<span class="euro" data-u="' + (o.unita || "€") + '"><input type="text" inputmode="decimal" autocomplete="off" value="' + (v == null ? "" : String(v).replace(".", ",")) + '"' + att + "></span>";
    else c = '<input type="' + (tipo === "data" ? "date" : tipo === "colore" ? "color" : "text") + '" value="' + esc(v) + '"' + att + ">";
    return '<div class="campo"><div class="capo"><label for="' + id + '">' + esc(nome) + "</label>" + guida + "</div>" + c + (o.nota ? "<small>" + esc(o.nota) + "</small>" : "") + "</div>";
  }
  function b(azione, p, testo, classe, nome) { return '<button type="button" class="b ' + (classe == null ? "b2" : classe) + '" data-a="' + azione + '" data-p="' + esc(p) + '"' + (nome ? ' aria-label="' + esc(nome) + '" title="' + esc(nome) + '"' : "") + ">" + testo + "</button>"; }
  // Voci fra cui ci si sposta: tutto l'elenco, oppure solo quelle dello stesso gruppo (i colori di una finitura, le sezioni di una pagina)
  function posti(p, i) {
    var l = prendi(p), g = p === "tesi.copertine" ? "finitura" : /sezioni$/.test(p) ? "pagina" : "", s = function (x) { return g ? x[g] + "|" + (x.sito || "") : ""; };
    return l.map(function (_, j) { return j; }).filter(function (j) { return s(l[j]) === s(l[i]); });
  }
  function mosse(p, i, n, cosa, fissa) { // presa per trascinare, posizione da scrivere, frecce, elimina
    var l = posti(p, i), k = l.indexOf(i), q = p + "." + i, spento = function (h, si) { return si ? h.replace("<button", "<button disabled") : h; };
    return '<span class="mosse">' + (n > 1 && l.length > 1 ? '<span class="presa" draggable="true" data-presa="' + q + '" title="Trascina per spostare" aria-hidden="true">⠿</span><input type="text" class="posto" inputmode="numeric" autocomplete="off" data-posto="' + q + '" value="' + (k + 1) + '" title="Posizione: scrivi il numero" aria-label="Posizione di ' + esc(cosa) + ", " + (k + 1) + " di " + l.length + '">' +
      spento(b("su", q, "↑", "b3 i", "Sposta in su: " + cosa), !k) + spento(b("giu", q, "↓", "b3 i", "Sposta in giù: " + cosa), k === l.length - 1) : "") + (fissa ? "" : b("togli", q, "✕", "b3 i no", "Elimina: " + cosa)) + "</span>";
  }
  // Riordinare un elenco intero con un clic: poi si rifinisce a mano
  var CRITERI = {
    az: ["Dalla A alla Z", function (a, b) { return a.nome.localeCompare(b.nome, "it", { numeric: true }); }],
    prezzo: ["Dal prezzo più basso", function (a, b) { return (a.prezzo == null ? 1e9 : a.prezzo) - (b.prezzo == null ? 1e9 : b.prezzo); }],
    foto: ["Prima quelli con la foto", function (a, b) { return b.foto - a.foto; }],
    recenti: ["Dal più recente", function (a, b) { return (Number(b.anno) || 0) - (Number(a.anno) || 0); }],
    scelti: ["Prima i più scelti", function (a, b) { return b.scelto - a.scelto; }],
    rovescia: ["Rovescia l'ordine", null],
  };
  function perOrdinare(x) { // di una voce, o del suo codice, i dati che servono ai criteri
    var o = typeof x === "string" ? S.dati.forniture.prodotti.concat(S.dati.prodotti.prodotti, S.dati.lavori.lavori, S.dati.libri.libri).find(function (y) { return y.slug === x || y.isbn === x || !y.isbn && y.id === x; }) || {} : x, z = o.slug && prezzoDi(o.slug, true);
    return { nome: o.nome || o.titolo || "", prezzo: z ? z.da : o.prezzo, foto: (o.foto || []).length ? 1 : 0, anno: o.anno, scelto: o.piu_scelto ? 1 : 0 };
  }
  function riordina(p, criteri, i) { // «i»: una voce del gruppo da riordinare, se l'elenco ne ha più di uno
    var l = prendi(p) || [];
    if (!l.length || posti(p, i || 0).length < 3) return l.length > 1 ? capo('<p class="tenue">Scrivi il numero del posto, oppure usa le frecce.</p>', "posizione") : "";
    return '<div class="riordina" data-gruppo>' + capo("<strong>Ordine</strong>", "posizione") + '<span class="tenue">Scrivi il numero del posto, trascina, usa le frecce, oppure:</span>' + criteri.concat(["rovescia"]).map(function (c) { return b("ordina:" + c, p + "." + (i || 0), CRITERI[c][0], "b2 basso"); }).join("") + "</div>";
  }
  // Campi aggiunti: nome e valore scelti dal titolare. «p» è il percorso della voce, «fratelli» l'elenco a cui appartiene
  function campi(p, fratelli, P) {
    P = P || p + ".campi"; var l = prendi(P) || [], usati = {}, id = "nomi" + (++conta);
    tuttiICampi(function (x) { x.forEach(function (c) { if (c.nome.trim()) usati[c.nome.trim()] = 1; }); });
    var altri = Object.keys(usati).filter(function (n) { return !l.some(function (c) { return c.nome.trim() === n; }); }).slice(0, 8);
    return gruppo("Campi in più", "campi") + (l.length ? '<datalist id="' + id + '">' + Object.keys(usati).map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist><ul class="voci">' + l.map(function (c, i) {
      var q = P + "." + i;
      return '<li class="blocco"><div class="griglia">' + campo("testo", q + ".nome", "Nome del campo", { es: "Per esempio: Formato", guida: "campi.nome", elenco: id }) + campo("testo", q + ".valore", "Che cosa si legge", { es: "Per esempio: 21 × 29,7 cm", guida: "campi.valore" }) + "</div>" + mosse(P, i, l.length, c.nome || "campo") + (fratelli ? '<div class="capo">' + b("campo-a-tutti:" + fratelli, q, "Aggiungi questo campo anche a tutti gli altri", "b3") + aiuto("campo-a-tutti") + "</div>" : "") + "</li>";
    }).join("") + "</ul>" : '<p class="tenue">Per dire qualcosa che qui non c\'è: formato, carta, garanzia, tiratura…</p>') + '<div class="riga">' + b("piu:campo", P, "+ Aggiungi un campo") + altri.map(function (n) { return b("campo:" + encodeURIComponent(n), P, "+ " + esc(n), "b3"); }).join("") + "</div></fieldset>";
  }
  function gruppo(titolo, k) { var id = "g" + (++conta); return '<fieldset aria-labelledby="' + id + '"><legend class="capo"><span id="' + id + '">' + esc(titolo) + "</span>" + aiuto(k) + "</legend>"; }
  function lista(p, titolo, aggiungi, nota) { // elenco di testi brevi
    var l = prendi(p);
    return gruppo(titolo, chiave(p)) + (nota ? '<p class="tenue">' + esc(nota) + "</p>" : "") + '<ul class="voci">' + l.map(function (x, i) {
      return '<li><input type="text" value="' + esc(x) + '" data-t="testo" data-p="' + p + "." + i + '" aria-label="' + esc(titolo) + ", voce " + (i + 1) + '">' + mosse(p, i, l.length, x || "voce " + (i + 1)) + "</li>";
    }).join("") + "</ul>" + b("piu", p, "+ " + aggiungi) + "</fieldset>";
  }
  function blocchi(p, titolo, aggiungi, tipo, dentro, nota) { // elenco di voci con più campi
    var l = prendi(p);
    return gruppo(titolo, tipo === "faq" ? "faq" : chiave(p)) + (nota ? '<p class="tenue">' + esc(nota) + "</p>" : "") + '<ul class="voci">' + l.map(function (x, i) { return '<li class="blocco"><div>' + dentro(p + "." + i, x) + "</div>" + mosse(p, i, l.length, titolo.toLowerCase() + ", " + (i + 1)) + "</li>"; }).join("") + "</ul>" + b("piu:" + tipo, p, "+ " + aggiungi) + "</fieldset>";
  }
  function faq(p) { return blocchi(p, "Domande frequenti", "Aggiungi una domanda", "faq", function (q) { return campo("testo", q + ".domanda", "Domanda") + campo("area", q + ".risposta", "Risposta"); }); }
  function fonte(nome) { return indirizzi[nome] || (S.file[nome] ? (indirizzi[nome] = URL.createObjectURL(S.file[nome])) : "../assets/" + (nome.endsWith(".pdf") ? "documenti/" : "foto/") + nome); }
  function img(f, classe) { return '<img src="' + esc(fonte(f.file)) + '" data-foto="' + esc(f.file) + '" alt="' + esc(f.testo) + '"' + (classe ? ' class="' + classe + '"' : "") + ">"; }
  function foto(p, nota) {
    var l = prendi(p);
    return '<ul class="foto">' + l.map(function (f, i) { return "<li>" + img(f) + campo("testo", p + "." + i + ".testo", "Che cosa si vede", { es: "Per esempio: dorsi in tela blu", guida: "foto.testo" }) + mosse(p, i, l.length, "foto " + (i + 1)) + "</li>"; }).join("") + "</ul>" +
      '<label class="carica"><input type="file" accept="image/*" multiple data-foto-in="' + p + '">+ Aggiungi foto<small>' + esc(nota || "Anche dal telefono. La prima è quella della copertina.") + "</small></label>";
  }
  function pillole(p, titolo, voci, nota, k) {
    var v = prendi(p) || [];
    return gruppo(titolo, k || chiave(p)) + (nota ? '<p class="tenue">' + esc(nota) + "</p>" : "") + '<div class="pillole">' + voci.map(function (x) { return '<label><input type="checkbox" data-t="tra" data-p="' + p + '" value="' + esc(x[0]) + '"' + (v.includes(x[0]) ? " checked" : "") + ">" + esc(x[1]) + "</label>"; }).join("") + "</div></fieldset>";
  }
  function prezzoDi(s, solo) {
    var l = S.dati.prezzi.prodotti, z = l.find(function (x) { return x.slug === s; });
    if (!z && !solo) { z = { slug: s, codice: "", da: null }; TEMPI.forEach(function (t) { z[t[0]] = { giorni: null, da: null, a: null }; }); l.push(z); }
    return z;
  }
  function pPrezzo(s) { prezzoDi(s); return "prezzi.prodotti." + S.dati.prezzi.prodotti.findIndex(function (x) { return x.slug === s; }); }

  // ---- Pagine ----
  function testata(titolo, sotto, azioni, k) { return '<div class="testata"><div>' + capo("<h1>" + esc(titolo) + "</h1>", k) + (sotto ? '<p class="tenue">' + esc(sotto) + "</p>" : "") + '</div><div class="riga">' + (azioni || "") + "</div></div>"; }
  function link(v, t, classe) { return '<a href="#' + v + '"' + (classe ? ' class="' + classe + '"' : "") + ">" + t + "</a>"; }

  function mancanti() {
    var ps = S.dati.forniture.prodotti.filter(function (p) { return !p.nascosto; }), m = [], n;
    var f = function (l, uno, tanti, vai) { if (l.length) m.push([l.length === 1 ? uno : tanti, l.length, vai]); };
    f(ps.filter(function (p) { return prezzoDi(p.slug).da == null; }), "Servizio senza prezzo di partenza", "Servizi senza prezzo di partenza", "listino");
    f(ps.filter(function (p) { return !p.senza_tempi && TEMPI.some(function (t) { return !prezzoDi(p.slug)[t[0]].giorni; }); }), "Servizio senza giorni di consegna", "Servizi senza giorni di consegna", "listino");
    f(ps.filter(function (p) { return p.mepa && !prezzoDi(p.slug).codice; }), "Servizio senza codice MePA", "Servizi senza codice MePA", "listino");
    f(ps.filter(function (p) { return !p.foto.length; }), "Servizio senza foto", "Servizi senza foto", "servizi");
    f(S.dati.prodotti.prodotti.filter(function (p) { return !p.nascosto && !p.foto.length; }), "Prodotto senza foto", "Prodotti senza foto", "prodotti");
    if (!S.dati.lavori.lavori.length) m.push(["Nessun lavoro eseguito da mostrare", 0, "lavori"]);
    n = S.dati.documenti.documenti; var limite = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    f(n.filter(function (d) { return !d.generato && d.pubblico && !d.file; }), "Documento da caricare", "Documenti da caricare", "documenti");
    f(n.filter(function (d) { return d.file && d.scadenza && d.scadenza <= limite; }), "Documento scaduto o in scadenza entro un mese", "Documenti scaduti o in scadenza entro un mese", "documenti");
    if (S.dati.ordini) f(S.dati.ordini.consegna.filter(function (c) { return c.prezzo == null; }), "Costo di spedizione dei libri", "Costi di spedizione dei libri", "edizioni");
    if (S.dati.tesi && !S.dati.tesi.chiusure.some(function (c) { return c.al >= oggi(); })) m.push(["Prossimi giorni di chiusura per le tesi", 0, "tesi-tempi"]);
    var fa = S.dati.testi.pa.fine_anno; if (!fa.preventivo || !fa.ordine || !fa.consegna) m.push(["Date per i lavori di fine anno", 0, "testi-pa"]);
    return m;
  }

  var PAGINE = {
    inizio: function () {
      var a = S.dati.avviso, m = mancanti(), acceso = S.orig.avviso.attivo;
      return testata("Che cosa vuoi fare?", "Prova pure: il sito cambia solo quando premi «Pubblica».", "", "inizio") +
        '<div class="tre">' + INIZIO.map(function (x) {
          return '<section><a href="#' + x[2][0][0] + '" tabindex="-1" aria-hidden="true">' + img({ file: x[1], testo: "" }) + "</a><h2>" + x[0] + "</h2><ul>" + x[2].map(function (v) { return "<li>" + (v[2] ? '<a href="#' + v[0] + '" data-a="' + v[2] + '">' + v[1] + "</a>" : link(v[0], v[1])) + "</li>"; }).join("") + "</ul></section>";
        }).join("") + "</div>" +
        '<details class="scheda chiusa' + (acceso ? " si" : "") + '"' + (acceso || S.avvisoAperto ? " open" : "") + '><summary>' + (acceso ? "L'avviso di chiusura è acceso" : "La bottega chiude per qualche giorno?") + "</summary>" + capo("<p>" + (acceso ? "Chi apre il sito legge il tuo avviso" + (S.orig.avviso.dal || S.orig.avviso.al ? " nei giorni indicati." : ".") : "Compare un avviso in cima al sito per aziende ed enti. Per le tesi segna i giorni in «Tempi e chiusure».") + "</p>", "avviso") +
        '<div class="griglia">' + campo("data", "avviso.dal", "Dal", { nota: "Facoltativo" }) + campo("data", "avviso.al", "Al", { nota: "Facoltativo: dopo questa data sparisce da solo" }) + "</div>" + campo("area", "avviso.testo", "Che cosa leggono i visitatori") +
        '<div class="riga">' + (acceso ? b("avviso", "no", "Siamo tornati: spegni l'avviso", "") + b("avviso", "si", "Aggiorna l'avviso") : b("avviso", "si", "Siamo via: accendi l'avviso", "")) + "</div>" +
        '<p class="tenue">Va online subito, senza pubblicare le altre modifiche.</p></details>' +
        '<section class="scheda">' + capo("<h2>" + (m.length ? "Da completare" : "È tutto completo") + "</h2>", "mancanti") + (m.length ? '<p class="tenue">Finché manca, il sito pubblico non lo mostra oppure scrive «su preventivo».</p><ul class="manca">' + m.map(function (x) { return "<li>" + link(x[2], "<span>" + esc(x[0]) + "</span>" + (x[1] ? '<span class="et g">' + x[1] + "</span>" : '<span class="et g">manca</span>')) + "</li>"; }).join("") + "</ul>" : "<p>Prezzi, foto, documenti e date sono tutti presenti.</p>") + "</section>";
    },
    servizi: function () {
      var l = S.dati.forniture.prodotti;
      return testata("Servizi e prezzi", "L'ordine è quello del sito.", b("mostra-nuovo", "", "+ Nuovo servizio", ""), "servizi") + vedute("servizi") + '<form class="scheda" id="nuovo" hidden><div class="campo">' + capo('<label for="nuovo-nome">Come si chiama il servizio?</label>', "nuovo-servizio") + '<input id="nuovo-nome" type="text" required maxlength="80"><small>Resta nascosto finché non lo rendi visibile.</small></div><button class="b">Crea il servizio</button></form>' + riordina("forniture.prodotti", ["az", "prezzo", "foto"]) +
        '<ul class="elenco">' + l.map(function (p, i) {
          var z = prezzoDi(p.slug);
          return '<li class="' + (p.nascosto ? "via" : "") + '">' + mini("forniture.prodotti." + i, p) + "<div><h3>" + link("servizio-" + p.slug, esc(p.nome) || "Senza nome") + '</h3><p class="tenue">' + (z.da != null ? "da " + euro(z.da) : '<span class="et g">senza prezzo</span>') + (p.mepa ? " · MePA" + (z.codice ? " " + esc(z.codice) : "") : "") + (p.nascosto ? ' <span class="et">nascosto</span>' : "") + '</p></div>' + mosse("forniture.prodotti", i, l.length, p.nome || "servizio", true) + "</li>";
        }).join("") + "</ul>";
    },
    listino: function () {
      var n = function (p, l, u, c) { var v = prendi(p); return '<td data-l="' + l + '"' + (c ? ' class="' + c + '"' : "") + '><input type="text" inputmode="decimal" autocomplete="off" data-t="numero" data-p="' + p + '" value="' + (v == null ? "" : String(v).replace(".", ",")) + '" aria-label="' + u + ", " + l + '"></td>'; };
      return testata("Servizi e prezzi", "Importi in euro, IVA esclusa. Una casella vuota diventa «su preventivo».", "", "listino") + vedute("listino") + insieme() + '<div class="colonne" data-gruppo><span class="tenue">Che cosa vogliono dire le colonne:</span>' + [["Codice MePA", "prezzi.prodotti.*.codice"], ["Da €", "prezzi.prodotti.*.da"], ["Programmata, normale, urgente", "tempi"], ["Giorni, da e a", "listino-tempi"]].map(function (x) { return capo("<span>" + x[0] + "</span>", x[1]); }).join("") + "</div>" + '<div class="listino"><table><thead><tr><th>Servizio</th><th>Codice MePA</th><th>Da €</th>' + TEMPI.map(function (t) { return '<th class="inizio">' + t[1] + "<br>giorni</th><th>da €</th><th>a €</th>"; }).join("") + "</tr></thead><tbody>" +
        S.dati.forniture.prodotti.map(function (p) {
          var z = pPrezzo(p.slug), u = esc(p.nome);
          return "<tr><th scope=\"row\">" + link("servizio-" + p.slug, u) + '</th><td data-l="Codice MePA" class="largo"><input type="text" style="min-width:5rem" data-t="testo" data-p="' + z + '.codice" value="' + esc(prendi(z + ".codice")) + '" aria-label="' + u + ', codice MePA"></td>' + n(z + ".da", "Da €", u) +
            (p.senza_tempi ? '<td class="inizio tenue largo" colspan="9">Senza tempi di consegna</td>' : TEMPI.map(function (t) { return n(z + "." + t[0] + ".giorni", t[1] + ", giorni", u, "inizio") + n(z + "." + t[0] + ".da", t[1] + ", da\u00a0€", u) + n(z + "." + t[0] + ".a", t[1] + ", a\u00a0€", u); }).join("")) + "</tr>";
        }).join("") + "</tbody></table></div>";
    },
    servizio: function (s) {
      var parti = ["prezzi", "foto", "descrizione", "dove", "domande"], scheda = "prezzi";
      parti.forEach(function (x) { if (s.endsWith("-" + x) && trovaServizio(s) < 0) { scheda = x; s = s.slice(0, -x.length - 1); } });
      var i = trovaServizio(s);
      if (i < 0) return testata("Questo servizio non c'è più") + link("servizi", "Torna ai servizi", "b");
      var P = "forniture.prodotti." + i, p = prendi(P), z = pPrezzo(s), v = "servizio-" + s, dentro = {
        prezzi: function () {
          return '<div class="griglia">' + campo("numero", z + ".da", "Prezzo di partenza", { nota: "Nelle schede si legge «da … €»" }) + (p.mepa ? campo("testo", z + ".codice", "Codice MePA") : "") + "</div>" + (p.senza_tempi ? "" : capo("<h2>Tre tempi di consegna</h2>", "tempi") + "<div class=\"tempi\">" + TEMPI.map(function (t) { return "<div><h3>" + t[1] + "</h3>" + campo("numero", z + "." + t[0] + ".giorni", "Giorni", { unita: "gg" }) + campo("numero", z + "." + t[0] + ".da", "Da") + campo("numero", z + "." + t[0] + ".a", "A") + "</div>"; }).join("") + '</div><p class="tenue" style="margin-top:.8rem">Giorni lavorativi. Prezzi a pezzo, IVA esclusa.</p>') + campo("si", P + ".senza_tempi", "Mostra i tre tempi di consegna", { rovescio: true });
        },
        foto: function () { return capo("<h2>Foto</h2>", "forniture.prodotti.*.foto") + foto(P + ".foto"); },
        descrizione: function () { return campo("testo", P + ".nome", "Nome", { nota: p.mepa ? "Lo stesso usato sul MePA" : "" }) + campo("area", P + ".breve", "Descrizione breve", { nota: "Una frase, in cima alla pagina" }) + campo("area", P + ".risposta", "Presentazione", { nota: "Nei risultati di Google e nell'email all'ufficio acquisti" }) + lista(P + ".voci", "Che cosa comprende", "Aggiungi una voce") + campo("testo", P + ".titolo", "Titolo della pagina, se diverso dal nome", { nota: "Facoltativo" }) + campi(P, "forniture.prodotti"); },
        dove: function () { return campo("si", P + ".nascosto", "Visibile sul sito", { rovescio: true }) + campo("si", P + ".mepa", "È nel catalogo MePA") + campo("si", P + ".aziende", "Nella pagina per le aziende") + campo("si", P + ".configura", "Collegato al configuratore") + pillole("testi.home.in_evidenza", "Pagina iniziale", [[s, "In evidenza nella pagina iniziale"]], "", "in_evidenza") + pillole(P + ".enti", "Pagine per tipo di ente", ENTI); },
        domande: function () { return blocchi(P + ".domande", "Domande nel modulo di preventivo", "Aggiungi una domanda", "modulo", function (q, x) { return campo("testo", q + ".etichetta", "Domanda", { es: "Per esempio: Formato" }) + '<div class="campo"><label for="r' + q.replace(/\./g, "-") + '">Risposte tra cui scegliere</label><textarea rows="3" id="r' + q.replace(/\./g, "-") + '" data-t="righe" data-p="' + q + '.opzioni">' + esc(x.opzioni.join("\n")) + "</textarea><small>Una per riga</small></div>"; }, "Compaiono quando il cliente sceglie questo servizio.") + faq(P + ".faq"); },
      };
      return link("servizi", "← Tutti i servizi", "torna") + testata(p.nome || "Senza nome", p.nascosto ? "Nascosto: si vede solo qui." : "", (p.nascosto || !S.orig.forniture.prodotti.some(function (x) { return x.slug === s && !x.nascosto; }) ? "" : sulSito("servizi/" + s + ".html")) + b("copia-servizio", s, "Duplica") + b("togli-servizio", s, "Elimina", "b3 no"), "servizio") +
        '<nav class="schede" aria-label="Parti del servizio">' + [["prezzi", "Prezzi e consegna"], ["foto", "Foto (" + p.foto.length + ")"], ["descrizione", "Descrizione"], ["dove", "Dove compare"], ["domande", "Domande"]].map(function (x) { return '<a href="#' + v + "-" + x[0] + '"' + (x[0] === scheda ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>" +
        '<div class="due"><section class="scheda">' + dentro[scheda]() + '</section><aside class="anteprima">' + capo('<p class="tenue">Così appare nell\'elenco</p>', "anteprima") + '<div class="vera" data-anteprima="' + esc(s) + '">' + anteprima(s) + "</div></aside></div>";
    },
    prodotti: function () {
      var l = S.dati.prodotti.prodotti;
      return testata("Quaderni, doni e prodotti per aziende", "Pezzi di legatoria che si aggiungono ai servizi nella pagina per le aziende.", b("nuovo-prodotto", "", "+ Nuovo prodotto", ""), "prodotti") + schedeProdotti("prodotti") + riordina("prodotti.prodotti", ["az", "foto"]) + '<ul class="elenco">' + l.map(function (p, i) {
        return '<li class="' + (p.nascosto ? "via" : "") + '">' + mini("prodotti.prodotti." + i, p) + "<div><h3>" + link("prodotto-" + p.slug, esc(p.nome) || "Senza nome") + '</h3><p class="tenue">' + esc(p.testo) + " " + (p.nascosto ? '<span class="et">nascosto</span>' : p.confermato ? '<span class="et v">confermato</span>' : '<span class="et g">da confermare</span>') + "</p></div>" + mosse("prodotti.prodotti", i, l.length, p.nome || "prodotto") + "</li>";
      }).join("") + "</ul>";
    },
    prodotto: function (s) {
      var i = trovaProdotto(s);
      if (i < 0) return testata("Questo prodotto non c'è più") + link("prodotti", "Torna ai prodotti", "b");
      var P = "prodotti.prodotti." + i, p = prendi(P);
      return link("prodotti", "← Tutti i prodotti", "torna") + testata(p.nome || "Nuovo prodotto", "", b("togli-prodotto", s, "Elimina", "b3 no")) + '<section class="scheda">' + capo("<h2>Foto</h2>", "prodotti.prodotti.*.foto") + foto(P + ".foto", "Il sito mostra la prima.") + '</section><section class="scheda"><h2>Il prodotto</h2>' + campo("testo", P + ".nome", "Nome", { es: "Per esempio: Agende con il tuo logo" }) + campo("testo", P + ".testo", "Una frase", { es: "Per esempio: anno e marchio impressi in copertina" }) + '<div class="griglia">' +
        campo("scelta", P + ".configura", "Quando si clicca", { voci: [["", "Apre la richiesta di preventivo"], ["Quaderno", "Apre il configuratore: quaderno"], ["Agenda", "Apre il configuratore: agenda"], ["Diario", "Apre il configuratore: diario"], ["Album di fotografie", "Apre il configuratore: album"]] }) + campo("scelta", P + ".servizio", "Servizio collegato", { voci: S.dati.forniture.prodotti.map(function (x) { return [x.slug, x.nome]; }).concat([["altro", "Altro lavoro"]]) }) + "</div>" + campi(P, "prodotti.prodotti") + "</section>" +
        '<section class="scheda"><h2>Dove compare</h2>' + campo("si", P + ".confermato", "Va nel sito pubblico", { nota: "Finché è spento si vede solo nella prova." }) + campo("si", P + ".nascosto", "Visibile", { rovescio: true }) + pillole("testi.aziende.prima", "Per le aziende", [[s, "In prima fila"]], "L'ordine si sceglie in «Che cosa vedono prima le aziende».", "in-prima-fila") + "</section>";
    },
    fila: function (q) {
      var merce = S.dati.prodotti.prodotti.concat(S.dati.forniture.prodotti).filter(function (x) { return !x.nascosto && x.slug !== "consegna-urgente"; }), servizi = S.dati.forniture.prodotti.filter(function (x) { return !x.nascosto; }), codici = function (l) { return l.map(function (x) { return x.slug || x.id; }); };
      var V = {
        "": ["Che cosa vedono prima le aziende", "Vale per la pagina «Per le aziende» e, quando un visitatore si dichiara azienda, anche per pagina iniziale e servizi. I primi otto sono quelli della pagina iniziale.", "testi.aziende.prima", codici(merce), "in-fila", "fila", ["aziende.html", "Apri la pagina"]],
        enti: ["Che cosa vedono prima gli enti", "Vale quando un visitatore sceglie «Enti pubblici», nella pagina iniziale e nei servizi. I primi otto sono quelli della pagina iniziale.", "testi.pa.prima", codici(servizi.filter(function (x) { return x.mepa; })), "in-elenco:testi.pa.prima", "fila-enti", ["index.html?per=enti", "Apri la pagina"]],
        home: ["Servizi nella pagina iniziale", "Per chi non ha ancora scelto fra aziende ed enti. Si vedono i primi otto.", "testi.home.in_evidenza", codici(servizi), "in-elenco:testi.home.in_evidenza", "fila-home", ["index.html", "Apri la pagina"]],
        lavori: ["Lavori nella pagina iniziale", "Le foto sotto «Lavori usciti dalla bottega». Quattro stanno bene su una riga.", "testi.home.lavori", codici(S.dati.lavori.lavori.filter(function (x) { return x.foto.length; })), "in-elenco:testi.home.lavori", "fila-lavori", ["index.html", "Apri la pagina"]],
      }, v = V[q] || V[""];
      return testata(v[0], v[1], sulSito(v[6][0], v[6][1]), v[5]) + '<nav class="schede" aria-label="Vista">' + [["fila", "Aziende"], ["fila-enti", "Enti pubblici"], ["fila-home", "Pagina iniziale"], ["fila-lavori", "Lavori in home"]].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === v[5] ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>" + scelti(v[2], v[3], q === "lavori" ? "lavoro" : "", q === "lavori" ? ["az"] : ["az", "prezzo", "foto"], v[4]);
    },
    materiali: function (q) {
      var C = "configuratore.materiali", l = prendi(C), formati = q === "formati";
      return testata("Configuratore", "Quello con cui si compongono quaderni, agende e album.", sulSito("configuratore.html"), "configuratore") + '<nav class="schede" aria-label="Vista">' + [["materiali", "Materiali e colori"], ["materiali-formati", "Formati"]].map(function (x, i) { return '<a href="#' + x[0] + '"' + (!!i === formati ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>" + (formati ?
        '<section class="scheda">' + blocchi("configuratore.formati", "Formati", "Aggiungi un formato", "formato", function (p) { return '<div class="griglia">' + campo("testo", p + ".nome", "Nome", { es: "Per esempio: A5" }) + campo("testo", p + ".misure", "Misure da leggere", { es: "15 × 21 cm", nota: "Vuoto se sono già nel nome" }) + campo("numero", p + ".l", "Larghezza", { unita: "cm" }) + campo("numero", p + ".h", "Altezza", { unita: "cm" }) + "</div>" + pillole(p + ".per", "Per", [["quaderni", "Quaderni, agende e diari"], ["album", "Album"]]); }) + "</section>" :
        l.map(function (m, i) {
          var P = C + "." + i;
          return '<section class="scheda"><div class="testata"><h2>' + (esc(m.nome) || "Nuovo materiale") + "</h2>" + mosse(C, i, l.length, m.nome || "materiale") + '</div><div class="griglia">' + campo("testo", P + ".nome", "Nome") + campo("scelta", P + ".superficie", "Superficie", { voci: [["Opaco", "Opaca"], ["Satinato", "Satinata"], ["Lucido", "Lucida"]] }) + campo("numero", P + ".cm", "Larghezza vera nella foto", { unita: "cm", nota: "Serve per la grandezza della grana" }) + '</div>' + capo("<h3>Colori</h3>", "colori") + '<ul class="foto tinte">' + m.colori.map(function (c, j) {
            var k = P + ".colori." + j;
            return "<li><label class=\"tinta\">" + (c.foto ? img({ file: c.foto, testo: "" }) : "<span>+ foto</span>") + '<input type="file" accept="image/*" data-tinta-in="' + k + '" aria-label="Foto del colore ' + esc(c.nome || String(j + 1)) + '"></label>' + campo("testo", k + ".nome", "Colore") + mosse(P + ".colori", j, m.colori.length, c.nome || "colore") + "</li>";
          }).join("") + "</ul>" + b("piu:tinta", P + ".colori", "+ Aggiungi un colore") + '<p class="tenue" style="margin:.8rem 0 0">Fotografa il campione dritto, da vicino, senza ombre: il sito tiene il quadrato al centro.</p></section>';
        }).join("") + b("piu:materiale", C, "+ Aggiungi un materiale", ""));
    },
    lavori: function () {
      var l = S.dati.lavori.lavori;
      return testata("Lavori eseguiti", "Ogni lavoro compare anche nel servizio e nella pagina dell'ente a cui lo colleghi.", b("nuovo-lavoro", "", "+ Nuovo lavoro", ""), "lavori") + riordina("lavori.lavori", ["az", "foto"]) + (l.length ? '<ul class="elenco">' + l.map(function (x, i) { return "<li>" + (x.foto[0] ? img(x.foto[0], "mini") : '<span class="mini">senza foto</span>') + "<div><h3>" + link("lavoro-" + x.id, esc(x.titolo) || "Senza titolo") + '</h3><p class="tenue">' + esc([x.autorizzato && x.nome || x.per, x.quantita, x.tempi].filter(Boolean).join(" · ")) + "</p></div>" + mosse("lavori.lavori", i, l.length, x.titolo || "lavoro") + "</li>"; }).join("") + "</ul>" : '<section class="scheda"><p>Non c\'è ancora nessun lavoro. Bastano una foto, che cos\'è e per chi l\'ha fatto.</p></section>');
    },
    lavoro: function (id) {
      var i = S.dati.lavori.lavori.findIndex(function (x) { return x.id === id; });
      if (i < 0) return testata("Questo lavoro non c'è più") + link("lavori", "Torna ai lavori", "b");
      var P = "lavori.lavori." + i, x = prendi(P);
      return link("lavori", "← Tutti i lavori", "torna") + testata(x.titolo || "Nuovo lavoro", "", b("togli-lavoro", P, "Elimina", "b3 no")) + '<section class="scheda">' + capo("<h2>Foto</h2>", "lavori.lavori.*.foto") + foto(P + ".foto") + '</section><section class="scheda"><h2>Il lavoro</h2>' + campo("testo", P + ".titolo", "Che cos'è", { es: "Per esempio: delibere 2020-2025 rilegate in tela" }) + campo("area", P + ".testo", "Descrizione") + '<div class="griglia">' + campo("testo", P + ".quantita", "Quantità", { es: "Per esempio: 40 volumi" }) + campo("testo", P + ".tempi", "Tempi", { es: "Per esempio: 3 settimane" }) + campo("scelta", P + ".prodotto", "Servizio collegato", { voci: [["", "Nessuno"]].concat(S.dati.forniture.prodotti.map(function (p) { return [p.slug, p.nome]; })) }) + "</div>" + campi(P, "lavori.lavori") + "</section>" +
        '<section class="scheda"><h2>Il cliente</h2><div class="griglia">' + campo("scelta", P + ".ente", "Tipo di cliente", { voci: [["", "Nessuno in particolare"]].concat(ENTI, [["aziende", "Aziende"]]) }) + campo("testo", P + ".per", "Come descriverlo senza nome", { es: "Per esempio: biblioteca universitaria" }) + "</div>" + campo("si", P + ".autorizzato", "Ho l'autorizzazione scritta a mostrare il nome", { nota: "Senza, il nome non si scrive e il sito mostra solo la descrizione." }) + (x.autorizzato ? campo("testo", P + ".nome", "Nome del cliente") : "") + "</section>";
    },
    documenti: function () {
      var l = S.dati.documenti.documenti;
      return testata("Documenti", "Pubblici: si scaricano dal sito. Privati: il sito scrive «Chiedilo per email» e decidi tu a chi mandarli.", b("nuovo-documento", "", "+ Nuovo documento", ""), "documenti") + riordina("documenti.documenti", ["az"]) + l.map(function (d, i) {
        var P = "documenti.documenti." + i, st = d.generato ? ["v", "si aggiorna da solo"] : !d.file ? ["g", "da caricare"] : d.scadenza && d.scadenza < oggi() ? ["r", "scaduto"] : d.pubblico ? ["v", "sul sito"] : ["g", "privato"], f = d.file.split("/").pop();
        return '<section class="scheda"><div class="testata" data-gruppo>' + capo("<h2>" + (esc(d.nome) || "Nuovo documento") + ' <span class="et ' + st[0] + '">' + st[1] + "</span></h2>", "doc-" + d.id) + mosse("documenti.documenti", i, l.length, d.nome || "documento", d.generato) + "</div>" + (d.generato ? '<p class="tenue">Lo prepara il sito con i prezzi e i dati della bottega.</p><p><a href="../' + esc(d.file) + '" target="_blank" rel="noopener">Aprilo</a></p>' :
          '<div class="griglia">' + campo("testo", P + ".nome", "Nome") + campo("testo", P + ".testo", "A che cosa serve", { nota: "Lo leggi solo tu" }) + campo("data", P + ".scadenza", "Scadenza", { sempre: true, nota: "Dal primo aggiornamento del sito dopo questa data il file non si scarica più" }) + '</div><div class="riga">' + (f ? '<a class="b b2" href="' + esc(fonte(f)) + '" data-pdf="' + esc(f) + '" target="_blank" rel="noopener">Apri il file</a>' + b("togli-file", P, "Togli il file", "b3 no") : "") + "</div>" + capo("<strong>File PDF</strong>", "pdf") + '<label class="carica" style="margin-top:.6rem"><input type="file" accept="application/pdf" data-pdf-in="' + P + '">' + (f ? "Sostituisci il PDF" : "+ Carica il PDF") + "<small>Massimo 8 MB</small></label>" + campo("si", P + ".pubblico", "Scaricabile dal sito", { sempre: true, nota: d.pubblico ? "Chiunque può aprirlo, anche da Google." : "Il file resta privato. Consigliato per DURC, visura, conto dedicato e documenti con firme." })) + "</section>";
      }).join("");
    },
    testi: function (q) {
      q = q || "home"; var g = "Fra graffe ci sono dati che si aggiornano da soli, per esempio {ordine_minimo}: lasciali così.", T = {
        home: ["Pagina iniziale", function () { return campo("area", "testi.home.titolo", "Titolo") + campo("area", "testi.home.sotto", "Sottotitolo") + campo("area", "testi.home.aziende", "Riquadro «Per le aziende»") + campo("area", "testi.home.enti", "Riquadro «Per gli enti pubblici»") + blocchi("testi.home.rapidi", "Rapidi e flessibili", "Aggiungi un punto", "punto", function (p) { return campo("testo", p + ".titolo", "In grassetto") + campo("area", p + ".testo", "Testo"); }) + pillole("testi.home.in_evidenza", "Servizi in evidenza", S.dati.forniture.prodotti.map(function (p) { return [p.slug, p.nome]; }), "I nuovi vanno in fondo: l'ordine si cambia in «Ordine nelle pagine»."); }],
        aziende: ["Aziende", function () { return campo("area", "testi.aziende.intro", "Introduzione") + faq("testi.aziende.faq"); }],
        servizi: ["Servizi", function () { return campo("area", "testi.servizi.frase", "Frase di presentazione") + campo("area", "testi.servizi.intro", "Introduzione") + lista("testi.servizi.lavorazioni", "Lavorazioni", "Aggiungi una lavorazione") + lista("testi.servizi.materiali", "Materiali", "Aggiungi un materiale") + campo("testo", "testi.servizi.misure", "Misure") + lista("testi.servizi.insoliti", "Le richieste più insolite", "Aggiungi un lavoro"); }],
        pa: ["Acquisti PA", function () { return capo("<h2>Lavori da chiudere entro l'anno</h2>", "fine-anno") + "<p class=\"tenue\">Il sito mostra le date solo se ci sono tutte e tre.</p><div class=\"griglia\">" + campo("data", "testi.pa.fine_anno.preventivo", "Richiesta di preventivo entro il") + campo("data", "testi.pa.fine_anno.ordine", "Ordine entro il") + campo("data", "testi.pa.fine_anno.consegna", "Consegna e fattura entro il") + "</div>" + faq("testi.pa.faq"); }],
        "chi-siamo": ["Chi siamo", function () { return campo("area", "testi.chi_siamo.titolo", "Titolo") + campo("area", "testi.chi_siamo.intro", "Introduzione") + gruppo("Foto della bottega", "testi.chi_siamo.foto") + foto("testi.chi_siamo.foto") + "</fieldset>" + blocchi("testi.chi_siamo.punti", "Punti di forza", "Aggiungi un punto", "punto", function (p) { return campo("testo", p + ".titolo", "In grassetto") + campo("area", p + ".testo", "Testo"); }); }],
        enti: ["Pagine per ente", function () { return capo('<p class="tenue">Una pagina per ogni tipo di ente, per chi arriva da Google.</p>', "testi-enti") + S.dati.enti.enti.map(function (e, i) { return "<h2>" + esc(e.nome) + "</h2>" + campo("testo", "enti.enti." + i + ".titolo", "Titolo") + campo("area", "enti.enti." + i + ".risposta", "Testo per Google", { nota: "Nei risultati di ricerca, non nella pagina" }) + campo("area", "enti.enti." + i + ".consiglio", "Consiglio"); }).join(""); }],
        condizioni: ["Condizioni", function () { return '<div class="griglia">' + campo("numero", "forniture.ordine_minimo", "Ordine minimo") + campo("testo", "forniture.risposta", "Rispondiamo ai preventivi entro", { es: "due giorni lavorativi" }) + "</div>"; }],
      };
      if (!T[q]) q = "home";
      return testata("Testi delle pagine", ["enti", "condizioni"].includes(q) ? "" : g, "", "testi") + '<nav class="schede" aria-label="Pagine">' + Object.keys(T).map(function (k) { return '<a href="#testi-' + k + '"' + (k === q ? ' aria-current="page"' : "") + ">" + T[k][0] + "</a>"; }).join("") + '</nav><section class="scheda">' + T[q][1]() + "</section>";
    },
    libri: function () {
      var l = S.dati.libri.libri, x = S.dati["libri-extra"], ordine = l.map(function (_, i) { return i; }).sort(function (a, b) { return (Number(l[b].anno) || 0) - (Number(l[a].anno) || 0) || l[a].titolo.localeCompare(l[b].titolo, "it"); });
      return testata("Libri", "Dal più recente. " + quanti(l.length, "libro", "libri") + " in catalogo.", b("nuovo-libro", "", "+ Nuovo libro", ""), "libri") + schedeLibri("libri") + '<div class="campo"><label for="filtro-libri">Trova un libro</label><input id="filtro-libri" type="search" autocomplete="off" placeholder="Titolo, autore, collana o ISBN"></div><ul class="elenco elenco--libri" id="elenco-libri">' + ordine.map(function (i) {
        var y = l[i], et = (y.nascosto ? ' <span class="et">nascosto</span>' : "") + (!y.isbn ? ' <span class="et g">senza ISBN, non è sul sito</span>' : "") + (x && x.adottati.includes(y.isbn) ? ' <span class="et v">nei corsi</span>' : "") + (x && x.esauriti.includes(y.isbn) ? ' <span class="et r">esaurito</span>' : "");
        return '<li class="' + (y.nascosto ? "via" : "") + '" data-cerca="' + esc(piana([y.titolo, y.autori, y.collana, y.isbn, y.anno].join(" "))) + '"><div><h3>' + link("libro-" + y.id, esc(y.titolo) || "Senza titolo") + '</h3><p class="tenue">' + esc([y.autori, y.anno, y.prezzo ? euro(y.prezzo) : "", y.collana].filter(Boolean).join(" · ")) + et + "</p></div></li>";
      }).join("") + "</ul>";
    },
    libro: function (id) {
      var i = S.dati.libri.libri.findIndex(function (x) { return x.id === id; });
      if (i < 0) return testata("Questo libro non c'è più") + link("libri", "Torna ai libri", "b");
      var P = "libri.libri." + i, x = prendi(P), prima = S.orig.libri.libri.find(function (y) { return y.id === id; }), ok = isbnGiusto(x.isbn), collane = S.dati.collane.map(function (c) { return [c.nome, c.nome]; }).concat([["Non indicata", "Nessuna"]]);
      if (!collane.some(function (c) { return c[0] === x.collana; })) collane.push([x.collana, x.collana || "Da scegliere"]);
      return link("libri", "← Tutti i libri", "torna") + testata(x.titolo || "Nuovo libro", "", b("togli-libro", id, "Elimina", "b3 no")) + '<section class="scheda">' + campo("testo", P + ".titolo", "Titolo") + campo("testo", P + ".autori", "Autori", { es: "Nome Cognome, Nome Cognome", nota: "Separati da virgole. Per i curatori aggiungi (cur.) alla fine." }) + '<div class="griglia">' + campo("testo", P + ".anno", "Anno") + campo("numero", P + ".prezzo", "Prezzo") + campo("scelta", P + ".collana", "Collana", { voci: collane }) +
        (prima && prima.isbn ? '<div class="campo"><span class="nome">ISBN</span><span>' + esc(x.isbn) + "</span></div>" : campo("isbn", P + ".isbn", "ISBN", { nota: "13 cifre. Senza, il libro non va sul sito." })) + "</div></section>" +
        '<section class="scheda">' + capo("<h2>Sul sito</h2>", "libro-sito") + campo("si", P + ".nascosto", "Visibile sul sito", { rovescio: true }) + (!S.dati["libri-extra"] ? "" : ok ? pillole("libri-extra.adottati", "Corsi", [[x.isbn, "Adottato in un corso"]], "Va fra i primi del catalogo.") + pillole("libri-extra.primi", "Catalogo", [[x.isbn, "In cima al catalogo"]], "", "libri-extra.primi") + pillole("libri-extra.vetrina", "Pagina iniziale", [[x.isbn, "Nella pagina iniziale"]], "", "libri-extra.vetrina") + pillole("libri-extra.esauriti", "Disponibilità", [[x.isbn, "Esaurito"]], "Toglie il pulsante «Ordina».") : '<p class="tenue">Con l\'ISBN potrai segnarlo fra i libri dei corsi.</p>') + "</section>" +
        (S.dati["libri-extra"] && ok ? '<section class="scheda">' + campi("", "", "libri-extra.campi." + x.isbn) + "</section>" : "") + '<section class="scheda">' + capo("<h2>Copertina</h2>", "copertina") + (x.foto[0] ? '<p>' + img(x.foto[0], "copertina") + "</p>" : "") + (ok ? '<label class="carica"><input type="file" accept="image/*" data-copertina-in="' + P + '">' + (x.foto[0] ? "Cambia la copertina" : "+ Aggiungi la copertina") + "<small>Senza, il sito ne disegna una con titolo e autori</small></label>" : '<p class="tenue">Prima scrivi l\'ISBN.</p>') + "</section>";
    },
    adottati: function () {
      var x = S.dati["libri-extra"]; if (!x) return assente("Libri dei corsi", "edizioni");
      var fuori = S.dati.libri.libri.filter(function (y) { return y.isbn && !y.nascosto && !x.adottati.includes(y.isbn); }).sort(function (a, c) { return a.titolo.localeCompare(c.titolo, "it"); });
      return testata("Libri dei corsi", "I libri adottati quest'anno sono anche i più richiesti: aprono il catalogo in questo ordine.", "", "adottati") + riordina("libri-extra.adottati", ["az", "recenti"]) + (x.adottati.length ? '<ol class="elenco elenco--libri fila">' + x.adottati.map(function (n, i) {
        var y = S.dati.libri.libri.find(function (z) { return z.isbn === n; });
        return "<li><div><h3>" + (i + 1) + ". " + (y ? link("libro-" + y.id, esc(y.titolo)) : esc(n)) + '</h3><p class="tenue">' + esc(y ? y.autori : "") + "</p></div>" + mosse("libri-extra.adottati", i, x.adottati.length, y ? y.titolo : n) + "</li>";
      }).join("") + "</ol>" : '<section class="scheda"><p>Nessun libro segnato: il catalogo parte dai più recenti.</p></section>') + '<form class="scheda" id="adotta"><div class="campo"><label for="adotta-quale">Aggiungi un libro</label><select id="adotta-quale" required><option value="">Scegli dal catalogo</option>' + fuori.map(function (y) { return '<option value="' + y.isbn + '">' + esc(y.titolo + (y.autori ? ", " + y.autori : "")) + "</option>"; }).join("") + '</select></div><button class="b b2">Aggiungi</button></form>' + (x.adottati.length ? b("svuota-corsi", "", "Anno nuovo: svuota l'elenco", "b3 no") : "");
    },
    collane: function () {
      var l = S.dati.collane;
      return testata("Collane", "Nome e indirizzo della pagina restano fissi, per non rompere i collegamenti.", "", "collane") + riordina("collane", ["az"]) + l.map(function (c, i) {
        var P = "collane." + i, suoi = S.dati.libri.libri.filter(function (x) { return x.collana === c.nome && x.isbn && !x.nascosto; });
        return '<section class="scheda"><div class="testata"><h2>' + esc(c.nome) + "</h2>" + mosse("collane", i, l.length, c.nome, true) + "</div>" + campo("testo", P + ".direzione", "Direzione") + campo("area", P + ".descrizione", "Descrizione") + campi(P, "collane") +
          (suoi.length > 1 ? '<details class="insieme"' + (S.aperta === c.slug ? " open" : "") + ' data-collana="' + esc(c.slug) + '"><summary>Ordine dei libri in questa collana</summary>' + capo('<p class="tenue">' + (c.ordine && c.ordine.length ? "Questi vengono per primi, poi gli altri dal più recente." : "Ora vanno dal più recente. Aggiungi quelli che vuoi per primi.") + "</p>", "collane.*.ordine") + scelti(P + ".ordine", suoi.map(function (x) { return x.isbn; }), "libro") + "</details>" : "") + "</section>";
      }).join("");
    },
    ordine: function () {
      return testata("Ordine nelle pagine", "Dove si decide che cosa viene prima, pagina per pagina.", "", "ordine") + '<ul class="manca">' + [
        ["fila", "Che cosa vedono prima le aziende", "Pagina Aziende"], ["fila-enti", "Che cosa vedono prima gli enti pubblici", "Quando il visitatore sceglie «Enti pubblici»"], ["fila-home", "Servizi nella pagina iniziale", "Per chi non ha ancora scelto"], ["fila-lavori", "Lavori nella pagina iniziale", "Le foto grandi"],
        ["servizi", "Tutti i servizi", "Pagina Servizi, menu del preventivo, listino"], ["prodotti", "Quaderni, doni e prodotti", "Pagina Servizi"], ["lavori", "Tutti i lavori", "Pagina Lavori e pagine dei servizi"], ["documenti", "Documenti", "Acquisti per la PA"], ["materiali", "Materiali e colori", "Configuratore"],
      ].map(function (x) { return "<li>" + link(x[0], "<span>" + x[1] + "</span><small class=\"tenue\">" + x[2] + "</small>") + "</li>"; }).join("") + "</ul>";
    },
    "ordine-libri": function (q) {
      if (!S.dati["libri-extra"]) return assente("Ordine dei libri", "edizioni");
      var v = q === "vetrina", tutti = S.dati.libri.libri.filter(function (x) { return x.isbn && !x.nascosto; }).sort(function (a, b) { return (Number(b.anno) || 0) - (Number(a.anno) || 0) || a.titolo.localeCompare(b.titolo, "it"); }).map(function (x) { return x.isbn; });
      return testata("Ordine dei libri", v ? "Se l'elenco è vuoto, la pagina iniziale mostra i sei libri più recenti." : "Questi aprono il catalogo. Dopo vengono i libri dei corsi, poi tutti gli altri dal più recente.", "", v ? "libri-extra.vetrina" : "libri-extra.primi") + schedeLibri(v ? "ordine-libri-vetrina" : "ordine-libri") + scelti(v ? "libri-extra.vetrina" : "libri-extra.primi", tutti, "libro", ["az", "recenti"]);
    },
    sezioni: function (q) {
      var sito = q || "istituzioni", p = sito === "tesi" ? "tesi.sezioni" : "sezioni.sezioni", pagine = pagineDi(sito);
      if (!(sito === "tesi" ? S.dati.tesi : S.dati.sezioni)) return assente("Sezioni aggiunte", sito);
      var l = (prendi(p) || []).map(function (x, i) { return [x, i]; }).filter(function (x) { return sito === "tesi" || x[0].sito === sito; });
      return testata("Sezioni aggiunte", "Un titolo, un testo, qualche foto: le metti nella pagina e nel punto che vuoi.", b("nuova-sezione", sito, "+ Nuova sezione", ""), "sezioni") + (sito === "edizioni" ? daLeggere() : "") + (l.length ? Object.keys(pagine).filter(function (k) { return l.some(function (x) { return x[0].pagina === k; }); }).map(function (k) {
        return '<section class="scheda"><h2>' + esc(pagine[k].nome) + '</h2><ul class="elenco">' + l.filter(function (x) { return x[0].pagina === k; }).map(function (x) {
          return '<li class="' + (x[0].visibile ? "" : "via") + '">' + ((x[0].foto || [])[0] ? img(x[0].foto[0], "mini") : '<span class="mini">testo</span>') + "<div><h3>" + link("sezione-" + x[0].id, esc(x[0].titolo) || "Senza titolo") + '</h3><p class="tenue">' + (x[0].prima ? "Prima di «" + esc(x[0].prima) + "»" : "In fondo alla pagina") + (x[0].visibile ? "" : ' <span class="et">nascosta</span>') + "</p></div>" + mosse(p, x[1], l.length, x[0].titolo || "sezione") + "</li>";
        }).join("") + "</ul></section>";
      }).join("") : '<section class="scheda"><p>Non ce n\'è ancora nessuna. Per esempio: «Orari di Natale», «Visita la bottega», «Un lavoro di questo mese».</p></section>');
    },
    sezione: function (id) {
      var p = ["sezioni.sezioni", "tesi.sezioni"].find(function (k) { return (prendi(k) || []).some(function (x) { return x.id === id; }); });
      if (!p) return testata("Questa sezione non c'è più") + link("sezioni", "Torna alle sezioni", "b");
      var i = prendi(p).findIndex(function (x) { return x.id === id; }), P = p + "." + i, x = prendi(P), tesi = p === "tesi.sezioni", sito = tesi ? "tesi" : x.sito, pagine = pagineDi(sito), voci = Object.keys(pagine).map(function (k) { return [k, pagine[k].nome]; });
      if (!pagine[x.pagina]) voci.push([x.pagina, x.pagina]);
      var parti = [["", "In fondo alla pagina"]].concat(((pagine[x.pagina] || {}).parti || []).map(function (t) { return [t, "Prima di «" + t + "»"]; }));
      if (!parti.some(function (t) { return t[0] === x.prima; })) parti.push([x.prima, "Prima di «" + x.prima + "» (ora non c'è: va in fondo)"]);
      return link(sito === "istituzioni" ? "sezioni" : "sezioni-" + sito, "← Tutte le sezioni", "torna") + testata(x.titolo || "Nuova sezione", x.visibile ? "" : "Nascosta: si vede solo qui.", b("copia-sezione", P, "Duplica") + b("togli-sezione", P, "Elimina", "b3 no"), "sezione") + (sito === "edizioni" ? daLeggere() : "") +
        '<section class="scheda"><h2>Dove va</h2><div class="griglia">' + campo("scelta", P + ".pagina", "Pagina", { voci: voci, guida: "sezione.pagina" }) + campo("scelta", P + ".prima", "Punto della pagina", { voci: parti, guida: "sezione.prima" }) + "</div>" + campo("si", P + ".visibile", "Visibile sul sito", { guida: "sezione.visibile" }) + "</section>" +
        '<section class="scheda"><h2>Che cosa dice</h2>' + campo("testo", P + ".titolo", "Titolo", { es: "Per esempio: Orari di Natale", guida: "sezione.titolo" }) + campo("area", P + ".testo", "Testo", { nota: "Una riga vuota comincia un nuovo paragrafo", guida: "sezione.testo" }) + campi(P) + '<div class="griglia">' + campo("testo", P + ".scritta", "Collegamento: la scritta", { es: "Per esempio: Chiedi un preventivo", nota: "Facoltativo", guida: "sezione.vai" }) + campo("scelta", P + ".vai", "Collegamento: la pagina", { voci: [["", "Nessuna"]].concat(voci), guida: "sezione.vai" }) + "</div></section>" +
        (tesi ? "" : '<section class="scheda">' + capo("<h2>Foto</h2>", "sezione.foto") + foto(P + ".foto", "Facoltative.") + "</section>");
    },
    edizioni: function () {
      var o = S.dati.ordini; if (!o) return assente("Spedizione e prezzi", "edizioni");
      return testata("Spedizione e prezzi", "", "", "edizioni") + '<section class="scheda">' + capo("<h2>Spedizione dei libri</h2>", "spedizione-libri") + o.consegna.map(function (c, i) { return c.id === "ritiro" ? "" : "<h3>" + esc(c.nome) + '</h3><div class="griglia">' + campo("numero", "ordini.consegna." + i + ".prezzo", "Un libro") + campo("numero", "ordini.consegna." + i + ".prezzo_max", "Due o più libri", { nota: "Vuoto, se il costo è lo stesso" }) + "</div>"; }).join("") + '</section><section class="scheda"><h2>Pubblicare con noi</h2><div class="griglia">' + EDITORIA.map(function (x) { return campo("numero", "ordini.pubblicare." + x[0], x[1], { unita: x[2] }); }).join("") + "</div></section>";
    },
    "tesi-prezzi": function () {
      var t = S.dati.tesi; if (!t) return assente("Prezzi delle tesi", "tesi");
      return testata("Prezzi delle tesi", "Importi a copia. Il sito rifà i conti da solo.", "", "tesi-prezzi") + '<section class="scheda">' + capo("<h2>Copertina</h2>", "tesi.finiture") + '<div class="griglia griglia--fitta">' + t.finiture.map(function (f, i) { return campo("numero", "tesi.finiture." + i + ".prezzo", f.nome + (f.nascosta ? " (nascosto)" : "")); }).join("") + '</div></section><section class="scheda">' + capo("<h2>Stampa, per numero di facciate</h2>", "tesi.stampa") + '<div class="griglia griglia--fitta">' + t.stampa.map(function (s, i) { return campo("numero", "tesi.stampa." + i + ".prezzo", "Da " + s.da + " a " + s.a); }).join("") + '</div></section><section class="scheda"><h2>In più</h2><div class="griglia">' + campo("numero", TESI[0][0], TESI[0][1], { nota: "A copia" }) + campo("numero", TESI[1][0], TESI[1][1], { nota: "A copia" }) + campo("numero", TESI[2][0], TESI[2][1], { nota: "Per ordine" }) + (t.senza_pdf ? campo("numero", "tesi.senza_pdf.prezzo", "Stampa, se il PDF arriva dopo", { nota: "A copia" }) : "") + "</div></section>";
    },
    copertine: function (q) {
      var t = S.dati.tesi; if (!t) return assente("Materiali e colori delle tesi", "tesi");
      var f = t.finiture.find(function (x) { return slug(x.nome) === q; }) || t.finiture[0], F = t.finiture.indexOf(f), P = "tesi.finiture." + F, base = f.nome === t.abbinamento.finitura_base_hex;
      var primo = t.copertine.findIndex(function (c) { return c.finitura === f.nome; }), famiglie = t.famiglie.concat(t.famiglie.includes(FANTASIE) ? [] : [FANTASIE]).map(function (x) { return [x, x]; });
      var proposte = PROPOSTE.filter(function (x) { return !t.finiture.some(function (y) { return slug(y.nome) === slug(x); }); });
      return testata("Materiali e colori delle tesi", "Scegli un materiale: sotto trovi i suoi colori.", "", "copertine") + '<nav class="schede schede--tutte" aria-label="Materiale">' + t.finiture.map(function (x) { return '<a href="#copertine-' + slug(x.nome) + '"' + (x === f ? ' aria-current="page"' : "") + ">" + esc(x.nome) + (x.nascosta ? " <small>(nascosto)</small>" : "") + "</a>"; }).join("") + "</nav>" +
        '<form id="nuovo-materiale" class="riga nuovo-materiale" data-gruppo><div class="capo"><label for="materiale-nome">Nuovo materiale</label>' + aiuto("nuovo-materiale") + '</div><input type="text" id="materiale-nome" maxlength="40" autocomplete="off" placeholder="Per esempio: Lino" required><button class="b">+ Aggiungi</button>' + proposte.map(function (x) { return b("materiale", x, "+ " + x, "b2"); }).join("") + "</form>" +
        '<section class="scheda"><div class="testata"><h2>' + esc(f.nome) + '</h2><div class="riga">' + (base ? "" : b("togli-materiale", P, "Elimina il materiale", "b3 no")) + "</div></div>" + (base ? '<p class="tenue">Su questo materiale si stampa il colore esatto del vestito: puoi rinominarlo, non toglierlo.</p>' : campo("si", P + ".nascosta", "Sul sito", { rovescio: true, nota: f.nascosta ? "Ora chi ordina non lo vede" : "Chi ordina può sceglierlo" })) +
        '<div class="griglia">' + campo("materiale", P + ".nome", "Nome del materiale", { largo: 40 }) + campo("numero", P + ".prezzo", "Prezzo della copertina", { nota: "A copia, senza la stampa" }) + campo("scelta", P + ".tipo", "Tipo di copertina", { voci: [["rigida", "Rigida"], ["leggera", "Leggera, flessibile"]] }) + "</div>" + campo("testo", P + ".testo", "Una frase che lo descrive", { largo: 160, nota: "Facoltativa" }) + "</section>" +
        '<details class="scheda insieme"' + (S.aperta === "finiture" ? " open" : "") + ' data-collana="finiture"><summary>Ordine dei materiali e campi in più di «' + esc(f.nome) + "»</summary>" + capo("<h2>Ordine dei materiali</h2>", "ordine-finiture") + '<ol class="elenco elenco--righe">' + t.finiture.map(function (x, i) { return "<li><h3>" + esc(x.nome) + "</h3>" + mosse("tesi.finiture", i, t.finiture.length, x.nome, true) + "</li>"; }).join("") + "</ol><br>" + campi(P, "tesi.finiture") + "</details>" +
        '<div class="testata"><h2>Colori</h2>' + b("nuovo-colore", f.nome, "+ Aggiungi un colore", "") + "</div>" + (primo < 0 ? '<p class="tenue">Ancora nessuno. Aggiungi il primo: senza colori il materiale non va sul sito.</p>' : riordina("tesi.copertine", ["az", "scelti"], primo)) + '<ul class="elenco elenco--tinte">' + t.copertine.map(function (c, i) {
        if (c.finitura !== f.nome) return "";
        var C = "tesi.copertine." + i, aperto = S.colore === c.codice || (c.campi || []).length;
        return '<li class="' + (c.disponibile ? "" : "via") + '">' + campione(c) + "<h3>" + (esc(c.nome) || "Colore senza nome") + '</h3><span class="mosse">' + campo("si", C + ".disponibile", "Disponibile") + campo("si", C + ".piu_scelto", "Tra i più scelti") + mosse("tesi.copertine", i, t.copertine.length, c.nome || "colore") + '</span><details class="in-piu"' + (aperto ? " open" : "") + '><summary>Nome, foto e campi in più</summary><div class="griglia">' + campo("testo", C + ".nome", "Nome del colore", { largo: 60, es: "Per esempio: Lino Blu" }) + campo("scelta", C + ".famiglia", "Gruppo di colore", { voci: c.famiglia ? famiglie : [["", "Scegli…"]].concat(famiglie) }) + campo("colore", C + ".colore", "Tinta") + '</div><div class="capo"><label class="b b2 scegli-foto">' + (/^assets\//.test(c.foto) || fotoSito(c) ? "Cambia la foto" : "+ Aggiungi la foto") + '<input type="file" accept="image/*" data-copertina-tesi-in="' + C + '" aria-label="Foto di ' + esc(c.nome || "questo colore") + '"></label>' + aiuto("foto-copertina-tesi") + "</div>" + campi(C) + "</details></li>";
      }).join("") + "</ul>";
    },
    "tesi-tempi": function () {
      var t = S.dati.tesi; if (!t) return assente("Tempi e chiusure delle tesi", "tesi");
      return testata("Tempi e chiusure delle tesi", "Il sito usa questi dati per promettere la data di spedizione.", "", "tesi-tempi") + '<section class="scheda">' + blocchi("tesi.chiusure", "Giorni di chiusura", "Aggiungi una chiusura", "chiusura", function (q) { return '<div class="griglia">' + campo("data", q + ".dal", "Dal") + campo("data", q + ".al", "Al") + "</div>"; }, "Sabati, domeniche e feste nazionali sono già esclusi.") + '</section><section class="scheda"><h2>Lavorazione e ritiro</h2><div class="griglia">' + campo("numero", TESI[3][0], TESI[3][1], { unita: "h" }) + campo("numero", TESI[4][0], TESI[4][1], { unita: "gg" }) + campo("testo", TESI[5][0], TESI[5][1], { es: "9-12,30 e 15-18,30" }) + "</div></section>";
    },
    orari: function () {
      return testata("Orari di apertura", "Valgono anche per i siti della casa editrice e della bottega. Per ferie e chiusure usa l'avviso nella pagina Inizio.", "", "orari") + '<section class="scheda">' + GIORNI.map(function (g, gi) {
        var l = S.dati.bottega.orari[g[0]];
        return '<div class="giorno"><strong>' + g[1] + '</strong><div class="riga">' + (l.length ? l.map(function (f, i) { var x = f.split("-"), t = ' data-t="ora" data-p="bottega.orari.' + g[0] + "." + i + '"'; return '<span class="fascia"><input type="time" value="' + esc(x[0]) + '" data-q="0"' + t + ' aria-label="' + g[1] + ', apertura"> – <input type="time" value="' + esc(x[1]) + '" data-q="1"' + t + ' aria-label="' + g[1] + ', chiusura">' + b("togli", "bottega.orari." + g[0] + "." + i, "✕", "b3 i no", "Elimina questo orario di " + g[1].toLowerCase()) + "</span>"; }).join("") : '<span class="tenue">Chiuso</span>') + b("piu:ora", "bottega.orari." + g[0], "+ Orario", "b3", "Aggiungi un orario a " + g[1].toLowerCase()) + (gi ? b("come-prima", g[0], "Come il giorno prima", "b3") : "") + "</div></div>";
      }).join("") + "</section>";
    },
    rivedi: function () {
      var c = S.lista = cambi(), e = problemi();
      return testata("Rivedi le modifiche", c.length ? "Vanno online tutte insieme, in pochi minuti." : "Non ci sono modifiche da pubblicare.", c.length ? b("pubblica", "", "Pubblica", "") : "", "rivedi") + (e.length ? '<div class="errore"><strong>Prima di pubblicare correggi:</strong><ul>' + e.map(function (x) { return "<li>" + link(x.vai, esc(x.testo)) + "</li>"; }).join("") + "</ul></div>" : "") + '<ul class="cambi">' + c.map(function (x, i) { return "<li><h3>" + (x.vai ? link(x.vai, esc(x.titolo)) : esc(x.titolo)) + "</h3>" + b("annulla", i, "Annulla", "b3", "Annulla: " + x.titolo) + (x.campi.length ? "<dl>" + x.campi.map(function (f) { return "<dt>" + esc(f.nome) + "</dt><dd>" + (f.prima === f.dopo ? "modificato" : "<del>" + esc(f.prima) + "</del> → <ins>" + esc(f.dopo) + "</ins>") + "</dd>"; }).join("") + "</dl>" : "") + "</li>"; }).join("") + "</ul>";
    },
    aiuto: function (q) {
      return testata("Aiuto", "Accanto a ogni voce del pannello c'è una «i»: aprila per sapere a che cosa serve. Qui trovi le domande più comuni.") + AIUTO.map(function (g, i) {
        return '<section class="scheda aiuti"><h2>' + esc(g[0]) + "</h2>" + g[1].map(function (x, j) { return '<details id="aiuto-' + i + "-" + j + '"' + (q === i + "-" + j ? " open" : "") + "><summary>" + esc(x[0]) + "</summary><p>" + esc(x[1]) + "</p>" + (x[2] ? "<p>" + link(x[2], esc(x[2])) + "</p>" : "") + "</details>"; }).join("") + "</section>";
      }).join("");
    },
    versioni: function () {
      setTimeout(caricaVersioni);
      return testata("Versioni", "Ogni pubblicazione resta salvata: puoi tornare indietro quando vuoi.", "", "versioni") + '<div id="versioni"><p class="tenue">Carico le versioni…</p></div><section class="scheda">' + capo("<h2>Riparti dal sito attuale</h2>", "ricomincia") + '<p>Cancella le modifiche non ancora pubblicate e ricarica i dati che sono online.</p>' + b("ricomincia", "", "Cancella le mie modifiche", "b2 no") + (S.prova && !S.protetto ? "" : "</section><section class=\"scheda\"><h2>Uscita</h2>" + b("esci", "", "Esci dal pannello")) + "</section>";
    },
  };
  function piana(t) { return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function assente(titolo, sito) { return testata(titolo) + '<section class="scheda"><p>Questa parte si accende quando ' + (sito === "tesi" ? "il pannello è collegato anche al sito delle tesi" : "è online la nuova versione del sito della casa editrice") + ". Il resto del pannello funziona già.</p></section>"; }
  // Il sito delle tesi sta in un'altra repo: pagine e titoli sono copiati qui. Se un titolo cambia, la sezione va in fondo alla pagina.
  var PAGINE_TESI = {};
  [["index.html", "Pagina iniziale", ["Come funziona", "Le copertine più scelte", "Vieni in bottega"]], ["prezzi.html", "Prezzi", ["Quanto costa una copia", "Se vuoi aggiungere", "Tre esempi"]], ["copertine/index.html", "Copertine", []], ["spedizioni.html", "Spedizioni", ["Quando arriva", "Estero"]], ["impaginazione.html", "Impaginazione", ["Come funziona"]],
    ["rilegatura-tesi-ferrara.html", "Rilegatura tesi a Ferrara", ["Il ritiro", "Mandi qualcun altro?", "Vuoi vedere i colori dal vivo?"]], ["legatoria/index.html", "Legatoria su misura", ["Che cosa scegli tu", "Che cosa facciamo", "Come si ordina"]], ["chi-siamo.html", "Chi siamo", ["Due lavori che ricordiamo volentieri", "Lavori insoliti", "Vieni a trovarci"]], ["contatti.html", "Contatti", []]].forEach(function (x) { PAGINE_TESI[x[0]] = { nome: x[1], parti: x[2] }; });
  function pagineDi(sito) { return (window.PAGINE_SITI || {})[sito] || (sito === "tesi" ? PAGINE_TESI : { "index.html": { nome: "Pagina iniziale", parti: [] } }); }
  function daLeggere() { return '<p class="tenue nota-attesa">Puoi già prepararlo: su questo sito si vedrà con il suo prossimo aggiornamento.</p>'; }
  function schedeLibri(q) { return '<nav class="schede" aria-label="Vista">' + [["libri", "Tutti i libri"], ["ordine-libri", "In cima al catalogo"], ["ordine-libri-vetrina", "Nella pagina iniziale"]].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === q ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>"; }
  // Elenco di voci scelte e ordinate a mano, con quelle che si possono ancora aggiungere
  function scelti(p, tutti, tipo, criteri, azione) {
    var l = prendi(p) || [], fuori = tutti.filter(function (x) { return !l.includes(x); }), libro = tipo === "libro";
    var voce = function (s) { return libro ? S.dati.libri.libri.find(function (x) { return x.isbn === s; }) : tipo === "lavoro" ? S.dati.lavori.lavori.find(function (x) { return x.id === s; }) : S.dati.prodotti.prodotti.concat(S.dati.forniture.prodotti).find(function (x) { return x.slug === s; }); };
    var nome = function (x) { return x.nome || x.titolo || "Senza nome"; }, dove = function (x) { return libro ? "libro-" + x.id : tipo === "lavoro" ? "lavoro-" + x.id : (trovaProdotto(x.slug) >= 0 ? "prodotto-" : "servizio-") + x.slug; };
    return (criteri ? riordina(p, criteri) : "") + (l.length ? '<ol class="elenco fila' + (libro ? " elenco--righe" : "") + '">' + l.map(function (s, i) {
      var x = voce(s); if (!x) return "";
      return "<li>" + (libro ? "" : x.foto[0] ? img(x.foto[0], "mini") : '<span class="mini">senza foto</span>') + "<div><h3>" + (i + 1) + ". " + link(dove(x), esc(nome(x))) + "</h3>" + (libro ? '<p class="tenue">' + esc([x.autori, x.anno].filter(Boolean).join(" · ")) + "</p>" : "") + (x.nascosto ? '<p><span class="et">nascosto</span></p>' : "") + "</div>" + mosse(p, i, l.length, nome(x)) + "</li>";
    }).join("") + "</ol>" : '<p class="tenue">Nessuna scelta: decide il sito.</p>') + (!fuori.length ? "" : libro ? '<form class="riga aggiungi" data-aggiungi="' + p + '"><select required aria-label="Libro da aggiungere"><option value="">Scegli un libro</option>' + fuori.map(function (s) { var x = voce(s); return '<option value="' + s + '">' + esc([x.titolo, x.autori, x.anno].filter(Boolean).join(", ")) + "</option>"; }).join("") + '</select><button class="b b2">Aggiungi</button></form>' :
      '<section class="scheda"><h2>Aggiungi in fila</h2><div class="riga">' + fuori.map(function (s) { return b(azione, s, "+ " + esc(nome(voce(s)))); }).join("") + "</div></section>");
  }
  // Senza foto il riquadro è già il pulsante per caricarla
  function mini(p, x) { return x.foto[0] ? img(x.foto[0], "mini") : '<label class="mini mini--carica"><input type="file" accept="image/*" multiple data-foto-in="' + p + '.foto" aria-label="Aggiungi una foto a ' + esc(x.nome) + '">+ foto</label>'; }
  function trovaProdotto(s) { return S.dati.prodotti.prodotti.findIndex(function (p) { return p.slug === s; }); }
  function schedeProdotti(q) { return '<nav class="schede" aria-label="Vista">' + [["prodotti", "Prodotti"], ["fila", "Che cosa vedono prima le aziende"]].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === q ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>"; }
  function sulSito(via, testo) { return '<a class="b b2" href="../' + via + '" target="_blank" rel="noopener">' + (testo || "Apri sul sito") + "</a>"; }
  function trovaServizio(s) { return S.dati.forniture.prodotti.findIndex(function (p) { return p.slug === s; }); }
  function insieme() {
    return '<details class="scheda insieme"><summary>Cambia più prezzi o giorni insieme</summary><div class="due-parti"><form id="aumenta">' + capo("<h2>Prezzi</h2>", "aumenta") + '<div class="griglia"><div class="campo"><label for="au-quali">Quali servizi</label><select id="au-quali"><option value="">Tutti</option><option value="mepa">Solo quelli sul MePA</option><option value="aziende">Solo quelli per le aziende</option></select></div>' +
      '<div class="campo"><label for="au-quanto">Quanto</label><span class="euro" data-u="%"><input id="au-quanto" type="text" inputmode="decimal" autocomplete="off" required pattern="[+\\-]?\\d{1,2}([.,]\\d)?" title="Un numero, per esempio 5 oppure -3" placeholder="5"></span><small>Con il meno davanti si riducono</small></div>' +
      '<div class="campo">' + capo('<label for="au-passo">Arrotonda a</label>', "arrotonda") + '<select id="au-passo"><option value="0.5">50 centesimi</option><option value="1">1 euro</option><option value="0.01">Non arrotondare</option></select></div></div><button class="b b2">Applica ai prezzi</button></form>' +
      '<form id="giorni">' + capo("<h2>Giorni di consegna</h2>", "giorni-insieme") + '<div class="griglia">' + TEMPI.map(function (t) { return '<div class="campo"><label for="gg-' + t[0] + '">' + t[1] + '</label><span class="euro" data-u="gg"><input id="gg-' + t[0] + '" type="text" inputmode="numeric" pattern="\\d{1,3}" title="Un numero di giorni" autocomplete="off"></span></div>'; }).join("") + '</div><label class="int"><input type="checkbox" id="gg-vuoti" checked><span><b>Solo dove mancano</b><small>Togli la spunta per sostituire anche quelli già scritti</small></span></label><button class="b b2">Applica ai giorni</button></form></div></details>';
  }
  function vedute(q) { return '<nav class="schede" aria-label="Vista">' + [["servizi", "Schede"], ["listino", "Listino"]].map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === q ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>"; }
  function anteprima(s) { var p = S.dati.forniture.prodotti[trovaServizio(s)], z = prezzoDi(s); return (p.foto[0] ? img(p.foto[0]) : '<span class="mini">senza foto</span>') + "<h3>" + esc(p.nome) + "</h3>" + (z.da != null ? '<p class="prezzo">da ' + euro(z.da) + "</p>" : ""); }

  // ---- Disegno ----
  function dove() { var h = location.hash.slice(1) || "inizio", m = /^(servizio|prodotto|lavoro|testi|materiali|aiuto|libro|copertine|fila|ordine-libri|sezioni|sezione)-(.+)$/.exec(h); return m ? [m[1], m[2]] : [PAGINE[h] ? h : "inizio", ""]; }
  var ultima = "";
  // Il sito a cui appartiene la sezione aperta: nel menu compaiono solo le sue voci
  function sitoDi(voce) { var g = MENU.find(function (gr) { return gr[1] && gr[2].some(function (v) { return v[0] === voce; }); }); return g ? g[1] : ""; }
  function disegnaMenu(voce) {
    var n = mancanti().length, sito = sitoDi(voce), generali = [["inizio", "Inizio"]].concat(MENU[MENU.length - 1][2]);
    var voci = function (l) { return l.map(function (m) { return '<a href="#' + m[0] + '"' + (m[0] === voce ? ' aria-current="page"' : "") + ">" + m[1] + (m[0] === "inizio" && n ? '<small aria-label="' + n + ' cose da completare">' + n + "</small>" : "") + "</a>"; }).join(""); };
    siti.innerHTML = MENU.filter(function (g) { return g[1]; }).map(function (g) { return '<a href="#' + g[2][0][0] + '"' + (g[1] === sito ? ' aria-current="true"' : "") + ">" + g[0] + "</a>"; }).join("");
    var g = MENU.find(function (x) { return x[1] === sito && sito; }), via = g && (window.SITI || {})[sito];
    menu.innerHTML = '<div><div class="cerca"><label for="cerca">Cerca nel pannello</label><input id="cerca" type="search" autocomplete="off" placeholder="Per esempio: album"></div><div id="trovati" role="status"></div>' +
      (g ? voci(g[2]) + (via ? '<a class="fuori" href="' + esc(via) + '" target="_blank" rel="noopener">Vedi il sito ↗</a>' : "") + "<hr>" : "") + voci(generali) + "</div>";
  }
  function disegna() {
    if (!S.dati) return;
    var d = dove(), attiva = { servizio: "servizi", listino: "servizi", lavoro: "lavori", prodotto: "prodotti", fila: "ordine", libro: "libri" }[d[0]] || d[0];
    if (d[0] === "sezioni" && d[1]) attiva = "sezioni-" + d[1];
    if (d[0] === "sezione") attiva = (S.dati.tesi && S.dati.tesi.sezioni || []).some(function (x) { return x.id === d[1]; }) ? "sezioni-tesi" : ((S.dati.sezioni && S.dati.sezioni.sezioni || []).find(function (x) { return x.id === d[1]; }) || {}).sito === "edizioni" ? "sezioni-edizioni" : "sezioni";
    conta = 0; viste = {};
    if (ultima !== location.hash) aperte = {};
    corpo.innerHTML = (S.prova ? '<div class="prova">' + capo("<p><strong>Pannello in prova:</strong> il sito non cambia.</p>", "prova") + "</div>" : "") + PAGINE[d[0]](d[1]);
    riapri(corpo);
    var cercato = document.activeElement && document.activeElement.id === "cerca";
    if (!cercato) disegnaMenu(attiva);
    disegnaBarra();
    if (ultima !== location.hash) { if (ultima && !(d[0] === "servizio" && ultima.startsWith("#servizio-"))) { window.scrollTo(0, 0); corpo.focus({ preventScroll: true }); } ultima = location.hash; apriMenu(false); if (d[0] === "aiuto" && d[1]) { var domanda = document.getElementById("aiuto-" + d[1]); if (domanda) { domanda.scrollIntoView({ block: "center" }); domanda.firstChild.focus({ preventScroll: true }); } } }
  }
  function cerca(q) { // servizi, prodotti, lavori, documenti e sezioni
    var parole = piana(q).split(/\s+/).filter(Boolean), box = document.getElementById("trovati");
    if (!parole.length) { box.innerHTML = ""; return; }
    var D = S.dati, v = [];
    D.forniture.prodotti.forEach(function (p) { v.push([p.nome, "servizio-" + p.slug, "Servizio", p.breve + " " + prezzoDi(p.slug).codice]); });
    (D.sezioni ? D.sezioni.sezioni : []).concat(D.tesi && D.tesi.sezioni || []).forEach(function (x) { v.push([x.titolo || "Sezione senza titolo", "sezione-" + x.id, "Sezione aggiunta", x.testo]); });
    tuttiICampi(function (l, dove, nome) { l.forEach(function (c) { v.push([c.nome + ": " + c.valore, dove, "Campo di " + nome, ""]); }); });
    D.prodotti.prodotti.forEach(function (p) { v.push([p.nome, "prodotto-" + p.slug, "Prodotto", p.testo]); });
    D.lavori.lavori.forEach(function (l) { v.push([l.titolo, "lavoro-" + l.id, "Lavoro", l.testo + " " + l.per]); });
    D.documenti.documenti.forEach(function (d) { v.push([d.nome, "documenti", "Documento", d.testo]); });
    D.configuratore.materiali.forEach(function (m) { v.push([m.nome, "materiali", "Materiale", m.colori.map(function (c) { return c.nome; }).join(" ")]); });
    D.libri.libri.forEach(function (l) { v.push([l.titolo, "libro-" + l.id, "Libro", l.autori + " " + l.isbn]); });
    if (D.tesi) D.tesi.copertine.forEach(function (c) { v.push([c.nome, "copertine-" + slug(c.finitura), "Copertina per tesi", c.codice]); }); if (D.tesi) D.tesi.finiture.forEach(function (f) { v.push([f.nome, "copertine-" + slug(f.nome), "Materiale per tesi", ""]); });
    [["Libri dei corsi", "adottati", "adottati richiesti università"], ["Collane", "collane", "direzione casa editrice"], ["Spedizione dei libri e prezzi per pubblicare", "edizioni", "casa editrice costo"], ["Prezzi delle tesi", "tesi-prezzi", "stampa copertina decoro spedizione"], ["Chiusure e tempi delle tesi", "tesi-tempi", "ferie vacanze ora limite"], ["Listino e prezzi", "listino", "MePA codici giorni consegna aumento"], ["Avviso di chiusura", "inizio", "ferie via vacanze"], ["Orari di apertura", "orari", ""], ["Formati di quaderni e album", "materiali-formati", "misure"], ["Che cosa vedono prima le aziende", "fila", "ordine posizione"], ["Che cosa vedono prima gli enti", "fila-enti", "ordine posizione pubblici"], ["Servizi nella pagina iniziale", "fila-home", "ordine evidenza"], ["Lavori nella pagina iniziale", "fila-lavori", "ordine foto"], ["Ordine nelle pagine", "ordine", "posizione prima spostare riordinare"], ["Ordine dei libri nel catalogo", "ordine-libri", "posizione primi"], ["Libri nella pagina iniziale", "ordine-libri-vetrina", "novità vetrina ordine"], ["Sezioni aggiunte, aziende ed enti", "sezioni", "nuova parte blocco testo pagina"], ["Sezioni aggiunte, casa editrice", "sezioni-edizioni", "nuova parte blocco testo pagina"], ["Sezioni aggiunte, tesi", "sezioni-tesi", "nuova parte blocco testo pagina"], ["Testi della pagina iniziale", "testi-home", "titolo rapidi flessibili"], ["Testi della pagina Aziende", "testi-aziende", "domande"], ["Acquisti PA, date di fine anno", "testi-pa", ""], ["Chi siamo", "testi-chi-siamo", "foto bottega"], ["Ordine minimo e condizioni", "testi-condizioni", "tempo risposta preventivo"], ["Versioni", "versioni", "annulla tornare indietro"]].forEach(function (x) { v.push([x[0], x[1], "Sezione", x[2]]); });
    AIUTO.forEach(function (g, i) { g[1].forEach(function (x, j) { v.push([x[0], "aiuto-" + i + "-" + j, "Aiuto", x[1]]); }); });
    v = v.filter(function (x) { var t = piana(x[0] + " " + x[2] + " " + x[3]); return parole.every(function (w) { return t.includes(w); }); }).slice(0, 8);
    box.innerHTML = v.length ? v.map(function (x) { return '<a href="#' + x[1] + '"><span>' + esc(x[0]) + "<em>" + x[2] + "</em></span></a>"; }).join("") : '<p class="tenue">Nessun risultato</p>';
  }
  menu.addEventListener("input", function (e) { if (e.target.id === "cerca") cerca(e.target.value); });
  menu.addEventListener("click", function (e) { if (e.target.closest("#trovati a")) { document.getElementById("cerca").blur(); if (e.target.closest("a").getAttribute("href") === location.hash) disegna(); } });
  function disegnaBarra() {
    var n = cambi().length;
    barra.hidden = !n && !S.stato;
    barra.innerHTML = "<p>" + (n ? quanti(n, "modifica non pubblicata", "modifiche non pubblicate") : "") + (S.stato ? "<small>" + esc(S.stato) + "</small>" : "") + "</p>" + (n ? aiuto("pubblica", true) + link("rivedi", "Rivedi", "b b2") + b("pubblica", "", S.invio ? "Pubblico…" : "Pubblica", "").replace("<button", S.invio ? "<button disabled" : "<button") : "");
    riapri(barra);
  }
  function cambiato() { var m = document.querySelector("#messaggi button"); if (m) m.parentNode.remove(); /* «Annulla» rimette tutto com'era: dopo un'altra modifica cancellerebbe anche quella */ allineaTesi(); salvaBozza(); disegnaBarra(); var a = document.querySelector("[data-anteprima]"); if (a && trovaServizio(a.dataset.anteprima) >= 0) a.innerHTML = anteprima(a.dataset.anteprima); }
  function apriMenu(si) { menu.classList.toggle("aperto", si); document.querySelector(".menu-apri").setAttribute("aria-expanded", si); }

  // ---- Modifiche ----
  function leggiCampo(c, finito) {
    var p = c.dataset.p, t = c.dataset.t, v;
    if (t === "materiale") { // si rinomina solo a campo finito: a metà parola potrebbe coincidere con un altro
      if (!finito) return;
      var f = prendi(p.replace(/\.nome$/, "")), n = c.value.trim();
      if (n === f.nome) return;
      if (!nomeLibero(n, f)) { c.value = f.nome; return messaggio(n ? "C'è già un materiale che si chiama così." : "Il materiale deve avere un nome."); }
      rinomina(f, n); cambiato(); return vaiA("copertine-" + slug(n));
    }
    if (t === "isbn") v = c.value.replace(/[\s-]/g, "");
    else if (t === "si") v = c.dataset.r ? !c.checked : c.checked;
    else if (t === "tra") { v = (prendi(p) || []).filter(function (x) { return x !== c.value; }); if (c.checked) v.push(c.value); }
    else if (t === "righe") v = c.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    else if (t === "ora") { v = prendi(p).split("-"); v[c.dataset.q] = c.value; v = v.join("-"); }
    else if (t === "numero") {
      var s = c.value.trim().replace(/\s|€/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
      var ok = s === "" || /^\d+(\.\d{1,2})?$/.test(s);
      c.setCustomValidity(ok ? "" : "Scrivi solo un numero, per esempio 12,50.");
      if (!ok) { if (finito) c.reportValidity(); return; }
      v = s === "" ? null : Number(s);
    } else v = c.value;
    metti(p, v);
    if (/\.autorizzato$/.test(p) && !v) metti(p.replace(/autorizzato$/, "nome"), ""); // la repo è pubblica: nessun nome senza autorizzazione
    cambiato();
  }
  corpo.addEventListener("input", function (e) { if (e.target.dataset.p && !/checkbox/.test(e.target.type)) leggiCampo(e.target); });
  corpo.addEventListener("input", function (e) { // filtro dell'elenco dei libri
    if (e.target.id !== "filtro-libri") return;
    var parole = piana(e.target.value).split(/\s+/).filter(Boolean);
    document.querySelectorAll("#elenco-libri > li").forEach(function (li) { li.hidden = !parole.every(function (w) { return li.dataset.cerca.includes(w); }); });
  });
  corpo.addEventListener("change", function (e) {
    var c = e.target;
    if (c.dataset.posto) { var n0 = Number(c.value); return Number.isInteger(n0) && n0 > 0 ? muovi(c.dataset.posto, n0 - 1) : (c.value = c.defaultValue, messaggio("Scrivi il numero del posto: 1 è il primo.")); }
    if (c.dataset.fotoIn) return aggiungiFoto(c.dataset.fotoIn, c.files);
    if (c.dataset.copertinaIn) return aggiungiCopertina(c.dataset.copertinaIn, c.files[0]);
    if (c.dataset.tintaIn) return aggiungiTinta(c.dataset.tintaIn, c.files[0]);
    if (c.dataset.copertinaTesiIn) return aggiungiCopertinaTesi(c.dataset.copertinaTesiIn, c.files[0]);
    if (c.dataset.pdfIn) return aggiungiPdf(c.dataset.pdfIn, c.files[0]);
    if (!c.dataset.p) return;
    leggiCampo(c, true);
    if (c.dataset.t === "materiale") return;
    if (c.dataset.t === "si" || c.dataset.t === "isbn" || /\.pagina$/.test(c.dataset.p)) {
      if (/\.pagina$/.test(c.dataset.p)) { metti(c.dataset.p.replace(/pagina$/, "prima"), ""); cambiato(); }
      var id = c.id; disegna(); var n = document.getElementById(id); if (n) n.focus({ preventScroll: true }); }
  });
  // Trascinare una voce sopra un'altra dello stesso elenco
  var presa = "";
  function bersaglio(e) { var li = e.target.closest("li, section"), x = li && li.querySelector("[data-presa]"), q = x && x.dataset.presa; if (!presa || !q || q === presa) return null; var k = presa.split("."), i = Number(k.pop()), h = q.split("."), j = Number(h.pop()), l; if (k.join(".") !== h.join(".")) return null; l = posti(k.join("."), i); return l.includes(j) ? [li, l.indexOf(j)] : null; }
  corpo.addEventListener("dragstart", function (e) { var x = e.target.closest && e.target.closest("[data-presa]"); if (!x) return; presa = x.dataset.presa; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); var r = x.closest("li, section"); e.dataTransfer.setDragImage(r, r.offsetWidth - 40, 20); });
  corpo.addEventListener("dragover", function (e) { var x = bersaglio(e), prima = corpo.querySelector(".qui"); if (prima && (!x || prima !== x[0])) prima.classList.remove("qui"); if (x) { e.preventDefault(); x[0].classList.add("qui"); } });
  corpo.addEventListener("drop", function (e) { var x = bersaglio(e); if (x) { e.preventDefault(); muovi(presa, x[1]); } });
  corpo.addEventListener("dragend", function () { presa = ""; var q = corpo.querySelector(".qui"); if (q) q.classList.remove("qui"); });
  corpo.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.dataset.posto) e.target.blur(); });
  // Trascinare i file sul riquadro
  ["dragover", "dragleave", "drop"].forEach(function (t) { corpo.addEventListener(t, function (e) {
    var z = e.target.closest(".carica"); if (!z) return;
    e.preventDefault(); z.classList.toggle("sopra", t === "dragover");
    if (t !== "drop") return;
    var i = z.querySelector("input"); if (i.dataset.fotoIn) aggiungiFoto(i.dataset.fotoIn, e.dataTransfer.files); else if (i.dataset.copertinaIn) aggiungiCopertina(i.dataset.copertinaIn, e.dataTransfer.files[0]); else aggiungiPdf(i.dataset.pdfIn, e.dataTransfer.files[0]);
  }); });
  // Foto pubblicata da poco, non ancora sul sito: la dà il servizio
  corpo.addEventListener("error", function (e) { var n = e.target.dataset && e.target.dataset.foto; if ("campione" in e.target.dataset && (S.prova || !n || e.target.dataset.r)) return e.target.remove(); if (n && !S.prova && !e.target.dataset.r) { e.target.dataset.r = 1; e.target.src = API + "file?nome=" + n; } }, true);

  function aggiungiFoto(p, file) {
    var base = p.startsWith("forniture") ? prendi(p.replace(/\.foto$/, "")).slug : p.startsWith("prodotti") ? "prodotto-" + prendi(p.replace(/\.foto$/, "")).slug : p.startsWith("sezioni") ? "sezione-" + (slug(prendi(p.replace(/\.foto$/, "")).titolo) || "foto") : p.startsWith("lavori") ? slug(prendi(p.replace(/\.foto$/, "")).titolo) || "lavoro" : "bottega", errori = 0, elenco = prendi(p);
    Promise.all(Array.from(file).map(function (f) { return riduci(f).catch(function () { errori++; }); })).then(function (l) {
      l.filter(Boolean).forEach(function (blob) { var n = base + "-" + caso() + ".jpg"; S.file[n] = blob; elenco.push({ file: n, testo: "" }); });
      cambiato(); disegna();
      if (errori) messaggio(quanti(errori, "foto non si può leggere", "foto non si possono leggere") + ". Salvale in formato JPG e riprova.");
    });
  }
  function aggiungiCopertina(p, f) {
    if (!f) return;
    riduci(f).then(function (blob) {
      var n = "copertina-" + prendi(p).isbn + "-" + caso() + ".jpg";
      S.file[n] = blob; metti(p + ".foto", [{ file: n, testo: "Copertina" }]); cambiato(); disegna();
    }).catch(function () { messaggio("Questa immagine non si può leggere. Salvala in formato JPG e riprova."); });
  }
  function aggiungiTinta(p, f) {
    if (!f) return;
    riduci(f, 640).then(function (blob) {
      var n = "materiale-" + (slug(prendi(p.split(".").slice(0, 3).join(".")).nome + "-" + prendi(p).nome) || "campione") + "-" + caso() + ".jpg";
      S.file[n] = blob; metti(p + ".foto", n); cambiato(); disegna();
    }).catch(function () { messaggio("Questa foto non si può leggere. Salvala in formato JPG e riprova."); });
  }
  function aggiungiCopertinaTesi(p, f) { // ogni foto ha un nome nuovo: chi ha già visitato il sito non resta con quella vecchia
    if (!f) return;
    riduci(f, 620, 880).then(function (blob) {
      var c = prendi(p), n = "tesi-" + c.codice.toLowerCase() + "-" + caso() + ".jpg";
      S.file[n] = blob; c.foto = "assets/img/copertine/" + n; S.colore = c.codice; cambiato(); disegna();
    }).catch(function () { messaggio("Questa foto non si può leggere. Salvala in formato JPG e riprova."); });
  }
  function riduci(f, quadro, alto) { // al massimo 1600 px, senza i dati nascosti dello scatto (posizione compresa)
    return createImageBitmap(f, { imageOrientation: "from-image" }).then(function (i) {
      var c = document.createElement("canvas"), x = c.getContext("2d"), k = Math.min(1, 1600 / Math.max(i.width, i.height));
      if (alto) { // copertina: il rettangolo al centro, nelle proporzioni del libro
        var r = Math.min(i.width / quadro, i.height / alto), l = quadro * r, h = alto * r; c.width = quadro; c.height = alto; x.fillStyle = "#fff"; x.fillRect(0, 0, quadro, alto); x.drawImage(i, (i.width - l) / 2, (i.height - h) / 2, l, h, 0, 0, quadro, alto);
        return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("foto")); }, "image/jpeg", 0.85); });
      }
      if (quadro) { // campione di materiale: il quadrato al centro
        var m = Math.min(i.width, i.height); c.width = c.height = Math.min(quadro, m); x.drawImage(i, (i.width - m) / 2, (i.height - m) / 2, m, m, 0, 0, c.width, c.height);
        return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("foto")); }, "image/jpeg", 0.85); });
      }
      c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
      x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("foto")); }, "image/jpeg", 0.85); });
    });
  }
  function aggiungiPdf(p, f) {
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) return messaggio("Il PDF supera gli 8 MB. Salvalo in una versione più leggera e riprova.");
    f.slice(0, 5).text().then(function (t) {
      if (t !== "%PDF-") return messaggio("Questo file non è un PDF. Esportalo in PDF e riprova.");
      var n = (slug(prendi(p + ".nome")) || "documento") + "-" + caso() + ".pdf";
      S.file[n] = f; metti(p + ".file", "assets/documenti/" + n); cambiato(); disegna();
    });
  }

  var VUOTI = { faq: { domanda: "", risposta: "" }, modulo: { etichetta: "", opzioni: [] }, punto: { titolo: "", testo: "" }, tinta: { nome: "", foto: "" }, materiale: { nome: "", superficie: "Opaco", cm: 15, colori: [] }, formato: { nome: "", misure: "", l: null, h: null, per: ["quaderni"] }, chiusura: { dal: "", al: "" }, ora: "09:00-12:30", campo: { nome: "", valore: "" } };
  var AZIONI = {
    spiega: function (k, _, x) { var apri = x.getAttribute("aria-expanded") !== "true"; if (apri) aperte[k] = 1; else delete aperte[k]; spiega(x, apri); },
    capito: function (id) { var x = document.querySelector('[aria-controls="' + id + '"]'); delete aperte[x.dataset.p]; spiega(x, false); x.focus(); },
    su: function (p) { sposta(p, -1); }, giu: function (p) { sposta(p, 1); },
    togli: function (p) { var k = p.split("."), i = Number(k.pop()); conAnnulla("Eliminato.", function () { var x = prendi(k.join(".")).splice(i, 1)[0]; if (p.startsWith("prodotti.prodotti") && k.length === 2) pulisciFila(x.slug); if (k.join(".") === "lavori.lavori") pulisciLavoro(x.id); if (/(\.campi|^libri-extra\.campi\.\d+)$/.test(k.join(".")) && !prendi(k.join(".")).length) { var u = k.pop(); delete prendi(k.join("."))[u]; } }); },
    ordina: function (p, come) { // riordina le voci del gruppo, lasciando ferme le altre
      var k = p.split("."), i = Number(k.pop()), q = k.join("."), l = prendi(q), dove = posti(q, i), v = dove.map(function (j) { return l[j]; }), c = CRITERI[come][1];
      conAnnulla("Ordine cambiato.", function () { v = c ? v.map(function (x) { return [perOrdinare(x), x]; }).sort(function (a, b) { return c(a[0], b[0]); }).map(function (x) { return x[1]; }) : v.reverse(); dove.forEach(function (j, n) { l[j] = v[n]; }); });
    },
    campo: function (p, nome) { creaElenco(p); prendi(p).push({ nome: decodeURIComponent(nome), valore: "" }); cambiato(); disegna(); var c = corpo.querySelector('[data-p="' + p + "." + (prendi(p).length - 1) + '.valore"]'); if (c) c.focus(); },
    "campo-a-tutti": function (p, fratelli) {
      var nome = prendi(p).nome.trim(), n = 0;
      if (!nome) return messaggio("Prima scrivi il nome del campo.");
      conAnnulla("", function () { prendi(fratelli).forEach(function (x) { if ((x.campi || []).some(function (c) { return c.nome.trim() === nome; })) return; (x.campi = x.campi || []).push({ nome: nome, valore: "" }); n++; }); });
      document.querySelector("#messaggi span").textContent = "Aggiunto a " + quanti(n, "voce", "voci") + ": finché è vuoto non si vede sul sito.";
    },
    "in-elenco": function (s, p) { creaElenco(p); prendi(p).push(s); cambiato(); disegna(); },
    "nuova-sezione": function (sito) { var p = sito === "tesi" ? "tesi.sezioni" : "sezioni.sezioni", id = caso(); creaElenco(p); prendi(p).push({ id: id, sito: sito, pagina: "index.html", prima: "", titolo: "", testo: "", foto: [], campi: [], scritta: "", vai: "", visibile: false }); cambiato(); location.hash = "sezione-" + id; },
    "copia-sezione": function (P) { var k = P.split("."), i = Number(k.pop()), x = copia(prendi(P)); x.id = caso(); x.titolo += " (copia)"; x.visibile = false; prendi(k.join(".")).splice(i + 1, 0, x); cambiato(); location.hash = "sezione-" + x.id; },
    "togli-sezione": function (P) { var k = P.split("."), i = Number(k.pop()), x = prendi(P), v = k[0] === "tesi" ? "sezioni-tesi" : x.sito === "edizioni" ? "sezioni-edizioni" : "sezioni"; conAnnulla("Sezione eliminata.", function () { prendi(k.join(".")).splice(i, 1); }); location.hash = v; },
    piu: function (p, tipo) { creaElenco(p); prendi(p).push(tipo ? copia(VUOTI[tipo]) : ""); cambiato(); disegna(); var c = corpo.querySelectorAll('[data-p^="' + p + "." + (prendi(p).length - 1) + '"]'); if (c[0]) c[0].focus(); },
    "mostra-nuovo": function () { document.getElementById("nuovo").hidden = false; document.getElementById("nuovo-nome").focus(); },
    "copia-servizio": function (s) { var p = copia(S.dati.forniture.prodotti[trovaServizio(s)]), z = copia(prezzoDi(s)); p.nome += " (copia)"; p.nascosto = true; p.slug = z.slug = nuovoSlug(p.nome); z.codice = ""; S.dati.forniture.prodotti.splice(trovaServizio(s) + 1, 0, p); S.dati.prezzi.prodotti.push(z); cambiato(); location.hash = "servizio-" + p.slug + "-descrizione"; },
    "togli-servizio": function (s) { var n = nomeServizio(s); conAnnulla("«" + n + "» eliminato.", function () { S.dati.forniture.prodotti.splice(trovaServizio(s), 1); pulisciServizio(s); }); location.hash = "servizi"; },
    "nuovo-prodotto": function () { var s = "prodotto-" + caso(); S.dati.prodotti.prodotti.unshift({ slug: s, nome: "", testo: "", foto: [], servizio: "altro", configura: "", scelte: {}, confermato: false, nascosto: false }); S.dati.testi.aziende.prima.push(s); cambiato(); location.hash = "prodotto-" + s; },
    "togli-prodotto": function (s) { conAnnulla("Prodotto eliminato.", function () { S.dati.prodotti.prodotti.splice(trovaProdotto(s), 1); pulisciFila(s); }); location.hash = "prodotti"; },
    "in-fila": function (s) { var i = trovaServizio(s); if (i >= 0) S.dati.forniture.prodotti[i].aziende = true; S.dati.testi.aziende.prima.push(s); cambiato(); disegna(); },
    "nuovo-libro": function () { var id = "nuovo" + caso(); S.dati.libri.libri.push({ id: id, isbn: "", titolo: "", autori: "", anno: oggi().slice(0, 4), prezzo: null, collana: "Non indicata", note: "", nascosto: false, foto: [] }); cambiato(); location.hash = "libro-" + id; },
    "togli-libro": function (id) { conAnnulla("Libro eliminato.", function () { var l = S.dati.libri.libri, i = l.findIndex(function (x) { return x.id === id; }); pulisciLibro(l[i].isbn); l.splice(i, 1); }); location.hash = "libri"; },
    "svuota-corsi": function () { conAnnulla("Elenco svuotato.", function () { S.dati["libri-extra"].adottati = []; }); },
    "nuovo-lavoro": function () { var id = caso(); S.dati.lavori.lavori.unshift({ id: id, titolo: "", prodotto: "", ente: "", per: "", nome: "", autorizzato: false, testo: "", quantita: "", tempi: "", foto: [] }); cambiato(); location.hash = "lavoro-" + id; },
    "togli-lavoro": function (p) { conAnnulla("Lavoro eliminato.", function () { pulisciLavoro(S.dati.lavori.lavori.splice(Number(p.split(".").pop()), 1)[0].id); }); location.hash = "lavori"; },
    "nuovo-documento": function () { var l = S.dati.documenti.documenti; l.push({ nome: "", testo: "", file: "", id: caso(), generato: false, pubblico: false, scadenza: "" }); cambiato(); disegna(); corpo.querySelector('[data-p="documenti.documenti.' + (l.length - 1) + '.nome"]').focus(); },
    "togli-file": function (p) { conAnnulla("File tolto.", function () { metti(p + ".file", ""); }); },
    materiale: function (nome) { nuovoMateriale(nome); },
    "togli-materiale": function (p) {
      var f = prendi(p), n = S.dati.tesi.copertine.filter(function (c) { return c.finitura === f.nome; }).length;
      conAnnulla("«" + f.nome + "» eliminato" + (n ? ", con " + quanti(n, "colore", "colori") : "") + ".", function () { S.dati.tesi.finiture.splice(S.dati.tesi.finiture.indexOf(f), 1); S.dati.tesi.copertine = S.dati.tesi.copertine.filter(function (c) { return c.finitura !== f.nome; }); });
    },
    "nuovo-colore": function (materiale) {
      var l = S.dati.tesi.copertine, c = { codice: codiceLibero(), nome: "", finitura: materiale, famiglia: "", foto: "", colore: "#C9C2B4", disponibile: true, piu_scelto: false }, i = l.length;
      l.push(c); S.colore = c.codice; cambiato(); disegna(); var x = corpo.querySelector('[data-p="tesi.copertine.' + i + '.nome"]'); x.focus(); x.closest("li").scrollIntoView({ block: "center" });
    },
    "come-prima": function (g) { var i = GIORNI.findIndex(function (x) { return x[0] === g; }); S.dati.bottega.orari[g] = copia(S.dati.bottega.orari[GIORNI[i - 1][0]]); cambiato(); disegna(); },
    annulla: function (i) { S.lista[i].annulla(); cambiato(); disegna(); },
    pubblica: function () { pubblica(); },
    avviso: function (si) { S.dati.avviso.attivo = si === "si"; if (S.dati.avviso.attivo && S.dati.avviso.al && S.dati.avviso.al < oggi()) return messaggio("La data di fine è già passata: correggila prima di accendere l'avviso."), S.dati.avviso.attivo = S.orig.avviso.attivo, undefined; pubblica(["avviso"]); },
    ricomincia: function () { conAnnulla("Modifiche cancellate.", function () { S.dati = copia(S.orig); }); if (!S.prova) carica(true).catch(rifiuto); },
    ripristina: function (c, arch, bottone) {
      if (!bottone.dataset.sicuro) { bottone.dataset.sicuro = 1; bottone.textContent = "Confermi? Torna a questa versione"; return; }
      bottone.disabled = true;
      api("ripristina", { commit: c, archivio: arch }).then(function (r) { return carica(true).then(function () { segui(r.commit); }); }).catch(rifiuto);
    },
    esci: function () { api("esci", {}).then(function () { location.reload(); }).catch(rifiuto); },
  };
  function creaElenco(p) { if (prendi(p)) return; var k = p.split("."), u = k.pop(), s = k.join("."); if (prendi(s) == null) metti(s, {}); prendi(s)[u] = []; } // gli elenchi facoltativi nascono con la prima voce
  function sposta(p, d) { var k = p.split("."), i = Number(k.pop()); muovi(p, posti(k.join("."), i).indexOf(i) + d, d < 0 ? "su" : "giu"); }
  function muovi(p, a, tasto) { // porta una voce al posto «a» del suo gruppo; le altre scalano
    var k = p.split("."), i = Number(k.pop()), q = k.join("."), l = prendi(q), dove = posti(q, i), v = dove.map(function (j) { return l[j]; }), da = dove.indexOf(i);
    a = Math.max(0, Math.min(a, dove.length - 1)); v.splice(a, 0, v.splice(da, 1)[0]); dove.forEach(function (j, n) { l[j] = v[n]; });
    if (a !== da) cambiato(); disegna();
    var n = tasto && corpo.querySelector('[data-a="' + tasto + '"][data-p="' + q + "." + dove[a] + '"]:not(:disabled)') || corpo.querySelector('[data-posto="' + q + "." + dove[a] + '"]');
    if (n) { n.focus({ preventScroll: true }); n.closest("li, section").scrollIntoView({ block: "nearest" }); }
  }
  function nuovoSlug(nome) { var s = slug(nome) || "servizio", n = 2, t = s; while (trovaServizio(t) >= 0 || S.orig.forniture.prodotti.some(function (p) { return p.slug === t; })) t = s + "-" + n++; return t; }
  document.addEventListener("click", function (e) {
    var x = e.target.closest("[data-a]"); if (!x || x.disabled) return;
    e.preventDefault(); var a = x.dataset.a.split(":"); AZIONI[a[0]](x.dataset.p, a[1], x);
  });
  document.addEventListener("keydown", function (e) { // Esc chiude la spiegazione in cui ci si trova
    if (e.key !== "Escape") return;
    var x = e.target.closest(".aiuto[aria-expanded=true]"), d = e.target.closest(".spiega");
    if (x || d) AZIONI.capito(d ? d.id : x.getAttribute("aria-controls"));
  });
  corpo.addEventListener("toggle", function (e) { if (e.target.classList.contains("chiusa")) S.avvisoAperto = e.target.open; if (e.target.dataset.collana) { if (e.target.open) S.aperta = e.target.dataset.collana; else if (S.aperta === e.target.dataset.collana) S.aperta = ""; } }, true);
  document.querySelector(".menu-apri").addEventListener("click", function () { apriMenu(!menu.classList.contains("aperto")); });
  corpo.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.target.id === "aumenta") {
      var q = Number(document.getElementById("au-quanto").value.replace(",", ".")), quali = document.getElementById("au-quali").value, passo = Number(document.getElementById("au-passo").value), n = 0;
      var nuovo = function (o, k) { if (o && o[k] != null) { o[k] = Math.round(Math.round(o[k] * (1 + q / 100) / passo) * passo * 100) / 100; n++; } };
      var prima = copia(S.dati);
      S.dati.forniture.prodotti.forEach(function (p) { if (quali && !p[quali]) return; var z = prezzoDi(p.slug); nuovo(z, "da"); TEMPI.forEach(function (t) { nuovo(z[t[0]], "da"); nuovo(z[t[0]], "a"); }); });
      if (!n) return messaggio("Non ci sono ancora prezzi da cambiare: scrivili prima nella tabella.");
      cambiato(); disegna(); messaggio(quanti(n, "prezzo cambiato", "prezzi cambiati") + ". Controllali prima di pubblicare.", "Annulla", function () { S.dati = prima; cambiato(); disegna(); });
    }
    if (e.target.id === "giorni") {
      var solo = document.getElementById("gg-vuoti").checked, g = {}, quante = 0, com = copia(S.dati);
      TEMPI.forEach(function (t) { var v = document.getElementById("gg-" + t[0]).value.trim(); if (v) g[t[0]] = Number(v); });
      if (!Object.keys(g).length) return messaggio("Scrivi almeno un numero di giorni.");
      S.dati.forniture.prodotti.forEach(function (p) { if (p.senza_tempi) return; var z = prezzoDi(p.slug); Object.keys(g).forEach(function (t) { if (solo && z[t].giorni != null || z[t].giorni === g[t]) return; z[t].giorni = g[t]; quante++; }); });
      cambiato(); disegna(); messaggio(quante ? quanti(quante, "casella compilata", "caselle compilate") + "." : "Le caselle erano già tutte compilate.", quante ? "Annulla" : "", function () { S.dati = com; cambiato(); disegna(); });
    }
    if (e.target.dataset.aggiungi) { var pa = e.target.dataset.aggiungi; creaElenco(pa); prendi(pa).push(e.target.querySelector("select").value); cambiato(); disegna(); var sel = corpo.querySelector('[data-aggiungi="' + pa + '"] select'); if (sel) sel.focus(); }
    if (e.target.id === "adotta") { S.dati["libri-extra"].adottati.push(document.getElementById("adotta-quale").value); cambiato(); disegna(); document.getElementById("adotta-quale").focus(); }
    if (e.target.id === "nuovo-materiale") nuovoMateriale(document.getElementById("materiale-nome").value.trim());
    if (e.target.id === "nuovo") {
      var nome = document.getElementById("nuovo-nome").value.trim(); if (!nome) return;
      var s = nuovoSlug(nome);
      S.dati.forniture.prodotti.push({ slug: s, nome: nome, mepa: false, enti: [], breve: "", risposta: "", voci: [], domande: [], faq: [], nascosto: true, foto: [], aziende: true, configura: false, senza_tempi: false, titolo: "" });
      prezzoDi(s); cambiato(); location.hash = "servizio-" + s + "-descrizione";
    }
    if (e.target.id === "entra") {
      var bt = e.target.querySelector("button"), er = e.target.querySelector(".errore"); bt.disabled = true; er.hidden = true;
      api("entra", { password: document.getElementById("password").value }).then(function () { return carica(); }).catch(function (x) { bt.disabled = false; er.textContent = x.message; er.hidden = false; });
    }
  });
  window.addEventListener("hashchange", disegna);
  window.addEventListener("beforeunload", function (e) { if (S.invio) e.preventDefault(); });

  // ---- Pubblicazione ----
  function usati() { var t = JSON.stringify(S.dati); return Object.keys(S.file).filter(function (n) { return t.includes(n); }); }
  function inTesto(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result.split(",")[1]); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function pubblica(solo) {
    if (S.invio) return;
    var e = solo ? problemiAvviso() : problemi();
    if (e.length) { if (solo) { S.dati.avviso.attivo = S.orig.avviso.attivo; return messaggio(e[0].testo); } location.hash = "rivedi"; disegna(); return messaggio("C'è qualcosa da correggere prima di pubblicare."); }
    var nomi = Object.keys(S.dati).filter(function (n) { return (!solo || solo.includes(n)) && !uguale(S.dati[n], S.orig[n]); });
    if (!nomi.length) return messaggio("Non ci sono modifiche da pubblicare.");
    var c = solo ? [{ titolo: S.dati.avviso.attivo ? "avviso di chiusura acceso" : "avviso di chiusura spento" }] : cambi();
    var riassunto = function (tesi) { var l = c.filter(function (x) { return (/^(tesi-|copertine)/.test(x.vai || "") || /^(Tesi|Nuovo ordine: (materiali delle|colori delle|sezioni delle))/.test(x.titolo)) === tesi; }); return l.slice(0, 4).map(function (x) { return x.titolo; }).join(", ") + (l.length > 4 ? " e altre " + (l.length - 4) : ""); };
    var inviati = {}; nomi.forEach(function (n) { inviati[n] = copia(S.dati[n]); });
    var riuscito = function (quali) { (quali || nomi).forEach(function (n) { S.orig[n] = inviati[n]; }); };
    if (S.prova) { riuscito(); S.stato = ""; salvaBozza(); disegna(); return messaggio(solo ? (S.dati.avviso.attivo ? "Avviso acceso, in prova." : "Avviso spento, in prova.") : "Fatto, in prova: sul sito vero andrebbe online in pochi minuti."); }
    S.invio = true; S.stato = ""; disegnaBarra();
    var file = solo ? [] : usati();
    Promise.all(file.map(function (n) { return inTesto(S.file[n]).then(function (t) { return { nome: n, contenuto: t }; }); })).then(function (f) {
      return api("pubblica", { base: S.base, dati: inviati, file: f, messaggi: { siti: riassunto(false), tesi: riassunto(true) } });
    }).then(function (r) {
      S.invio = false; riuscito(r.salvati); S.base = Object.assign({}, S.base, r.commit); file.forEach(function (n) { fonte(n); delete S.file[n]; });
      salvaBozza(); disegna(); segui(r.commit); if (r.errore) messaggio(r.errore);
    }).catch(function (x) { S.invio = false; if (solo) S.dati.avviso.attivo = S.orig.avviso.attivo; disegna(); rifiuto(x); });
  }
  function rifiuto(e) { if (e.stato === 401) return entra(e.message); messaggio(e.message); }
  var seguito = 0;
  function segui(commit) { // un sito per ogni archivio salvato
    var giri = 0, mio = ++seguito, attesi = Object.keys(commit);
    S.stato = "Salvato. Il sito si sta aggiornando: di solito bastano pochi minuti."; disegnaBarra();
    (function chiedi() {
      setTimeout(function () {
        if (mio !== seguito) return;
        Promise.all(attesi.map(function (a) { return api("esito?archivio=" + a + "&commit=" + commit[a]).catch(function () { return {}; }); })).then(function (l) {
          if (mio !== seguito) return;
          var stati = l.map(function (r) { return r.stato; });
          if (stati.includes("errore")) S.stato = "Il sito non si è aggiornato e resta com'era. In «Versioni» puoi tornare alla versione precedente.";
          else if (stati.every(function (s) { return s === "online" || s === "superata"; })) { S.stato = ""; if (stati.includes("online")) messaggio("Le modifiche sono online."); }
          else if (++giri < 40) return chiedi();
          else S.stato = "";
          disegnaBarra();
        });
      }, 15000);
    })();
  }
  function caricaVersioni() {
    var box = document.getElementById("versioni"); if (!box) return;
    if (S.prova) { box.innerHTML = '<section class="scheda"><p>Quando il pannello sarà collegato, qui troverai l\'elenco delle pubblicazioni con data e contenuto.</p></section>'; return; }
    api("storia").then(function (l) {
      box.innerHTML = l.length ? '<ul class="elenco" style="margin-bottom:1rem">' + l.map(function (x) { return '<li style="grid-template-columns:minmax(0,1fr) auto"><div><h3>' + esc(new Date(x.quando).toLocaleString("it-IT", { dateStyle: "long", timeStyle: "short" })) + '</h3><p class="tenue">' + (x.archivio === "tesi" ? '<span class="et">Tesi</span> ' : "") + esc(x.cosa) + "</p></div>" + (!x.attuale ? b("ripristina:" + x.archivio, x.commit, "Torna a questa versione") : '<span class="et v">attuale</span>') + "</li>"; }).join("") + "</ul>" : '<section class="scheda"><p>Non c\'è ancora nessuna pubblicazione.</p></section>';
    }).catch(function (e) { box.innerHTML = '<div class="errore">' + esc(e.message) + "</div>"; });
  }

  // ---- Avvio ----
  function entra(perche) {
    menu.innerHTML = ""; barra.hidden = true;
    corpo.innerHTML = '<form id="entra" class="scheda entra"><h1>Entra nel pannello</h1>' + (perche ? "<p>" + esc(perche) + "</p>" : "") + '<div class="errore" role="alert" hidden></div><div class="campo"><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required></div><button class="b">Entra</button><details class="tenue"><summary>Non riesci a entrare?</summary><p>Controlla maiuscole e spazi. Se la password è persa ne va impostata una nuova: i dati e le modifiche in attesa non si perdono.</p></details></form>';
    document.getElementById("password").focus();
  }
  function parti(dati, base, daCapo) {
    return bozza().catch(function () {}).then(function (v) {
      S.orig = dati; S.dati = copia(dati); S.base = base; if (!daCapo) S.file = {}; // ripartendo restano, per poter annullare
      if (S.prova && v && !v.base && !daCapo) { S.orig = v.orig; S.dati = v.dati; S.file = v.file; } // in prova si riprende da dove si era
      else if (v && v.base && !daCapo) {
        var scontro = false;
        Object.keys(dati).forEach(function (n) { if (uguale(v.dati[n], v.orig[n])) return; S.dati[n] = v.dati[n]; if (!uguale(v.orig[n], dati[n])) scontro = true; });
        if (scontro) S.base = v.base; // il servizio rifiuterà la pubblicazione e spiegherà che cosa fare
        S.file = v.file || {};
      }
      preparaTesi(S.orig); preparaTesi(S.dati);
      usati().forEach(fonte);
      salvaBozza(); disegna();
    });
  }
  function carica(daCapo) { return api("dati").then(function (r) { return parti(r.dati, r.commit, daCapo); }); }
  var limite = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {};
  fetch(API + "stato", limite).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (r) {
    S.prova = !r.pronto; S.protetto = !!r.protetto;
    if (S.prova) return parti(window.DATI, "");
    return r.entrato ? carica() : entra();
  }).catch(rifiuto);
})();
