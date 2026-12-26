---
titolo: "Casa editrice: carrello per i libri"
stato: accettato
creato: 2026-12-25
aggiornato: 2026-12-25
tag: [decisioni, edizioni, ordini, pagamenti]
sintesi: I libri si ordinano con un carrello e lo stesso pagamento online delle tesi; supera la 0002 solo per i libri.
collegati: [2, 13]
---

# 0014 · Casa editrice: carrello per i libri

## Contesto

La decisione 0002 escludeva il carrello per il timore dei resi. Nelle scelte del 25 dicembre 2026 il titolare chiede il carrello per i libri, con le stesse soluzioni di pagamento del sito delle tesi.

## Decisione

- I libri della casa editrice si ordinano con un carrello; il costo di consegna compare lì.
- Il pagamento sarà quello del sito delle tesi. Finché non è collegato, il carrello prepara l'email dell'ordine.
- Dal carrello si passa alla cassa (`checkout.html`): dati, consegna, fattura, metodo di pagamento e riepilogo. Finché il pagamento non è collegato, la cassa prepara l'email (26 dicembre).
- La 0002 resta valida per il negozio della bottega e per i preventivi.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Una richiesta per email per ogni libro | Scomoda per chi ordina più libri |

## Conseguenze

- ✅ Ordine più rapido, anche con più libri insieme.
- ⚠️ Il diritto di recesso di 14 giorni vale come per ogni vendita a distanza.
- La spedizione dipende dal numero di copie: un importo per un libro, un altro da due in su (`src/data/ordini.json`).
- ⚠️ Manca il collegamento al pagamento.
