# Claude · regole di questa repo

Ambiente di prova dei siti di Volta la carta (decisione 0004): portale + casa editrice (`edizioni`), legatoria e bottega (`bottega`), enti e istituzioni (`istituzioni`), ognuno in `src/siti/<slug>/` e pubblicato in `dist/<slug>/`. Le tesi sono in prova nella repo rt2. Ogni sito andrà poi sul suo dominio (decisione 0003). Progetto di voltalacarta; regole generali in `voltalacarta/documentazione`, scelte del titolare nel second brain (`scelte-titolare-2026-11`).

## Spendere pochi token

1. Orientati con `INDICE.md` (una riga per file) o `grep -i "parola" INDICE.md`. Apri solo i file che servono.
2. Non aggiornare a mano indici e tabelle tra i marcatori `<!-- indice:… -->`: lo fa l'Action dopo il push.
3. Clone superficiale: `git clone --depth 1`.

## Regole del sito

- Enti e aziende: si dà del **tu**, seconda persona singolare, o si usa l'infinito (decisione 0011); lo stesso nel pannello e nelle tesi (rt2). Casa editrice e bottega danno ancora del **lei**: nei file condivisi (`base.html`, `macro.html`, `richiesta.js`, `contatti.js`) solo forme neutre.
- Non citare i siti attuali: si collegano solo i siti di prova (`vai()` in `build.py`).
- **Niente carrello**: libri, negozio e preventivi passano da moduli che preparano l'email (decisione 0002).
- Nome: «Volta la carta» (`bottega.nome`). `bottega.ragione_sociale` solo in pagine legali e documenti per gli uffici acquisti (decisione 0017).
- Telefono ed email mai in chiaro: si usa `rivela(...)` nei template.
- Fuori dall'Unione europea dazi e tasse sono a carico di chi riceve: va detto dove si parla di spedizioni.
- Ogni attività sta nel suo sito: niente pagine della bottega nel sito della casa editrice e viceversa.
- Selettore «I siti di Volta la carta» in cima a ogni pagina, tranne nel sito enti e aziende, dove sta solo nel piè di pagina (decisione 0006): dati in `src/data/siti.json` (menu, piè di pagina, email di ogni sito). Quando un sito passa al suo dominio si scrive `url` lì.
- Dati dei siti: `negozio.json` e `materiali.json` (bottega); `forniture.json`, `prezzi.json`, `lavori.json`, `documenti.json`, `enti.json`, `servizi.json`, `testi.json`, `avviso.json`, `prodotti.json` (legatoria per le aziende), `configuratore.json` (materiali e formati) (istituzioni).
- Pannello del titolare (decisione 0007) in `src/pannello/`: scrive su `main` i file di dati qui sopra, `bottega.json` e le foto. Prima di modificarli `git pull`; se cambia la forma di un dato si aggiornano anche `pannello.js` e `_worker.js`. Le spiegazioni «i» e la pagina «Aiuto» sono in `guida.js`: a ogni voce nuova o cambiata si scrive o si aggiorna la sua (parole semplici, casi particolari, solo cose vere).
- Enti e aziende: prezzi, codici e lavori mancanti non si inventano e non si segnalano nelle pagine: si legge «su preventivo» o niente, e il pannello li elenca (decisione 0008). Aspetto formale (decisione 0009, stile in `enti.css`): bianco, un solo blu, angoli vivi, schemi al tratto, niente icone; il colore lo portano le foto. Poco testo e foto grandi (decisione 0010): i dettagli stanno nelle tendine. Le foto in `src/assets/prova/` sono vere ma provvisorie, da raccolte libere: solo in prova, dichiarate nella barra in cima, mai nel sito pubblico. I 14 lavori in `lavori.json` sono veri, dall'archivio del titolare: dati solo dai nomi dei file, niente aggiunte (decisione 0011). Documenti privati salvo `pubblico: true`. Nome di un cliente solo con autorizzazione scritta.
- Enti e aziende, decisione 0012: prodotti con `confermato: false` solo in prova; ordine per le aziende in `testi.json` → `aziende.prima`; anteprima del configuratore in `configuratore.js`, scene già calcolate in `src/assets/libro/`.
- Per pubblicare il pannello vuole la password, controllata da `_worker.js`; solo all'indirizzo di anteprima, senza password né token, si apre liberamente (decisione 0019): segreto `PANNELLO_PASSWORD`, mai scritto altrove.
- Pannello unico per i tre siti (decisione 0016): scrive anche `libri.csv`, `collane.json`, `libri-extra.json`, `ordini.json` e, nella repo `rt-nr2`, `src/data/catalogo.json`. Anteprima con le tesi: `DATI_TESI=<catalogo.json> python3 strumenti/build.py`.
- Ordine, campi e sezioni liberi (decisione 0021): `campi: [{nome, valore}]` su servizi, prodotti, lavori, collane (libri in `libri-extra.json` → `campi`), ordini in `testi.json` (`aziende.prima`, `pa.prima`, `home.in_evidenza`, `home.lavori`), sezioni in `src/data/sezioni.json`, inserite da `build.py` nelle pagine già pronte.
- Materiali delle copertine per tesi (decisione 0022): `finiture` con `id`, `tipo`, `testo`, `nascosta`; foto dei colori caricate nella repo delle tesi.
- Catalogo dei libri in `src/data/libri.csv`: si gestisce dal pannello, non si ricopia più dal second brain. Collane in `src/data/collane.json`.
- Anteprima: `python3 strumenti/build.py`, poi apri `dist/index.html` con un server locale.
- Domini temporanei (decisione 0005): casa editrice ed enti su Cloudflare Pages, indirizzi nel campo `anteprima` di `siti.json`, build con `--anteprima`; li pubblica l'Action a ogni push su `main`.

## Regole della repo

- Ciò che si decide in chat → `python3 strumenti/nuova-decisione.py "Titolo" --tag … --sintesi "…"`, poi compila il file.
- Documenti in `docs/`, con frontmatter `titolo`, `stato`, `creato`, `aggiornato`, `tag` (e `sintesi` in una riga).
- Prima del commit: `python3 strumenti/controlla.py`. Messaggi di commit `tipo(ambito): descrizione`.
- Mai segreti o dati sensibili nella repo.
