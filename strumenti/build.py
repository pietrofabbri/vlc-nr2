#!/usr/bin/env python3
"""Genera l'ambiente di prova dei siti di Volta la carta in dist/.

    python3 strumenti/build.py            # staging (noindex)
    python3 strumenti/build.py --produzione
    python3 strumenti/build.py --anteprima   # un sito per cartella, collegati ai domini temporanei

Con --anteprima ogni sito di dist/<cartella>/ è pronto per il suo dominio temporaneo
(«anteprima» in siti.json, su Cloudflare Pages): i collegamenti verso gli altri siti puntano
ai loro domini temporanei, o all'ambiente di prova su GitHub Pages («prova_portale») se non ne hanno.

dist/index.html è il portale di prova; ogni sito sta in dist/<cartella>/ con le sue pagine
(src/siti/<slug>/*.html, modelli Jinja che estendono src/templates/base.html) e una sua copia degli
assets, così potrà spostarsi da solo sul suo dominio. La casa editrice ha anche una scheda per
ogni libro (libri/<isbn>.html) e una pagina per collana (collane/<slug>.html).
Il sito per enti e aziende ha una scheda per ogni lavoro (servizi/<slug>.html), una pagina per tipo
di ente (per/<slug>.html), i PDF in documenti/ (strumenti/documenti.py), la ricerca e l'uso senza rete,
e il pannello del titolare in pannello/ (src/pannello, con il suo servizio _worker.js per Cloudflare).
dati in src/data/ (libri.csv, collane.json, bottega.json), file statici in src/assets/.
"""

from __future__ import annotations

import argparse
import base64
import csv
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import quote

from jinja2 import Environment, FileSystemLoader, select_autoescape
from markupsafe import Markup, escape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from documenti import genera as genera_documenti  # noqa: E402

RADICE = Path(__file__).resolve().parent.parent
SRC = RADICE / "src"
DIST = RADICE / "dist"
ESCLUSI = ("non acquistabile",)  # note del catalogo che tolgono il libro dal sito


def euro(valore: float) -> str:
    """12 -> '12 €', 12.5 -> '12,50 €'."""
    if float(valore).is_integer():
        return f"{int(valore)} €"
    return f"{valore:.2f}".replace(".", ",") + " €"


MESI = "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split()


def giorno(data: str) -> str:
    """2027-11-05 -> '5 novembre'."""
    d = dt.date.fromisoformat(data)
    return f"{d.day}{'º' if d.day == 1 else ''} {MESI[d.month - 1]}"


def offusca(testo: str) -> str:
    """Rovescia e codifica in base64: chi legge l'HTML senza eseguire il codice non vede il recapito."""
    return base64.b64encode(testo[::-1].encode("utf-8")).decode("ascii")


def rivela(recapiti: dict, tipo: str, etichetta: str = "", oggetto: str = "", testo: str = "", classe: str = "rivela") -> Markup:
    """Telefono o email nascosti ai robot: un pulsante li mostra al clic (assets/js/contatti.js).
    Con `oggetto` il clic apre direttamente l'email già compilata."""
    if tipo == "tel":
        valore, scritta = recapiti["telefono"], etichetta or "mostra il numero"
    elif tipo == "pec":
        valore, scritta = recapiti["pec"], etichetta or "mostra la PEC"
    else:
        valore, scritta = recapiti["email"], etichetta or "mostra l'email"
    extra = ""
    if oggetto:
        extra += f' data-oggetto="{escape(oggetto)}"'
    if testo:
        extra += f' data-testo="{escape(testo)}"'
    return Markup(
        f'<button type="button" class="{classe}" data-tipo="{tipo}" data-v="{offusca(valore)}"{extra}>{escape(scritta)}</button>'
    )


def carica_libri(collane: list[dict]) -> list[dict]:
    per_nome = {c["nome"]: c for c in collane}
    libri = []
    with open(SRC / "data" / "libri.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter=";"):
            isbn = r["isbn"].strip()
            if not isbn or any(e in r["note"] for e in ESCLUSI):
                continue
            collana = per_nome.get(r["collana"].strip())
            libri.append({
                "isbn": isbn,
                "titolo": r["titolo"].strip(),
                "autori": "" if r["autori"].strip() in ("", "n.d.") else r["autori"].strip(),
                "anno": "" if r["anno"].strip() in ("", "n.d.") else r["anno"].strip(),
                "prezzo": float(r["prezzo_eur"]) if r["prezzo_eur"].strip() else None,
                "collana": collana,
                "gratuito": "download gratuito" in r["note"],
                "foto": next((f"copertine/{isbn}{e}" for e in (".jpg", ".png", ".webp")
                              if (SRC / "assets" / "copertine" / f"{isbn}{e}").exists()), ""),
            })
    libri.sort(key=lambda b: (b["anno"] or "0000", b["titolo"]), reverse=True)
    return libri


# Robot che addestrano modelli: fuori. Quelli che cercano e citano le pagine restano ammessi.
ADDESTRAMENTO = ("GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended",
                 "meta-externalagent", "Bytespider", "cohere-training-data-crawler")


def robots(staging: bool, base: str = "") -> str:
    if staging:
        return "User-agent: *\nDisallow: /\n"
    testo = "".join(f"User-agent: {b}\n" for b in ADDESTRAMENTO) + "Disallow: /\n\nUser-agent: *\nAllow: /\n"
    return testo + (f"\nSitemap: {base}sitemap.xml\n" if base else "")


def manca(staging: bool, testo: str, altrimenti: str = "") -> Markup:
    """Dato ancora da completare: in prova si vede tra parentesi quadre, nel sito pubblico no."""
    return Markup(f'<span class="manca">[{escape(testo)}]</span>') if staging else escape(altrimenti)


def fascia_prezzo(prodotto: dict, tempo: str) -> str:
    """Testo di una fascia: 'da 12 € a 18 €', 'da 12 €'. Vuoto se il prezzo manca (il pannello lo segnala)."""
    f = prodotto["prezzi"].get(tempo) or {}
    if f.get("da") is None:
        return ""
    return f"da {euro(f['da'])}" + (f" a {euro(f['a'])}" if f.get("a") is not None else "")


GIORNI = {"lun": "lunedì", "mar": "martedì", "mer": "mercoledì", "gio": "giovedì", "ven": "venerdì", "sab": "sabato", "dom": "domenica"}
GIORNI_SCHEMA = dict(zip(GIORNI, ("Mo", "Tu", "We", "Th", "Fr", "Sa", "Su")))
# Modificabili dal pannello: sono i soli file che _worker.js accetta
DATI_PANNELLO = ("forniture", "prezzi", "lavori", "documenti", "testi", "enti", "bottega", "avviso", "configuratore", "prodotti", "collane", "sezioni")
# Pagine in cui non si aggiungono sezioni: legali, strumenti e moduli
SENZA_SEZIONI = ("404.html", "cerca.html", "privacy.html", "cookie.html", "condizioni.html", "accessibilita.html", "configuratore.html", "carrello.html", "checkout.html", "senza-rete.html", "dati-impresa.html", "recesso.html")
FACOLTATIVI_PANNELLO = ("ordini", "libri-extra")  # se mancano, il pannello lo dice


def orari_in_parole(orari: dict) -> str:
    """{'lun': ['09:00-12:30', '15:00-18:30'], …} -> 'dal lunedì al venerdì, 9-12,30 e 15-18,30'."""
    ora = lambda x: re.sub(r"^0", "", x).replace(":00", "").replace(":", ",")  # noqa: E731
    gruppi: list[list] = []
    for g in GIORNI:
        if gruppi and gruppi[-1][1] == orari[g]:
            gruppi[-1][0].append(g)
        else:
            gruppi.append([[g], orari[g]])
    parti = []
    for giorni, fasce in gruppi:
        if not fasce:
            continue
        primo, ultimo = GIORNI[giorni[0]], GIORNI[giorni[-1]]
        nome = primo if len(giorni) == 1 else f"{primo} e {ultimo}" if len(giorni) == 2 else f"dal {primo} al {ultimo}"
        parti.append(f"{nome}, " + " e ".join("-".join(ora(x) for x in f.split("-")) for f in fasce))
    return "; ".join(parti) or "su appuntamento"


def completa_testi(nodo, valori: dict):
    """Sostituisce {ordine_minimo}, {mepa}… nei testi scritti dal pannello. Le altre graffe restano come sono."""
    if isinstance(nodo, str):
        return re.sub(r"\{(\w+)\}", lambda m: str(valori.get(m[1], m[0])), nodo)
    if isinstance(nodo, list):
        return [completa_testi(x, valori) for x in nodo]
    if isinstance(nodo, dict):
        return {k: completa_testi(v, valori) for k, v in nodo.items()}
    return nodo


def prepara_forniture(dati: dict, staging: bool) -> None:
    """Dati del sito enti e aziende: testi completati, tolti i servizi nascosti e i documenti privati o scaduti."""
    b, forn = dati["bottega"], dati["forniture"]
    b["orari_schema"] = [f"{GIORNI_SCHEMA[g]} {f}" for g, fasce in b["orari"].items() for f in fasce]
    b["orari"] = orari_in_parole(b["orari"])
    valori = {"ordine_minimo": euro(forn["ordine_minimo"]), "risposta": forn["risposta"], "dal": b["dal"], "mepa": b["mepa"], "piva": b["piva"]}
    for nome in ("forniture", "testi", "enti", "avviso", "lavori", "prodotti", "sezioni"):
        dati[nome] = completa_testi(dati[nome], valori)
    dati["forniture"]["prodotti"] = [p for p in dati["forniture"]["prodotti"] if not p["nascosto"]]
    dati["prodotti"]["prodotti"] = [p for p in dati["prodotti"]["prodotti"] if not p["nascosto"] and (staging or p["confermato"])]
    prima, prima_enti = dati["testi"]["aziende"]["prima"], dati["testi"]["pa"].get("prima", [])
    for i, p in enumerate(dati["forniture"]["prodotti"]):  # posto in fila per chi compra: vuoto = dopo gli altri
        p["fila"] = {"aziende": prima.index(p["slug"]) if p["slug"] in prima else 50 + i if p["aziende"] else "", "enti": prima_enti.index(p["slug"]) if p["slug"] in prima_enti else 50 + i if p["mepa"] else ""}
    for p in dati["prodotti"]["prodotti"]:
        p["fila"] = {"aziende": prima.index(p["slug"]) if p["slug"] in prima else 90, "enti": ""}
    home, servizi, lavori = dati["testi"]["home"], {p["slug"]: p for p in dati["forniture"]["prodotti"]}, {x["id"]: x for x in dati["lavori"]["lavori"]}
    home["servizi"] = [servizi[s] for s in home["in_evidenza"] if s in servizi]
    home["lavori_scelti"] = [lavori[i] for i in home.get("lavori", []) if i in lavori] or dati["lavori"]["lavori"][:4]
    oggi = dt.date.today().isoformat()
    for d in dati["documenti"]["documenti"]:
        if not d["pubblico"] or (d["scadenza"] and d["scadenza"] < oggi):
            d["file"] = ""


PARTE = re.compile(r"(<section[^>]*>\s*(?:<div[^>]*>\s*)?)?<h2([^>]*)>(.*?)</h2>", re.S)  # titolo di una parte, con il contenitore che lo apre


def parti(html: str) -> list[tuple[str, int]]:
    """Titoli davanti a cui si può inserire una sezione, con il punto esatto nella pagina."""
    inizio = html.index('<main id="contenuto">')
    trovate = {}
    for m in PARTE.finditer(html, inizio, html.index("</main>")):
        if m[1] or "titolo-sezione" in m[2]:
            trovate.setdefault(re.sub(r"\s+", " ", Markup(re.sub(r"<[^>]+>", "", m[3])).unescape()).strip(), m.start())
    return list(trovate.items())


def inserisci_sezioni(html: str, sezioni: list[dict], disegna) -> str:
    """Mette in una pagina già pronta le sezioni scritte nel pannello: davanti alla parte scelta, altrimenti in fondo."""
    dove = dict(parti(html))
    corpo = html[:html.index("</main>")].rstrip()
    fondo = corpo.rindex("</")  # dentro l'ultimo contenitore della pagina
    pezzi = [(dove.get(s["prima"], fondo), disegna(s)) for s in sezioni if s["visibile"] and s["titolo"].strip()]
    for punto in sorted({p for p, _ in pezzi}, reverse=True):
        html = html[:punto] + "".join(x for p, x in pezzi if p == punto) + html[punto:]
    return html


def file_caricati(dati: dict) -> set[str]:
    """Foto e documenti citati nei dati: gli altri caricamenti restano nella repo ma non vanno sul sito."""
    con_foto = [*dati["forniture"]["prodotti"], *dati["lavori"]["lavori"], *dati["prodotti"]["prodotti"], dati["testi"]["chi_siamo"],
                *(s for s in dati["sezioni"]["sezioni"] if s["sito"] == "istituzioni")]
    conf = dati["configuratore"]
    campioni = [c["foto"] for m in conf["materiali"] for c in m["colori"]] + conf["pagine_album"]
    return {f"foto/{x['file']}" for v in con_foto for x in v["foto"]} | {f"foto/{c}" for c in campioni} | {
        d["file"].removeprefix("assets/") for d in dati["documenti"]["documenti"] if d["file"]}


def libri_pannello() -> dict:
    """Il catalogo nella forma usata dal pannello (stessa forma in _worker.js, daCsv)."""
    with open(SRC / "data" / "libri.csv", encoding="utf-8") as f:
        righe = list(csv.DictReader(f, delimiter=";"))
    return {"libri": [{"id": r["isbn"] or f"riga-{i}", "isbn": r["isbn"], "titolo": r["titolo"], "autori": r["autori"], "anno": r["anno"],
                       "prezzo": float(r["prezzo_eur"]) if r["prezzo_eur"] else None, "collana": r["collana"], "note": r["note"],
                       "nascosto": any(e in r["note"] for e in ESCLUSI), "foto": []} for i, r in enumerate(righe)]}


def pubblica_pannello(out: Path, originali: dict, siti: list[dict], pagine: dict) -> None:
    """Il pannello legge i dati dalla repo; finché non è collegato funziona in prova con dati.js, che è pubblico: solo ciò che il sito mostra già."""
    pannello = SRC / "pannello"
    shutil.copytree(pannello, out / "pannello", ignore=shutil.ignore_patterns("_worker.js"))
    originali = {n: {k: v for k, v in d.items() if k not in ("nota", "fonte")} if isinstance(d, dict) else d for n, d in originali.items()}
    originali["bottega"] = {k: v for k, v in originali["bottega"].items() if k not in ("telefono", "email")}  # mai in chiaro
    originali["lavori"] = {**originali["lavori"], "lavori": [x if x["autorizzato"] else {**x, "nome": ""} for x in originali["lavori"]["lavori"]]}
    visibili = [p for p in originali["forniture"]["prodotti"] if not p["nascosto"]]
    originali["prodotti"]["prodotti"] = [p for p in originali["prodotti"]["prodotti"] if not p["nascosto"]]
    slug = {p["slug"] for p in visibili}
    originali["forniture"]["prodotti"] = visibili
    originali["prezzi"]["prodotti"] = [p for p in originali["prezzi"]["prodotti"] if p["slug"] in slug]
    originali["documenti"]["documenti"] = [d if d["pubblico"] else {**d, "file": ""} for d in originali["documenti"]["documenti"]]
    originali["documenti"]["fiscali"] = {**originali["documenti"]["fiscali"], "pec": ""}  # mai in chiaro
    indirizzi = {s["slug"]: s.get("url") or s.get("anteprima", "") for s in siti} | {"istituzioni": "../index.html"}  # collegamenti nel menu
    collegato = len(os.environ.get("PANNELLO_PASSWORD", "")) >= 16 and os.environ.get("PANNELLO_GITHUB_TOKEN")  # allora i dati arrivano solo dopo l'accesso
    (out / "pannello" / "dati.js").write_text(f"window.DATI = {'null' if collegato else json.dumps(originali, ensure_ascii=False)};\nwindow.SITI = {json.dumps(indirizzi)};\nwindow.PAGINE_SITI = {json.dumps(pagine, ensure_ascii=False)};\n", encoding="utf-8")
    shutil.copy(pannello / "_worker.js", out / "_worker.js")
    (out / "_routes.json").write_text('{"version": 1, "include": ["/*"], "exclude": ["/assets/*", "/documenti/*"]}\n', encoding="utf-8")
    (out / "_headers").write_text(
        "/pannello/*\n  X-Robots-Tag: noindex, nofollow\n  X-Frame-Options: DENY\n  Referrer-Policy: same-origin\n"
        "  Content-Security-Policy: default-src 'self'; img-src 'self' blob: data: https://pietrofabbri.github.io; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'\n",
        encoding="utf-8")


def unisci_forniture(dati: dict) -> None:
    """Collega a ogni prodotto i suoi prezzi e i lavori eseguiti; a ogni ente i suoi prodotti e lavori."""
    prezzi = {p["slug"]: p for p in dati["prezzi"]["prodotti"]}
    prodotti, lavori = dati["forniture"]["prodotti"], dati["lavori"]["lavori"]
    for p in prodotti:
        p["prezzi"] = prezzi.get(p["slug"]) or {"codice": "", "da": None}
        p["lavori"] = [x for x in lavori if x["prodotto"] == p["slug"]]
    for e in dati["enti"]["enti"]:
        e["prodotti"] = [p for p in prodotti if e["slug"] in p["enti"]]
        e["lavori"] = [x for x in lavori if x["ente"] == e["slug"]]


def rifinisci_enti(out: Path, dati: dict, base: str, staging: bool) -> None:
    """Dopo le pagine: PDF, indice della ricerca, service worker, mappa del sito, llms.txt, reindirizzamenti."""
    genera_documenti(out / "documenti", dati, base, fascia_prezzo)
    pagine = []
    for f in sorted(out.rglob("*.html")):
        html, percorso = f.read_text(encoding="utf-8"), f.relative_to(out).as_posix()
        if percorso in ("404.html", "cerca.html"):
            continue
        corpo = re.sub(r"<(script|style|svg)\b.*?</\1>", " ", html.split('<main id="contenuto">')[1].split("</main>")[0], flags=re.S)
        testo = Markup(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", corpo))).unescape().strip()
        pagine.append({"u": percorso, "t": Markup(re.search(r"<title>(.*?)</title>", html, re.S)[1]).unescape().split(" · ")[0],
                       "d": Markup(re.search(r'name="description" content="(.*?)"', html, re.S)[1]).unescape(), "x": testo})
    (out / "indice.json").write_text(json.dumps(pagine, ensure_ascii=False), encoding="utf-8")

    da_tenere = [p["u"] for p in pagine] + [f.relative_to(out).as_posix() for f in sorted(out.rglob("*")) if f.suffix in (".css", ".js", ".woff2", ".pdf")]
    versione = hashlib.sha256(b"".join((out / f).read_bytes() for f in da_tenere)).hexdigest()[:12]
    sw = (SRC / "templates" / "sw.js").read_text(encoding="utf-8")
    (out / "sw.js").write_text(sw.replace("__VERSIONE__", versione).replace("__FILE__", json.dumps(da_tenere)), encoding="utf-8")

    (out / "_redirects").write_text("/pubblica-amministrazione.html /acquisti-pa.html 301\n/pubblica-amministrazione /acquisti-pa 301\n", encoding="utf-8")
    (out / "robots.txt").write_text(robots(staging, base), encoding="utf-8")
    if staging or not base:
        return
    (out / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<url><loc>{base}{'' if p['u'] == 'index.html' else p['u']}</loc></url>\n" for p in pagine) + "</urlset>\n", encoding="utf-8")
    (out / "llms.txt").write_text("# Volta la carta per aziende ed enti\n\n> Legatoria, stampa e pubblicazioni a Ferrara per aziende ed enti pubblici. "
        f"Abilitata al MePA dal {dati['bottega']['mepa']}.\n\n## Pagine\n\n"
        + "".join(f"- [{p['t']}]({base}{p['u']}): {p['d']}\n" for p in pagine), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--produzione", action="store_true")
    ap.add_argument("--anteprima", action="store_true", help="siti separati per i domini temporanei")
    a = ap.parse_args()

    leggi = lambda n: json.loads((SRC / "data" / n).read_text(encoding="utf-8"))  # noqa: E731
    bottega, collane, siti = leggi("bottega.json"), leggi("collane.json"), leggi("siti.json")
    for i, c in enumerate(collane):  # una tinta per collana, per le copertine disegnate
        c["tinta"] = [165, 15, 215, 35, 340, 275, 190, 95, 0, 45][i % 10]
    libri = carica_libri(collane)
    for c in collane:
        c["libri"] = [b for b in libri if b["collana"] is c]
    dati = {"bottega": bottega, "collane": collane, "siti": siti, "libri": libri,
            "anni": sorted({b["anno"] for b in libri if b["anno"]})}
    for f in sorted((SRC / "data").glob("*.json")):  # dati dei singoli siti (negozio, materiali, servizi…)
        dati.setdefault(f.stem, leggi(f.name))

    originali = {n: leggi(f"{n}.json") for n in DATI_PANNELLO}
    for n in FACOLTATIVI_PANNELLO:
        originali[n] = leggi(f"{n}.json") if (SRC / "data" / f"{n}.json").exists() else None
    tesi = os.environ.get("DATI_TESI")  # solo per l'anteprima: il catalogo delle tesi sta in un'altra repo
    originali["tesi"] = json.loads(Path(tesi).read_text(encoding="utf-8")) if tesi else None
    originali["libri"] = libri_pannello()
    staging = not a.produzione
    prepara_forniture(dati, staging)
    unisci_forniture(dati)
    caricati = file_caricati(dati)

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()

    env = Environment(
        loader=FileSystemLoader([SRC / "templates", SRC / "siti"]),
        autoescape=select_autoescape(["html"]),
        trim_blocks=True,
        lstrip_blocks=True,
    )
    env.filters["euro"] = euro
    env.filters["giorno"] = giorno
    env.filters["url"] = lambda s: quote(s, safe="")
    conti, pagine_siti, da_pubblicare = [], {}, None

    def contesto(sito: dict, radice: str) -> dict:
        """Variabili di ogni pagina: il sito, i recapiti e vai() per i collegamenti tra i siti."""
        recapiti = {"telefono": bottega["telefono"], "email": sito.get("email") or bottega["email"], "pec": dati["documenti"]["fiscali"]["pec"]}
        portale = radice + ("../" if sito.get("cartella") else "")
        if a.anteprima:  # il portale resta sull'ambiente di prova di GitHub Pages
            portale = os.environ.get("PROVA_PORTALE") or siti.get("prova_portale", "")

        def vai(s: dict, percorso: str = "") -> str:
            if s.get("url"):  # dominio definitivo
                return s["url"] + percorso
            if not staging:
                return ""
            if a.anteprima and s["slug"] != sito.get("slug"):
                if s.get("anteprima"):  # dominio temporaneo
                    return s["anteprima"] + percorso
                if s.get("cartella"):
                    return portale + s["cartella"] + (percorso or "index.html")
            if s.get("cartella"):  # sito di prova in questa repo
                if s["slug"] == sito.get("slug"):
                    return radice + (percorso or "index.html")
                return portale + s["cartella"] + (percorso or "index.html")
            if s.get("prova"):  # sito di prova in un'altra repo
                return s["prova"] + percorso
            return ""

        return {"base": sito.get("url") or (sito.get("anteprima", "") if a.anteprima else ""),
                "manca": lambda testo, altrimenti="": manca(staging, testo, altrimenti),
                "fascia": fascia_prezzo,
                "dati": dati, "staging": staging, "sito": sito, "radice": radice, "portale": portale, "vai": vai,
                "rivela": lambda tipo, etichetta="", oggetto="", testo="", classe="rivela": rivela(recapiti, tipo, etichetta, oggetto, testo, classe),
                "cifrato": offusca(recapiti["email"])}

    for sito in siti["siti"]:
        cartella = SRC / "siti" / sito["slug"]
        if not sito.get("cartella") or not cartella.exists():
            continue
        out = DIST / sito["cartella"]
        shutil.copytree(SRC / "assets", out / "assets")
        if sito["slug"] != "istituzioni" or not staging:  # le foto provvisorie non escono dalla prova (decisione 0010)
            shutil.rmtree(out / "assets" / "prova")
        if sito["slug"] != "istituzioni":
            shutil.rmtree(out / "assets" / "libro")  # le scene del configuratore servono solo qui
        for f in [*(out / "assets" / "foto").iterdir(), *(out / "assets" / "documenti").iterdir()]:
            nome = f"{f.parent.name}/{f.name}"
            if nome not in (caricati if sito["slug"] == "istituzioni" else {f"foto/{x['file']}" for s in dati["sezioni"]["sezioni"] if s["sito"] == sito["slug"] for x in s["foto"]}):
                f.unlink()
        n = 0
        for pagina in sorted(cartella.glob("*.html")):
            html = env.get_template(f"{sito['slug']}/{pagina.name}").render(pagina=pagina.stem, percorso=pagina.name, **contesto(sito, ""))
            (out / pagina.name).write_text(html, encoding="utf-8")
            n += 1
        if sito["slug"] == "edizioni":
            (out / "libri").mkdir()
            scheda = env.get_template("libro.html")
            for b in libri:
                altri = [x for x in (b["collana"]["libri"] if b["collana"] else []) if x is not b][:4]
                (out / "libri" / f"{b['isbn']}.html").write_text(
                    scheda.render(pagina="libro", libro=b, altri=altri, **contesto(sito, "../")), encoding="utf-8")
            (out / "collane").mkdir()
            pagina_collana = env.get_template("collana.html")
            for c in collane:
                (out / "collane" / f"{c['slug']}.html").write_text(
                    pagina_collana.render(pagina="collana", collana=c, **contesto(sito, "../")), encoding="utf-8")
        if sito["slug"] == "istituzioni":
            for sotto, modello, chiave, voci in (("servizi", "fornitura.html", "prodotto", dati["forniture"]["prodotti"]),
                                                 ("per", "ente.html", "ente", dati["enti"]["enti"])):
                (out / sotto).mkdir()
                for v in voci:
                    (out / sotto / f"{v['slug']}.html").write_text(env.get_template(modello).render(
                        pagina=modello[:-5], percorso=f"{sotto}/{v['slug']}.html", **{chiave: v}, **contesto(sito, "../")), encoding="utf-8")
        # Le sezioni libere entrano nelle pagine già pronte, prima di indici, PDF e mappa del sito
        pagine_siti[sito["slug"]] = {}
        for f in sorted(out.rglob("*.html")):
            percorso, html = f.relative_to(out).as_posix(), f.read_text(encoding="utf-8")
            if percorso.count("/") and sito["slug"] != "istituzioni" or percorso in SENZA_SEZIONI:
                continue
            titolo = Markup(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)[1])).unescape()
            pagine_siti[sito["slug"]][percorso] = {"nome": "Pagina iniziale" if percorso == "index.html" else titolo, "parti": [t for t, _ in parti(html)]}
            sue = [s for s in dati["sezioni"]["sezioni"] if s["sito"] == sito["slug"] and s["pagina"] == percorso]
            if sue and sito["slug"] != "edizioni":  # la casa editrice le inserisce con strumenti/sezioni.py
                modello, radice = env.get_template("sezione.html"), "../" * percorso.count("/")
                f.write_text(inserisci_sezioni(html, sue, lambda s: modello.render(s=s, **contesto(sito, radice))), encoding="utf-8")
        if sito["slug"] == "istituzioni":
            indirizzo = sito.get("url") or sito["anteprima"]
            rifinisci_enti(out, dati, indirizzo if staging else sito.get("url", ""), staging)
            if a.anteprima or a.produzione:  # altrove non c'è il servizio che chiede la password (decisione 0019)
                da_pubblicare = out
        if a.anteprima:  # pagina 404 propria, con percorsi assoluti
            (out / "404.html").write_text(env.get_template("404.html").render(pagina="404", **contesto(sito, "/")), encoding="utf-8")
            (out / "robots.txt").write_text(robots(True), encoding="utf-8")
        conti.append(f"{sito['slug']} {n} pagine")

    if da_pubblicare:  # per ultimo: gli servono le pagine di tutti i siti
        pubblica_pannello(da_pubblicare, originali, siti["siti"], pagine_siti)

    # Portale di prova (dist/index.html) e pagina 404 con percorsi assoluti
    portale = {"slug": "portale", "marchio": "Volta la carta", "firma": "i siti · ambiente di prova",
               "cartella": "", "email": bottega["email"], "menu": [], "piede": []}
    shutil.copytree(SRC / "assets", DIST / "assets", ignore=shutil.ignore_patterns("prova", "libro"))
    (DIST / "index.html").write_text(env.get_template("portale.html").render(pagina="portale", **contesto(portale, "")), encoding="utf-8")
    base = os.environ.get("SITO_BASE", "/")
    (DIST / "404.html").write_text(env.get_template("404.html").render(pagina="404", **contesto(portale, base)), encoding="utf-8")

    (DIST / "robots.txt").write_text(robots(staging), encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Ambiente generato in {DIST}: portale, " + ", ".join(conti) + f"; {len(libri)} libri, {len(collane)} collane")


if __name__ == "__main__":
    main()
