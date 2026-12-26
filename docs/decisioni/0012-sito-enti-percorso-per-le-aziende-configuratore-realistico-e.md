---
titolo: Sito enti, percorso per le aziende, configuratore realistico e pannello ampliato
stato: proposto
creato: 2026-12-25
aggiornato: 2026-12-25
tag: [decisioni, sito, enti, pannello]
sintesi: Le aziende vedono prima i prodotti di legatoria adatti; il configuratore veste un libro simulato con le foto dei materiali veri; il pannello si amplia.
---

# 0012 · Sito enti, percorso per le aziende, configuratore realistico e pannello ampliato

## Contesto

Chi arriva da un'azienda vedeva gli stessi servizi di un comune. L'anteprima di quaderni e album era un rettangolo colorato. Nel pannello mancavano i prodotti di legatoria e la gestione dei materiali.

## Decisione

- **Percorso aziende**: chi apre «Per le aziende», o sceglie «Mostra prima per: Aziende», trova in testa i prodotti più adatti, anche in home, servizi e preventivo. La scelta resta nel browser fino alla chiusura della scheda (`sessionStorage`), dichiarata nella pagina cookie. Niente viene nascosto agli altri.
- **Prodotti di legatoria** in `src/data/prodotti.json`, dall'archivio prodotti del titolare. Con `confermato: false` si vedono solo in prova. L'ordine è in `testi.json`, `aziende.prima`, e vale per servizi e prodotti insieme.
- **Configuratore**: scene di libro calcolate con Blender (`src/assets/libro/`: luce, riflessi, sagome e griglia), vestite nel browser da `configuratore.js` con le foto dei campioni veri. Dorso a contrasto, angoli, elastico, impressione, logo, interno. Sulle carte molto disegnate propone la scritta su un'etichetta a contrasto (da confermare con il titolare). Il logo non lascia il dispositivo.
- **Materiali** in `src/data/configuratore.json` (prima in `testi.json`): foto quadrata del campione, larghezza vera in cm, superficie.
- **Pannello**: sezioni «Quaderni, doni e aziende» e «Configuratore», ricerca, prezzi e giorni cambiati in blocco, foto caricate dall'elenco, collegamenti alla pagina sul sito.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Modello 3D interattivo nel browser | Più pesante, lento sui telefoni, meno curato nella luce |
| Una foto per ogni combinazione | Migliaia di scatti, da rifare a ogni nuovo materiale |

## Conseguenze

- ✅ Un materiale nuovo si aggiunge dal pannello con una sola foto.
- ⚠️ Forma e luce del libro sono simulate: la pagina lo dice e il campione resta il riferimento.
- ⚠️ I prodotti vanno confermati dal titolare prima del lancio.
