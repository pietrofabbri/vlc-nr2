---
titolo: "Pannello del titolare per il sito enti e aziende"
stato: accettato
creato: 2026-12-24
aggiornato: 2026-12-24
tag: [decisioni, sito, istituzioni, pannello]
sintesi: "Il titolare aggiorna servizi, prezzi, foto, lavori, documenti, testi e orari da un pannello con password; ogni pubblicazione è un commit. I dati che non cambiano restano fuori dal pannello."
collegati: [0005, 0006]
---

# 0007 · Pannello del titolare per il sito enti e aziende

## Contesto

Prezzi, foto, lavori e testi cambiano spesso e chi li aggiorna non usa GitHub. L'editor previsto nella decisione 0006 (`.pages.yml`) mostrava i dati così come sono nei file: poco chiaro, e senza foto, listino e avvisi.

## Decisione

- **Pannello** in `src/pannello/`, pubblicato in `/pannello/` del sito enti e aziende. Sostituisce `.pages.yml`.
- **Si cambia dal pannello**: servizi, prezzi, foto, lavori eseguiti, documenti, testi delle pagine, orari, avviso di chiusura.
- **Non si cambia dal pannello**: ragione sociale, partita IVA, codice destinatario, PEC, REA, ATECO, MePA, dominio. Si scrivono una volta in `bottega.json`, `documenti.json` e `siti.json`.
- **Pubblicazione**: `_worker.js` (Cloudflare Pages, solo `/api/*`) salva tutto in un commit su `main`, con messaggio «Pannello: …»; l'Action rigenera il sito. Ogni versione si può ripristinare.
- **Accesso** con una password; la sessione dura 12 ore.
- Senza segreti, e nelle anteprime, il pannello funziona **in prova**: le modifiche restano nel browser.

| Segreto della repo su GitHub | Che cos'è |
| --- | --- |
| `PANNELLO_PASSWORD` | Password del pannello: almeno 10 caratteri per aprirlo in prova, almeno 16 per pubblicare (decisione 0019) |
| `PANNELLO_GITHUB_TOKEN` | Token limitato a questa repo: Contents in scrittura, Actions in lettura |

L'Action li passa a Cloudflare a ogni pubblicazione.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Pages CMS | Mostra la struttura dei file, richiede un accesso GitHub, niente listino unico né avviso con un clic |
| Database esterno | Un servizio in più da mantenere; con i commit la cronologia e i ritorni indietro ci sono già |

## Conseguenze

- ✅ Le foto si rimpiccioliscono nel browser e perdono i dati dello scatto, posizione compresa.
- ✅ Due modifiche alla stessa sezione da due computer non si sovrascrivono: la seconda viene fermata.
- ⚠️ La repo è pubblica: il nome di un cliente senza autorizzazione viene cancellato prima di salvare, e un PDF caricato resta nella cronologia anche dopo averlo tolto.
- ⚠️ Il token scade: quando succede il pannello lo dice e va rinnovato.
- ⚠️ Gli orari valgono per tutti i siti.
- ⚠️ La risposta automatica alle email arriverà nel pannello con dominio e Resend.
