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
dati in src/data/ (libri.csv, collane.json, bottega.json), file statici in src/assets/.
"""

from __future__ import annotations

import argparse
import base64
import csv
import hashlib
import json
import os
import re
import shutil
from pathlib import Path
from urllib.parse import quote

from jinja2 import Environment, FileSystemLoader, select_autoescape

from sezioni import campi_pieni, inserisci
from markupsafe import Markup, escape

RADICE = Path(__file__).resolve().parent.parent
SRC = RADICE / "src"
DIST = RADICE / "dist"
ESCLUSI = ("non acquistabile",)  # note del catalogo che tolgono il libro dal sito


def euro(valore: float) -> str:
    """12 -> '12 €', 12.5 -> '12,50 €'."""
    if float(valore).is_integer():
        return f"{int(valore)}\u00a0€"
    return f"{valore:.2f}".replace(".", ",") + "\u00a0€"


def costo(voce: dict) -> str:
    """Costo di una consegna: «prezzo» per un libro, «prezzo_max» da due libri in su (se manca, costo unico)."""
    if voce["prezzo"] is None:
        return "costo da confermare"
    if voce.get("prezzo_max"):
        return f"{euro(voce['prezzo'])} per un libro, {euro(voce['prezzo_max'])} da due in su"
    return euro(voce["prezzo"]) if voce["prezzo"] else "gratuito"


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


PARTICELLE = {"de", "di", "del", "della", "la", "lo", "dal", "van", "von"}


def nomi_autori(autori: str) -> tuple[list[tuple[str, str]], bool]:
    """'S. Zanazzi, A. Gramigna (cur.)' -> ([('Zanazzi', 'S.'), ('Gramigna', 'A.')], True)."""
    cura = "(cur.)" in autori
    pulito = re.sub(r"\(.*?\)", "", autori).strip()
    nomi = []
    for n in filter(None, (x.strip() for x in pulito.split(","))):
        if n.startswith("Ass. "):  # un'associazione non ha nome e cognome
            nomi.append((n, ""))
            continue
        parti = n.split()
        i = len(parti) - 1
        while i > 1 and parti[i - 1].lower() in PARTICELLE:
            i -= 1
        nomi.append((" ".join(parti[i:]), " ".join(parti[:i])))
    return nomi, cura


def citazioni(b: dict) -> dict:
    """Citazione APA e file per i programmi di bibliografia (BibTeX, RIS)."""
    nomi, cura = nomi_autori(b["autori"])
    def iniziali(nome: str) -> str:
        return " ".join(p[0] + "." for p in nome.split())
    apa = [f"{c}, {iniziali(n)}" if n else c for c, n in nomi]
    chi = ", ".join(apa[:-1]) + " & " + apa[-1] if len(apa) > 1 else "".join(apa)
    if cura and chi:
        chi += " (cur.)"
    per_esteso = [f"{c}, {n}" if n else "{" + c + "}" for c, n in nomi]
    anno = b["anno"] or "s.d."
    ruolo = "editor" if cura else "author"
    bib = [f"@book{{volta{b['isbn']},"]
    if nomi:
        bib.append(f"  {ruolo} = {{{' and '.join(per_esteso)}}},")
    bib.append(f"  title = {{{b['titolo']}}},")
    if b["anno"]:
        bib.append(f"  year = {{{b['anno']}}},")
    if b["collana"]:
        bib.append(f"  series = {{{b['collana']['nome']}}},")
    bib += ["  publisher = {Volta la carta},", "  address = {Ferrara},", f"  isbn = {{{b['isbn']}}}", "}"]
    ris = ["TY  - BOOK"] + [f"{'ED' if cura else 'AU'}  - {x.strip('{}')}" for x in per_esteso] + [f"TI  - {b['titolo']}"]
    if b["anno"]:
        ris.append(f"PY  - {b['anno']}")
    if b["collana"]:
        ris.append(f"T3  - {b['collana']['nome']}")
    ris += ["PB  - Volta la carta", "CY  - Ferrara", f"SN  - {b['isbn']}", "ER  - "]
    return {"apa_chi": chi, "apa_anno": anno, "bib": "\n".join(bib) + "\n", "ris": "\r\n".join(ris) + "\r\n",
            "scholar": [f"{c}, {n}" if n else c for c, n in nomi]}


def carica_libri(collane: list[dict], extra: dict) -> list[dict]:
    in_cima = list(dict.fromkeys(extra.get("primi", []) + extra["adottati"]))  # primi posti del catalogo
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
                "adottato": isbn in extra["adottati"],
                "esaurito": isbn in extra["esauriti"],
                "rango": in_cima.index(isbn) + 1 if isbn in in_cima else 9999,
                "campi": campi_pieni(extra.get("campi", {}).get(isbn)),
                "anteprima": extra["anteprime"].get(isbn, ""),
                "aperto": extra["accesso_aperto"].get(isbn),
            })
            libri[-1]["cita"] = citazioni(libri[-1])
            libri[-1]["titolo_breve"] = re.split(r"[.:] ", libri[-1]["titolo"])[0]  # per la copertina provvisoria
    libri.sort(key=lambda b: (b["anno"] or "0000", b["titolo"]), reverse=True)
    for i, b in enumerate(libri):
        b["carta"] = ("pavone", "fiorentina")[i % 2]  # carta della copertina provvisoria, alternata
    return libri


# Robot che addestrano modelli: fuori. Quelli che cercano e citano le pagine restano ammessi.
ADDESTRAMENTO = ("GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended",
                 "meta-externalagent", "Bytespider", "cohere-training-data-crawler")


def robots(staging: bool, base: str = "") -> str:
    if staging:
        return "User-agent: *\nDisallow: /\n"
    testo = "".join(f"User-agent: {b}\n" for b in ADDESTRAMENTO) + "Disallow: /\n\nUser-agent: *\nAllow: /\n"
    return testo + (f"\nSitemap: {base}sitemap.xml\n" if base else "")


NON_INDICIZZATE = ("carrello.html", "checkout.html", "senza-rete.html", "404.html")


def rifinisci_edizioni(out: Path, base: str, staging: bool) -> None:
    """Dopo le pagine della casa editrice: uso senza rete, robots, mappa del sito e llms.txt."""
    pagine = [f.relative_to(out).as_posix() for f in sorted(out.rglob("*.html"))]
    da_tenere = [p for p in pagine if not p.startswith("libri/")] + [
        f.relative_to(out).as_posix() for f in sorted((out / "assets").rglob("*")) if f.suffix in (".css", ".js", ".woff2", ".json", ".svg")]
    versione = hashlib.sha256(b"".join((out / f).read_bytes() for f in da_tenere)).hexdigest()[:12]
    sw = (SRC / "templates" / "sw-edizioni.js").read_text(encoding="utf-8")
    (out / "sw.js").write_text(sw.replace("__VERSIONE__", versione).replace("__FILE__", json.dumps(da_tenere)), encoding="utf-8")
    (out / "robots.txt").write_text(robots(staging, base), encoding="utf-8")
    if staging or not base:
        return
    voci = []
    for p in pagine:
        if p in NON_INDICIZZATE:
            continue
        html = (out / p).read_text(encoding="utf-8")
        titolo = Markup(re.search(r"<title>(.*?)</title>", html, re.S)[1]).unescape().split(" · ")[0]
        descrizione = Markup(re.search(r'name="description" content="(.*?)"', html, re.S)[1]).unescape()
        voci.append((base + ("" if p == "index.html" else p[:-5]),  # Cloudflare Pages toglie «.html»
                     titolo, descrizione))
    (out / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<url><loc>{u}</loc></url>\n" for u, _, _ in voci) + "</urlset>\n", encoding="utf-8")
    (out / "llms.txt").write_text("# Volta la carta edizioni\n\n> Casa editrice di Ferrara: libri sull'educazione, saggi, storia locale, narrativa e poesia.\n\n## Pagine\n\n"
        + "".join(f"- [{t}]({u}): {d}\n" for u, t, d in voci), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--produzione", action="store_true")
    ap.add_argument("--anteprima", action="store_true", help="siti separati per i domini temporanei")
    a = ap.parse_args()

    leggi = lambda n: json.loads((SRC / "data" / n).read_text(encoding="utf-8"))  # noqa: E731
    bottega, collane, siti = leggi("bottega.json"), leggi("collane.json"), leggi("siti.json")
    libri = carica_libri(collane, leggi("libri-extra.json"))
    for c in collane:
        posto = {isbn: i for i, isbn in enumerate(c.get("ordine") or [])}  # i primi della collana, poi gli altri per anno
        c["libri"] = sorted((b for b in libri if b["collana"] is c), key=lambda b: posto.get(b["isbn"], len(posto)))
        c["campi"] = campi_pieni(c.get("campi"))
    per_isbn, extra = {b["isbn"]: b for b in libri}, leggi("libri-extra.json")
    vetrina = [per_isbn[i] for i in extra.get("vetrina") or [] if i in per_isbn] or libri[:6]  # libri della pagina iniziale
    dati = {"vetrina": vetrina, "bottega": bottega, "collane": collane, "siti": siti, "libri": libri,
            "anni": sorted({b["anno"] for b in libri if b["anno"]})}
    for f in sorted((SRC / "data").glob("*.json")):  # dati dei singoli siti (negozio, materiali, servizi…)
        dati.setdefault(f.stem.replace("-", "_"), leggi(f.name))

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
    env.filters["costo"] = costo
    env.filters["url"] = lambda s: quote(s, safe="")
    staging = not a.produzione
    conti = []

    def contesto(sito: dict, radice: str) -> dict:
        """Variabili di ogni pagina: il sito, i recapiti e vai() per i collegamenti tra i siti."""
        recapiti = {"telefono": bottega["telefono"], "email": sito.get("email") or bottega["email"], "pec": bottega["pec"]}
        portale = radice + ("../" if sito.get("cartella") else "")
        if a.anteprima:  # il portale resta sull'ambiente di prova di GitHub Pages
            portale = siti.get("prova_portale", "")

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

        return {"indirizzo": sito.get("url") or sito.get("anteprima", ""), "dati": dati, "staging": staging, "sito": sito, "radice": radice, "portale": portale, "vai": vai,
                "rivela": lambda tipo, etichetta="", oggetto="", testo="", classe="rivela": rivela(recapiti, tipo, etichetta, oggetto, testo, classe),
                "cifrato": offusca(recapiti["email"])}

    for sito in siti["siti"]:
        cartella = SRC / "siti" / sito["slug"]
        if not sito.get("cartella") or not cartella.exists():
            continue
        out = DIST / sito["cartella"]
        shutil.copytree(SRC / "assets", out / "assets", ignore=None if sito["slug"] == "edizioni" else shutil.ignore_patterns("edizioni"))
        n = 0
        for pagina in sorted(cartella.glob("*.html")):
            html = env.get_template(f"{sito['slug']}/{pagina.name}").render(pagina=pagina.stem, **contesto(sito, ""))
            if sito["slug"] == "edizioni":
                html = inserisci(html, (dati.get("sezioni") or {}).get("sezioni"), pagina.name, sito="edizioni")
            (out / pagina.name).write_text(html, encoding="utf-8")
            n += 1
        if sito["slug"] == "edizioni":
            (out / "libri").mkdir()
            scheda = env.get_template("libro.html")
            for b in libri:
                altri = [x for x in (b["collana"]["libri"] if b["collana"] else []) if x is not b][:4]
                (out / "libri" / f"{b['isbn']}.html").write_text(
                    scheda.render(pagina="libro", libro=b, altri=altri, **contesto(sito, "../")), encoding="utf-8")
                for tipo in ("bib", "ris"):
                    (out / "libri" / f"{b['isbn']}.{tipo}").write_bytes(b["cita"][tipo].encode("utf-8"))
            indice = [{"i": b["isbn"], "t": b["titolo"], "a": b["autori"], "c": b["collana"]["nome"] if b["collana"] else ""}
                      for b in libri]  # ricerca istantanea in testata (assets/js/cerca.js)
            (out / "assets" / "libri.json").write_text(json.dumps(indice, ensure_ascii=False), encoding="utf-8")
            (out / "collane").mkdir()
            pagina_collana = env.get_template("collana.html")
            for c in collane:
                (out / "collane" / f"{c['slug']}.html").write_text(
                    pagina_collana.render(pagina="collana", collana=c, **contesto(sito, "../")), encoding="utf-8")
            rifinisci_edizioni(out, sito.get("url", ""), staging)
        if a.anteprima:  # pagina 404 propria, con percorsi assoluti
            (out / "404.html").write_text(env.get_template("404.html").render(pagina="404", **contesto(sito, "/")), encoding="utf-8")
            (out / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
        conti.append(f"{sito['slug']} {n} pagine")

    # Portale di prova (dist/index.html) e pagina 404 con percorsi assoluti
    portale = {"slug": "portale", "marchio": "Volta la carta", "firma": "i siti · ambiente di prova",
               "cartella": "", "email": bottega["email"], "menu": [], "piede": []}
    shutil.copytree(SRC / "assets", DIST / "assets", ignore=shutil.ignore_patterns("edizioni"))
    (DIST / "index.html").write_text(env.get_template("portale.html").render(pagina="portale", **contesto(portale, "")), encoding="utf-8")
    base = os.environ.get("SITO_BASE", "/")
    (DIST / "404.html").write_text(env.get_template("404.html").render(pagina="404", **contesto(portale, base)), encoding="utf-8")

    robots = "User-agent: *\nDisallow: /\n" if staging else "User-agent: *\nAllow: /\n"
    (DIST / "robots.txt").write_text(robots, encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Ambiente generato in {DIST}: portale, " + ", ".join(conti) + f"; {len(libri)} libri, {len(collane)} collane")


if __name__ == "__main__":
    main()
