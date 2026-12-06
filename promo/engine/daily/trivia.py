"""Trivia diaria del fútbol chileno para el video del estadio.
Solo usa datos del propio sitio (rama main del repo: partidos 2024-2026 y goles), así la respuesta es verificable.
Tipos:
  ultimo  - ¿Cómo terminó el último A vs B?
  goleador - ¿Quién es el goleador de X en el torneo 2026?
  ganados - ¿Cuántos partidos ganó X en el torneo 2025?
  goleada - ¿Cuál fue la goleada más grande del torneo 2025/2026?
Guarda las preguntas usadas en hinchas/trivia.json para no repetir y para revelar la respuesta al día siguiente.
"""
import csv, io, json, os, random, subprocess, collections

RAW = 'https://raw.githubusercontent.com/rafaelweberva99/Galeriastast/main/'


def _get(path):
    return subprocess.run(['curl', '-sfL', '--max-time', '120', RAW + path], capture_output=True, text=True, check=True).stdout


def load():
    m = list(csv.DictReader(io.StringIO(_get('data/matches/2024-2026.csv'))))
    g = list(csv.DictReader(io.StringIO(_get('data/goals/goals.csv'))))
    played = [r for r in m if r['home_goals'] != '' and r['away_goals'] != '']
    return played, g


def wrap(text, n=20):
    out, cur = [], ''
    for w in text.split():
        if cur and len(cur) + 1 + len(w) > n: out.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    if cur: out.append(cur)
    return out


def _opts(correct, decoys, rng):
    o = [correct] + [d for d in decoys if d != correct][:2]
    rng.shuffle(o)
    return o, o.index(correct)


def q_ultimo(played, name, a, b, rng):
    ms = [r for r in played if {r['home'], r['away']} == {a, b}]
    if not ms: return None
    r = max(ms, key=lambda r: r['date'])
    h, w = int(r['home_goals']), int(r['away_goals'])
    fmt = lambda x, y: f"{name(r['home'])} {x}-{y} {name(r['away'])}"
    pens = r.get('home_pens') or ''
    if h == w and pens: return None   # definido a penales: la pregunta sería ambigua
    decoys = [fmt(*s) for s in [(w, h), (h + 1, w), (h, w + 1), (h + 1, w + 1), (max(0, h - 1), w)] if s != (h, w)]
    rng.shuffle(decoys)
    o, k = _opts(fmt(h, w), decoys, rng)
    q = f"¿Cómo terminó el último partido entre {name(a)} y {name(b)}?"
    return dict(key=f'ultimo:{min(a,b)}:{max(a,b)}:{r["date"]}', q=q, say=f"¿Cómo terminó el último partido entre {name(a, True)} y {name(b, True)}?", opts=o, ok=k,
                answer=o[k], fuente=f"{r['date']} · {r['tournament']}")


def q_goleador(played, goals, name, club, rng):
    ids = {f"{r['date']}_{r['home']}_{r['away']}" for r in played if r['season'] == '2026' and r['competition_id'] == 'primera-division'}
    c = collections.Counter(x['player'] for x in goals if x['match_id'] in ids and x['scoring_team_id'] == club and x['own_goal'] != '1')
    top = c.most_common()
    if len(top) < 3 or top[0][1] == top[1][1] or top[0][1] < 4: return None
    o, k = _opts(top[0][0], [p for p, _ in top[1:4]], rng)
    return dict(key=f'goleador:{club}:2026', q=f"¿Quién es el goleador de {name(club)} en el torneo 2026?", say=f"¿Quién es el goleador de {name(club, True)} en el torneo 2026?",
                opts=o, ok=k, answer=f"{top[0][0]} ({top[0][1]} goles)", fuente='Primera División 2026, partidos jugados')


def q_ganados(played, name, club, rng):
    rs = [r for r in played if r['season'] == '2025' and r['competition_id'] == 'primera-division' and club in (r['home'], r['away'])]
    if len(rs) < 25: return None
    n = sum(1 for r in rs if (int(r['home_goals']) - int(r['away_goals'])) * (1 if r['home'] == club else -1) > 0)
    d = [n + x for x in rng.sample([-4, -3, 3, 4, 5], 3) if n + x >= 0]
    o, k = _opts(str(n), [str(x) for x in d], rng)
    return dict(key=f'ganados:{club}:2025', q=f"¿Cuántos partidos ganó {name(club)} en el torneo 2025?", say=f"¿Cuántos partidos ganó {name(club, True)} en el torneo 2025?",
                opts=o, ok=k, answer=f"{n} partidos", fuente='Primera División 2025')


def q_goleada(played, name, season, rng):
    rs = [r for r in played if r['season'] == season and r['competition_id'] == 'primera-division']
    rs.sort(key=lambda r: -abs(int(r['home_goals']) - int(r['away_goals'])))
    mg = lambda r: abs(int(r['home_goals']) - int(r['away_goals']))
    if len(rs) < 3 or mg(rs[0]) == mg(rs[1]): return None
    f = lambda r: f"{name(r['home'])} {r['home_goals']}-{r['away_goals']} {name(r['away'])}"
    o, k = _opts(f(rs[0]), [f(r) for r in rs[2:6]], rng)
    return dict(key=f'goleada:{season}', q=f"¿Cuál fue la goleada más grande del torneo {season}?", say=f"¿Cuál fue la goleada más grande del torneo {season}?",
                opts=o, ok=k, answer=o[k], fuente=f'Primera División {season}')


def make(day, state_path, name, focus, rivals):
    """focus: clubes de Primera destacados hoy (primero el más importante). rivals: otros clubes con hinchas."""
    st = json.load(open(state_path)) if os.path.exists(state_path) else {'usadas': [], 'dias': {}}
    if st['dias'].get(day): return st['dias'][day], st   # misma pregunta si se vuelve a correr el mismo día
    rng = random.Random(day)
    played, goals = load()
    tipos = ['ultimo', 'goleador', 'ganados', 'ultimo', 'goleada']
    start = len(st['dias']) % len(tipos)
    cands = []
    for t in tipos[start:] + tipos[:start]:
        for club in focus + rivals:
            if t == 'ultimo':
                for b in ['colo-colo', 'universidad-de-chile', 'universidad-catolica'] + rivals:
                    if b != club: cands.append(lambda c=club, b=b: q_ultimo(played, name, c, b, rng))
            elif t == 'goleador': cands.append(lambda c=club: q_goleador(played, goals, name, c, rng))
            elif t == 'ganados': cands.append(lambda c=club: q_ganados(played, name, c, rng))
        if t == 'goleada':
            for s in ['2026', '2025']: cands.append(lambda s=s: q_goleada(played, name, s, rng))
    for f in cands:
        q = f()
        if q and q['key'] not in st['usadas'] and all(len(x) <= 30 for x in q['opts']):
            q['q_lines'] = wrap(q['q'], 20)
            return q, st
    return None, st


def save(state_path, st, day, q):
    if q and day not in st['dias']:
        st['usadas'].append(q['key'])
    st['dias'][day] = q
    json.dump(st, open(state_path, 'w'), ensure_ascii=False, indent=1)


def ayer(state_path, day):
    if not os.path.exists(state_path): return None
    st = json.load(open(state_path))
    prev = sorted(d for d in st['dias'] if d < day)
    return st['dias'][prev[-1]] if prev and st['dias'][prev[-1]] else None
