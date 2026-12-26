---
titolo: Un solo pannello per i tre siti
stato: proposto
creato: 2026-12-25
aggiornato: 2026-12-26
tag: [decisioni, pannello, edizioni, tesi]
sintesi: Il pannello del titolare gestisce aziende ed enti, casa editrice e tesi; catalogo dei libri e prezzi delle tesi si cambiano da lì
---

# 0016 · Un solo pannello per i tre siti

## Contesto

Casa editrice e tesi cambiano spesso dati propri: libri adottati nei corsi, spedizioni, prezzi, colori finiti, chiusure. Vittoria ha chiesto il pannello di gestione per i tre siti, al posto delle email (25 dicembre 2026).

## Decisione

- **Un pannello, una password**: il sito si sceglie in alto e a lato compaiono solo le sue voci (dal 26 dicembre 2026); una sola «Pubblica», versioni separate per archivio.
- **Casa editrice**: `libri.csv`, `collane.json` (direzione e descrizione), `libri-extra.json` (libri dei corsi, che aprono il catalogo, ed esauriti), `ordini.json` (spedizione e prezzi per pubblicare). Il pagamento online non si accende da qui.
- **Tesi**: `src/data/catalogo.json` di `rt-nr2`: prezzi, colori disponibili, chiusure, tempi. Le fasce di stampa restano fisse.
- **Dati non ancora presenti**: se manca un file o l'accesso alla repo delle tesi, quella sezione lo dice e il resto funziona.
- **Prima pubblicazione annullabile**: «Versioni» mostra anche com'era il sito prima del pannello.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Un pannello per ogni sito | Tre password e tre posti da ricordare |
| Modifiche chieste per email | Scartata da Vittoria |

## Conseguenze

- ✅ Il titolare aggiorna da solo tutti e tre i siti.
- ⚠️ Il token deve valere per `vlc-nr2` e per `rt-nr2`.
- ⚠️ `libri.csv` e il catalogo delle tesi non vanno più ricopiati da second brain e Registro VLC: si perderebbero le modifiche fatte dal pannello.
- ⚠️ Restano fuori i PDF di anteprime e accesso aperto.
