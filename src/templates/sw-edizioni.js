// Uso senza rete del sito della casa editrice. build.py scrive la versione e l'elenco dei file.
// Con la rete si legge sempre la pagina aggiornata; senza rete si usa la copia salvata.
// Le schede dei libri si salvano quando si aprono: scaricarle tutte subito peserebbe sul telefono.
const COPIA = "vlc-edizioni-__VERSIONE__";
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
    .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("vlc-edizioni-") && n !== COPIA).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function dallaCopia(richiesta) {
  const c = await caches.open(COPIA);
  const url = new URL(richiesta.url);
  const opzioni = { ignoreSearch: true };
  // Cloudflare Pages serve le pagine anche senza «.html»
  const trovata = (await c.match(richiesta, opzioni))
    || (richiesta.mode === "navigate" && ((await c.match(url.pathname + ".html", opzioni)) || (url.pathname.endsWith("/") && (await c.match(url.pathname + "index.html")))));
  if (trovata) return trovata;
  // La pagina di cortesia si apre al suo indirizzo, così i suoi collegamenti funzionano da ogni cartella
  return richiesta.mode === "navigate" ? Response.redirect(new URL("senza-rete.html", self.registration.scope), 302) : Response.error();
}

async function dallaRete(evento) {
  const risposta = await fetch(evento.request);
  if (risposta.ok && evento.request.mode === "navigate" && /\/libri\//.test(evento.request.url)) {
    const copia = risposta.clone();
    evento.waitUntil(caches.open(COPIA).then((c) => salva(c, evento.request.url, copia)));
  }
  return risposta;
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(dallaRete(e).catch(() => dallaCopia(e.request)));
});
