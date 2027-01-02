#!/usr/bin/env python3
"""Segunda División Profesional de Chile (2014-15 a hoy): partidos de la fase regular, desde Wikipedia en español.

Uso: python3 scripts/segunda/build.py [--cache DIR] [--no-fetch]
Usa el mismo lector de tablas "Fecha N" que la Primera B (scripts/primera_b/build.py): local, resultado, visita,
estadio y día. Escribe data/matches/segunda.csv. Wikipedia no trae los goleadores por partido de esta división.
Las finales / liguillas (cuadros sin fecha) no se cargan. Después: npm run data:ingest.
"""
import argparse, csv, os, re, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'primera_b'))
from build import parse, get, venue  # noqa: E402

# (clave, año de inicio, título en Wikipedia, temporada cruzada: los meses ene-jun caen en el año siguiente, nombre del torneo)
SEASONS = [('2014-15', 2014, 'Segunda División Profesional de Chile 2014-15', True, 'Segunda División 2014-15'),
           ('2015-16', 2015, 'Segunda División Profesional de Chile 2015-16', True, 'Segunda División 2015-16'),
           ('2016-17', 2016, 'Segunda División Profesional de Chile 2016-17', True, 'Segunda División 2016-17'),
           ('2017', 2017, 'Torneo de Transición Segunda División Profesional de Chile 2017', False, 'Segunda División 2017 (Transición)'),
           ('2018', 2018, 'Segunda División Profesional de Chile 2018', False, 'Segunda División 2018'),
           ('2019', 2019, 'Segunda División Profesional de Chile 2019', False, 'Segunda División 2019'),
           # 2020 se jugó entre septiembre 2020 y febrero 2021 (pandemia).
           ('2020', 2020, 'Segunda División Profesional de Chile 2020', True, 'Segunda División 2020')] + \
          [(str(y), y, f'Segunda División Profesional de Chile {y}', False, f'Segunda División {y}') for y in range(2021, 2026)] + \
          [('2026', 2026, 'Liga de Segunda 2026', False, 'Segunda División 2026')]
REV = 'revisado 2026-12-18'
# Wikipedia nombra a un mismo club de varias formas: se unifican con el nombre del catálogo (data/catalog/teams.json).
NORM = {'Iberia': 'Deportes Iberia', 'Colchagua': 'Deportes Colchagua', 'Colchagua CD': 'Deportes Colchagua',
        'Independiente': 'Independiente de Cauquenes', 'Deportes Valdivia ()': 'Deportes Valdivia',
        'Deportes Puerto Montt (C)': 'Deportes Puerto Montt', 'DDeportivo Maipo Quilicura': 'Deportivo Maipo Quilicura', 'Deportes Pintana': 'Deportes La Pintana'}
# Algunas tablas (2018) traen el marcador dentro de un enlace externo: [https://... 0 - 1].
EXT = re.compile(r'\[https?://\S+\s+([^\]]+)\]')

def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    for k, y, title, split, name in SEASONS:
        f = os.path.join(cache, f'{k}.txt')
        if os.path.exists(f): continue
        w = get(title); time.sleep(6)
        if not w: sys.exit(f'No se pudo descargar {title}')
        open(f, 'w', encoding='utf-8').write(w)

def build(cache, out):
    rows = []
    for k, y, title, split, name in SEASONS:
        wt = EXT.sub(r'\1', open(os.path.join(cache, f'{k}.txt'), encoding='utf-8').read()).replace('\n||', '\n|')  # celda con "||" al inicio de línea (2018)
        ms = parse(wt, y, split); seen = set()
        for d, f, h, a, hg, ag, st, hr in ms:
            h = h.lstrip('| ').strip(); a = a.lstrip('| ').strip()
            h = NORM.get(h, h); a = NORM.get(a, a); st = st.lstrip('| ').strip()
            if (d, h, a) in seen: continue
            seen.add((d, h, a))
            rows.append([d, 'segunda', y, name, f'Fecha {f}', h, a, hg, ag, '', '', 0, venue(st), f'wikipedia:es:{title} (resultado, fecha y estadio; {REV})'])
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
