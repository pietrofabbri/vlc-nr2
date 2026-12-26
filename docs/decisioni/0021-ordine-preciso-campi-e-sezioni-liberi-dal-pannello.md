---
titolo: Ordine preciso, campi e sezioni liberi dal pannello
stato: accettato
creato: 2026-12-26
aggiornato: 2026-12-26
tag: [decisioni, pannello, contenuti]
sintesi: Dal pannello ogni elenco si ordina con il numero del posto, ogni articolo può avere campi in più e ogni pagina sezioni aggiunte, nei tre siti.
---

# 0021 · Ordine preciso, campi e sezioni liberi dal pannello

## Contesto

Nel pannello le voci si spostavano solo di un posto alla volta e ogni articolo aveva campi fissi. Vittoria chiede più libertà nell'ordine degli articoli e nell'aggiungere campi, nei tre siti, senza togliere nulla di ciò che c'è e con tante spiegazioni.

## Decisione

- **Ordine**: ogni elenco ha il numero del posto da scrivere, oltre a frecce, trascinamento e riordino in un colpo. Hanno un ordine proprio: aziende, enti, servizi e lavori della pagina iniziale, libri in cima al catalogo, libri della pagina iniziale, libri di ogni collana, finiture e colori delle tesi.
- **Campi in più**: coppie nome e valore (`campi`) su servizi, prodotti, lavori, libri, collane, finiture e colori. Senza valore non si vedono.
- **Sezioni aggiunte**: titolo, testo, foto, campi e collegamento interno, nella pagina e nel punto scelti. `src/data/sezioni.json` per i siti di questa repo, `sezioni` in `catalogo.json` per le tesi.
- Tutto è testo semplice e i collegamenti sono solo interni: il pannello non può rompere le pagine.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Editor libero delle pagine | Permette di rompere l'aspetto e l'accessibilità del sito |
| Un solo ordine per tutte le pagine | Aziende, enti e pagina iniziale hanno bisogno di precedenze diverse |

## Conseguenze

- ✅ Il titolare aggiunge dati e parti nuove senza toccare il codice.
- ⚠️ Il punto di una sezione è il titolo della parte che la segue: se quel titolo cambia, la sezione va in fondo alla pagina.
- ⚠️ I campi aggiunti sono pubblici: niente recapiti né nomi di clienti senza permesso.
