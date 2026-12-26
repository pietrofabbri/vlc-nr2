---
titolo: Materiali delle copertine liberi dal pannello
stato: accettato
creato: 2026-12-26
aggiornato: 2026-12-26
tag: [decisioni, pannello, tesi]
sintesi: Dal pannello si aggiungono, rinominano, nascondono e tolgono i materiali delle copertine per tesi e i loro colori; Leggera e Floreale sono materiali come gli altri
---

# 0022 · Materiali delle copertine liberi dal pannello

## Contesto

Dal pannello si potevano solo accendere e spegnere i colori: i materiali erano fissi. Vittoria chiede di poterli aggiungere e togliere, e di trattare «Leggera» e «Floreale» come materiali.

## Decisione

- Nel sito delle tesi un materiale è una voce di `finiture`: `{id, nome, prezzo, tipo: rigida|leggera, testo, nascosta, campi}`. `id` non cambia e serve a rinominare.
- Un materiale nuovo nasce con `nascosta: true`: può non avere prezzo né colori. Per andare sul sito vuole il prezzo e almeno un colore disponibile.
- Eliminare un materiale toglie anche i suoi colori. Il materiale di `abbinamento.finitura_base_hex` (oggi «Opaco») si rinomina ma non si toglie né si nasconde.
- Un colore nuovo ha codice `CP-` più quattro cifre a caso, mai riusato. La foto va nella repo delle tesi, `src/assets/img/copertine/tesi-cp-….jpg`, con un nome nuovo a ogni cambio.
- I disegni a più colori stanno nel gruppo «Fantasie», creato quando serve.
- «Leggera» e «Floreale» si aggiungono con un clic, senza prezzi né colori inventati.

## Alternative considerate

| Alternativa | Perché scartata |
| --- | --- |
| Tenere `tipologie` (rigida, leggera, floreale) accanto ai materiali | due scelte per chi ordina e due prezzi da incrociare |
| Solo nascondere, mai eliminare | l'elenco si riempie di voci morte |

## Conseguenze

- ✅ Il titolare gestisce da solo materiali, colori, prezzi e foto.
- ⚠️ Il sito delle tesi deve saltare i materiali nascosti e leggere `foto` e `tipo`: va fatto prima di collegare il pannello.
