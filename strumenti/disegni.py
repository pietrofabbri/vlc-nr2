"""Disegni del sito enti e aziende: SVG piatti composti da pochi pezzi (volume, piatto, foglio, libro aperto).

build.py li passa ai modelli con disegno(slug) e schema(nome). Un servizio nuovo, creato dal pannello,
riceve da solo un volume con il suo nome sul dorso. Le foto vere, quando ci sono, prendono il posto dei disegni.
"""

from __future__ import annotations

from html import escape

BLU, BORDEAUX, VERDE, CUOIO, SENAPE, NOTTE = "#26466D", "#7A2331", "#2C5E4F", "#9A5A33", "#C08A2B", "#1B2E45"
ORO, CARTA, OMBRA, RIGA = "#F0CE83", "#FFFDF6", "#00000026", "#B9C1CA"
FONDI = {BLU: "#DCE6F2", BORDEAUX: "#F3DEDC", VERDE: "#DCEAE1", CUOIO: "#F6E5D3", SENAPE: "#F9EBC8", NOTTE: "#DCE6F2"}
TELE = [BORDEAUX, VERDE, CUOIO, SENAPE, NOTTE]
# Tela e scritta del dorso di ogni servizio (anche nello scaffale della pagina iniziale)
DORSI = {
    "rilegatura-riviste": VERDE, "rilegatura-libri": CUOIO, "registro-pagine-numerate": NOTTE, "rilegatura-delibere": BORDEAUX,
    "doni-istituzionali": SENAPE, "quaderno-laboratorio": VERDE, "attestati-pergamene": CUOIO, "atti-convegno": BORDEAUX,
    "consegna-urgente": SENAPE, "libri-sociali": NOTTE, "cataloghi-libri-aziendali": VERDE, "quaderni-agende-diari": BORDEAUX,
    "album-fotografie": CUOIO,
}


def tela(slug: str) -> str:
    return DORSI.get(slug) or TELE[sum(map(ord, slug)) % len(TELE)]


def _tono(c: str, k: float) -> str:
    """Schiarisce (k > 0) o scurisce (k < 0)."""
    v = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (255 - x) * k if k > 0 else x * (1 + k)):02X}" for x in v)


def testo(x, y, t, s=16, c=NOTTE, ancora="middle", peso=700, extra="") -> str:
    return f'<text x="{x}" y="{y}" font-size="{s}" fill="{c}" text-anchor="{ancora}" font-weight="{peso}" {extra}>{escape(str(t))}</text>'


def rett(x, y, w, h, c, r=0, extra="") -> str:
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"{f" rx={chr(34)}{r}{chr(34)}" if r else ""} {extra}/>'


def poli(punti, c, extra="") -> str:
    return f'<polygon points="{" ".join(f"{x},{y}" for x, y in punti)}" fill="{c}" {extra}/>'


def volume(x, y, d, h, c, titolo="", piede="", w=96) -> str:
    """Volume in piedi, visto dal dorso: x, y è l'angolo in alto a sinistra del dorso, d lo spessore."""
    su, s = w * .28, 5
    o = poli([(x + 4, y + h), (x + d + w, y + h - su), (x + d + w + 34, y + h - su + 8), (x + d + 22, y + h + 8)], OMBRA)
    o += poli([(x + d, y), (x + d + w, y - su), (x + d + w, y + h - su), (x + d, y + h)], _tono(c, -.28))
    o += poli([(x, y), (x + d, y), (x + d + w, y - su), (x + w, y - su)], _tono(c, -.1))
    o += poli([(x + s, y - 1.5), (x + d - s, y - 1.5), (x + d + w - s, y - su + 1.5), (x + w + s, y - su + 1.5)], CARTA)
    o += rett(x, y, d, h, c) + rett(x, y, 4, h, _tono(c, .16))
    for q in (.09, .13, .87, .91):
        o += rett(x + 4, round(y + h * q, 1), d - 4, 2, ORO)
    if titolo:
        alto = .52 if piede else .66  # con l'anno in basso il titolo sale e si accorcia
        dim = min(d * .5, h * alto / max(len(titolo), 1) * 1.7, 30)
        cx, cy = x + d / 2 + dim * .33 + 1, y + h * (.45 if piede else .5)
        o += testo(cx, cy, titolo, round(dim, 1), ORO, extra=f'transform="rotate(-90 {cx} {cy})"')
    if piede:
        o += testo(x + d / 2 + 1, y + h * .84, piede, min(15, d * .42), ORO)
    return o


def piatto(x, y, w, h, c, dentro="", rot=0) -> str:
    """Libro chiuso visto di fronte."""
    return (f'<g transform="rotate({rot} {x + w / 2} {y + h / 2})">' + rett(x + 9, y + 10, w, h, OMBRA, 4) + rett(x + 5, y + 5, w, h, CARTA, 3)
            + rett(x + 5, y + 5, w, h, "none", 3, f'stroke="{RIGA}"') + rett(x, y, w, h, c, 4) + rett(x + 11, y, 3, h, _tono(c, -.3))
            + rett(x, y, 5, h, _tono(c, .16), 3) + dentro + "</g>")


def foglio(x, y, w, h, rot=0, righe=5, dentro="", c=CARTA) -> str:
    o = "".join(rett(x + w * .14, round(y + h * (.2 + i * .13), 1), round(w * (.72 if i % 3 < 2 else .45), 1), 4, RIGA, 2) for i in range(righe))
    return (f'<g transform="rotate({rot} {x + w / 2} {y + h / 2})">' + rett(x + 4, y + 5, w, h, OMBRA)
            + rett(x, y, w, h, c, 0, f'stroke="{RIGA}"') + o + dentro + "</g>")


def aperto(x, y, w, h, c, sinistra="", destra="") -> str:
    """Libro aperto visto dall'alto: due pagine larghe w/2 dentro la copertina."""
    m = x + w / 2
    return (rett(x - 3, y + 2, w + 18, h + 18, OMBRA, 6) + rett(x - 9, y - 9, w + 18, h + 18, c, 6) + rett(x - 3, y - 2, w + 6, h + 5, "#E6DFCD")
            + rett(x, y - 3, w / 2, h, CARTA) + rett(m, y - 3, w / 2, h, CARTA) + rett(m - 9, y - 3, 9, h, "#0000000F") + rett(m, y - 3, 14, h, "#00000017")
            + sinistra + destra)


def freccia(x, y, c=NOTTE, w=46) -> str:
    return f'<path d="M{x} {y}h{w}m-13-13l13 13-13 13" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'


def spunta(x, y, r=17, c=VERDE) -> str:
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/><path d="M{x - r * .42} {y + r * .03}l{r * .3} {r * .32}l{r * .56}-{r * .62}" fill="none" stroke="#fff" stroke-width="{r * .22}" stroke-linecap="round" stroke-linejoin="round"/>'


def stemma(x, y, s=1.0, c=ORO) -> str:
    return (f'<g transform="translate({x} {y}) scale({s})" fill="none" stroke="{c}" stroke-width="3.5" stroke-linejoin="round">'
            '<path d="M-20-24h40v24c0 14-10 22-20 28c-10-6-20-14-20-28z"/><path d="M0-24v52M-20-3h40"/></g>')


def pila(x, y, w, n, c=CARTA) -> str:
    """Fogli impilati, visti di taglio leggermente dall'alto."""
    o = poli([(x + 6, y + 8), (x + w + 14, y + 8), (x + w + 26, y - 2), (x + 18, y - 2)], OMBRA)
    for i in range(n):
        yy, dx = y - i * 6, (i * 37 % 7) - 3
        o += poli([(x + dx, yy), (x + w + dx, yy), (x + w + 34 + dx, yy - 26), (x + 34 + dx, yy - 26)], c, f'stroke="{RIGA}"')
    return o


def _tabella(x, y, w, h, colonne, righe, c=RIGA) -> str:
    v = "".join(f"M{round(x + w * q, 1)} {y}v{h}" for q in colonne)
    o = "".join(f"M{x} {round(y + h * i / righe, 1)}h{w}" for i in range(righe + 1))
    return f'<path d="{v}{o}" stroke="{c}" stroke-width="1.6" fill="none"/>'


def _foto(x, y, w, h, c="#8FB1D6") -> str:
    return (rett(x, y, w, h, c) + f'<circle cx="{x + w * .74}" cy="{y + h * .28}" r="{h * .12}" fill="#FFF3CF"/>'
            + poli([(x, y + h), (x, y + h * .72), (x + w * .34, y + h * .38), (x + w * .62, y + h * .74), (x + w * .8, y + h * .56), (x + w, y + h * .76), (x + w, y + h)], VERDE))


def _servizi() -> dict[str, tuple[str, str]]:
    """slug -> (disegno 480x320, testo alternativo)."""
    s = {}
    fasc = "".join(foglio(40 + i * 13, 176 - i * 15, 104, 92, -6 + i * 3, 0, rett(40 + i * 13, 176 - i * 15, 104, 27, [SENAPE, BLU, BORDEAUX, VERDE][i])
                   + testo(92 + i * 13, 195 - i * 15, f"N. {i + 1}", 16, "#fff")) for i in range(4))
    s["rilegatura-riviste"] = (fasc + freccia(200, 178) + "".join(volume(272 + i * 45, 92, 43, 184, VERDE, "RIVISTA", 2023 + i, 48) for i in range(3)),
                               "Numeri sciolti di una rivista diventano tre volumi uguali, con titolo e anno sul dorso.")
    rotto = piatto(48, 82, 124, 172, "#B79A7C", rett(80, 112, 66, 8, "#8E7358") + poli([(48, 82), (88, 82), (62, 104), (70, 126), (48, 140)], "#F6E5D3")
                   + '<path d="M150 82l-9 34 12 26-11 40" stroke="#8E7358" stroke-width="3" fill="none"/>', -5)
    s["rilegatura-libri"] = (rotto + freccia(212, 172) + piatto(296, 74, 132, 182, CUOIO, rett(320, 96, 92, 138, "none", 0, f'stroke="{ORO}" stroke-width="2.5"')
                             + testo(366, 152, "Titolo", 25, ORO) + rett(346, 168, 40, 2.5, ORO)), "Un libro consumato e lo stesso libro con la copertina nuova.")
    pag = lambda x, n: (_tabella(x + 14, 98, 146, 130, (0, .18, .62, 1), 7) + testo(x + 88, 88, "REGISTRO", 13, NOTTE) + testo(x + 88, 246, n, 17, BORDEAUX))  # noqa: E731
    s["registro-pagine-numerate"] = (aperto(62, 70, 356, 186, NOTTE, pag(62, 1), pag(250, 2)), "Registro aperto, con colonne e pagine numerate 1 e 2.")
    s["rilegatura-delibere"] = ("".join(foglio(42 + i * 15, 118 - i * 12, 100, 136, -7 + i * 5, 6, testo(92 + i * 15, 136 - i * 12, "Delibera", 13)) for i in range(3))
                                + freccia(204, 172) + volume(284, 88, 66, 190, BORDEAUX, "DELIBERE", "2026", 104), "Le delibere sciolte diventano un volume, con titolo e anno sul dorso.")
    scatola = (rett(84, 98, 318, 180, OMBRA, 5) + rett(76, 88, 318, 180, NOTTE, 5) + rett(88, 100, 294, 156, "#EFE6D2")
               + piatto(156, 108, 156, 138, SENAPE, rett(177, 118, 124, 118, "none", 0, 'stroke="#FFF1C9" stroke-width="2.5"') + stemma(240, 165, 1.05, "#FFF6DC") + testo(240, 224, "Libro firma", 17, "#FFF6DC")))
    s["doni-istituzionali"] = (scatola, "Libro firma con stemma, dentro la sua scatola.")
    griglia = lambda x: _tabella(x + 14, 112, 146, 104, [i / 8 for i in range(9)], 6, "#CFDCE6")  # noqa: E731
    lab = (testo(76, 96, "Data ________", 15, NOTTE, "start", 500) + griglia(62) + f'<path d="M80 198l28-34 26 14 34-50 34 16" fill="none" stroke="{BORDEAUX}" stroke-width="3.5"/>' + testo(76, 244, "12", 16, BORDEAUX, "start"))
    s["quaderno-laboratorio"] = (aperto(62, 74, 356, 182, VERDE, lab, griglia(248) + testo(262, 96, "Esperimento", 15, NOTTE, "start", 500) + testo(262, 244, "Firma ______", 15, NOTTE, "start", 500) + testo(406, 244, "13", 16, BORDEAUX, "end")),
                                 "Quaderno di laboratorio aperto: pagine numerate, spazio per data e firma.")
    elenco = foglio(40, 96, 108, 142, -4, 0, _tabella(50, 122, 88, 100, (0, .3, 1), 5) + testo(94, 115, "Elenco", 15) + "".join(testo(60, 137 + i * 20, i + 1, 12) + rett(82, 129 + i * 20, 48 - i % 2 * 12, 5, RIGA, 2) for i in range(5)))
    att = foglio(268, 88, 180, 134, 0, 0, rett(277, 97, 162, 116, "none", 0, f'stroke="{SENAPE}" stroke-width="2.5"') + testo(358, 126, "Attestato", 23) + testo(358, 156, "Nome Cognome", 18, BORDEAUX, peso=500)
                 + rett(296, 180, 52, 3, RIGA) + f'<path d="M402 190l-7 24 11-6 11 6-7-24z" fill="{BORDEAUX}"/><circle cx="406" cy="184" r="13" fill="{SENAPE}"/>')
    s["attestati-pergamene"] = (elenco + freccia(184, 166) + rett(262, 82, 202, 156, CUOIO, 4) + att, "Da un elenco di nomi agli attestati già compilati, nella loro cartella.")
    relazioni = "".join(foglio(36 + i * 20, 104 + i * 16, 92, 118, -5 + i * 4, 5, testo(82 + i * 20, 120 + i * 16, f"Relatore {i + 1}", 12)) for i in range(3))
    isbn = rett(394, 212, 48, 34, "#fff") + "".join(rett(398 + i * 4, 216, 1 + i % 3, 20, "#222") for i in range(10)) + testo(418, 243, "ISBN", 8, "#222")
    s["atti-convegno"] = (relazioni + freccia(214, 176) + piatto(300, 72, 146, 190, BORDEAUX, testo(380, 122, "Atti del", 23, ORO) + testo(380, 148, "convegno", 23, ORO) + rett(352, 162, 56, 2.5, ORO) + isbn),
                          "I testi dei relatori diventano un volume di atti con ISBN.")
    cal = rett(52, 82, 168, 166, OMBRA, 6) + rett(46, 74, 168, 166, "#fff", 6, f'stroke="{RIGA}"') + rett(46, 74, 168, 34, BORDEAUX, 6) + "".join(
        rett(62 + (i % 5) * 29, 122 + i // 5 * 28, 20, 18, SENAPE if i == 8 else "#E3E7EB", 2) for i in range(20)) + f'<circle cx="159" cy="159" r="20" fill="none" stroke="{BORDEAUX}" stroke-width="4"/>'
    pacco = lambda x, y, k, t: (rett(x + 6, y + 7, 92 * k, 66 * k, OMBRA) + rett(x, y, 92 * k, 66 * k, "#C99A66") + rett(x + 39 * k, y, 14 * k, 66 * k, "#E8CFA8") + testo(x + 46 * k, y - 9, t, 16))  # noqa: E731
    s["consegna-urgente"] = (cal + freccia(238, 162) + pacco(318, 98, .85, "Subito") + pacco(330, 196, 1.05, "Il resto"), "Calendario con la data cerchiata: una parte del lavoro parte subito, il resto dopo.")
    s["libri-sociali"] = ("".join(volume(92 + i * 82, 88, 62, 188, c, t, "", 62) for i, (c, t) in enumerate([(NOTTE, "SOCI"), (BLU, "ASSEMBLEE"), (NOTTE, "AMMINISTRATORI")])),
                          "Tre volumi: soci, assemblee, amministratori.")
    s["cataloghi-libri-aziendali"] = (aperto(70, 72, 340, 184, VERDE, _foto(86, 86, 138, 92) + "".join(rett(86, 194 + i * 14, 138 - i * 30, 5, RIGA, 2) for i in range(3)),
                                             testo(326, 104, "Catalogo", 21) + "".join(rett(262 + (i % 2) * 70, 120 + i // 2 * 62, 58, 48, [SENAPE, BLU, BORDEAUX, CUOIO][i]) for i in range(4))),
                                      "Catalogo aperto con una fotografia a sinistra e quattro prodotti a destra.")
    logo = lambda x, y, c: f'<circle cx="{x}" cy="{y}" r="19" fill="none" stroke="{c}" stroke-width="4"/>' + rett(x - 9, y - 9, 18, 18, c)  # noqa: E731
    s["quaderni-agende-diari"] = (piatto(56, 104, 104, 146, SENAPE, logo(113, 166, "#FFF6DC") + testo(113, 214, "Quaderno", 16, "#FFF6DC"), -5) + piatto(186, 82, 112, 164, BORDEAUX, logo(247, 148, ORO) + testo(247, 200, "Agenda", 17, ORO))
                                  + piatto(326, 104, 104, 146, VERDE, logo(383, 166, ORO) + testo(383, 214, "Diario", 16, ORO), 5), "Quaderno, agenda e diario con lo stesso logo in copertina.")
    s["album-fotografie"] = (aperto(62, 74, 356, 184, CUOIO, _foto(80, 90, 138, 74) + _foto(80, 172, 64, 68, "#D9B48A") + _foto(152, 172, 66, 68, "#B9CBB7"), _foto(260, 90, 142, 112, "#E3B7A2") + rett(284, 220, 94, 5, RIGA, 2)),
                             "Album aperto, con le fotografie sulle pagine.")
    return s


SERVIZI = _servizi()


def svg(dentro: str, alt: str, w=480, h=320, classe="disegno") -> str:
    nome = f'role="img" aria-label="{escape(alt)}"' if alt else 'aria-hidden="true"'
    return f'<svg class="{classe}" viewBox="0 0 {w} {h}" {nome}>{dentro}</svg>'


def disegno(slug: str, nome: str = "") -> str:
    c = tela(slug)
    fondo = rett(0, 0, 480, 320, FONDI[c]) + rett(0, 262, 480, 58, _tono(FONDI[c], -.07))
    dentro, alt = SERVIZI.get(slug) or (volume(176, 74, 84, 204, c, nome.split(" ")[0].upper()[:14], "", 112), f"Volume rilegato: {nome}.")
    return svg(fondo + dentro, alt)


# ---- Schemi ----
def _icona(nome: str) -> str:
    """Pittogrammi 96x96 dei passaggi."""
    return {
        "richiesta": rett(12, 22, 72, 50, BLU, 4) + '<path d="M14 27l34 26 34-26" fill="none" stroke="#fff" stroke-width="4"/>',
        "preventivo": rett(22, 8, 54, 74, CARTA, 2, f'stroke="{NOTTE}" stroke-width="3"') + "".join(rett(31, 22 + i * 11, 36 - i % 2 * 12, 4, RIGA) for i in range(3)) + testo(49, 73, "€", 24, BORDEAUX),
        "bozza": rett(14, 12, 60, 70, CARTA, 2, f'stroke="{NOTTE}" stroke-width="3"') + rett(24, 24, 40, 24, SENAPE) + rett(24, 56, 28, 4, RIGA) + spunta(72, 70, 17),
        "lavoro": volume(24, 30, 25, 54, BORDEAUX, "", "", 34),
        "consegna": rett(12, 26, 72, 52, "#C99A66") + rett(42, 26, 13, 52, "#E8CFA8") + rett(12, 26, 72, 9, "#B28350"),
        "telefono": rett(26, 8, 44, 80, NOTTE, 8) + rett(31, 18, 34, 54, "#fff") + f'<circle cx="48" cy="80" r="3.5" fill="#fff"/>' + rett(38, 30, 20, 14, SENAPE, 3) + rett(38, 52, 20, 4, RIGA),
        "campione": rett(14, 18, 34, 34, BORDEAUX) + rett(32, 32, 34, 34, VERDE) + rett(50, 46, 34, 34, SENAPE),
        "mepa": rett(8, 16, 80, 54, NOTTE, 5) + rett(14, 22, 68, 42, "#fff") + rett(20, 29, 42, 9, "#DCE6F2", 4) + rett(20, 44, 32, 4, RIGA) + rett(20, 53, 24, 4, RIGA) + spunta(69, 52, 10) + rett(36, 70, 24, 9, NOTTE),
        "ordine": rett(20, 10, 56, 74, CARTA, 2, f'stroke="{NOTTE}" stroke-width="3"') + "".join(rett(40, 25 + i * 16, 27, 4, RIGA) + spunta(31, 27 + i * 16, 6) for i in range(3)) + f'<path d="M50 76q6-10 10 0t10-3" fill="none" stroke="{BLU}" stroke-width="3"/>',
        "programmata": _mese([(4, 3)]), "normale": _mese([(2, 2)]), "urgente": _mese([(1, 0)]),
    }[nome]


def _mese(segnati) -> str:
    o = rett(10, 14, 76, 70, "#fff", 4, f'stroke="{NOTTE}" stroke-width="3"') + rett(10, 14, 76, 15, NOTTE, 3)
    colonna, riga = segnati[0]
    for i in range(20):
        x, y = i % 5, i // 5
        pieno = (y, x) < (riga, colonna)
        o += rett(18 + x * 12.6, 35 + y * 11.6, 9, 8, BORDEAUX if (y, x) == (riga, colonna) else SENAPE if pieno else "#E3E7EB", 1.5)
    return o


def anatomia() -> str:
    """Volume con le sue parti e che cosa si decide per ognuna."""
    o = rett(0, 0, 760, 400, FONDI[BLU]) + rett(0, 330, 760, 70, _tono(FONDI[BLU], -.07))
    o += volume(276, 96, 96, 244, BLU, "DELIBERE", "2026", 150)
    voci = [(281, 205, 190, 205, "end", "Titolo sul dorso", "come i volumi che ha già"), (281, 301, 190, 312, "end", "Anno e numeri", "per ritrovarlo subito"),
            (440, 73, 560, 62, "start", "Fogli", "già stampati o in PDF"), (470, 200, 560, 200, "start", "Copertina rigida", "tela, similpelle o pelle"), (374, 330, 560, 330, "start", "Colore", "lo vede sul campione")]
    for x, y, tx, ty, a, t, d in voci:
        o += f'<path d="M{x} {y}L{tx + (8 if a == "end" else -8)} {ty}" stroke="{NOTTE}" stroke-width="2"/><circle cx="{x}" cy="{y}" r="5.5" fill="#fff" stroke="{NOTTE}" stroke-width="3"/>'
        o += testo(tx, ty - 1, t, 23, NOTTE, a) + testo(tx, ty + 21, d, 18, "#42515F", a, 500)
    return svg(o, "Un volume e le sue parti: titolo, anno e numeri sul dorso, fogli già stampati o in PDF, copertina rigida in tela, similpelle o pelle, colore da vedere sul campione.", 760, 400)


def schema(nome: str) -> str:
    return anatomia() if nome == "volume" else svg(_icona(nome), "", 96, 96, "icona")
