#!/usr/bin/env python3
"""Goleadores de Primera A 2000-2001 desde RSSSF, que solo trae apellidos ("[González 11, Vergara 93; Dundo 43pen]").

Uso: DATABASE_PATH=/tmp/base.db npm run data:ingest && python3 scripts/goals/rsssf_apellidos.py --db /tmp/base.db [--years 2000-2001]

Cada apellido se convierte en nombre completo buscando en los goleadores que ya están en la base (otras fuentes, con nombre
completo): mismo club en las 3 temporadas anteriores o posteriores; si no, cualquier club en ±2 temporadas. Solo se acepta si
hay UN único jugador posible (con la inicial, si RSSSF la da). Un partido se escribe solo si todos sus goleadores se resolvieron,
sus goles suman el marcador y aún no tiene goleadores en la base. Salida: data/goals/goals-primera-a-rsssf.csv.
"""
import argparse, csv, os, re, sqlite3, sys, unicodedata
from collections import Counter, defaultdict
from datetime import date
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "primera_b"))
from rsssf_chile import parse_page, fetch, norm, ALIASES
from rsssf import scorers

OUT = "data/goals/goals-primera-a-rsssf.csv"
GF = "match_id,date,home_team_id,away_team_id,scoring_team_id,player,minute,own_goal,penalty,source".split(",")
strip = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
EXTRA = {"univ. de chile": "universidad-de-chile", "a. italiano": "audax-italiano", "prov. osorno": "provincial-osorno", "coquimbo u.": "coquimbo-unido"}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--db", required=True); ap.add_argument("--years", default="2000-2001"); ap.add_argument("--cache", default="data/raw/rsssf")
    a = ap.parse_args(); y0, _, y1 = a.years.partition("-"); years = range(int(y0), int(y1 or y0) + 1)
    db = sqlite3.connect(a.db)
    teams = {norm(n): i for i, n in db.execute("select id, name from teams")}
    teams.update({norm(s): i for i, s in db.execute("select id, short_name from teams") if s}); teams.update(ALIASES); teams.update({norm(k): v for k, v in EXTRA.items()})
    existing = defaultdict(list)
    for mid, d, h, v, hg, ag in db.execute("select id, date, home_team_id, away_team_id, home_goals, away_goals from matches where competition_id='primera-division' and home_goals is not null"):
        existing[(h, v, hg, ag)].append((d, mid))
    done = {r[0] for r in db.execute("select distinct match_id from goals where source not like 'rsssf:apellidos%'")}
    # índice de jugadores con nombre completo: (temporada, club) -> nombres
    idx = defaultdict(Counter)
    for season, team, player in db.execute("select m.season, g.team_id, g.player from goals g join matches m on m.id = g.match_id where g.own_goal = 0 and g.source not like 'rsssf:apellidos%'"):
        if len(player.split()) >= 2: idx[(season, team)][player] += 1

    def resolve(raw, team, season):
        raw = orig = re.sub(r"\s+", " ", raw).strip()
        ini = None
        m = re.match(r"^([A-ZÁÉÍÓÚÑ])\.\s*(.+)$", raw)
        if m: ini, raw = m.group(1).lower(), m.group(2)
        sur = strip(raw).split()
        def fits(full):
            w = strip(full).split()
            ok = any(w[i:i + len(sur)] == sur for i in range(1, len(w) - len(sur) + 1))
            return ok and (ini is None or w[0].startswith(strip(ini)))
        for span, same in ((3, True), (5, True), (2, False)):
            pool = Counter()
            for s in range(season - span, season + span + 1):
                for (s2, t), ps in idx.items():
                    if s2 == s and (t == team or not same):
                        for p, n in ps.items():
                            if fits(p): pool[p] += n
            # variantes de un mismo jugador ("Francisco Cañete" / "Francisco Cañete Ramírez"): se agrupan y gana la más usada en la base
            groups = []
            for p in sorted(pool, key=lambda p: len(p)):
                g = next((g for g in groups if strip(g[0]) in strip(p)), None)
                (g.append(p) if g else groups.append([p]))
            if len(groups) == 1: return max(groups[0], key=lambda p: pool[p])
            if len(groups) > 1: break
        # RSSSF ya dio nombre y apellido y nadie en la base calza: se usa tal cual
        if len(orig.split()) >= 2 and not re.match(r"^[A-ZÁÉÍÓÚÑ]\.", orig) and orig.split()[0].lower() not in ("von", "de", "del", "di"): return orig
        return None

    rows, st = [], defaultdict(int); unres = defaultdict(int)
    for y in years:
        for d, home, away, hg, ag, gtxt in parse_page(fetch(f"{y % 100:02d}", a.cache), y):
            h, v = teams.get(norm(home)), teams.get(norm(away))
            if not h or not v: st["club desconocido"] += 1; continue
            c = [x for x in existing.get((h, v, hg, ag), []) if abs((date.fromisoformat(x[0]) - d).days) <= 4]
            if len(c) != 1 or hg + ag == 0: continue
            mid, md = c[0][1], c[0][0]
            st["partidos con goles"] += 1
            if mid in done: st["ya tenían goleadores"] += 1; continue
            sc = scorers(f"[{gtxt}]") if gtxt else None
            if sc and hg == 0 and not sc[1] and len(sc[0]) == ag: sc = ([], sc[0])
            if not sc or len(sc[0]) != hg or len(sc[1]) != ag: st["no suman el marcador"] += 1; continue
            out, bad = [], False
            for team, other, gs in ((h, v, sc[0]), (v, h, sc[1])):
                for name, minute, og, pen in gs:
                    full = resolve(name, other if og else team, y)  # autogol: lo hace un jugador del rival
                    if not full: unres[name] += 1; bad = True; continue
                    out.append({"match_id": mid, "date": md, "home_team_id": h, "away_team_id": v, "scoring_team_id": team, "player": full,
                                "minute": minute, "own_goal": int(og), "penalty": int(pen), "source": f"rsssf:apellidos chile{y % 100:02d} (nombre completo desde la base)"})
            if bad: st["algún apellido sin resolver"] += 1; continue
            rows += out; st["agregados"] += 1
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=GF, lineterminator="\r\n"); w.writeheader(); w.writerows(rows)
    print(dict(st)); print("sin resolver (más frecuentes):", sorted(unres.items(), key=lambda x: -x[1])[:25])
    print("→", OUT, len(rows), "goles")

if __name__ == "__main__":
    main()
