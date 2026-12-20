---
titolo: Domini temporanei su Cloudflare Pages per i tre siti
stato: accettato
creato: 2026-12-20
aggiornato: 2026-12-20
tag: [decisioni, hosting, cloudflare, staging]
sintesi: Tesi, casa editrice ed enti si provano ciascuno su un proprio indirizzo pages.dev, pubblicato dalle Action; GitHub Pages resta l'ambiente di prova completo.
collegati: [0003, 0004]
---

# 0005 · Domini temporanei su Cloudflare Pages per i tre siti

## Contesto

Il 20 dicembre 2026 si è deciso di costruire tre siti: **tesi e legatoria** (repo rt-nr2), **casa editrice** e **enti e aziende** (questa repo, cartelle `edizioni/` e `istituzioni/`). Lo sviluppo avviene sull'account GitHub di Pietro Fabbri; i siti definitivi andranno sull'account voltalacarta e sui propri domini (decisione 0003). Per provarli come siti separati, prima di avere i domini, serve un indirizzo temporaneo per ciascuno.

## Decisione

- Ogni sito ha un progetto su **Cloudflare Pages** (piano gratuito) con un indirizzo `pages.dev`:
  - tesi e legatoria: `https://voltalacarta-tesi.pages.dev/` (repo rt-nr2);
  - casa editrice: `https://voltalacarta-edizioni.pages.dev/`;
  - enti e aziende: `https://voltalacarta-enti.pages.dev/`.
- La pubblicazione è automatica: l'Action «Pubblica lo staging», a ogni push su `main`, genera i siti con `build.py --anteprima` e li carica con Wrangler. Servono i segreti `CLOUDFLARE_API_TOKEN` (permesso *Cloudflare Pages: Edit*) e `CLOUDFLARE_ACCOUNT_ID`; senza, il passo viene saltato con un avviso.
- Gli indirizzi stanno in `src/data/siti.json`, campo `anteprima`. I collegamenti tra i siti puntano lì; i siti senza indirizzo temporaneo (bottega) e il portale puntano all'ambiente di prova completo su GitHub Pages (`prova_portale`).
- I siti temporanei restano in prova: avviso di staging visibile e `robots.txt` che esclude i motori di ricerca.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Solo GitHub Pages | Un solo indirizzo per repo: i siti non si provano come siti separati. |
| Progetti Pages collegati direttamente a GitHub dal pannello di Cloudflare | Richiede l'accesso di Cloudflare alle repo e una configurazione di build per ogni progetto; con l'Action la build resta una sola e documentata qui. |
| Tre repo separate da subito | Rimandato al passaggio sull'account voltalacarta. |

## Conseguenze

- ✅ Ogni sito si prova da solo, con il suo indirizzo, come sarà sul dominio definitivo.
- ✅ Passare al dominio definitivo richiede solo di collegarlo al progetto Cloudflare e di scrivere `url` in `siti.json`.
- ⚠️ Se un nome `pages.dev` è già occupato, Cloudflare aggiunge un suffisso: in quel caso va corretto il campo `anteprima`.
