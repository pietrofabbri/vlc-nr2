---
titolo: "Sito enti: aspetto formale e fotografie della bottega"
stato: proposto
creato: 2026-12-24
aggiornato: 2026-12-24
tag: [decisioni, istituzioni, grafica, foto]
sintesi: "Impaginazione sobria da relazione, un solo blu, schemi al tratto. Il calore lo danno le foto: per ora 18 immagini di prova generate, sempre dichiarate, mai nel sito pubblico."
collegati: [0006, 0008]
---

# 0009 · Sito enti: aspetto formale e fotografie della bottega

## Contesto

I disegni e i colori della decisione 0008 davano ancora l'impressione di una pagina generata. Serve un sito più formale, con schemi chiari, e il calore di fotografie della bottega.

## Decisione

- **Aspetto**: bianco, inchiostro e un solo blu (#26466D), carattere Libre Franklin, angoli vivi, filetti sottili. Titolo a sinistra e contenuto a destra, come in una relazione. Niente icone, dorsi colorati o disegni di prodotto. Sostituisce la parte sull'aspetto della decisione 0008; restano i vincoli della 0006.
- **Schemi al tratto**, in HTML e CSS: chi fa che cosa dalla richiesta alla consegna, la domanda sul MePA, i tre tempi, le parti di un volume numerate sulla fotografia. Tre GIF: ordine sul MePA, inoltro, ricezione all'ufficio acquisti.
- **Foto di prova** (sostituite da foto vere, decisione 0010): 18 scene in 3D generate al computer, in `src/assets/prova/`, descritte e assegnate in `src/data/foto-prova.json`. Portano la scritta «Immagine di prova». Il sito pubblico (`--produzione`) non le contiene.
- Una foto vera caricata dal pannello su un servizio prende il posto di quella di prova.

## Foto da valutare per la bottega

| Foto | Dove |
| --- | --- |
| Banco di lavoro con volumi e attrezzi | Apertura della pagina iniziale |
| Libri sociali; volumi di delibere | Percorsi «aziende» ed «enti» nella pagina iniziale, e le loro schede |
| Cucitura, campioni, pressa, scatola pronta | «In laboratorio», pagina iniziale e Chi siamo |
| Un volume da solo, di tre quarti | «Com'è fatto un volume», in Lavori eseguiti |
| Un lavoro finito per ogni servizio | Scheda del servizio ed elenco Servizi |
| Mani al lavoro, facciata, banco con un cliente | Solo dal vero: Chi siamo e Contatti |

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Foto da archivio | Non sono della bottega e si riconoscono |
| Immagini di prova senza scritta | Farebbero passare per veri lavori mai eseguiti |

## Conseguenze

- ✅ Si decide che cosa fotografare guardando le pagine già composte.
- ⚠️ Finché mancano le foto vere il sito pubblico avrebbe pagine senza immagini: prima del lancio servono almeno banco, laboratorio e i servizi principali.
