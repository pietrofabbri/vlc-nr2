---
titolo: "Sito enti: disegni al posto dei testi, documenti privati, nomi dei siti"
stato: proposto
creato: 2026-12-24
aggiornato: 2026-12-24
tag: [decisioni, istituzioni, grafica, privacy]
sintesi: "Meno testo e più disegni e GIF, niente segnaposto, documenti privati di serie, nel piè di pagina edizioni e tesi. Resta da rendere privata la repo."
collegati: [0006, 0007]
---

# 0008 · Sito enti: disegni al posto dei testi, documenti privati, nomi dei siti

## Contesto

La prima versione del sito enti e aziende aveva troppo testo e un aspetto da pagina generata. La repo è pubblica: un PDF caricato dal pannello resterebbe leggibile nella cronologia anche dopo averlo tolto.

## Decisione

- **Aspetto**: scaffale di dorsi colorati in home, un disegno «prima e dopo» per ogni servizio, percorso in cinque passi, schema per scegliere come acquistare. Restano i vincoli della decisione 0006: tutto senza grazie, sempre chiaro, niente trame.
- **Disegni e GIF** in codice: `strumenti/disegni.py` (SVG) e `strumenti/gif.py` (quattro GIF con pulsante per fermarle; con «movimento ridotto» restano ferme). Le foto caricate dal pannello prendono il posto dei disegni.
- **Niente segnaposto** nel sito enti: se un dato manca non si mostra, oppure si legge «su preventivo». L'elenco di ciò che manca è nella prima pagina del pannello.
- **Documenti**: ogni PDF è privato finché non si accende «Scaricabile dal sito». Il pannello rifiuta un PDF privato se la repo è pubblica.
- **`dati.js`**, che è pubblico, contiene solo ciò che il sito mostra già; con il pannello collegato è vuoto.
- **Nomi**: il piè di pagina del sito enti elenca questo sito, Volta la carta edizioni e Volta la carta tesi. Il nome Rilegare Tesi non si usa più.
- Il pannello dà del tu; il sito continua a dare del lei.

## Da fare: repo privata

La cambia chi possiede la repo, da *Settings → General → Danger Zone*. L'Action è pronta: salta GitHub Pages e pubblica l'ambiente di prova completo su `voltalacarta-prova.pages.dev`.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Illustrazioni o foto da archivio | Non mostrano i lavori della bottega; i disegni non fingono di essere foto |
| Documenti privati fuori da GitHub | Un servizio in più da mantenere |

## Conseguenze

- ✅ Un servizio nuovo creato dal pannello ha subito un disegno generico.
- ⚠️ Finché la repo è pubblica i documenti privati non si possono caricare.
- ⚠️ Ciò che è già stato pubblico può essere stato copiato: per questo nessun documento riservato è mai stato caricato.
