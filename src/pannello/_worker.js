// Servizio del pannello del titolare (Cloudflare Pages). Risponde a /api/* e protegge /pannello/: con la password impostata, prima di entrare non si vede nulla.
// Legge e salva i dati dei tre siti nelle loro repo, con un commit per repo; il commit fa ripartire la pubblicazione.
//
// Segreti del progetto Cloudflare (li imposta l'Action, vedi pages.yml):
//   PANNELLO_PASSWORD      almeno 10 caratteri per aprire il pannello in prova, almeno 16 per pubblicare
//   PANNELLO_GITHUB_TOKEN  token delle due repo qui sotto, con Contents in scrittura e Actions in lettura

// Archivi: «siti» = aziende ed enti, casa editrice; «tesi» = sito delle tesi
const REPO = { siti: "pietrofabbri/vlc-nr2", tesi: "pietrofabbri/rt-nr2" };
const RAMO = "main";
const DATI = {
  siti: ["forniture", "prezzi", "lavori", "documenti", "testi", "enti", "bottega", "avviso", "configuratore", "prodotti", "libri", "collane", "ordini", "libri-extra", "sezioni"],
  tesi: ["tesi"],
};
const FACOLTATIVI = ["ordini", "libri-extra", "sezioni", "tesi"]; // se il file o l'accesso manca, il pannello lo dice e il resto funziona
const ARCHIVI = Object.keys(DATI);
const FIRMA = "Pannello:"; // inizio dei messaggi di commit scritti dal pannello
const ORE = 12;
const MAX_FILE = 8 * 1024 * 1024;
const MAX_RICHIESTA = 40 * 1024 * 1024;

class Errore extends Error {
  constructor(stato, messaggio) { super(messaggio); this.stato = stato; }
}

const risposta = (corpo, stato = 200, intestazioni = {}) => new Response(JSON.stringify(corpo), {
  status: stato,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...intestazioni },
});

// ---- Accesso ----
const testo = new TextEncoder();
const esadecimale = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function firma(env, messaggio) {
  const chiave = await crypto.subtle.importKey("raw", testo.encode("sessione:" + env.PANNELLO_PASSWORD), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return esadecimale(await crypto.subtle.sign("HMAC", chiave, testo.encode(messaggio)));
}

function uguali(a, b) { // tempo costante a parità di lunghezza: si confrontano sempre firme lunghe uguali
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const biscotto = (valore, durata) => ({ "Set-Cookie": `pannello=${valore}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${durata}` });

async function entrato(richiesta, env) {
  const m = /(?:^|;\s*)pannello=(\d+)\.([0-9a-f]{64})/.exec(richiesta.headers.get("Cookie") || "");
  return !!m && Number(m[1]) > Date.now() && uguali(m[2], await firma(env, m[1]));
}

const SBAGLIATA = "La password non è corretta. Controlla maiuscole e spazi, poi riprova.";

async function giusta(env, password) {
  if (uguali(await firma(env, "p:" + String(password || "")), await firma(env, "p:" + env.PANNELLO_PASSWORD))) return true;
  await new Promise((r) => setTimeout(r, 1500));
  return false;
}

async function sessione(env) {
  const scade = String(Date.now() + ORE * 3600e3);
  return biscotto(scade + "." + await firma(env, scade), ORE * 3600);
}

async function entra(corpo, env) {
  if (!await giusta(env, corpo.password)) throw new Errore(401, SBAGLIATA);
  return risposta({ entrato: true }, 200, await sessione(env));
}

const protetto = (env) => (env.PANNELLO_PASSWORD || "").length >= 10;
const collegato = (env) => (env.PANNELLO_PASSWORD || "").length >= 16 && !!env.PANNELLO_GITHUB_TOKEN;

const RISERVATE = {
  "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin", "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'self'; img-src 'self' blob: data: https://pietrofabbri.github.io; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
};

function paginaAccesso(stato, contenuto) { // senza script e senza dati: è l'unica pagina visibile prima della password
  return new Response(`<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pannello · Volta la carta</title>
<style>@font-face{font-family:"Hanken Grotesk";src:url("/assets/fonts/hanken.woff2") format("woff2");font-weight:100 900}
*{box-sizing:border-box}body{margin:0;background:#fff;color:#2B211A;font:16px/1.5 "Hanken Grotesk",system-ui,sans-serif}main{max-width:24rem;margin:14vh auto;padding:0 1.25rem}
h1{font-size:1.8rem;line-height:1.15;margin:0 0 1.25rem}label{display:block;font-weight:600;margin-bottom:.3rem}input{width:100%;font:inherit;min-height:2.75rem;padding:.55rem .7rem;border:1px solid #7C858E;border-radius:3px}
button{font:inherit;font-weight:600;min-height:2.75rem;padding:.5rem 1.4rem;margin:1rem 0;border:0;border-radius:3px;background:#26466D;color:#fff;cursor:pointer}a{color:#26466D}.errore{background:#FBEAE8;border-left:4px solid #A3261B;padding:.7rem .9rem;margin:0 0 1rem}:focus-visible{outline:3px solid #26466D;outline-offset:2px}</style></head>
<body><main><h1>Pannello di Volta la carta</h1>${contenuto}<p><a href="/">Torna al sito</a></p></main></body></html>`, { status: stato, headers: { "Content-Type": "text/html; charset=utf-8", ...RISERVATE } });
}

const modulo = (errore) => (errore ? `<p class="errore" role="alert">${errore}</p>` : "") +
  '<form method="post" action="/pannello/"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus><button>Entra</button></form>';

async function pannello(richiesta, env, url) {
  if (!protetto(env)) {
    // Senza password si apre solo all'indirizzo di anteprima e senza token: non può scrivere nulla e mostra dati già pubblici
    const prova = new URL(richiesta.url).hostname === "anteprima.voltalacarta-enti.pages.dev";
    return !prova || env.PANNELLO_PASSWORD || env.PANNELLO_GITHUB_TOKEN ? paginaAccesso(503, "<p>Il pannello non è ancora attivo.</p>") : riservata(await env.ASSETS.fetch(richiesta));
  }
  if (richiesta.method === "POST") {
    if (richiesta.headers.get("Origin") !== url.origin) return paginaAccesso(403, modulo("Richiesta non ammessa. Riprova da questa pagina."));
    if (Number(richiesta.headers.get("Content-Length") || 0) > 2000) return paginaAccesso(413, modulo(SBAGLIATA));
    const dati = await richiesta.formData().catch(() => new FormData());
    if (!await giusta(env, dati.get("password"))) return paginaAccesso(401, modulo(SBAGLIATA));
    return new Response(null, { status: 303, headers: { Location: "/pannello/", ...RISERVATE, ...await sessione(env) } });
  }
  if (!await entrato(richiesta, env)) return paginaAccesso(401, modulo(""));
  return riservata(await env.ASSETS.fetch(richiesta));
}

function riservata(r) {
  const copia = new Response(r.body, r);
  for (const [k, v] of Object.entries(RISERVATE)) copia.headers.set(k, v);
  return copia;
}

// ---- GitHub ----
async function github(env, archivio, percorso, opzioni = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO[archivio]}${percorso && "/" + percorso}`, {
    method: opzioni.corpo ? opzioni.metodo || "POST" : "GET",
    headers: {
      Authorization: `Bearer ${env.PANNELLO_GITHUB_TOKEN}`,
      Accept: opzioni.grezzo ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pannello-sito",
    },
    body: opzioni.corpo && JSON.stringify(opzioni.corpo),
  });
  if (r.ok) return opzioni.grezzo ? r : r.json();
  const e = new Errore(502, r.status === 401 || r.status === 403
    ? "Il collegamento con GitHub è scaduto o non ha i permessi. Le modifiche restano in questo browser: va rinnovato il token."
    : `GitHub non ha risposto come previsto (${r.status}). Le modifiche restano in questo browser: riprova tra qualche minuto.`);
  e.github = r.status;
  throw e;
}

const percorsoDati = (nome) => nome === "libri" ? "src/data/libri.csv" : `src/data/${nome === "tesi" ? "catalogo" : nome}.json`;

// ---- Catalogo dei libri: nella repo è un CSV, nel pannello un elenco (stessa forma in strumenti/build.py) ----
const COLONNE = ["isbn", "titolo", "autori", "anno", "prezzo_eur", "collana", "note"];
const FUORI = "non acquistabile"; // la nota che toglie un libro dal sito
const COPERTINA_TESI = /^tesi-cp-\d{3,4}-[a-z0-9]{1,20}\.jpg$/, CARTELLA_TESI = "src/assets/img/copertine/"; // foto dei colori, nella repo delle tesi
const COPERTINA = /^copertina-(97[89]\d{10})(-[0-9a-f]{8})?\.jpg$/;

function leggiCsv(testo) {
  const righe = [[""]];
  let dentro = false;
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i], riga = righe[righe.length - 1];
    if (c === '"' && dentro && testo[i + 1] === '"') { riga[riga.length - 1] += c; i++; }
    else if (c === '"') dentro = !dentro;
    else if (c === ";" && !dentro) riga.push("");
    else if (c === "\n" && !dentro) righe.push([""]);
    else if (c !== "\r" || dentro) riga[riga.length - 1] += c;
  }
  return righe.filter((r) => r.length > 1);
}

function daCsv(testo, copertine) {
  const [testa, ...righe] = leggiCsv(testo);
  return { libri: righe.map((r, i) => {
    const x = Object.fromEntries(testa.map((k, j) => [k, r[j] ?? ""]));
    return { id: x.isbn || "riga-" + i, isbn: x.isbn, titolo: x.titolo, autori: x.autori, anno: x.anno, prezzo: x.prezzo_eur === "" ? null : Number(x.prezzo_eur),
      collana: x.collana, note: x.note, nascosto: x.note.includes(FUORI), foto: copertine.has(x.isbn) ? [{ file: `copertina-${x.isbn}.jpg`, testo: "" }] : [] };
  }) };
}

function inCsv(d) {
  const cella = (v) => /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  return [COLONNE, ...d.libri.map((x) => {
    let note = x.note || "";
    if (x.nascosto && !note.includes(FUORI)) note = [note, FUORI].filter(Boolean).join(", ");
    if (!x.nascosto && note.includes(FUORI)) note = note.split(", ").filter((n) => n !== FUORI).join(", ");
    return [x.isbn, x.titolo, x.autori, x.anno, x.prezzo == null ? "" : x.prezzo === 0 ? "0" : x.prezzo.toFixed(2), x.collana, note].map((v) => String(v).replace(/\s+/g, " ").trim());
  })].map((r) => r.map(cella).join(";")).join("\n") + "\n";
}
const inTesto = (nome, d) => nome === "libri" ? inCsv(d) : JSON.stringify(d, null, 1) + "\n";
const cima = async (env, archivio) => (await github(env, archivio, `git/ref/heads/${RAMO}`)).object.sha;
const seManca = (e) => { if (e.github === 404 || e.github === 403) return null; throw e; };

async function leggiDati(env) {
  const cime = {}, dati = {};
  await Promise.all(ARCHIVI.map(async (a) => {
    cime[a] = a === "tesi" ? await cima(env, a).catch(seManca) : await cima(env, a);
    const copertine = a === "siti" ? await conCopertina(env, cime[a]) : null;
    await Promise.all(DATI[a].map(async (n) => {
      if (!cime[a]) { dati[n] = null; return; }
      const letto = github(env, a, `contents/${percorsoDati(n)}?ref=${cime[a]}`, { grezzo: true }).then(async (r) => n === "libri" ? daCsv(await r.text(), copertine) : r.json());
      dati[n] = await (FACOLTATIVI.includes(n) ? letto.catch(seManca) : letto);
    }));
  }));
  return { commit: cime, dati };
}

async function conCopertina(env, commit) { // gli ISBN che hanno già una copertina
  const albero = await github(env, "siti", `git/trees/${commit}?recursive=1`);
  return new Set(albero.tree.map((x) => /^src\/assets\/copertine\/(97[89]\d{10})\.jpg$/.exec(x.path)?.[1]).filter(Boolean));
}

async function impronte(env, archivio, commit) { // percorso -> sha dei file di dati in un commit
  const albero = await github(env, archivio, `git/trees/${commit}?recursive=1`);
  return Object.fromEntries(albero.tree.filter((x) => x.path.startsWith("src/data/")).map((x) => [x.path, x.sha]));
}

async function salva(env, archivio, base, voci, messaggio) {
  const albero = await github(env, archivio, "git/trees", { corpo: { base_tree: base, tree: voci } });
  const commit = await github(env, archivio, "git/commits", { corpo: { message: messaggio, tree: albero.sha, parents: [base] } });
  try {
    await github(env, archivio, `git/refs/heads/${RAMO}`, { metodo: "PATCH", corpo: { sha: commit.sha, force: false } });
  } catch (e) {
    if (e.github === 422) throw new Errore(409, "Il sito è stato aggiornato proprio ora da un'altra parte. Premi di nuovo «Pubblica».");
    throw e;
  }
  return commit.sha;
}

// ---- Controlli prima di salvare ----
const elenco = (x) => Array.isArray(x);
const numero = (n, minimo = 0) => typeof n === "number" && Number.isFinite(n) && n >= minimo;
const isbn = (l) => elenco(l) && l.every((x) => /^97[89]\d{10}$/.test(x)) && new Set(l).size === l.length;
const giorno = (x) => /^\d{4}-\d\d-\d\d$/.test(x);
const stringa = (x) => typeof x === "string";
const campi = (l) => l === undefined || elenco(l) && l.length <= 40 && l.every((c) => stringa(c.nome) && stringa(c.valore)); // campi aggiunti
const conCampi = (l) => l.every((x) => campi(x.campi));
const scelta = (l) => l === undefined || elenco(l) && l.every((x) => /^[a-z0-9-]{1,80}$/.test(x)) && new Set(l).size === l.length; // elenco ordinato di voci
const sezioni = (l) => elenco(l) && l.length <= 200 && new Set(l.map((x) => x.id)).size === l.length && l.every((x) => ["id", "sito", "pagina", "prima", "titolo", "testo", "scritta", "vai"].every((k) => stringa(x[k]))
  && [x.pagina, x.vai].every((p) => /^([a-z0-9-]+\/)*[a-z0-9-]*(\.html)?$/.test(p)) && elenco(x.foto) && campi(x.campi) && typeof x.visibile === "boolean" && (!x.visibile || x.titolo.trim()));
const FORMA = {
  sezioni: (d) => sezioni(d.sezioni),
  libri: (d) => elenco(d.libri) && d.libri.length > 0 && d.libri.every((x) => x.titolo.trim() && /^(97[89]\d{10})?$/.test(x.isbn) && (x.prezzo === null || numero(x.prezzo)) && ["autori", "anno", "collana"].every((k) => typeof x[k] === "string"))
    && isbn(d.libri.map((x) => x.isbn).filter(Boolean)),
  collane: (d) => elenco(d) && d.length > 0 && d.every((c) => /^[a-z0-9-]{1,80}$/.test(c.slug) && c.nome && (c.ordine === undefined || isbn(c.ordine))) && conCampi(d),
  ordini: (d) => elenco(d.consegna) && d.consegna.every((c) => c.id && c.nome && (c.prezzo === null || numero(c.prezzo)) && (c.prezzo_max == null || numero(c.prezzo_max, c.prezzo ?? Infinity)))
    && numero(d.pubblicare.prezzo_base, 1) && numero(d.pubblicare.libro_ricerca_completo, 1) && numero(d.pubblicare.risposta_giorni, 1),
  "libri-extra": (d) => isbn(d.adottati) && isbn(d.esauriti) && [d.primi, d.vetrina].every((l) => l === undefined || isbn(l)) && (d.campi === undefined || isbn(Object.keys(d.campi)) && Object.values(d.campi).every(campi)),
  tesi: (d) => d.finiture.every((f) => f.nome.trim() && (f.tipo === undefined || ["rigida", "leggera"].includes(f.tipo)) && (f.testo === undefined || typeof f.testo === "string")
      && (f.nascosta === true ? f.prezzo === null || numero(f.prezzo) : numero(f.prezzo, 1) && d.copertine.some((c) => c.finitura === f.nome && c.disponibile === true)))
    && new Set(d.finiture.map((f) => f.nome)).size === d.finiture.length && d.finiture.some((f) => f.nome === d.abbinamento.finitura_base_hex && !f.nascosta)
    && new Set(d.copertine.map((c) => c.codice)).size === d.copertine.length
    && d.copertine.every((c) => /^CP-\d{3,4}$/.test(c.codice) && c.nome.trim() && typeof c.disponibile === "boolean" && /^#[0-9a-f]{6}$/i.test(c.colore) && d.famiglie.includes(c.famiglia) && d.finiture.some((f) => f.nome === c.finitura))
    && d.stampa.length > 0 && d.stampa.every((s, i) => numero(s.prezzo) && s.a >= s.da && (!i || s.da === d.stampa[i - 1].a + 1))
    && (d.senza_pdf === undefined || numero(d.senza_pdf.prezzo)) && numero(d.decoro.prezzo) && numero(d.spedizione.prezzo) && numero(d.abbinamento.prezzo_hex)
    && d.consegna.find((c) => c.id === "corriere").prezzo === d.spedizione.prezzo
    && Number.isInteger(d.ordini.ora_limite) && d.ordini.ora_limite >= 1 && d.ordini.ora_limite <= 23 && Number.isInteger(d.ordini.giorni_massimi_lavorazione) && numero(d.ordini.giorni_massimi_lavorazione, 1)
    && conCampi(d.finiture) && conCampi(d.copertine) && (d.sezioni === undefined || sezioni(d.sezioni)) && elenco(d.chiusure) && d.chiusure.every((c) => giorno(c.dal) && giorno(c.al) && c.dal <= c.al),
  forniture: (d) => elenco(d.prodotti) && elenco(d.tempi) && typeof d.ordine_minimo === "number" && d.prodotti.every((p) =>
    /^[a-z0-9-]{1,80}$/.test(p.slug) && p.nome && elenco(p.foto) && elenco(p.voci) && elenco(p.enti) && elenco(p.faq) && elenco(p.domande) && campi(p.campi))
    && new Set(d.prodotti.map((p) => p.slug)).size === d.prodotti.length,
  prezzi: (d) => elenco(d.prodotti) && d.prodotti.every((p) => /^[a-z0-9-]{1,80}$/.test(p.slug)),
  lavori: (d) => elenco(d.lavori) && d.lavori.every((l) => l.titolo && elenco(l.foto) && typeof l.autorizzato === "boolean" && (l.autorizzato || !l.nome) && campi(l.campi)),
  documenti: (d) => elenco(d.documenti) && d.documenti.every((x) => x.nome && typeof x.pubblico === "boolean" && /^((assets\/)?documenti\/[a-z0-9-]+\.pdf)?$/.test(x.file)),
  testi: (d) => ["home", "aziende", "servizi", "pa", "chi_siamo"].every((k) => d[k] && typeof d[k] === "object") && elenco(d.aziende.prima) && [d.pa.prima, d.home.in_evidenza, d.home.lavori].every(scelta)
    && ["lavorazioni", "materiali", "insoliti"].every((k) => elenco(d.servizi[k])),
  configuratore: (d) => elenco(d.materiali) && d.materiali.length > 0 && elenco(d.formati) && elenco(d.pagine_album) && d.formati.every((f) => f.nome && f.l > 0 && f.h > 0 && elenco(f.per))
    && d.materiali.every((m) => m.nome && elenco(m.colori) && m.colori.length && m.colori.every((c) => c.nome && /^[a-z0-9-]+\.(jpg|png|webp)$/.test(c.foto))),
  prodotti: (d) => elenco(d.prodotti) && d.prodotti.every((p) => /^[a-z0-9-]{1,80}$/.test(p.slug) && p.nome && elenco(p.foto) && typeof p.confermato === "boolean" && campi(p.campi))
    && new Set(d.prodotti.map((p) => p.slug)).size === d.prodotti.length,
  enti: (d) => elenco(d.enti) && d.enti.every((e) => /^[a-z0-9-]{1,80}$/.test(e.slug)),
  bottega: (d) => ["lun", "mar", "mer", "gio", "ven", "sab", "dom"].every((g) => elenco(d.orari?.[g]) && d.orari[g].every((f) => /^\d\d:\d\d-\d\d:\d\d$/.test(f))),
  avviso: (d) => typeof d.attivo === "boolean" && [d.dal, d.al].every((x) => /^(\d{4}-\d\d-\d\d)?$/.test(x)),
};
const TIPI = { jpg: ["foto", "/9j/"], png: ["foto", "iVBORw0KGgo"], webp: ["foto", "UklGR"], pdf: ["documenti", "JVBERi0"] };

function controllaFile(f) {
  const m = /^[a-z0-9-]{1,100}\.(jpg|png|webp|pdf)$/.exec(f.nome || "");
  const contenuto = String(f.contenuto || "");
  if (!m || !contenuto.startsWith(TIPI[m[1]][1]) || !/^[A-Za-z0-9+/]+=*$/.test(contenuto)) throw new Errore(400, `Il file «${f.nome}» non è una foto o un PDF leggibile. Toglilo e caricalo di nuovo.`);
  if (contenuto.length * 0.75 > MAX_FILE) throw new Errore(400, `Il file «${f.nome}» supera gli 8 MB. Caricane uno più leggero.`);
  if (COPERTINA_TESI.test(f.nome)) return CARTELLA_TESI + f.nome;
  const copertina = COPERTINA.exec(f.nome);
  return copertina ? `src/assets/copertine/${copertina[1]}.jpg` : `src/assets/${TIPI[m[1]][0]}/${f.nome}`;
}

async function pubblica(corpo, env) {
  const nomi = Object.keys(corpo.dati || {});
  if (!nomi.length) throw new Errore(400, "Non ci sono modifiche da pubblicare.");
  for (const n of nomi) {
    let valido = false;
    try { valido = ARCHIVI.some((a) => DATI[a].includes(n)) && FORMA[n](corpo.dati[n]); } catch { /* forma sbagliata */ }
    if (!valido) throw new Errore(400, `Nella sezione «${n}» manca un dato necessario, per esempio un nome o un titolo. Controllala e riprova.`);
  }
  const archivi = ARCHIVI.filter((a) => nomi.some((n) => DATI[a].includes(n)));
  if (archivi.some((a) => !/^[0-9a-f]{40}$/.test(corpo.base?.[a] || ""))) throw new Errore(400, "Ricarica il pannello e riprova.");
  const file = (corpo.file || []).map((f) => [controllaFile(f), f.contenuto]);

  // Un PDF privato si salva solo se la repo è privata: in una repo pubblica resterebbe leggibile nella cronologia
  const pubblici = new Set((corpo.dati.documenti?.documenti || []).filter((d) => d.pubblico).map((d) => d.file.split("/").pop()));
  const privato = (corpo.file || []).find((f) => f.nome.endsWith(".pdf") && !pubblici.has(f.nome));
  if (privato && !(await github(env, "siti", "")).private) {
    throw new Errore(409, "L'archivio del sito su GitHub è ancora pubblico: un documento privato lì sarebbe leggibile da chiunque. Rendi privato l'archivio, oppure togli il file, e pubblica di nuovo.");
  }

  // Prima si controllano tutti gli archivi, poi si salva: uno scontro non lascia le modifiche a metà
  const cime = Object.fromEntries(await Promise.all(archivi.map(async (a) => [a, await cima(env, a)])));
  for (const a of archivi) {
    if (cime[a] === corpo.base[a]) continue;
    const [prima, ora] = await Promise.all([impronte(env, a, corpo.base[a]), impronte(env, a, cime[a])]);
    if (nomi.some((n) => DATI[a].includes(n) && prima[percorsoDati(n)] !== ora[percorsoDati(n)])) throw new Errore(409, "Qualcun altro ha pubblicato modifiche nella stessa sezione dopo che hai aperto il pannello. Apri «Versioni» e scegli «Riparti dal sito attuale».");
  }
  const messaggi = corpo.messaggi || {}, commit = {}, salvati = [];
  for (const a of archivi) {
    try {
      const suoi = nomi.filter((n) => DATI[a].includes(n));
      const voci = suoi.map((n) => ({ path: percorsoDati(n), mode: "100644", type: "blob", content: inTesto(n, corpo.dati[n]) }));
      for (const [percorso, contenuto] of file.filter(([p]) => p.startsWith(CARTELLA_TESI) === (a === "tesi"))) {
        const blob = await github(env, a, "git/blobs", { corpo: { content: contenuto, encoding: "base64" } });
        voci.push({ path: percorso, mode: "100644", type: "blob", sha: blob.sha });
      }
      const messaggio = String(messaggi[a] || "modifiche al sito").replace(/\s+/g, " ").slice(0, 200);
      commit[a] = await salva(env, a, cime[a], voci, `${FIRMA} ${messaggio}`);
      salvati.push(...suoi);
    } catch (e) {
      if (!salvati.length || !(e instanceof Errore)) throw e;
      return risposta({ commit, salvati, errore: "Una parte delle modifiche è salvata, quelle del sito delle tesi no: restano qui in attesa. Premi di nuovo «Pubblica» tra qualche minuto." });
    }
  }
  return risposta({ commit, salvati });
}

async function ripristina(corpo, env) {
  const a = corpo.archivio;
  if (!ARCHIVI.includes(a) || !/^[0-9a-f]{40}$/.test(corpo.commit || "")) throw new Errore(400, "Versione non riconosciuta.");
  const confronto = await github(env, a, `compare/${corpo.commit}...${RAMO}`);
  if (!["ahead", "identical"].includes(confronto.status)) throw new Errore(400, "Questa versione non appartiene al sito.");
  const [testa, vecchie] = await Promise.all([cima(env, a), impronte(env, a, corpo.commit)]);
  const voci = DATI[a].filter((n) => vecchie[percorsoDati(n)]).map((n) => ({ path: percorsoDati(n), mode: "100644", type: "blob", sha: vecchie[percorsoDati(n)] }));
  if (!voci.length || DATI[a].some((n) => !FACOLTATIVI.includes(n) && !vecchie[percorsoDati(n)])) throw new Errore(400, "Questa versione è precedente al pannello e non si può ripristinare da qui.");
  return risposta({ commit: { [a]: await salva(env, a, testa, voci, `${FIRMA} ritorno a una versione precedente`) } });
}

async function storia(env) {
  const liste = await Promise.all(ARCHIVI.map(async (a) => {
    const richiesta = github(env, a, `commits?sha=${RAMO}&path=src/data&per_page=60`);
    const commit = await (a === "tesi" ? richiesta.catch(seManca) : richiesta) || [];
    const miei = commit.filter((c) => c.commit.message.startsWith(FIRMA)).slice(0, 30);
    const voci = miei.map((c, i) => ({ archivio: a, attuale: !i, commit: c.sha, quando: c.commit.committer.date, cosa: c.commit.message.slice(FIRMA.length).trim() }));
    const prima = miei.length && miei.length < 30 && commit[commit.indexOf(miei[miei.length - 1]) + 1]; // per annullare anche la prima pubblicazione
    if (prima) voci.push({ archivio: a, attuale: false, commit: prima.sha, quando: prima.commit.committer.date, cosa: "Com'era prima delle modifiche dal pannello" });
    return voci;
  }));
  return risposta(liste.flat().sort((x, y) => y.quando.localeCompare(x.quando)));
}

async function esito(env, archivio, commit) {
  if (!ARCHIVI.includes(archivio) || !/^[0-9a-f]{40}$/.test(commit || "")) throw new Errore(400, "Versione non riconosciuta.");
  const { workflow_runs: prove } = await github(env, archivio, `actions/workflows/pages.yml/runs?head_sha=${commit}&per_page=1`);
  const p = prove[0];
  return risposta({ stato: !p || p.status !== "completed" ? "in corso" : p.conclusion === "success" ? "online" : p.conclusion === "cancelled" ? "superata" : "errore" });
}

async function file(env, nome) { // foto e PDF appena caricati, prima che il sito si aggiorni
  const m = /^[a-z0-9-]{1,100}\.(jpg|png|webp|pdf)$/.exec(nome || "");
  if (!m) throw new Errore(404, "File non trovato.");
  const copertina = COPERTINA.exec(nome), tesi = COPERTINA_TESI.test(nome);
  const r = await github(env, tesi ? "tesi" : "siti", tesi ? `contents/${CARTELLA_TESI}${nome}?ref=${RAMO}` : `contents/src/assets/${copertina ? `copertine/${copertina[1]}.jpg` : `${TIPI[m[1]][0]}/${nome}`}?ref=${RAMO}`, { grezzo: true });
  const tipo = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" }[m[1]];
  return new Response(r.body, { headers: { "Content-Type": tipo, "Cache-Control": "private, max-age=600", "X-Content-Type-Options": "nosniff" } });
}

async function instrada(richiesta, env) {
  const url = new URL(richiesta.url);
  const via = `${richiesta.method} ${url.pathname.slice(5)}`;
  const pronto = collegato(env);
  const dentro = protetto(env) && await entrato(richiesta, env);
  if (via === "GET stato") return risposta({ pronto, protetto: protetto(env), entrato: dentro });
  if (via === "POST esci") return richiesta.headers.get("Origin") === url.origin ? risposta({ entrato: false }, 200, biscotto("", 0)) : risposta({ errore: "Richiesta non ammessa." }, 403);
  if (!pronto) throw new Errore(503, "Il pannello non è ancora collegato.");

  let corpo = {};
  if (richiesta.method === "POST") {
    if (richiesta.headers.get("Origin") !== url.origin) throw new Errore(403, "Richiesta non ammessa.");
    if (Number(richiesta.headers.get("Content-Length") || 0) > MAX_RICHIESTA) throw new Errore(413, "Troppe foto insieme. Pubblicane una parte per volta.");
    try { corpo = await richiesta.json(); } catch { throw new Errore(400, "Richiesta non leggibile. Ricarica il pannello e riprova."); }
  }
  if (via === "POST entra") return entra(corpo, env);
  if (!dentro) throw new Errore(401, "Per sicurezza la sessione è scaduta. Entra di nuovo: le modifiche sono ancora qui.");
  switch (via) {
    case "GET dati": return risposta(await leggiDati(env));
    case "GET storia": return storia(env);
    case "GET esito": return esito(env, url.searchParams.get("archivio"), url.searchParams.get("commit"));
    case "GET file": return file(env, url.searchParams.get("nome"));
    case "POST pubblica": return pubblica(corpo, env);
    case "POST ripristina": return ripristina(corpo, env);
    default: throw new Errore(404, "Indirizzo non trovato.");
  }
}

export default {
  async fetch(richiesta, env) {
    const url = new URL(richiesta.url);
    let percorso; // si confronta quello decodificato: «/%70annello/» non deve aggirare la password
    try { percorso = decodeURIComponent(decodeURIComponent(url.pathname)).replace(/[\\/]+/g, "/").toLowerCase(); } catch { percorso = "/pannello/"; }
    if (percorso.startsWith("/pannello")) return pannello(richiesta, env, url);
    if (!percorso.startsWith("/api/")) return env.ASSETS.fetch(richiesta);
    try {
      return await instrada(richiesta, env);
    } catch (e) {
      if (e instanceof Errore) return risposta({ errore: e.message }, e.stato);
      console.error(e);
      return risposta({ errore: "Qualcosa non ha funzionato. Le modifiche restano in questo browser: riprova tra qualche minuto." }, 500);
    }
  },
};
