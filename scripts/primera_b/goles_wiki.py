#!/usr/bin/env python3
"""Goleadores de la Primera B 2014-2026 desde los anexos "Detalle de resultados" de Wikipedia en español.

Uso: python3 scripts/primera_b/goles_wiki.py [--cache DIR]
Lee las plantillas {{Partido}} / {{partidos}} (fecha, local, resultado, visita, goleslocal, golesvisita) y escribe
data/goals/goals-primera-b-wiki.csv solo con los partidos de la base cuyos goles suman el marcador.
Las páginas se guardan en DIR (por defecto data/raw/wiki_b). Después: npm run data:ingest.
"""
import argparse, csv, datetime as dt, glob, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from rsssf import canon
from liguillas import fetch, blocks as _unused, clean

ANNEX = {
    2014: ["Anexo:Primera B de Chile 2014-2015 - Resultados de la fase regular"],
    2015: ["Anexo:Primera B de Chile 2015-2016 - Resultados de la fase regular",
           "Anexo:Primera B de Chile 2015-2016 - Resultados de Liguilla por el 2º ascenso a la Primera División"],
    2016: ["Anexo:Primera B de Chile 2016-2017 - Resultados de la fase regular"],
    2018: ["Anexo:Primera B de Chile 2018 - Detalle de resultados"],
    2019: ["Anexo:Primera B de Chile 2019 - Detalle de resultados", "Anexo:Liguilla de Promoción - Primera B de Chile 2019"],
    2020: ["Anexo:Primera B de Chile 2020 - Detalle de resultados", "Anexo:Play-Offs - Primera B de Chile 2020"],
    2021: ["Anexo:Primera B de Chile 2021 - Detalle de resultados", "Anexo:Play-Offs - Primera B de Chile 2021"],
    2022: ["Anexo:Primera B de Chile 2022 - Detalle de resultados", "Anexo:Play-Offs - Primera B de Chile 2022"],
    2023: ["Anexo:Primera B de Chile 2023 - Detalle de resultados", "Anexo:Play-Offs - Primera B de Chile 2023"],
    2024: ["Anexo:Primera B de Chile 2024 - Detalle de resultados", "Anexo:Play-Offs de la Primera B de Chile 2024"],
    2025: ["Anexo:Liga de Ascenso de Chile 2025 - Detalle de resultados", "Anexo:Play-Offs - Liga de Ascenso de Chile 2025"],
    2026: ["Anexo:Liga de Ascenso de Chile 2026 - Detalle de resultados", "Anexo:Play-offs - Liga de Ascenso 2026", "Liga de Ascenso de Chile 2026"],
}
OUT = "data/goals/goals-primera-b-wiki.csv"
MES = {m: i for i, m in enumerate("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(), 1)}
MES["setiembre"] = 9

def match_blocks(wt):
    for m in re.finditer(r"\{\{\s*[Pp]artidos?\b", wt):
        i, depth, j = m.start(), 0, m.start()
        while j < len(wt):
            if wt.startswith("{{", j): depth += 1; j += 2; continue
            if wt.startswith("}}", j):
                depth -= 1; j += 2
                if depth == 0: break
                continue
            j += 1
        yield wt[i:j]

def field(b, name):
    m = re.search(r"\n\s*\|\s*" + name + r"\s*=(.*?)(?=\n\s*\||\n?\}\}\s*$)", b, re.S)
    return m.group(1).strip() if m else ""

def date_of(s):
    m = re.search(r"\{\{\s*fecha\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})\s*\|\s*(\d{4})", s)
    if m: return f"{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}"
    m = re.search(r"(\d{1,2})\s+de\s+([a-zé]+)\s+(?:de|del)\s+(\d{4})", clean(s).lower())
    if m and m.group(2) in MES: return f"{m.group(3)}-{MES[m.group(2)]:02d}-{int(m.group(1)):02d}"
    return None

def goals_of(s):
    out = []
    for part in re.split(r"<br\s*/?>|\n", s):
        mins = re.findall(r"\{\{\s*gol\s*\|([^}]*)\}\}", part, re.I)
        if not mins: continue
        name = clean(re.sub(r"\{\{\s*gol\s*\|[^}]*\}\}", "", part, flags=re.I)).strip(" ,;")
        name = re.sub(r"^\(?\d+\)?\s*", "", name)
        if not name: continue
        for arg in mins:
            bits = [b.strip() for b in arg.split("|")]
            flags = " ".join(b for b in bits if not re.match(r"^\d", b)).lower()
            for b in bits:
                mm = re.match(r"^(\d{1,3})", b)
                if mm: out.append((name, int(mm.group(1)), "a.g" in flags or "p.p" in flags or "og" in flags, "pen" in flags))
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", default="data/raw/wiki_b"); o = ap.parse_args()
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    tid = lambda n: cat.get(n.lower()) or re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()).strip("-")
    have = {}  # (home_id, away_id) -> [(fecha, hg, ag)] de los partidos de la base
    for f in glob.glob("data/matches/primera-b*.csv"):
        for r in csv.DictReader(open(f, encoding="utf-8")):
            if r["home_goals"] == "": continue
            have.setdefault((tid(r["home"]), tid(r["away"])), []).append((r["date"], int(r["home_goals"]), int(r["away_goals"])))
    rows, stats = [], {}
    for season, pages in ANNEX.items():
        ok = tot = 0
        for p in pages:
            try: wt = fetch(p, o.cache)
            except Exception as e: print("  no se pudo leer", p, e); continue
            for b in match_blocks(wt):
                d = date_of(field(b, "fecha")); rs = re.match(r"\s*(\d+)\s*[:\-–]\s*(\d+)", clean(field(b, "resultado")))
                if not d or not rs: continue
                h, a = tid(canon(clean(field(b, "local")))), tid(canon(clean(field(b, "visita"))))
                hg, ag = int(rs.group(1)), int(rs.group(2))
                if hg + ag == 0: continue
                tot += 1
                # mismo cruce y marcador en la base, con la fecha a ±4 días (por si el anexo y la tabla difieren)
                cand = [x for x in have.get((h, a), []) if x[1] == hg and x[2] == ag and abs((dt.date.fromisoformat(x[0]) - dt.date.fromisoformat(d)).days) <= 4]
                if len(cand) != 1: continue
                gl, gv = goals_of(field(b, "goleslocal")), goals_of(field(b, "golesvisita"))
                if len(gl) != hg or len(gv) != ag: continue
                mid = f"{cand[0][0]}_{h}_{a}"; ok += 1
                for team, gs in ((h, gl), (a, gv)):
                    for name, minute, og, pen in gs:
                        rows.append({"match_id": mid, "date": cand[0][0], "home_team_id": h, "away_team_id": a, "scoring_team_id": team, "player": name,
                                     "minute": minute, "own_goal": int(og), "penalty": int(pen), "source": f"wikipedia:es:{p}"})
        stats[season] = (ok, tot); print(season, f"{ok} de {tot} partidos con goles")
    GF = "match_id,date,home_team_id,away_team_id,scoring_team_id,player,minute,own_goal,penalty,source".split(",")
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=GF, lineterminator="\r\n"); w.writeheader(); w.writerows(rows)
    print("→", OUT, len(rows), "goles")

if __name__ == "__main__":
    main()
