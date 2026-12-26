// Carrello della casa editrice: i libri restano nel browser di chi visita (localStorage), niente server.
// Il modulo di checkout.html prepara l'email dell'ordine (richiesta.js) finché il pagamento online non è collegato.
(function () {
  var CHIAVE = "vlc-carrello";
  function leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || []; } catch (e) { return []; } }
  function scrivi(righe) { try { localStorage.setItem(CHIAVE, JSON.stringify(righe)); } catch (e) {} conta(); }
  function euro(n) { return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " €"; }
  function conta() {
    var n = leggi().reduce(function (s, r) { return s + r.copie; }, 0);
    document.querySelectorAll("[data-carrello-conto]").forEach(function (c) { c.hidden = !n; c.textContent = n; });
  }

  document.querySelectorAll("[data-ordina]").forEach(function (b) {
    b.addEventListener("click", function () {
      var righe = leggi(), d = b.dataset;
      var c = righe.find(function (r) { return r.isbn === d.isbn; });
      if (c) c.copie++; else righe.push({ isbn: d.isbn, titolo: d.titolo, prezzo: Number(d.prezzo), copie: 1 });
      scrivi(righe);
      location.href = d.vai;
    });
  });

  // Stesso codice per carrello.html (copie modificabili) e checkout.html (dati, consegna, pagamento)
  var zona = document.querySelector("[data-carrello]");
  if (zona) {
    var cassa = zona.tagName === "FORM", elenco = zona.querySelector("[data-righe]");
    var totaliCassa = function (righe, somma) {
      var scelta = zona.querySelector("[name=consegna]:checked"), id = scelta.dataset.id;
      var copie = righe.reduce(function (s, r) { return s + r.copie; }, 0);
      // Un prezzo per un libro, un altro da due in su; null = importo non ancora deciso
      var costoDi = function (c) { return c.dataset.costo === "" ? null : Number(copie > 1 && c.dataset.costoMax || c.dataset.costo); };
      var scrivo = function (n, zero) { return n === null ? "da confermare" : n ? euro(n) : zero; };
      var costo = costoDi(scelta);
      zona.querySelectorAll("[name=consegna]").forEach(function (c) { c.closest("label").querySelector(".cassa__costo").textContent = scrivo(costoDi(c), "gratuito"); });
      zona.querySelectorAll("[data-blocco]").forEach(function (b) { b.hidden = b.dataset.blocco.split(" ").indexOf(id) < 0; });
      zona.querySelector("[data-fattura]").hidden = !zona.querySelector("[name=fattura]").checked;
      // I campi con data-serve sono obbligatori solo quando si vedono
      zona.querySelectorAll("[data-serve]").forEach(function (c) { c.required = !c.closest("[hidden]"); });
      zona.querySelector("[name=telefono]").required = id !== "ritiro"; // serve al corriere
      zona.querySelector("[data-tel-nota]").textContent = id === "ritiro" ? "(facoltativo)" : "(per il corriere)";
      zona.querySelector("[data-consegna]").textContent = scrivo(costo, "gratuita");
      var totale = euro(somma + (costo || 0)) + (costo === null ? " più spedizione" : "");
      zona.querySelector("[data-totale]").textContent = totale;
      zona.dataset.righe = righe.map(function (r) { return r.copie + " × " + r.titolo + " (ISBN " + r.isbn + "), " + euro(r.prezzo * r.copie); }).join("\n") + "\nTotale: " + totale;
      zona.querySelector(".richiesta__pronta").hidden = true; // l'email già preparata non vale più
    };
    var aggiorna = function () {
      var righe = leggi(), somma = righe.reduce(function (s, r) { return s + r.copie * r.prezzo; }, 0);
      zona.hidden = !righe.length;
      document.querySelector("[data-vuoto]").hidden = righe.length > 0;
      zona.querySelector("[data-somma]").textContent = euro(somma);
      if (cassa && righe.length) totaliCassa(righe, somma);
    };
    var disegna = function () {
      elenco.textContent = "";
      leggi().forEach(function (r) {
        var li = document.createElement("li"), a = document.createElement(cassa ? "span" : "a"), p = document.createElement("span");
        a.textContent = cassa ? r.copie + " × " + r.titolo : r.titolo;
        p.textContent = euro(r.prezzo * r.copie);
        if (cassa) { li.append(a, p); elenco.appendChild(li); return; }
        a.href = "libri/" + r.isbn + ".html";
        var n = document.createElement("input"), x = document.createElement("button");
        n.type = "number"; n.min = 1; n.max = 200; n.value = r.copie; n.required = true; n.setAttribute("aria-label", "Copie di " + r.titolo);
        x.type = "button"; x.className = "rivela"; x.textContent = "Togli"; x.setAttribute("aria-label", "Togli " + r.titolo);
        n.addEventListener("input", function () {
          var v = parseInt(n.value, 10);
          if (!(v >= 1 && v <= 200)) return;
          var righe = leggi();
          righe.forEach(function (q) { if (q.isbn === r.isbn) q.copie = v; });
          scrivi(righe); p.textContent = euro(r.prezzo * v); aggiorna();
        });
        x.addEventListener("click", function () { scrivi(leggi().filter(function (q) { return q.isbn !== r.isbn; })); disegna(); });
        li.append(a, n, p, x); elenco.appendChild(li);
      });
      aggiorna();
    };
    zona.addEventListener("change", aggiorna);
    // Tornando indietro o cambiando il carrello in un'altra scheda, l'elenco si rilegge
    window.addEventListener("pageshow", function (e) { if (e.persisted) { disegna(); conta(); } });
    window.addEventListener("storage", function (e) { if (e.key === CHIAVE) { disegna(); conta(); } });
    disegna();
  }
  conta();
})();

// Copia delle pagine per leggerle senza rete (sw.js, scritto da build.py)
try { navigator.serviceWorker.register(document.querySelector(".marchio").href.replace(/index\.html$/, "") + "sw.js").catch(function () {}); } catch (e) { /* browser senza service worker */ }
