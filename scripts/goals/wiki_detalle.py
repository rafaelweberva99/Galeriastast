#!/usr/bin/env python3
"""Goleadores de Primera A desde los anexos "Detalle de resultados" de Wikipedia en español.

Uso: DATABASE_PATH=/tmp/base.db npm run data:ingest && python3 scripts/goals/wiki_detalle.py --db /tmp/base.db [--cache DIR]
Lee las plantillas {{Partido}} / {{partidos}} y escribe data/goals/goals-primera-a-wiki.csv solo para partidos de la base
que aún no tienen goleadores en otro archivo y cuyos goles suman el marcador. Páginas en DIR (data/raw/wiki_a, no se versiona).
"""
import argparse, csv, datetime as dt, glob, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "primera_b"))
from rsssf import canon
from liguillas import fetch, clean
from goles_wiki import match_blocks, field, date_of, goals_of

PAGES = [
    "Anexo:Torneo Clausura 2014 (Chile) - Detalle de resultados",
    "Anexo:Torneo Apertura 2014 (Chile) - Detalle de resultados",
]
OUT = "data/goals/goals-primera-a-wiki.csv"
GF = "match_id,date,home_team_id,away_team_id,scoring_team_id,player,minute,own_goal,penalty,source".split(",")

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", default="data/raw/wiki_a"); ap.add_argument("--db", required=True); o = ap.parse_args(); os.makedirs(o.cache, exist_ok=True)
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    tid = lambda n: cat.get(n.lower()) or re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()).strip("-")
    import sqlite3
    db = sqlite3.connect(o.db)
    have = {}  # (local, visita) -> [(fecha, goles local, goles visita)] de Primera A en la base
    for d, h, a, hg, ag in db.execute("SELECT date, home_team_id, away_team_id, home_goals, away_goals FROM matches WHERE competition_id = 'primera-division' AND home_goals IS NOT NULL"):
        have.setdefault((h, a), []).append((d, hg, ag))
    # partidos que ya tienen goleadores en otro archivo (no se reemplazan)
    done = {r[0] for r in db.execute("SELECT DISTINCT match_id FROM goals")}
    if os.path.exists(OUT):
        mine = {r["match_id"] for r in csv.DictReader(open(OUT, encoding="utf-8"))}
        done -= mine
    rows = []
    for p in PAGES:
        wt = fetch(p, o.cache); ok = tot = nomatch = 0
        for b in match_blocks(wt):
            d = date_of(field(b, "fecha")); rs = re.match(r"\s*(\d+)\s*[:\-–]\s*(\d+)", clean(field(b, "resultado")))
            if not d or not rs: continue
            h, a = tid(canon(clean(field(b, "local")))), tid(canon(clean(field(b, "visita"))))
            hg, ag = int(rs.group(1)), int(rs.group(2))
            if hg + ag == 0: continue
            tot += 1
            cand = [x for x in have.get((h, a), []) if x[1] == hg and x[2] == ag and abs((dt.date.fromisoformat(x[0]) - dt.date.fromisoformat(d)).days) <= 4]
            if len(cand) != 1: nomatch += 1; continue
            mid = f"{cand[0][0]}_{h}_{a}"
            if mid in done: continue
            gl, gv = goals_of(field(b, "goleslocal")), goals_of(field(b, "golesvisita"))
            if len(gl) != hg or len(gv) != ag: continue
            ok += 1
            for team, gs in ((h, gl), (a, gv)):
                for name, minute, og, pen in gs:
                    rows.append({"match_id": mid, "date": cand[0][0], "home_team_id": h, "away_team_id": a, "scoring_team_id": team, "player": name,
                                 "minute": minute, "own_goal": int(og), "penalty": int(pen), "source": f"wikipedia:es:{p}"})
        print(p, f"{tot} con goles; {nomatch} sin partido en la base; {ok} agregados")
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=GF, lineterminator="\r\n"); w.writeheader(); w.writerows(rows)
    print("→", OUT, len(rows), "goles")

if __name__ == "__main__":
    main()
