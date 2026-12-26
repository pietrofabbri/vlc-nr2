---
titolo: "Volta la carta edizioni (nuovo sito)"
stato: attivo
creato: 2026-11-06
aggiornato: 2026-11-06
tag: [progetto]
sintesi: "Nuovo sito della casa editrice Volta la carta: catalogo dei libri, collane, pubblicare con noi, ordini per email."
---

# Volta la carta edizioni (nuovo sito)

Nuovo sito della casa editrice Volta la carta, via Voltapaletto 25, Ferrara. Solo la casa editrice: le tesi sono nella repo [rt-nr2](https://github.com/pietrofabbri/rt-nr2); legatoria, negozio e altre attività avranno domini propri.

## Dove trovare cosa

| Cosa | Dove |
| --- | --- |
| Documentazione del progetto | [`docs/`](docs/README.md) |
| Decisioni del progetto | [`docs/decisioni/`](docs/decisioni/README.md) |
| Mappa compatta di tutti i file (anche per Claude) | `INDICE.md`, generato da solo |
| Regole generali di Volta la carta | [documentazione](https://github.com/voltalacarta/documentazione) |

## Il sito

| Cosa | Dove |
| --- | --- |
| Pagine di ogni sito | `src/siti/<edizioni·bottega·istituzioni>/*.html`, modelli Jinja che estendono `src/templates/base.html` |
| Portale di prova e pagina 404 | `src/templates/portale.html`, `src/templates/404.html` |
| Scheda di ogni libro | `src/templates/libro.html`, una pagina per ISBN in `dist/libri/` |
| Catalogo dei libri | `src/data/libri.csv` |
| Collane e dati della sede | `src/data/*.json` |
| Selettore dei siti di Volta la carta (indirizzi da cambiare quando arrivano i domini) | `src/data/siti.json` |
| Enti e aziende: servizi, prezzi, lavori eseguiti, documenti | `src/data/forniture.json`, `prezzi.json`, `lavori.json`, `documenti.json`, `testi.json`, `avviso.json` |
| Pannello del titolare e suo servizio | `src/pannello/`, `src/pannello/_worker.js` |
| Enti e aziende: aspetto, foto di prova e GIF | `src/assets/css/enti.css`, `src/data/foto-prova.json`, `src/assets/prova/`, `strumenti/gif.py` |
| Generatore, e PDF per gli uffici acquisti | `strumenti/build.py`, `strumenti/documenti.py` (`pip install jinja2 markupsafe reportlab`) |

## Come si lavora

- Apri la repo in un Codespace: *Code* → *Codespaces* → *Create codespace on main*.
- Una decisione nuova: `python3 strumenti/nuova-decisione.py "Titolo"`, poi compila il file.
- Ogni push su `main` pubblica l'ambiente di prova su GitHub Pages: portale nella radice, poi `edizioni/`, `bottega/`, `istituzioni/`.
