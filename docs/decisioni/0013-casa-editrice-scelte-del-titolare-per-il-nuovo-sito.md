---
titolo: "Casa editrice: scelte del titolare per il nuovo sito"
stato: accettato
creato: 2026-12-25
aggiornato: 2026-12-25
tag: [decisioni, edizioni, ux, contenuti]
sintesi: Sito in tu, menu a cinque voci, catalogo a elenco, prezzi da 700 €, niente extra UE, stile chiaro senza grazie; punti aperti elencati.
collegati: [0003, 0005]
---

# 0013 · Casa editrice: scelte del titolare per il nuovo sito

## Contesto

Il titolare ha compilato la pagina decisionale del sito della casa editrice (92 decisioni, 25 dicembre 2026). La maggior parte di chi visita il sito è uno studente che cerca un libro; gli autori sono pochi.

## Decisione

- **Tono:** tu, professionale e sobrio, «noi della bottega».
- **Menu:** Libri, Pubblica con noi, Come ordinare, Chi siamo, Contatti; ricerca dei libri in testata.
- **Pagina iniziale:** ricerca in alto e due porte (cerco un libro, voglio pubblicare); novità, nessuna sezione di notizie né newsletter.
- **Catalogo:** elenco con copertina piccola; filtri per collana, anno e «adottato nei corsi».
- **Scheda del libro:** citazione APA, BibTeX e RIS; dati per Google Scholar; anteprima e accesso aperto quando ci sono i file.
- **Pubblica con noi:** per tipo di libro, da 700 €, libro pronto entro una settimana lavorativa dal «visto, si stampi»; il preventivo per l'ufficio acquisti si chiede sul sito per enti; guida ai fondi con schema.
- **Vendite:** solo Italia e Unione europea; nessuna copia saggio per i docenti.
- **Aspetto:** contemporaneo, verde scuro, caratteri senza grazie, sempre chiaro.
- **Dominio:** edizionivoltalacarta.it, da registrare.
- **Dati fissi** (pagina «Dati fissi e scelte dei tre siti», 25 dicembre):
  - email: quella attuale (in `siti.json`), poi una casella «info» sul dominio nuovo;
  - prefisso ISBN attuale 979-12-82440 (i libri precedenti ne usano altri);
  - librerie: ordini diretti, senza distributore, con sconto riservato; la percentuale non si scrive sul sito;
  - spedizione da 6 a 10 € in Italia, da 15 a 20 € nell'Unione europea;
  - pagamento con gli stessi metodi del sito delle tesi, quando sarà attivo;
  - il sito non dice che tutto è stampato e rilegato in bottega: tirature grandi e cucitura a filo refe si fanno fuori;
  - proposte valutate dall'editore, con risposta entro 2 giorni; la parte a carico dell'autore si decide proposta per proposta.

- **Testi e foto** (26 dicembre): parole semplici, frasi brevi, niente slogan; il sito non insiste sui libri universitari e parla anche di saggi, storia locale, narrativa e poesia. La pagina «casa editrice universitaria a Ferrara» diventa «Casa editrice a Ferrara». Foto in `src/data/foto-edizioni.json`: lavori della legatoria dall'archivio, scene di lettura e lavoro da Pexels, mai presentate come nostre.
- **Nome** (26 dicembre): nei siti si scrive solo «Volta la carta». La denominazione completa dell'impresa resta nelle pagine legali, dove va indicato chi vende e chi tratta i dati.
- **Grafica** (26 dicembre): via riquadri, angoli tondi, ombre e copertine finte. Verde scuro pieno in testata e piede; in apertura la foto accanto a titolo e ricerca, come chiesto da Vittoria; un solo carattere, Archivo, con titoli di misura normale; niente numeri giganti, righe tra una voce e l'altra o titoli a domanda; sotto la foto uno scaffale con i dorsi dei libri del catalogo; elenco come nei cataloghi stampati; ogni collana ha il colore di una tela da legatoria (`TELE` in `build.py`). Stili in `src/assets/css/edizioni.css`. Quando arrivano le copertine vere prendono il posto dei dorsi.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Dare del lei | Il pubblico principale sono gli studenti |
| Casi di libri pubblicati, kit per docenti, newsletter | Scartati dal titolare |

## Conseguenze

- ✅ Il sito parla prima a chi compra un libro, poi a chi pubblica.
- **Risposte successive del titolare (25 dicembre):** si parte da 700 €; il libro da 2.500 € comprende 100 copie, accesso aperto e DOI, senza e-book; i libri più richiesti sono quelli adottati nei corsi e li aggiorna il titolare; per i tre siti c'è un pannello di gestione unico.
- ⚠️ Da chiarire: con quale criterio si passa dal costo di spedizione minimo al massimo. Finché manca, il carrello mostra l'intervallo.
- ⚠️ Da fornire: copertine, anteprime, PDF ad accesso aperto con licenza, comitati scientifici.
- ⚠️ Rimandati: moduli con invio diretto (Resend, Turnstile), Registro in automatico, DOI, editor dei testi, avviso di chiusura con risposta automatica, elenchi esterni (Google Libri, OPAC, Merchant Center).
- ⚠️ Pagine legali in bozza, da far verificare. La funzione di recesso online deve essere ben visibile (art. 54-bis del Codice del consumo): resta in ogni pagina.
