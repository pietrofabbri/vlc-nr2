// Servizio del pannello del titolare (Cloudflare Pages). Risponde solo a /api/*.
// Legge e salva i dati del sito nella repo con un solo commit; il commit fa ripartire la pubblicazione.
//
// Segreti del progetto Cloudflare (li imposta l'Action, vedi pages.yml):
//   PANNELLO_PASSWORD      almeno 16 caratteri
//   PANNELLO_GITHUB_TOKEN  token della sola repo, con Contents in scrittura e Actions in lettura

const REPO = "pietrofabbri/vlc-nr2";
const RAMO = "main";
const DATI = ["forniture", "prezzi", "lavori", "documenti", "testi", "enti", "bottega", "avviso", "configuratore", "prodotti"];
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

const biscotto = (valore, durata) => ({ "Set-Cookie": `pannello=${valore}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${durata}` });

async function entrato(richiesta, env) {
  const m = /(?:^|;\s*)pannello=(\d+)\.([0-9a-f]{64})/.exec(richiesta.headers.get("Cookie") || "");
  return !!m && Number(m[1]) > Date.now() && uguali(m[2], await firma(env, m[1]));
}

async function entra(corpo, env) {
  if (!uguali(await firma(env, "p:" + String(corpo.password || "")), await firma(env, "p:" + env.PANNELLO_PASSWORD))) {
    await new Promise((r) => setTimeout(r, 1500));
    throw new Errore(401, "La password non è corretta. Controlla maiuscole e spazi, poi riprova.");
  }
  const scade = String(Date.now() + ORE * 3600e3);
  return risposta({ entrato: true }, 200, biscotto(scade + "." + await firma(env, scade), ORE * 3600));
}

// ---- GitHub ----
async function github(env, percorso, opzioni = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${percorso && "/" + percorso}`, {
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
  if (r.status === 401 || r.status === 403) throw new Errore(502, "Il collegamento con GitHub è scaduto o non ha i permessi. Le modifiche restano in questo browser: va rinnovato il token.");
  const e = new Errore(502, `GitHub non ha risposto come previsto (${r.status}). Le modifiche restano in questo browser: riprova tra qualche minuto.`);
  e.github = r.status;
  throw e;
}

const percorsoDati = (nome) => `src/data/${nome}.json`;
const cima = async (env) => (await github(env, `git/ref/heads/${RAMO}`)).object.sha;

async function leggiDati(env, commit) {
  const coppie = await Promise.all(DATI.map(async (n) => [n, await (await github(env, `contents/${percorsoDati(n)}?ref=${commit}`, { grezzo: true })).json()]));
  return Object.fromEntries(coppie);
}

async function impronte(env, commit) { // percorso -> sha dei file di dati in un commit
  const albero = await github(env, `git/trees/${commit}?recursive=1`);
  return Object.fromEntries(albero.tree.filter((x) => x.path.startsWith("src/data/")).map((x) => [x.path, x.sha]));
}

async function salva(env, base, voci, messaggio) {
  const albero = await github(env, "git/trees", { corpo: { base_tree: base, tree: voci } });
  const commit = await github(env, "git/commits", { corpo: { message: messaggio, tree: albero.sha, parents: [base] } });
  try {
    await github(env, `git/refs/heads/${RAMO}`, { metodo: "PATCH", corpo: { sha: commit.sha, force: false } });
  } catch (e) {
    if (e.github === 422) throw new Errore(409, "Il sito è stato aggiornato proprio ora da un'altra parte. Premi di nuovo «Pubblica».");
    throw e;
  }
  return commit.sha;
}

// ---- Controlli prima di salvare ----
const elenco = (x) => Array.isArray(x);
const FORMA = {
  forniture: (d) => elenco(d.prodotti) && elenco(d.tempi) && typeof d.ordine_minimo === "number" && d.prodotti.every((p) =>
    /^[a-z0-9-]{1,80}$/.test(p.slug) && p.nome && elenco(p.foto) && elenco(p.voci) && elenco(p.enti) && elenco(p.faq) && elenco(p.domande))
    && new Set(d.prodotti.map((p) => p.slug)).size === d.prodotti.length,
  prezzi: (d) => elenco(d.prodotti) && d.prodotti.every((p) => /^[a-z0-9-]{1,80}$/.test(p.slug)),
  lavori: (d) => elenco(d.lavori) && d.lavori.every((l) => l.titolo && elenco(l.foto) && typeof l.autorizzato === "boolean" && (l.autorizzato || !l.nome)),
  documenti: (d) => elenco(d.documenti) && d.documenti.every((x) => x.nome && typeof x.pubblico === "boolean" && /^((assets\/)?documenti\/[a-z0-9-]+\.pdf)?$/.test(x.file)),
  testi: (d) => ["home", "aziende", "servizi", "pa", "chi_siamo"].every((k) => d[k] && typeof d[k] === "object") && elenco(d.aziende.prima)
    && ["lavorazioni", "materiali", "insoliti"].every((k) => elenco(d.servizi[k])),
  configuratore: (d) => elenco(d.materiali) && d.materiali.length > 0 && elenco(d.formati) && elenco(d.pagine_album) && d.formati.every((f) => f.nome && f.l > 0 && f.h > 0 && elenco(f.per))
    && d.materiali.every((m) => m.nome && elenco(m.colori) && m.colori.length && m.colori.every((c) => c.nome && /^[a-z0-9-]+\.(jpg|png|webp)$/.test(c.foto))),
  prodotti: (d) => elenco(d.prodotti) && d.prodotti.every((p) => /^[a-z0-9-]{1,80}$/.test(p.slug) && p.nome && elenco(p.foto) && typeof p.confermato === "boolean")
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
  return `src/assets/${TIPI[m[1]][0]}/${f.nome}`;
}

async function pubblica(corpo, env) {
  const nomi = Object.keys(corpo.dati || {});
  if (!nomi.length) throw new Errore(400, "Non ci sono modifiche da pubblicare.");
  for (const n of nomi) {
    let valido = false;
    try { valido = DATI.includes(n) && FORMA[n](corpo.dati[n]); } catch { /* forma sbagliata */ }
    if (!valido) throw new Errore(400, `Nella sezione «${n}» manca un dato necessario, per esempio un nome o un titolo. Controllala e riprova.`);
  }
  if (!/^[0-9a-f]{40}$/.test(corpo.base || "")) throw new Errore(400, "Ricarica il pannello e riprova.");
  const file = (corpo.file || []).map((f) => [controllaFile(f), f.contenuto]);

  // Un PDF privato si salva solo se la repo è privata: in una repo pubblica resterebbe leggibile nella cronologia
  const pubblici = new Set((corpo.dati.documenti?.documenti || []).filter((d) => d.pubblico).map((d) => d.file.split("/").pop()));
  const privato = (corpo.file || []).find((f) => f.nome.endsWith(".pdf") && !pubblici.has(f.nome));
  if (privato && !(await github(env, "")).private) {
    throw new Errore(409, "L'archivio del sito su GitHub è ancora pubblico: un documento privato lì sarebbe leggibile da chiunque. Rendi privato l'archivio, oppure togli il file, e pubblica di nuovo.");
  }

  const testa = await cima(env);
  if (testa !== corpo.base) {
    const [prima, ora] = await Promise.all([impronte(env, corpo.base), impronte(env, testa)]);
    const cambiati = nomi.filter((n) => prima[percorsoDati(n)] !== ora[percorsoDati(n)]);
    if (cambiati.length) throw new Errore(409, "Qualcun altro ha pubblicato modifiche nella stessa sezione dopo che hai aperto il pannello. Apri «Versioni» e scegli «Riparti dal sito attuale».");
  }
  const voci = nomi.map((n) => ({ path: percorsoDati(n), mode: "100644", type: "blob", content: JSON.stringify(corpo.dati[n], null, 1) + "\n" }));
  for (const [percorso, contenuto] of file) {
    const blob = await github(env, "git/blobs", { corpo: { content: contenuto, encoding: "base64" } });
    voci.push({ path: percorso, mode: "100644", type: "blob", sha: blob.sha });
  }
  const messaggio = String(corpo.messaggio || "modifiche al sito").replace(/\s+/g, " ").slice(0, 200);
  return risposta({ commit: await salva(env, testa, voci, `${FIRMA} ${messaggio}`) });
}

async function ripristina(corpo, env) {
  if (!/^[0-9a-f]{40}$/.test(corpo.commit || "")) throw new Errore(400, "Versione non riconosciuta.");
  const confronto = await github(env, `compare/${corpo.commit}...${RAMO}`);
  if (!["ahead", "identical"].includes(confronto.status)) throw new Errore(400, "Questa versione non appartiene al sito.");
  const [testa, vecchie] = await Promise.all([cima(env), impronte(env, corpo.commit)]);
  const voci = DATI.filter((n) => vecchie[percorsoDati(n)]).map((n) => ({ path: percorsoDati(n), mode: "100644", type: "blob", sha: vecchie[percorsoDati(n)] }));
  if (voci.length !== DATI.length) throw new Errore(400, "Questa versione è precedente al pannello e non si può ripristinare da qui.");
  return risposta({ commit: await salva(env, testa, voci, `${FIRMA} ritorno a una versione precedente`) });
}

async function storia(env) {
  const commit = await github(env, `commits?sha=${RAMO}&path=src/data&per_page=60`);
  return risposta(commit.filter((c) => c.commit.message.startsWith(FIRMA)).slice(0, 30)
    .map((c) => ({ commit: c.sha, quando: c.commit.committer.date, cosa: c.commit.message.slice(FIRMA.length).trim() })));
}

async function esito(env, commit) {
  if (!/^[0-9a-f]{40}$/.test(commit || "")) throw new Errore(400, "Versione non riconosciuta.");
  const { workflow_runs: prove } = await github(env, `actions/workflows/pages.yml/runs?head_sha=${commit}&per_page=1`);
  const p = prove[0];
  return risposta({ stato: !p || p.status !== "completed" ? "in corso" : p.conclusion === "success" ? "online" : p.conclusion === "cancelled" ? "superata" : "errore" });
}

async function file(env, nome) { // foto e PDF appena caricati, prima che il sito si aggiorni
  const m = /^[a-z0-9-]{1,100}\.(jpg|png|webp|pdf)$/.exec(nome || "");
  if (!m) throw new Errore(404, "File non trovato.");
  const r = await github(env, `contents/src/assets/${TIPI[m[1]][0]}/${nome}?ref=${RAMO}`, { grezzo: true });
  const tipo = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" }[m[1]];
  return new Response(r.body, { headers: { "Content-Type": tipo, "Cache-Control": "private, max-age=600", "X-Content-Type-Options": "nosniff" } });
}

async function instrada(richiesta, env) {
  const url = new URL(richiesta.url);
  const via = `${richiesta.method} ${url.pathname.slice(5)}`;
  const pronto = (env.PANNELLO_PASSWORD || "").length >= 16 && !!env.PANNELLO_GITHUB_TOKEN;
  const dentro = pronto && await entrato(richiesta, env);
  if (via === "GET stato") return risposta({ pronto, entrato: dentro });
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
    case "POST esci": return risposta({ entrato: false }, 200, biscotto("", 0));
    case "GET dati": { const commit = await cima(env); return risposta({ commit, dati: await leggiDati(env, commit) }); }
    case "GET storia": return storia(env);
    case "GET esito": return esito(env, url.searchParams.get("commit"));
    case "GET file": return file(env, url.searchParams.get("nome"));
    case "POST pubblica": return pubblica(corpo, env);
    case "POST ripristina": return ripristina(corpo, env);
    default: throw new Errore(404, "Indirizzo non trovato.");
  }
}

export default {
  async fetch(richiesta, env) {
    if (!new URL(richiesta.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(richiesta);
    try {
      return await instrada(richiesta, env);
    } catch (e) {
      if (e instanceof Errore) return risposta({ errore: e.message }, e.stato);
      console.error(e);
      return risposta({ errore: "Qualcosa non ha funzionato. Le modifiche restano in questo browser: riprova tra qualche minuto." }, 500);
    }
  },
};
