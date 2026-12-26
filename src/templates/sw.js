// Uso senza rete del sito per enti e aziende. build.py scrive la versione e l'elenco dei file.
// Con la rete si legge sempre la pagina aggiornata; senza rete si usa la copia salvata.
const COPIA = "vlc-enti-__VERSIONE__";
const FILE = __FILE__;

// Cloudflare Pages rimanda da «pagina.html» a «pagina»: una risposta arrivata da un rimando
// non si può usare per aprire una pagina, quindi se ne salva una copia pulita.
async function salva(c, indirizzo, risposta) {
  if (!risposta.ok) return;
  await c.put(indirizzo, risposta.redirected ? new Response(await risposta.blob(), { headers: risposta.headers }) : risposta);
}

self.addEventListener("install", (e) => {
  // Un file che non arriva non deve impedire di salvare gli altri
  e.waitUntil(caches.open(COPIA).then((c) => Promise.allSettled(FILE.map((f) => fetch(f, { cache: "no-cache" }).then((r) => salva(c, f, r))))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("vlc-enti-") && n !== COPIA).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function dallaCopia(richiesta) {
  const c = await caches.open(COPIA);
  const url = new URL(richiesta.url);
  const opzioni = { ignoreSearch: true };
  // Cloudflare Pages serve le pagine anche senza «.html»
  return (await c.match(richiesta, opzioni))
    || (richiesta.mode === "navigate" && ((await c.match(url.pathname + ".html", opzioni)) || (await c.match("index.html"))))
    || Response.error();
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || /\/(pannello|api)\//.test(url.pathname)) return;
  e.respondWith(fetch(e.request).catch(() => dallaCopia(e.request)));
});
