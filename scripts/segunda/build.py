#!/usr/bin/env python3
"""Segunda División Profesional de Chile (2021 a hoy): partidos de la fase regular, desde Wikipedia en español.

Uso: python3 scripts/segunda/build.py [--cache DIR] [--no-fetch]
Usa el mismo lector de tablas "Fecha N" que la Primera B (scripts/primera_b/build.py): local, resultado, visita,
estadio y día. Escribe data/matches/segunda.csv. Wikipedia no trae los goleadores por partido de esta división.
Las finales / liguillas (cuadros sin fecha) no se cargan. Después: npm run data:ingest.
"""
import argparse, csv, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'primera_b'))
from build import parse, get, venue  # noqa: E402

SEASONS = [(y, f'Segunda División Profesional de Chile {y}') for y in range(2021, 2026)] + [(2026, 'Liga de Segunda 2026')]
REV = 'revisado 2026-12-18'
# Wikipedia nombra a un mismo club de varias formas: se unifican con el nombre del catálogo (data/catalog/teams.json).
NORM = {'Iberia': 'Deportes Iberia', 'Colchagua': 'Deportes Colchagua', 'Independiente': 'Independiente de Cauquenes'}

def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    for y, title in SEASONS:
        f = os.path.join(cache, f'{y}.txt')
        if os.path.exists(f): continue
        w = get(title); time.sleep(6)
        if not w: sys.exit(f'No se pudo descargar {title}')
        open(f, 'w', encoding='utf-8').write(w)

def build(cache, out):
    rows = []
    for y, title in SEASONS:
        ms = parse(open(os.path.join(cache, f'{y}.txt'), encoding='utf-8').read(), y, False); seen = set()
        for d, f, h, a, hg, ag, st, hr in ms:
            h = NORM.get(h, h); a = NORM.get(a, a); st = st.lstrip('| ').strip()
            if (d, h, a) in seen: continue
            seen.add((d, h, a))
            rows.append([d, 'segunda', y, f'Segunda División {y}', f'Fecha {f}', h, a, hg, ag, '', '', 0, venue(st), f'wikipedia:es:{title} (resultado, fecha y estadio; {REV})'])
    rows.sort(key=lambda r: (r[0], r[5]))
    with open(out, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh, lineterminator='\n')
        w.writerow(['date', 'competition_id', 'season', 'tournament', 'stage', 'home', 'away', 'home_goals', 'away_goals', 'home_pens', 'away_pens', 'is_final', 'venue', 'source'])
        w.writerows(rows)
    print(len(rows), 'partidos en', out)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--cache', default='data/raw/segunda'); ap.add_argument('--no-fetch', action='store_true'); a = ap.parse_args()
    if not a.no_fetch: fetch(a.cache)
    build(a.cache, 'data/matches/segunda.csv')
