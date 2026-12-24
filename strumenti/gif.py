#!/usr/bin/env python3
"""Genera le GIF esplicative del sito enti e aziende (src/assets/img/*.gif, con l'ultimo fotogramma in .png).

    python3 strumenti/gif.py <cartella con i woff2 di Alegreya Sans>

Serve solo quando cambia un'animazione: i file prodotti stanno nella repo. Usa Pillow, e Playwright per Node.
Ogni animazione è una lista di (fotogramma SVG 640x400, durata in ms, didascalia).
"""

from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

from disegni import (BLU, BORDEAUX, CARTA, FONDI, NOTTE, OMBRA, ORO, RIGA, SENAPE, VERDE, _tono, foglio, poli, rett, spunta, stemma, testo, volume)

IMMAGINI = Path(__file__).resolve().parent.parent / "src" / "assets" / "img"
PASSI = 7  # fotogrammi di ogni movimento


def dolce(i: int) -> float:
    t = i / PASSI
    return t * t * (3 - 2 * t)


def tra(a, b, t):
    return a + (b - a) * t


def scena(dentro: str, fondo: str, passo: int, totale: int, didascalia: str) -> str:
    palline = "".join(f'<circle cx="{30 + i * 22}" cy="372" r="6.5" fill="{ORO if i < passo else "#ffffff40"}"/>' for i in range(totale))
    return (rett(0, 0, 640, 400, FONDI[fondo]) + rett(0, 296, 640, 50, _tono(FONDI[fondo], -.07)) + dentro + rett(0, 344, 640, 56, NOTTE)
            + palline + testo(44 + totale * 22, 379, didascalia, 23, "#fff", "start"))


def muovi(disegna, *resto) -> list:
    """Un movimento da 0 a 1; l'ultimo fotogramma resta fermo il tempo di leggere."""
    return [(scena(disegna(dolce(i)), *resto), 70 if i < PASSI else 1900) for i in range(1, PASSI + 1)]


def film_volume() -> list:
    sparsi = [(70, 60, -16), (420, 50, 12), (110, 168, 9), (400, 160, -9), (250, 40, 5), (246, 120, -4)]
    atti = lambda t: "".join(foglio(tra(x, 248 + i, t), tra(y, 62 + i, t), 146, 196, tra(r, 0, t), 6, testo(tra(x, 248 + i, t) + 73, tra(y, 62 + i, t) + 25, "Delibera", 18)) for i, (x, y, r) in enumerate(sparsi))  # noqa: E731
    pronto = atti(1)
    dorso = lambda t: rett(248 - 16 * t, 60, 18 * t + 6, 208, BORDEAUX, 3)  # noqa: E731

    def coperta(t):
        w = 172 * t
        return pronto + dorso(1) + (rett(232, 56, w, 216, BORDEAUX, 4) + rett(232, 56, 6, 216, _tono(BORDEAUX, .16)) + (rett(246, 56, 3, 216, _tono(BORDEAUX, -.3)) if w > 20 else ""))

    def scaffale(t):
        altri = "".join(volume(110 + i * 78, 82, 66, 200, BORDEAUX, "DELIBERE", 2024 + i, 74) for i in range(2))
        return altri + volume(tra(520, 266, t), 82, 66, 200, BORDEAUX, "DELIBERE", 2026, 74)

    titolo = lambda t: coperta(1) + f'<g opacity="{t}">' + stemma(322, 114, 1.1) + testo(322, 194, "Delibere", 30, ORO) + testo(322, 228, "2026", 28, ORO) + "</g>"  # noqa: E731
    f = [(scena(atti(0), BORDEAUX, 1, 5, "Ci manda gli atti, su carta o in PDF"), 1900)]
    f += muovi(lambda t: atti(t), BORDEAUX, 2, 5, "Li mettiamo in ordine")
    f += muovi(lambda t: pronto + dorso(t) if t < .5 else coperta(t), BORDEAUX, 3, 5, "Copertina rigida, nel materiale scelto")
    f += muovi(titolo, BORDEAUX, 4, 5, "Titolo e anno, come li usa il suo ente")
    return f + muovi(scaffale, BORDEAUX, 5, 5, "Pronto per il suo scaffale")


def schermo(dentro: str, titolo: str) -> str:
    return (rett(78, 34, 500, 292, OMBRA, 10) + rett(70, 24, 500, 292, NOTTE, 10) + rett(80, 56, 480, 250, "#fff", 4)
            + "".join(f'<circle cx="{92 + i * 17}" cy="40" r="5" fill="{c}"/>' for i, c in enumerate((BORDEAUX, SENAPE, VERDE))) + testo(320, 46, titolo, 17, "#fff"))  + dentro


def cursore(x, y) -> str:
    return f'<path d="M{x} {y}l0 30 8-7 6 13 6-3-6-12 11-1z" fill="#111" stroke="#fff" stroke-width="2"/>'


def bottone(x, y, w, t, c=BLU) -> str:
    return rett(x, y, w, 40, c, 4) + testo(x + w / 2, y + 27, t, 19, "#fff")


def campo(y, nome, valore, t=1.0) -> str:
    n = round(len(valore) * t)
    return testo(112, y + 24, nome, 19, "#42515F", "start", 500) + rett(262, y, 264, 36, "#fff", 4, f'stroke="{RIGA}" stroke-width="2"') + testo(274, y + 25, valore[:n], 20, NOTTE, "start") + (spunta(508, y + 18, 10) if t == 1 else "")


def film_mepa(piva: str) -> list:
    tit = "Acquisti in rete · esempio semplificato"
    cerca = lambda t: schermo(testo(320, 118, "Cerchi il fornitore", 27) + rett(150, 142, 340, 48, "#fff", 24, f'stroke="{BLU}" stroke-width="3"') + testo(176, 174, "P.IVA " + piva[:round(len(piva) * t)], 23, NOTTE, "start") + bottone(250, 214, 140, "Cerca"), tit)  # noqa: E731
    trova = lambda t: schermo(testo(112, 98, "1 fornitore trovato", 20, "#42515F", "start", 500) + rett(104, 116, 432, 92, FONDI[BLU] if t > .5 else "#fff", 5, f'stroke="{BLU}" stroke-width="{1 + 2 * t}"')  # noqa: E731
                              + volume(128, 140, 20, 50, BORDEAUX, "", "", 24) + testo(196, 154, "Volta la carta", 25, NOTTE, "start") + testo(196, 182, "Ferrara · legatoria e stampa", 19, "#42515F", "start", 500) + cursore(tra(560, 480, t), tra(290, 172, t)), tit)

    def scegli(t):
        c = lambda x, a, d, si: rett(x, 126, 208, 128, FONDI[BLU] if si else "#fff", 6, f'stroke="{BLU if si else RIGA}" stroke-width="3"') + testo(x + 104, 178, a, 23) + testo(x + 104, 208, d, 18, "#42515F", peso=500)  # noqa: E731
        return schermo(testo(320, 100, "Come vuole comprare?", 25) + c(104, "Ordine diretto", "lavoro a catalogo", t > .6) + c(328, "Trattativa diretta", "lavoro su misura", False) + cursore(tra(480, 230, t), tra(290, 226, t)), tit)

    dati = [("Quantità", "20 volumi"), ("Consegna", "30 marzo"), ("CIG", "il codice del suo ente")]
    compila = lambda t: schermo("".join(campo(82 + i * 52, n, v, min(1, max(0, t * 3 - i))) for i, (n, v) in enumerate(dati)) + bottone(386, 246, 140, "Invia"), tit)  # noqa: E731
    fine = lambda t: schermo(spunta(320, 150, 46 * t + 1) + testo(320, 236, "Ordine inviato", 30) + testo(320, 266, "Da qui pensiamo noi", 19, "#42515F", peso=500), tit)  # noqa: E731
    f = []
    for i, (d, t) in enumerate([(cerca, "Cerchi la nostra partita IVA"), (trova, "Scelga Volta la carta"), (scegli, "Ordine o trattativa diretta"), (compila, "Tre dati e invii"), (fine, "Fatto")], 1):
        f += muovi(d, BLU, i, 5, t)
    return f


ALLEGATI = ("Scheda del lavoro", "Passaggi MePA", "Scheda fornitore", "Listino")


def carte(x, y, t=1.0, passo=104) -> str:
    return "".join(f'<g opacity="{min(1, max(0, t * 4 - i))}">' + rett(x + i * passo, y, 92, 74, CARTA, 2, f'stroke="{NOTTE}" stroke-width="2"') + rett(x + i * passo, y, 92, 15, [BORDEAUX, BLU, VERDE, SENAPE][i], 2)
                   + "".join(testo(x + 46 + i * passo, y + 38 + j * 19, r, 17) for j, r in enumerate(n.rsplit(" ", 1) if " " in n else [n])) + "</g>" for i, n in enumerate(ALLEGATI))


def film_inoltro() -> list:
    s = lambda t: schermo(rett(104, 80, 190, 140, FONDI[VERDE]) + "".join(volume(134 + i * 34, 112, 32, 92, VERDE, "", "", 34) for i in range(3)) + testo(318, 108, "Rilegatura", 28, NOTTE, "start") + testo(318, 138, "delle riviste", 28, NOTTE, "start")  # noqa: E731
                          + bottone(316, 176, 222, "Inoltri all'ufficio acquisti", _tono(BLU, -.3) if t > .9 else BLU) + cursore(tra(540, 440, t), tra(300, 200, t)), "La scheda del lavoro")
    m = lambda t: schermo(testo(112, 92, "A:", 20, "#42515F", "start", 500) + testo(144, 92, "ufficio acquisti"[:round(16 * max(0, t * 2 - 1))], 21, NOTTE, "start") + rett(104, 104, 432, 2, RIGA)  # noqa: E731
                          + testo(112, 134, "Vi inoltro un lavoro che ci interessa.", 21, NOTTE, "start", 500) + testo(112, 170, "Dentro c'è già tutto:", 19, "#42515F", "start", 500) + carte(112, 184, min(1, t * 2), 106), "Nuova email, già scritta")
    v = lambda t: (rett(30, 96, 130, 170, FONDI[VERDE], 6, f'stroke="{NOTTE}" stroke-width="3"') + testo(95, 186, "Biblioteca", 23) + rett(480, 96, 130, 170, FONDI[BORDEAUX], 6, f'stroke="{NOTTE}" stroke-width="3"') + testo(545, 178, "Ufficio", 23) + testo(545, 204, "acquisti", 23)  # noqa: E731
                   + f'<path d="M176 181H464" stroke="{NOTTE}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/>' + f'<g transform="translate({tra(176, 372, t)} 146)">' + rett(0, 0, 92, 66, BLU, 5) + '<path d="M3 5l43 33 43-33" fill="none" stroke="#fff" stroke-width="5"/></g>')
    return muovi(s, BLU, 1, 3, "Un clic sulla scheda") + muovi(m, BLU, 2, 3, "L'email si scrive da sola") + muovi(v, BLU, 3, 3, "Lei aggiunge solo il destinatario")


def film_ricevuta(b: dict) -> list:
    r = lambda t: schermo(rett(104, 80, 432, 60, FONDI[BLU], 4) + rett(118, 94, 44, 32, BLU, 3) + '<path d="M120 97l20 15 20-15" fill="none" stroke="#fff" stroke-width="3"/>' + testo(178, 106, "Biblioteca", 21, NOTTE, "start") + testo(178, 129, "Rilegatura delle riviste", 19, "#42515F", "start", 500)  # noqa: E731
                          + "".join(rett(104, 154 + i * 48, 432, 38, "#F3F5F7", 4) for i in range(3)) + cursore(tra(560, 420, t), tra(290, 112, t)), "Posta dell'ufficio acquisti")
    d = lambda t: schermo(testo(320, 112, "Tutto quello che serve", 27) + carte(112, 142, t, 106) + testo(320, 268, "da aprire o scaricare", 20, "#42515F", peso=500), "I documenti")  # noqa: E731
    o = lambda t: schermo("".join(campo(82 + i * 52, n, v, min(1, max(0, t * 3 - i))) for i, (n, v) in enumerate([("Fornitore", "Volta la carta"), ("Partita IVA", b["piva"]), ("Lavoro", "Rilegatura riviste")])) + bottone(386, 246, 140, "Prosegui", VERDE), "Il suo ordine")  # noqa: E731
    return muovi(r, BLU, 1, 3, "L'ufficio apre l'email") + muovi(d, BLU, 2, 3, "Trova i documenti") + muovi(o, BLU, 3, 3, "Compila l'ordine senza chiedere altro")


def main(font: str) -> None:
    import json
    b = json.loads((IMMAGINI.parents[1] / "data" / "bottega.json").read_text(encoding="utf-8"))
    film = {"come-nasce-un-volume": film_volume(), "ordine-mepa": film_mepa(b["piva"]), "esempio-inoltro": film_inoltro(), "esempio-ricevuta": film_ricevuta(b)}
    stile = "".join(f'@font-face{{font-family:A;font-weight:{p};src:url("file://{Path(font).resolve()}/alegreya-sans-latin-{p}-normal.woff2")}}' for p in (500, 700))
    with tempfile.TemporaryDirectory() as cartella:
        c = Path(cartella)
        pezzi = [f'<svg id="{n}-{i}" viewBox="0 0 640 400" width="640" height="400">{s}</svg>' for n, l in film.items() for i, (s, _) in enumerate(l)]
        (c / "p.html").write_text(f"<!doctype html><meta charset=utf-8><style>{stile}body{{margin:0;font-family:A}}svg{{display:block}}</style>" + "".join(pezzi), encoding="utf-8")
        subprocess.run(["node", "-e", """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:640,height:400}});
await p.goto('file://'+process.argv[1]+'/p.html');await p.evaluate(()=>document.fonts.ready);for(const s of await p.$$('svg'))await s.screenshot({path:process.argv[1]+'/'+await s.getAttribute('id')+'.png'});await b.close()})()""", cartella], check=True)
        for n, l in film.items():
            f = [Image.open(c / f"{n}-{i}.png").convert("RGB") for i in range(len(l))]
            campione = Image.new("RGB", (640, 400 * 4))
            for j in range(4):
                campione.paste(f[(j + 1) * len(f) // 4 - 1], (0, 400 * j))
            tavola = campione.quantize(96)
            q = [x.quantize(palette=tavola, dither=Image.Dither.NONE) for x in f]
            q[0].save(IMMAGINI / f"{n}.gif", save_all=True, append_images=q[1:], duration=[d for _, d in l], loop=0, optimize=False)
            q[-1].save(IMMAGINI / f"{n}.png")
            print(n, len(f), (IMMAGINI / f"{n}.gif").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1])
