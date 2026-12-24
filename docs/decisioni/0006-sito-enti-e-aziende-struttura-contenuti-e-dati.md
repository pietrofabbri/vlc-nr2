---
titolo: "Sito enti e aziende: struttura, contenuti e dati"
stato: accettato
creato: 2026-12-24
aggiornato: 2026-12-24
tag: [decisioni, sito, istituzioni, mepa]
sintesi: "Scelte del 23 dicembre 2026: servizi con tre tempi di consegna, acquisti per la PA, configuratore, inoltro all'ufficio acquisti, sempre chiaro e senza grazie, selettore nel piè di pagina."
collegati: [0002, 0003, 0004, 0005]
---

# 0006 · Sito enti e aziende: struttura, contenuti e dati

## Contesto

Il 23 dicembre 2026 sono state compilate le scelte sul sito per enti e aziende. Questa decisione registra quelle applicate alla prova e quelle ancora aperte.

## Decisione

- **Due percorsi di pari peso**, aziende ed enti pubblici. Dove si può comprare sul MePA c'è una tendina che spiega MEPA Light.
- **Menu**: Servizi, Acquisti per la PA, Lavori eseguiti, Preventivo, Chi siamo, Contatti. Le pagine per tipo di ente (`per/`) servono alle ricerche e restano fuori dal menu.
- **Servizi**: una scheda per lavoro con nome MePA, fascia di prezzo, tre tempi di consegna, campione e «Inoltri all'ufficio acquisti». Configuratore per quaderni, agende, diari e album.
- **Dati ufficiali** (codice univoco, CIG, CUP, RUP, PEC) sempre facoltativi nel modulo.
- **Ordine minimo** 200 €, salvo casi particolari. Risposta entro due giorni lavorativi.
- **Aspetto**: tutto senza grazie, sempre chiaro, selettore dei siti solo nel piè di pagina.
- **Nome dei clienti** solo con autorizzazione scritta (`autorizzazione.html`): il silenzio non vale come consenso. Lo stesso vale per l'etichetta con QR nei lavori.
- **Dominio** scelto: `forniturevoltalacarta.it`, da registrare. Fino ad allora `url` in `siti.json` resta vuoto.
- **Robot**: ammessi quelli che cercano, esclusi quelli che addestrano modelli. Mappa del sito e `llms.txt` si generano solo con il dominio definitivo.

I dati mancanti si vedono in prova tra parentesi quadre e non compaiono nel sito pubblico:

| Dato | Dove si scrive |
| --- | --- |
| Prezzi, giorni e codici MePA | `src/data/prezzi.json` |
| Lavori eseguiti e foto | `src/data/lavori.json`, `src/assets/foto/` |
| Codice destinatario, PEC, REA, ATECO, documenti firmati | `src/data/documenti.json` |

Prezzi, foto, lavori, documenti e testi si cambiano dal pannello (decisione 0007).

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Allegati veri nell'email di inoltro | Un collegamento `mailto` non li permette: l'email contiene i collegamenti ai PDF. Dove il dispositivo lo consente c'è «Condivida con i PDF allegati» |
| Pagine create solo per posizionarsi e poi reindirizzare | Google le tratta come spam («doorway pages»): meglio pagine utili come quelle per tipo di ente |

## Conseguenze

- ✅ Un prezzo o un lavoro aggiunto ai dati aggiorna da solo schede, pagine per ente e listino PDF.
- ⚠️ Pagine legali e testi per gli atti sono bozze: vanno controllati da un consulente prima della pubblicazione.
- ⚠️ Con il dominio si attivano invio diretto dei moduli (Resend), Turnstile, conferme e risposte automatiche, statistiche senza cookie, Search Console.
- ⚠️ Da discutere: tono, foto, vecchi indirizzi, velocità, altre parole per le ricerche, recensioni.
