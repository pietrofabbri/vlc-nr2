---
titolo: Ambiente di prova con più siti nella stessa repo
stato: accettato
creato: 2026-11-26
aggiornato: 2026-11-26
tag: [decisioni, sito, prova, bottega, istituzioni]
sintesi: Portale di prova con casa editrice, legatoria e bottega, enti e istituzioni in cartelle separate; le tesi restano in rt2; collegamenti solo tra siti di prova.
---

# 0004 · Ambiente di prova con più siti nella stessa repo

## Contesto

Il 16 novembre 2026 il titolare ha chiarito che su GitHub c'è tutto l'ambiente di prova: i siti nuovi si costruiscono e si guardano qui, senza citare i siti attuali. Ha chiesto anche il sito della bottega e quello delle istituzioni.

## Decisione

- Questa repo genera un **portale di prova** e tre siti, ognuno nella sua cartella: `edizioni/`, `bottega/`, `istituzioni/`.
- Ogni sito ha una copia propria degli assets, così potrà spostarsi da solo sul suo dominio (decisione 0003).
- Le **tesi** restano in prova nella repo rt2; il selettore le collega a quella prova.
- I collegamenti tra i siti li calcola `vai()` in `strumenti/build.py` da `src/data/siti.json`: oggi puntano alle prove, domani al campo `url` di ogni sito.
- Email mostrata al clic: `edizioni@` per la casa editrice; per bottega e istituzioni l'indirizzo del catalogo-listino 2026, finché il titolare non decide altrimenti.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Una repo per ogni sito | Più repo da creare e tenere allineate mentre i siti sono ancora in prova |
| Collegare i siti attuali dal selettore | Il titolare non vuole citare i siti attuali nell'ambiente di prova |

## Conseguenze

- ✅ Un solo indirizzo per vedere tutto: il portale di prova.
- ✅ Stile, moduli e selettore comuni; ogni sito ha il suo colore.
- ⚠️ Gli indirizzi delle pagine della casa editrice sono cambiati (ora sotto `edizioni/`).
- ⚠️ Quando un sito andrà sul suo dominio servirà una repo o una pubblicazione separata: la cartella è già autonoma.
