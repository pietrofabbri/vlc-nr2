# Claude · regole di questa repo

Ambiente di prova dei siti di Volta la carta (decisione 0004): portale + casa editrice (`edizioni`), legatoria e bottega (`bottega`), enti e istituzioni (`istituzioni`), ognuno in `src/siti/<slug>/` e pubblicato in `dist/<slug>/`. Le tesi sono in prova nella repo rt2. Ogni sito andrà poi sul suo dominio (decisione 0003). Progetto di voltalacarta; regole generali in `voltalacarta/documentazione`, scelte del titolare nel second brain (`scelte-titolare-2026-11`).

## Spendere pochi token

1. Orientati con `INDICE.md` (una riga per file) o `grep -i "parola" INDICE.md`. Apri solo i file che servono.
2. Non aggiornare a mano indici e tabelle tra i marcatori `<!-- indice:… -->`: lo fa l'Action dopo il push.
3. Clone superficiale: `git clone --depth 1`.

## Regole del sito

- La casa editrice dà del **tu** (`"tono": "tu"` in `siti.json`), come le tesi; bottega ed enti danno del **lei** (decisione 0013).
- Non citare i siti attuali: si collegano solo i siti di prova (`vai()` in `build.py`).
- **Carrello solo per i libri** (decisione 0014): porta alla cassa (`checkout.html`), che prepara un'email finché il pagamento online non è collegato. Negozio e preventivi restano senza carrello (decisione 0002).
- Casa editrice: niente vendite fuori dall'Unione europea; il link «Recedere dal contratto qui» resta visibile in ogni pagina. Dati in `libri-extra.json` (adottati, più richiesti, esauriti, anteprime, accesso aperto) e `ordini.json` (consegna, prezzi di partenza).
- Casa editrice, testi: parole semplici, niente slogan, non insistere sui libri universitari. Foto in `foto-edizioni.json`: quelle con «autore» sono da raccolte libere e non si presentano come lavori o locali nostri.
- Casa editrice, grafica: `src/assets/css/edizioni.css`, caricato dopo `site.css`. Fondo bianco con fasce paglia, verde scuro e amaranto, carte decorate della bottega; passaggi e prezzi in schemi e tabelle; niente ombre o angoli tondi (decisione 0013).
- Nei siti si scrive solo «Volta la carta» (`bottega.nome`); `ragione_sociale` solo nelle pagine legali.
- Telefono ed email mai in chiaro: si usa `rivela(...)` nei template.
- Fuori dall'Unione europea dazi e tasse sono a carico di chi riceve: va detto dove si parla di spedizioni.
- Ogni attività sta nel suo sito: niente pagine della bottega nel sito della casa editrice e viceversa.
- Selettore «I siti di Volta la carta» in cima a ogni pagina: dati in `src/data/siti.json` (menu, piè di pagina, email di ogni sito). Quando un sito passa al suo dominio si scrive `url` lì.
- Dati dei siti: `negozio.json` e `materiali.json` (bottega), `servizi.json` (istituzioni).
- Catalogo dei libri in `src/data/libri.csv` (copia dal second brain), collane in `src/data/collane.json`.
- Anteprima: `python3 strumenti/build.py`, poi apri `dist/index.html` con un server locale.
- Domini temporanei (decisione 0005): casa editrice ed enti su Cloudflare Pages, indirizzi nel campo `anteprima` di `siti.json`, build con `--anteprima`; li pubblica l'Action a ogni push su `main`.

## Regole della repo

- Ciò che si decide in chat → `python3 strumenti/nuova-decisione.py "Titolo" --tag … --sintesi "…"`, poi compila il file.
- Documenti in `docs/`, con frontmatter `titolo`, `stato`, `creato`, `aggiornato`, `tag` (e `sintesi` in una riga).
- Prima del commit: `python3 strumenti/controlla.py`. Messaggi di commit `tipo(ambito): descrizione`.
- Mai segreti o dati sensibili nella repo.
