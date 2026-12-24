"""PDF per gli uffici acquisti (sito enti e aziende), generati dagli stessi dati delle pagine.

Li crea build.py in dist/istituzioni/documenti/. Telefono ed email non si scrivono (regola della
repo: mai in chiaro): il PDF rimanda alla pagina dei contatti.
"""

from __future__ import annotations

from html import escape
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

BLU = colors.HexColor("#26466D")
GRIGIO = colors.HexColor("#5A615C")
LINEA = colors.HexColor("#CCD1D6")
TESTO = ParagraphStyle("testo", fontName="Helvetica", fontSize=10.5, leading=15, spaceAfter=5)
PICCOLO = ParagraphStyle("piccolo", parent=TESTO, fontSize=9, leading=12.5, spaceAfter=0)
H1 = ParagraphStyle("h1", parent=TESTO, fontName="Helvetica-Bold", fontSize=20, leading=24, textColor=BLU, spaceAfter=8)
H2 = ParagraphStyle("h2", parent=TESTO, fontName="Helvetica-Bold", fontSize=12.5, leading=16, spaceBefore=10, spaceAfter=4)


def _pdf(percorso: Path, titolo: str, blocchi: list, bottega: dict) -> None:
    def piede(tela, _doc):
        tela.saveState()
        tela.setStrokeColor(LINEA)
        tela.line(20 * mm, 17 * mm, 190 * mm, 17 * mm)
        tela.setFont("Helvetica", 8.5)
        tela.setFillColor(GRIGIO)
        tela.drawString(20 * mm, 12 * mm, f"{bottega['ragione_sociale']} · {bottega['indirizzo']}, {bottega['cap_citta']} · P.IVA {bottega['piva']}")
        tela.restoreState()

    doc = SimpleDocTemplate(str(percorso), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm,
                            bottomMargin=24 * mm, title=titolo, author=bottega["ragione_sociale"], lang="it", invariant=1)
    doc.build([Paragraph(titolo, H1), *blocchi], onFirstPage=piede, onLaterPages=piede)


def _tabella(righe: list[list[str]], larghezze: list[float], intestazione: bool = False) -> Table:
    t = Table([[Paragraph(c, PICCOLO) for c in r] for r in righe], colWidths=[x * mm for x in larghezze], repeatRows=int(intestazione))
    stile = [("LINEBELOW", (0, 0), (-1, -1), .5, LINEA), ("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]
    if intestazione:
        stile.append(("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E9EDF2")))
    t.setStyle(TableStyle(stile))
    return t


def genera(cartella: Path, dati: dict, base: str, staging: bool, fascia) -> None:
    """`base` è l'indirizzo pubblico del sito, `fascia(prodotto, tempo)` il testo di una fascia di prezzo."""
    cartella.mkdir(parents=True, exist_ok=True)
    b, forn, fiscali = dati["bottega"], dati["forniture"], dati["documenti"]["fiscali"]
    mepa = [p for p in forn["prodotti"] if p.get("mepa")]
    link = lambda pagina, testo: f'<a href="{base}{pagina}" color="#26466D"><u>{escape(testo)}</u></a>'  # noqa: E731
    contatti = Paragraph(f"Telefono, email e modulo di richiesta: {link('contatti.html', base + 'contatti.html')}", TESTO)

    _pdf(cartella / "come-acquistarci-sul-mepa.pdf", "Come acquistarci sul MePA", [
        Paragraph(f"Volta la carta è una legatoria e tipografia di Ferrara, in attività dal {b['dal']} e abilitata al MePA dal {b['mepa']}, "
                  "nelle categorie <b>Libri e pubblicazioni</b> e <b>Servizi di stampa e grafica</b>.", TESTO),
        Paragraph("I passaggi", H2),
        Paragraph("1. Entri su acquistinretepa.it con le credenziali del suo ente.", TESTO),
        Paragraph(f"2. Cerchi il fornitore <b>{b['ragione_sociale']}</b>, partita IVA <b>{b['piva']}</b>.", TESTO),
        Paragraph("3. Scelga l'ordine diretto, se il lavoro è a catalogo, oppure la trattativa diretta per un lavoro su misura.", TESTO),
        Paragraph("4. Indichi quantità, data di consegna, CIG ed eventuale CUP.", TESTO),
        Paragraph("Sotto i 5.000 euro, IVA esclusa", H2),
        Paragraph("L'ente può usare anche MEPA Light: sceglie il fornitore e gli invia la proposta; il legale rappresentante della bottega la conferma online.", TESTO),
        Paragraph("I lavori che può chiederci", H2),
        Paragraph(escape(", ".join(p["nome"] for p in mepa)) + ".", TESTO),
        Paragraph("Documenti e contatti", H2),
        Paragraph(f"Scheda fornitore, listino e dichiarazioni: {link('acquisti-pa.html', base + 'acquisti-pa.html')}", TESTO),
        contatti,
    ], b)

    mancante = "[da completare]" if staging else ""
    righe = [["Ragione sociale", b["ragione_sociale"]], ["Sede", f"{b['indirizzo']}, {b['cap_citta']}"], ["Partita IVA", b["piva"]],
             ["Codice destinatario", fiscali["codice_destinatario"] or mancante], ["PEC", "alla pagina dei contatti" if fiscali["pec"] else mancante],
             ["Numero REA", fiscali["rea"] or mancante], ["Codici ATECO", fiscali["ateco"] or mancante],
             ["MePA", f"Abilitata dal {b['mepa']}: Libri e pubblicazioni; Servizi di stampa e grafica"],
             ["In attività dal", str(b["dal"])], ["Orari", b["orari"]]]
    _pdf(cartella / "scheda-fornitore.pdf", "Scheda fornitore", [
        _tabella([[f"<b>{k}</b>", escape(v)] for k, v in righe if v], [50, 120]), Spacer(1, 8), contatti], b)

    intest = ["<b>Lavoro</b>", "<b>Codice MePA</b>"] + [f"<b>{escape(t['nome'])}</b>" for t in forn["tempi"]]
    corpo = []
    for p in forn["prodotti"]:
        codice = p["prezzi"].get("codice") or (mancante if p.get("mepa") else "")
        prezzi = [""] * 3 if p.get("senza_tempi") else [str(fascia(p, t["id"])) for t in forn["tempi"]]
        corpo.append([link(f"servizi/{p['slug']}.html", p["nome"]), escape(codice) or "-", *(x or "su preventivo" for x in prezzi)])
    _pdf(cartella / "listino.pdf", "Listino", [
        Paragraph("Fasce di prezzo indicative, IVA esclusa: l'importo esatto è nel preventivo. "
                  f"Ordine minimo {forn['ordine_minimo']} euro, salvo casi particolari.", TESTO),
        _tabella([intest, *corpo], [56, 27, 29, 29, 29], intestazione=True), Spacer(1, 8), contatti], b)
