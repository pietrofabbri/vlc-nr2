#!/usr/bin/env python3
"""Genera le GIF esplicative del sito enti e aziende (src/assets/img/*.gif, con l'ultimo fotogramma in .png).

    python3 strumenti/gif.py <file woff2 variabile di Libre Franklin>

Serve solo quando cambia un'animazione: i file prodotti stanno nella repo. Usa Pillow, e Playwright per Node.
Ogni animazione è una lista di (fotogramma SVG 960x600, durata in ms). Un solo blu su bianco, angoli vivi, come il sito.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from html import escape
from pathlib import Path

from PIL import Image

IMMAGINI = Path(__file__).resolve().parent.parent / "src" / "assets" / "img"
PASSI = 7  # fotogrammi di ogni movimento
BLU, INCHIOSTRO, TENUE, RIGA, GRIGIO = "#26466D", "#16202C", "#4B5663", "#C9CED4", "#F2F4F6"


def testo(x, y, t, s=20, c=INCHIOSTRO, ancora="start", peso=400) -> str:
    return f'<text x="{x}" y="{y}" font-size="{s}" fill="{c}" text-anchor="{ancora}" font-weight="{peso}">{escape(str(t))}</text>'


def rett(x, y, w, h, c="#fff", bordo="", spesso=1.5) -> str:
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"' + (f' stroke="{bordo}" stroke-width="{spesso}"' if bordo else "") + "/>"


def segno(x, y, r=9, c=BLU) -> str:
    return f'<path d="M{x - r} {y}l{r * .7} {r * .7} {r * 1.25}-{r * 1.45}" fill="none" stroke="{c}" stroke-width="3"/>'


def dolce(i: int) -> float:
    t = i / PASSI
    return t * t * (3 - 2 * t)


def tra(a, b, t):
    return a + (b - a) * t


def scena(dentro: str, passo: int, totale: int, didascalia: str) -> str:
    return rett(0, 0, 960, 600, GRIGIO) + dentro + rett(0, 536, 960, 64) + rett(0, 535, 960, 1.5, RIGA) + rett(0, 534, 960 * passo / totale, 3, BLU) + testo(28, 576, f"{passo} di {totale}", 21, TENUE) + testo(118, 576, didascalia, 23, peso=600)


def muovi(disegna, *resto) -> list:
    """Un movimento da 0 a 1; l'ultimo fotogramma resta fermo il tempo di leggere."""
    return [(scena(disegna(dolce(i)), *resto), 70 if i < PASSI else 2100) for i in range(1, PASSI + 1)]


def schermo(dentro: str, titolo: str) -> str:
    return rett(100, 36, 760, 464, "#fff", RIGA) + rett(100, 36, 760, 50, BLU) + testo(124, 68, titolo, 20, "#fff", peso=500) + dentro


def cursore(x, y) -> str:
    return f'<path d="M{x} {y}l0 34 9-8 7 15 7-3-7-14 12-1z" fill="{INCHIOSTRO}" stroke="#fff" stroke-width="2"/>'


def bottone(x, y, w, t, c=BLU) -> str:
    return rett(x, y, w, 50, c) + testo(x + w / 2, y + 32, t, 20, "#fff", "middle", 600)


def campo(y, nome, valore, t=1.0) -> str:
    return testo(150, y + 32, nome, 20, TENUE) + rett(340, y, 470, 50, "#fff", "#7C858E") + testo(358, y + 32, valore[:round(len(valore) * t)], 21) + (segno(786, y + 26) if t == 1 else "")


def film_mepa(piva: str) -> list:
    tit = "Acquisti in rete, esempio semplificato"
    cerca = lambda t: schermo(testo(150, 156, "Cerca un fornitore", 27, peso=600) + rett(150, 188, 470, 56, "#fff", BLU, 2) + testo(170, 224, piva[:round(len(piva) * t)], 23) + bottone(636, 191, 174, "Cerca") + testo(150, 280, "Partita IVA o ragione sociale", 19, TENUE), tit)  # noqa: E731

    def trova(t):
        riga = lambda y, a, b, c, p=400, col=INCHIOSTRO: testo(166, y, a, 20, col, peso=p) + testo(446, y, b, 20, col, peso=p) + testo(640, y, c, 20, col, peso=p)  # noqa: E731
        return schermo(testo(150, 146, "1 fornitore trovato", 27, peso=600) + riga(196, "Fornitore", "Sede", "Partita IVA", 400, TENUE) + rett(150, 212, 660, 1.5, INCHIOSTRO)
                       + rett(150, 218, 660, 62, "#DCE6F2" if t > .5 else "#fff") + riga(256, "Volta la carta", "Ferrara", piva, 600) + rett(150, 282, 660, 1.5, RIGA) + cursore(tra(780, 600, t), tra(440, 252, t)), tit)

    def scegli(t):
        def riga(y, a, d, si):
            return rett(150, y, 660, 86, "#DCE6F2" if si else "#fff", BLU if si else RIGA, 2) + f'<circle cx="184" cy="{y + 43}" r="11" fill="#fff" stroke="{BLU}" stroke-width="2"/>' + (f'<circle cx="184" cy="{y + 43}" r="6" fill="{BLU}"/>' if si else "") + testo(216, y + 38, a, 22, peso=600) + testo(216, y + 66, d, 19, TENUE)
        return schermo(testo(150, 146, "Tipo di acquisto", 27, peso=600) + riga(176, "Ordine diretto", "per un lavoro a catalogo", t > .6) + riga(276, "Trattativa diretta", "per un lavoro su misura", False) + cursore(tra(760, 500, t), tra(460, 226, t)), tit)

    dati = [("Quantità", "20 volumi"), ("Consegna", "30 marzo"), ("CIG", "il codice del suo ente")]
    compila = lambda t: schermo(testo(150, 146, "Dati dell'ordine", 27, peso=600) + "".join(campo(176 + i * 66, n, v, min(1, max(0, t * 3 - i))) for i, (n, v) in enumerate(dati)) + bottone(636, 400, 174, "Invia"), tit)  # noqa: E731
    fine = lambda t: schermo(testo(150, 146, "Ordine inviato", 27, peso=600) + "".join(testo(150, 204 + i * 50, n, 20, TENUE) + testo(340, 204 + i * 50, v, 21) + rett(150, 222 + i * 50, 660, 1.5, RIGA) for i, (n, v) in enumerate([("Fornitore", "Volta la carta"), *dati[:2]])) + (segno(158, 390, 10) + testo(184, 396, "Il fornitore ha ricevuto l'ordine", 21, BLU, peso=600) if t > .5 else ""), tit)  # noqa: E731
    f = []
    for i, (d, t) in enumerate([(cerca, "Cerchi la nostra partita IVA"), (trova, "Scelga Volta la carta"), (scegli, "Ordine diretto o trattativa diretta"), (compila, "Indichi quantità, data e CIG"), (fine, "L'ordine è inviato")], 1):
        f += muovi(d, i, 5, t)
    return f


ALLEGATI = ("Scheda del lavoro", "Passaggi per il MePA", "Scheda fornitore", "Listino")


def allegati(y, t=1.0) -> str:
    return "".join(f'<g opacity="{min(1, max(0, t * 4 - i))}">' + rett(150, y + i * 46, 30, 32, "#fff", BLU) + testo(165, y + 21 + i * 46, "PDF", 12, BLU, "middle", 600) + testo(196, y + 23 + i * 46, n, 21) + rett(150, y + 39 + i * 46, 660, 1.5, RIGA) + "</g>" for i, n in enumerate(ALLEGATI))


def film_inoltro() -> list:
    scheda = lambda t: schermo(testo(150, 150, "Rilegatura delle riviste", 31, peso=500) + testo(150, 190, "Le annate diventano volumi uguali tra loro.", 21, TENUE) + rett(150, 226, 660, 1.5, INCHIOSTRO) + testo(150, 274, "Se decide un altro ufficio", 23, peso=600)  # noqa: E731
                               + testo(150, 308, "L'email è già scritta e contiene i documenti.", 20, TENUE) + bottone(150, 336, 320, "Inoltri all'ufficio acquisti", INCHIOSTRO if t > .9 else BLU) + cursore(tra(780, 420, t), tra(470, 362, t)), "La scheda del lavoro")
    email = lambda t: schermo(testo(150, 134, "Oggetto", 19, TENUE) + testo(250, 134, "Rilegatura delle riviste, Volta la carta", 21, peso=600) + rett(150, 152, 660, 1.5, RIGA) + testo(150, 192, "Vi inoltro un lavoro che ci interessa.", 21)  # noqa: E731
                              + testo(150, 224, "Qui trovate tutti i documenti utili:", 21) + allegati(250, t), "Nuova email")
    invio = lambda t: schermo(testo(150, 134, "A", 19, TENUE) + testo(250, 134, "ufficio acquisti"[:round(16 * t)], 21, peso=600) + rett(150, 152, 660, 2, BLU) + testo(150, 192, "Vi inoltro un lavoro che ci interessa.", 21) + testo(150, 224, "Qui trovate tutti i documenti utili:", 21) + allegati(250) + bottone(636, 436, 174, "Invia"), "Nuova email")  # noqa: E731
    return muovi(scheda, 1, 3, "Prema il pulsante nella scheda") + muovi(email, 2, 3, "L'email è già scritta") + muovi(invio, 3, 3, "Aggiunga il destinatario e invii")


def film_ricevuta(b: dict) -> list:
    def posta(t):
        riga = lambda y, a, o, p=400: testo(150, y, a, 20, peso=p) + testo(350, y, o, 20, peso=p) + rett(150, y + 20, 660, 1.5, RIGA)  # noqa: E731
        return schermo(testo(150, 146, "Posta in arrivo", 27, peso=600) + rett(150, 172, 660, 54, "#DCE6F2" if t > .6 else "#fff") + riga(206, "Biblioteca", "Rilegatura delle riviste, Volta la carta", 600) + riga(262, "Economato", "Riunione di lunedì") + riga(318, "Protocollo", "Nuova numerazione") + cursore(tra(780, 560, t), tra(460, 200, t)), "Ufficio acquisti")
    documenti = lambda t: schermo(testo(150, 146, "Rilegatura delle riviste", 27, peso=600) + testo(150, 186, "Quattro documenti da aprire o scaricare", 20, TENUE) + allegati(218, t), "Ufficio acquisti")  # noqa: E731
    ordine = lambda t: schermo(testo(150, 146, "Nuovo ordine", 27, peso=600) + "".join(campo(176 + i * 66, n, v, min(1, max(0, t * 3 - i))) for i, (n, v) in enumerate([("Fornitore", "Volta la carta"), ("Partita IVA", b["piva"]), ("Lavoro", "Rilegatura delle riviste")])) + bottone(636, 400, 174, "Prosegui"), "Ufficio acquisti")  # noqa: E731
    return muovi(posta, 1, 3, "L'ufficio apre l'email") + muovi(documenti, 2, 3, "Trova i documenti") + muovi(ordine, 3, 3, "Compila l'ordine senza chiedere altro")


def main(font: str) -> None:
    b = json.loads((IMMAGINI.parents[1] / "data" / "bottega.json").read_text(encoding="utf-8"))
    film = {"ordine-mepa": film_mepa(b["piva"]), "esempio-inoltro": film_inoltro(), "esempio-ricevuta": film_ricevuta(b)}
    stile = f'@font-face{{font-family:A;font-weight:100 900;src:url("file://{Path(font).resolve()}")}}'
    with tempfile.TemporaryDirectory() as cartella:
        c = Path(cartella)
        pezzi = [f'<svg id="{n}-{i}" viewBox="0 0 960 600" width="960" height="600">{s}</svg>' for n, l in film.items() for i, (s, _) in enumerate(l)]
        (c / "p.html").write_text(f"<!doctype html><meta charset=utf-8><style>{stile}body{{margin:0;font-family:A}}svg{{display:block}}</style>" + "".join(pezzi), encoding="utf-8")
        subprocess.run(["node", "-e", """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:960,height:600}});
await p.goto('file://'+process.argv[1]+'/p.html');await p.evaluate(()=>document.fonts.ready);for(const s of await p.$$('svg'))await s.screenshot({path:process.argv[1]+'/'+await s.getAttribute('id')+'.png'});await b.close()})()""", cartella], check=True)
        for n, l in film.items():
            f = [Image.open(c / f"{n}-{i}.png").convert("RGB") for i in range(len(l))]
            campione = Image.new("RGB", (960, 600 * 4))
            for j in range(4):
                campione.paste(f[(j + 1) * len(f) // 4 - 1], (0, 600 * j))
            tavola = campione.quantize(64)
            q = [x.quantize(palette=tavola, dither=Image.Dither.NONE) for x in f]
            q[0].save(IMMAGINI / f"{n}.gif", save_all=True, append_images=q[1:], duration=[d for _, d in l], loop=0, optimize=False)
            q[-1].save(IMMAGINI / f"{n}.png")
            print(n, len(f), (IMMAGINI / f"{n}.gif").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1])
