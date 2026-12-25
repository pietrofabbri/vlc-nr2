// Carrello della casa editrice: i libri restano nel browser di chi visita (localStorage), niente server.
// Il modulo di carrello.html prepara l'email dell'ordine (richiesta.js) finché il pagamento online non è collegato.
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

  var form = document.querySelector("form[data-carrello]");
  if (form) {
    var elenco = form.querySelector("[data-righe]");
    var aggiorna = function () {
      var righe = leggi();
      form.hidden = !righe.length;
      document.querySelector("[data-vuoto]").hidden = righe.length > 0;
      var somma = righe.reduce(function (s, r) { return s + r.copie * r.prezzo; }, 0);
      var scelta = form.querySelector("[name=consegna]:checked"), costo = scelta.dataset.costo, max = Number(scelta.dataset.costoMax || 0);
      var spedire = scelta !== form.querySelector("[name=consegna]");
      var blocco = form.querySelector("[data-spedizione]");
      blocco.hidden = !spedire;
      blocco.querySelector("textarea").required = spedire;
      form.querySelector("[data-somma]").textContent = euro(somma);
      form.querySelector("[data-consegna]").textContent = costo === "" ? "da confermare" : max ? "da " + euro(Number(costo)) + " a " + euro(max) : Number(costo) ? euro(Number(costo)) : "gratuita";
      form.querySelector("[data-totale]").textContent = max ? "da " + euro(somma + Number(costo)) + " a " + euro(somma + max) : euro(somma + Number(costo || 0)) + (costo === "" ? " più spedizione" : "");
      form.dataset.righe = righe.map(function (r) { return r.copie + " × " + r.titolo + " (ISBN " + r.isbn + "), " + euro(r.prezzo * r.copie); }).join("\n") +
        "\nTotale: " + form.querySelector("[data-totale]").textContent;
      form.querySelector(".richiesta__pronta").hidden = true; // l'email già preparata non vale più
    };
    var disegna = function () {
      elenco.textContent = "";
      leggi().forEach(function (r) {
        var li = document.createElement("li"), a = document.createElement("a"), n = document.createElement("input"), p = document.createElement("span"), x = document.createElement("button");
        a.href = "libri/" + r.isbn + ".html"; a.textContent = r.titolo;
        n.type = "number"; n.min = 1; n.max = 200; n.value = r.copie; n.required = true; n.setAttribute("aria-label", "Copie di " + r.titolo);
        p.textContent = euro(r.prezzo * r.copie);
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
    form.addEventListener("change", aggiorna);
    disegna();
  }
  conta();
})();

// Copia delle pagine per leggerle senza rete (sw.js, scritto da build.py)
try { navigator.serviceWorker.register(document.querySelector(".marchio").href.replace(/index\.html$/, "") + "sw.js").catch(function () {}); } catch (e) { /* browser senza service worker */ }
