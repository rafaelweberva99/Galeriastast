#!/usr/bin/env python3
"""Liguillas / play-offs de ascenso de la Primera B (2015 en adelante) y finales por el título, desde Wikipedia en español.

Uso: python3 scripts/primera_b/liguillas.py [--cache DIR]
Lee las plantillas {{Partido}} (fecha, local, resultado, visita, penales, estadio) de los anexos de play-offs y de la
página de la temporada, y escribe data/matches/primera-b-liguillas.csv sin repetir partidos que ya estén en otros CSV.
Las páginas se guardan en DIR (por defecto data/raw/wiki_b, que no se versiona). Después: npm run data:ingest.
"""
import argparse, csv, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from rsssf import canon, FIELDS  # mismos nombres de club y columnas

OUT = "data/matches/primera-b-liguillas.csv"
PAGES = {  # temporada → páginas con {{Partido}} (2014-15 y 2016-17 no tuvieron liguilla)
    2015: ["Anexo:Primera B de Chile 2015-2016 - Resultados de Liguilla por el 2º ascenso a la Primera División"],
    2019: ["Anexo:Liguilla de Promoción - Primera B de Chile 2019"],
    2020: ["Anexo:Play-Offs - Primera B de Chile 2020"],
    2021: ["Anexo:Play-Offs - Primera B de Chile 2021", "Primera B de Chile 2021"],
    2022: ["Anexo:Play-Offs - Primera B de Chile 2022"],
    2023: ["Anexo:Play-Offs - Primera B de Chile 2023"],
    2024: ["Anexo:Play-Offs de la Primera B de Chile 2024"],
    2025: ["Anexo:Play-Offs - Liga de Ascenso de Chile 2025"],
    2026: ["Anexo:Play-offs - Liga de Ascenso 2026", "Liga de Ascenso de Chile 2026"],
}

TOURN = {2015: "Primera B 2015-16", 2017: "Primera B 2017 (Transición)"}
# Llaves que Wikipedia solo trae en tablas o cuadros (sin {{Partido}}): fecha, local, visita, goles, penales, estadio.
SRC17 = "Torneo Transición de la Primera B de Chile 2017"; SRC18 = "Anexo:Liguilla de Promoción - Primera B de Chile 2018"
MANUAL = [
    (2017, "2017-11-24", "San Marcos de Arica", "Unión La Calera", 1, 0, "", "", "Estadio Carlos Dittborn", SRC17),
    (2017, "2017-12-05", "Unión La Calera", "San Marcos de Arica", 2, 0, "", "", "Estadio Lucio Fariña Fernández", SRC17),
    (2017, "2017-12-14", "Unión La Calera", "Santiago Wanderers", 0, 1, "", "", "Estadio Lucio Fariña Fernández", SRC17),
    (2017, "2017-12-21", "Santiago Wanderers", "Unión La Calera", 0, 1, 4, 5, "Estadio Elías Figueroa Brander", SRC17),
    (2018, "2018-11-07", "Santiago Wanderers", "Deportes Valdivia", 2, 1, "", "", "Estadio Elías Figueroa Brander", SRC18),
    (2018, "2018-11-11", "Deportes Valdivia", "Santiago Wanderers", 0, 4, "", "", "Estadio Parque Municipal", SRC18),
    (2018, "2018-11-07", "Santiago Morning", "Cobresal", 1, 4, "", "", "Estadio Municipal de La Pintana", SRC18),
    (2018, "2018-11-11", "Cobresal", "Santiago Morning", 0, 2, "", "", "Estadio El Cobre", SRC18),
    (2018, "2018-11-14", "Santiago Wanderers", "Cobresal", 2, 0, "", "", "Estadio Elías Figueroa Brander", SRC18),
    (2018, "2018-11-18", "Cobresal", "Santiago Wanderers", 4, 1, "", "", "Estadio El Cobre", SRC18),
    (2018, "2018-11-24", "Cobresal", "Cobreloa", 2, 1, "", "", "Estadio El Cobre", SRC18),
    (2018, "2018-12-01", "Cobreloa", "Cobresal", 2, 2, "", "", "Estadio Zorros del Desierto", SRC18),
]
MES = {m: i for i, m in enumerate("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(), 1)}

def fecha(s):
    m = re.search(r"\{\{\s*fecha\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})\s*\|\s*(\d{4})", s)
    if m: return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    m = re.search(r"(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})", s.lower())
    if m and m.group(2) in MES: return f"{m.group(3)}-{MES[m.group(2)]:02d}-{int(m.group(1)):02d}"
    return None

def fetch(title, cache):
    p = os.path.join(cache, re.sub(r"[^\w.-]+", "_", title) + ".wt")
    if os.path.exists(p) and os.path.getsize(p) > 500: return open(p, encoding="utf-8").read()
    u = "https://es.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")) + "?action=raw"
    t = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "GaluchaStats-data/1.0"}), timeout=30).read().decode("utf-8")
    open(p, "w", encoding="utf-8").write(t); time.sleep(2); return t

def clean(s):
    s = re.sub(r"\[\[(?:Archivo|File|Imagen):[^\]]*\]\]", "", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s); s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()

def blocks(wt):
    i = 0
    while True:
        i = wt.find("{{Partido", i)
        if i < 0: return
        depth, j = 0, i
        while j < len(wt):
            if wt.startswith("{{", j): depth += 1; j += 2; continue
            if wt.startswith("}}", j):
                depth -= 1; j += 2
                if depth == 0: break
                continue
            j += 1
        yield wt[i:j]; i = j

def field(b, name):
    m = re.search(r"\n\s*\|\s*" + name + r"\s*=([^\n]*)", b)
    return m.group(1).strip() if m else ""

def parse(season, wt, page):
    out = []
    for b in blocks(wt):
        fd = fecha(field(b, "fecha"))
        rs = re.match(r"\s*(\d+)\s*[:\-–]\s*(\d+)", field(b, "resultado"))
        if not fd or not rs: continue  # sin jugar
        pen = re.match(r"\s*(\d+)\s*[:\-–]\s*(\d+)", field(b, "resultado penalti"))
        h, a = canon(clean(field(b, "local"))), canon(clean(field(b, "visita")))
        if not h or not a: continue
        out.append({"date": fd, "competition_id": "primera-b", "season": str(season),
                    "tournament": TOURN.get(season, f"Primera B {season}"), "stage": "Final del torneo" if not page.startswith("Anexo") else "Liguilla de ascenso",
                    "home": h, "away": a, "home_goals": int(rs.group(1)), "away_goals": int(rs.group(2)),
                    "home_pens": pen.group(1) if pen else "", "away_pens": pen.group(2) if pen else "", "is_final": 0,
                    "venue": clean(field(b, "estadio")), "source": f"wikipedia:es:{page}"})
    return out

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", default="data/raw/wiki_b"); o = ap.parse_args(); os.makedirs(o.cache, exist_ok=True)
    import json, unicodedata
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    def tid(n):
        if n.lower() in cat: return cat[n.lower()]
        return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()).strip("-")
    seen = set()
    for f in os.listdir("data/matches"):
        if f.endswith(".csv") and os.path.join("data/matches", f) != OUT:
            for r in csv.DictReader(open(os.path.join("data/matches", f), encoding="utf-8")): seen.add((r["date"], tid(r["home"]), tid(r["away"])))
    rows = []
    for season, pages in PAGES.items():
        got = []
        for p in pages:
            try: got += parse(season, fetch(p, o.cache), p)
            except Exception as e: print("  no se pudo leer", p, e)
        new = [m for m in got if (m["date"], tid(m["home"]), tid(m["away"])) not in seen]
        print(season, len(got), "partidos,", len(new), "nuevos"); rows += new
    for season, d, h, a, hg, ag, hp, ap_, venue, src in MANUAL:
        if (d, tid(h), tid(a)) in seen: continue
        rows.append({"date": d, "competition_id": "primera-b", "season": str(season), "tournament": TOURN.get(season, f"Primera B {season}"),
                     "stage": "Liguilla de ascenso", "home": h, "away": a, "home_goals": hg, "away_goals": ag, "home_pens": hp, "away_pens": ap_,
                     "is_final": 0, "venue": venue, "source": f"wikipedia:es:{src}"})
    rows.sort(key=lambda r: r["date"])
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\r\n"); w.writeheader(); w.writerows(rows)
    print("→", OUT, len(rows))
