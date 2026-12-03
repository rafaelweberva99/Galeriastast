#!/usr/bin/env python3
"""Partidos de Primera A que faltaban en la base, leídos de las páginas de RSSSF (chileYYYY.html).

Uso: python3 scripts/primera_a/rsssf_extra.py [--cache DIR] [--no-fetch]
Por ahora: Liguilla Pre-Copa Sudamericana 2003 (31 partidos, con goleadores).
Escribe data/matches/primera-a-extra.csv y data/goals/goals-primera-a-extra.csv. Después: npm run data:ingest.
"""
import argparse, csv, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "primera_b"))
from rsssf import fetch, canon, scorers, FIELDS, MATCH

# (año, título de la sección en RSSSF, torneo en la base)
SECTIONS = [(2003, "Liguilla Pre-Copa Sudamericana", "Liguilla Sudamericana 2003")]
STAGES = {"first round": "Primera ronda", "second round": "Segunda ronda", "third round": "Tercera ronda", "finals": "Final", "final": "Final"}
MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
# Erratas de RSSSF: (fecha, local, visita) → penales corregidos. UC-Ovalle 2003: RSSSF anota 4-5, pero la UC pasó de ronda.
FIX_PENS = {("2003-07-13", "Universidad Católica", "Deportes Ovalle"): ("5", "4")}
M_OUT, G_OUT = "data/matches/primera-a-extra.csv", "data/goals/goals-primera-a-extra.csv"

def section(txt, title):
    i = txt.find(title)
    if i < 0: raise SystemExit(f"no encontré la sección {title}")
    end = re.search(r"\n(Qualified|Liguilla|Copa|Primera|Segunda|Top ?scorers)", txt[i + len(title):])
    return txt[i: i + len(title) + (end.start() if end else len(txt))]

def parse(year, text, tourn):
    rows, stage, date, cur = [], "", None, None
    lines = text.split("\n")
    for k, ln in enumerate(lines):
        s = ln.strip()
        st = re.match(r"^(First Round|Second Round|Third Round|Finals?)\b", s, re.I)
        if st: stage = STAGES[st.group(1).lower()]
        d = re.search(r"\[(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\]", s)
        if d: date = f"{year}-{MON[d.group(1)]:02d}-{int(d.group(2)):02d}"
        m = MATCH.match(ln)
        if m and not st:
            h, a = canon(m.group(1)), canon(m.group(4))
            pen = re.search(r"(\d+)-(\d+) pen", ln)
            # goleadores: el corchete de las líneas siguientes (puede seguir en varias líneas)
            g, j = "", k + 1
            if j < len(lines) and lines[j].strip().startswith("["):
                while j < len(lines):
                    g += " " + lines[j].strip()
                    if "]" in lines[j]: break
                    j += 1
            hp, ap = (pen.group(1), pen.group(2)) if pen else ("", "")
            hp, ap = FIX_PENS.get((date, h, a), (hp, ap))
            rows.append({"date": date, "competition_id": "primera-division", "season": str(year), "tournament": tourn, "stage": stage,
                         "home": h, "away": a, "home_goals": int(m.group(2)), "away_goals": int(m.group(3)), "home_pens": hp, "away_pens": ap,
                         "is_final": 0, "venue": "", "source": f"rsssf:chile{year}", "_goals": g.strip()})
    return rows

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", default="data/raw/rsssf"); ap.add_argument("--no-fetch", action="store_true"); o = ap.parse_args()
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    tid = lambda n: cat.get(n.lower()) or re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()).strip("-")
    matches, goals = [], []
    for year, title, tourn in SECTIONS:
        rows = parse(year, section(fetch(year, o.cache, o.no_fetch), title), tourn)
        for r in rows:
            hg, ag = r["home_goals"], r["away_goals"]; sc = scorers(r.pop("_goals")) if hg + ag else None
            if sc and hg == 0 and not sc[1] and len(sc[0]) == ag: sc = ([], sc[0])  # sin ";": si el local no anotó, son de la visita
            if not sc or len(sc[0]) != hg or len(sc[1]) != ag: continue
            h, a = tid(r["home"]), tid(r["away"]); mid = f"{r['date']}_{h}_{a}"
            for team, gs in ((h, sc[0]), (a, sc[1])):
                for name, minute, og, pen in gs:
                    goals.append({"match_id": mid, "date": r["date"], "home_team_id": h, "away_team_id": a, "scoring_team_id": team, "player": name,
                                  "minute": minute, "own_goal": int(og), "penalty": int(pen), "source": r["source"]})
        for r in rows: r.pop("_goals", None)
        matches += rows; print(year, tourn, len(rows), "partidos")
    with open(M_OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\r\n"); w.writeheader(); w.writerows(matches)
    GF = "match_id,date,home_team_id,away_team_id,scoring_team_id,player,minute,own_goal,penalty,source".split(",")
    with open(G_OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=GF, lineterminator="\r\n"); w.writeheader(); w.writerows(goals)
    print("→", M_OUT, len(matches), "|", G_OUT, len(goals), "goles")

if __name__ == "__main__":
    main()
