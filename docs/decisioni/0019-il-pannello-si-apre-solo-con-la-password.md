---
titolo: Il pannello si apre solo con la password
stato: proposto
creato: 2026-12-26
aggiornato: 2026-12-26
tag: [decisioni, pannello, sicurezza]
sintesi: Cloudflare controlla la password prima di mostrare il pannello; in prova, finché non può pubblicare, si apre senza
---

# 0019 · Il pannello si apre solo con la password

## Contesto

Vittoria vuole il pannello online e protetto da una password (26 dicembre 2026). Fino a quel giorno il pannello in prova si apriva senza.

## Decisione

- Il controllo sta in `_worker.js`, su Cloudflare: prima della password non arrivano né pagina né dati. Vale anche per l'indirizzo di anteprima.
- La password è il segreto `PANNELLO_PASSWORD` della repo; l'Action lo passa a Cloudflare. Mai nel codice, nei documenti o nei log.
- **In prova si apre senza password** (richiesta di Vittoria, 26 dicembre 2026): solo all'indirizzo di anteprima e solo se mancano sia la password sia il token, quindi quando non può scrivere nulla. Con il token e senza password, e sull'indirizzo principale, resta chiuso.
- Almeno 10 caratteri per aprire il pannello in prova; almeno 16, più il token di GitHub, per pubblicare.
- Sull'indirizzo di anteprima il token non arriva: da lì non si pubblica.
- Su GitHub Pages il pannello non c'è, perché lì nessuno può chiedere la password.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Password controllata dalla pagina | Si aggira leggendo il codice |
| Cloudflare Access con codice via email | Più sicuro, ma richiede di configurare l'account; si può aggiungere dopo |

## Conseguenze

- ✅ Senza password nessuno può cambiare i siti.
- ⚠️ In prova chi conosce l'indirizzo vede il pannello: contiene solo dati già pubblici.
- ⚠️ Dopo ogni tentativo sbagliato c'è un'attesa, ma non un blocco: serve una password lunga prima di collegare la pubblicazione.
