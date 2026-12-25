// Ricerca dei libri in testata: mostra i titoli mentre si scrive. L'elenco si scarica solo al primo uso.
(function () {
  var form = document.querySelector(".cerca-testata");
  if (!form) return;
  var campo = form.querySelector("input"), esiti = form.querySelector(".cerca-testata__esiti"), libri = null;
  function semplice(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function mostra() {
    var parole = semplice(campo.value.trim()).split(/\s+/).filter(Boolean);
    esiti.textContent = "";
    esiti.hidden = !libri || semplice(campo.value.trim()).length < 2;
    if (esiti.hidden) return;
    var trovati = libri.filter(function (b) { return parole.every(function (w) { return b.s.indexOf(w) >= 0; }); });
    trovati.slice(0, 6).forEach(function (b) {
      var a = document.createElement("a"), t = document.createElement("strong"), s = document.createElement("span");
      a.href = form.dataset.libri + b.i + ".html"; t.textContent = b.t; s.textContent = b.a;
      a.append(t, s); esiti.appendChild(a);
    });
    var fine = document.createElement(trovati.length ? "a" : "p");
    fine.textContent = trovati.length ? "Vedi tutti (" + trovati.length + ")" : "Nessun libro trovato.";
    if (trovati.length) fine.href = form.action + "?q=" + encodeURIComponent(campo.value.trim());
    esiti.appendChild(fine);
  }
  function carica() {
    if (libri) return mostra();
    fetch(form.dataset.indice).then(function (r) { return r.json(); }).then(function (d) {
      d.forEach(function (b) { b.s = semplice([b.t, b.a, b.i, b.c].join(" ")); });
      libri = d; mostra();
    }).catch(function () {}); // senza elenco resta la ricerca nel catalogo con Invio
  }
  campo.addEventListener("focus", carica);
  campo.addEventListener("input", carica);
  form.addEventListener("keydown", function (e) { if (e.key === "Escape") esiti.hidden = true; });
  document.addEventListener("click", function (e) { if (!form.contains(e.target)) esiti.hidden = true; });
  form.addEventListener("focusout", function (e) { if (e.relatedTarget && !form.contains(e.relatedTarget)) esiti.hidden = true; });
})();
