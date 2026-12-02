#!/usr/bin/env python3
"""Actualización semanal de la Primera B (Liga de Ascenso), sin el sitio de la ANFP (bloquea el acceso automático).

Uso: python3 scripts/primera_b/actualizar.py [--season AAAA]
  1. Fase regular de la temporada en curso: vuelve a bajar su página de Wikipedia y regenera data/matches/primera-b.csv.
  2. Liguilla / play-offs y final: vuelve a bajar las páginas de la temporada en curso (liguillas.py).
  3. Próximos partidos: los de "Liga de Ascenso" del repositorio público guigalhano/jogos-chile-scraper
     (que toma la programación de campeonatochileno.cl) → data/matches/primera-b-programados.csv, para marcar "Voy".
Después: npm run data:ingest && npm run data:verify. Wikipedia suele tener los resultados al día siguiente.
"""
import argparse, csv, datetime as dt, glob, io, json, os, re, subprocess, sys, unicodedata, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from rsssf import canon, FIELDS
from liguillas import PAGES

SCRAPER = "https://raw.githubusercontent.com/guigalhano/jogos-chile-scraper/main/data/jogos_programados.csv"
OUT = "data/matches/primera-b-programados.csv"

def run(*cmd): print("$", " ".join(cmd)); subprocess.run(cmd, check=True)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--season", type=int, default=dt.date.today().year); o = ap.parse_args()
    y = o.season
    # 1 y 2: borrar la copia local de la temporada en curso para que se baje de nuevo
    for f in [f"data/raw/primera_b/{y}.txt", *glob.glob(f"data/raw/wiki_b/*{y}*.wt")]:
        if os.path.exists(f): os.remove(f)
    run(sys.executable, "scripts/primera_b/build.py")
    if y in PAGES: run(sys.executable, "scripts/primera_b/liguillas.py")
    else: print(f"  (agrega las páginas de la liguilla {y} en PAGES de liguillas.py cuando existan)")
    run(sys.executable, "scripts/primera_b/goles_wiki.py")  # goleadores (anexo "Detalle de resultados"; agrega el del año nuevo en ANNEX)
    # 3: programación
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    tid = lambda n: cat.get(n.lower()) or re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()).strip("-")
    seen = set()
    for f in glob.glob("data/matches/*.csv"):
        if f != OUT:
            for r in csv.DictReader(open(f, encoding="utf-8")): seen.add((r["date"], tid(r["home"]), tid(r["away"])))
    body = urllib.request.urlopen(urllib.request.Request(SCRAPER, headers={"User-Agent": "GaluchaStats-data/1.0"}), timeout=30).read().decode("utf-8-sig")
    today = dt.date.today().isoformat(); rows = []
    for r in csv.DictReader(io.StringIO(body)):
        if "ascenso" not in r["competicao"].lower() or r["data"] < today: continue
        h, a = canon(r["mandante"]), canon(r["visitante"])
        if (r["data"], tid(h), tid(a)) in seen: continue
        rows.append({"date": r["data"], "competition_id": "primera-b", "season": r["data"][:4], "tournament": f"Primera B {r['data'][:4]}",
                     "stage": r.get("rodada") or "", "home": h, "away": a, "home_goals": "", "away_goals": "", "home_pens": "", "away_pens": "",
                     "is_final": 0, "venue": r.get("estadio") or "",
                     "source": f"github:guigalhano/jogos-chile-scraper (campeonatochileno.cl; actualizado {r.get('atualizado_em', '')[:10]}) (programado {r['data']} {r.get('hora', '')})"})
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\r\n"); w.writeheader(); w.writerows(rows)
    print("→", OUT, len(rows), "partidos programados")

if __name__ == "__main__":
    main()
