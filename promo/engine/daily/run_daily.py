#!/usr/bin/env python3
"""Video diario "Estadio GaluchaStats".
Uso: python3 daily/run_daily.py YYYY-MM-DD [--no-render]
1) Baja /rankings (hinchas por club) y /estadisticas (hinchas con perfil público, sin contar doble).
2) Compara con la foto del día anterior (hinchas/<fecha>.json) -> clubes que se suman hoy (o, si no hay, los que más crecen).
3) Escribe engine/dayJ.js, subs/J.json, la voz (vo/J*.wav), los subtítulos y renderiza.
4) Deja el video en out_daily/Estadio_GaluchaStats_<fecha>.mp4 y los textos para redes en out_daily/<fecha>.post.json.
"""
import json, os, re, subprocess, sys, glob, datetime, html as H
sys.path.insert(0, os.path.dirname(__file__))
from clubs import info
import trivia

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # .../v3d
ENG = f'{BASE}/engine'; HIN = f'{BASE}/hinchas'; OUT = f'{BASE}/out_daily'
MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
FIRST_DAY = datetime.date(2026, 12, 3)   # día 1 de la serie


def get(url):
    return subprocess.run(['curl', '-sfL', '--max-time', '60', url], capture_output=True, text=True, check=True).stdout


def parse_rankings(s):
    out = {'primera': [], 'primera_b': []}
    i_b = s.find('>Primera B<')
    for m in re.finditer(r'border-top:5px solid (#[0-9a-fA-F]{3,6})[^"]*" href="/rankings/([a-z0-9-]+)"(.*?)</a>', s, re.S):
        color, slug, body = m.group(1), m.group(2), m.group(3)
        name = re.search(r'font-weight:700">([^<]+)<', body); n = re.search(r'class="muted small">(\d+)<', body)
        if not (name and n): continue
        div = 'primera_b' if (i_b > 0 and m.start() > i_b) else 'primera'
        out[div].append((slug, H.unescape(name.group(1)), color, int(n.group(1))))
    return out


def parse_users(s):
    m = re.search(r'(\d+)</span><span class="stat-label">hinchas con perfil p', s)
    return int(m.group(1))


def club_tags(slugs, seed=0):
    """@usuarios públicos de cada club (de /rankings/<club>, en el orden del ranking). Se saltan los de hinchas/no_nombres.txt."""
    skip = set()
    try: skip = {l.strip().lstrip('@').lower() for l in open(f'{HIN}/no_nombres.txt') if l.strip()}
    except FileNotFoundError: pass
    out = {}
    for slug in slugs:
        try: html = get(f'https://galuchastats.com/rankings/{slug}')
        except Exception: continue
        us = []
        for u in re.findall(r'href="/hincha/([^"]+)"', html):
            u = H.unescape(u)
            if u.lower() not in skip and u not in us: us.append(u)
        import random; random.Random(f'{seed}-{slug}').shuffle(us)   # cada día otros nombres quedan adelante
        out[slug] = us
    return out


def prev_snapshot(day):
    files = sorted(f for f in glob.glob(f'{HIN}/*.json') if os.path.basename(f)[:10] < day)
    if not files: return None
    d = json.load(open(files[-1]))
    return d


def join_es(xs):
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' y ' + xs[-1]


def tts(text, path):
    subprocess.run([sys.executable, '-c', f'''
import soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('/tmp/kk/kokoro-v1.0.onnx','/tmp/kk/voices-v1.0.bin')
a,sr=k.create({text.replace("galuchastats.com", "Galúcha Estats punto com").replace("GaluchaStats", "Galúcha Estats")!r}, voice='em_alex', speed=1.0, lang='es')
sf.write({path!r}, a, sr)'''], check=True)
    import soundfile as sf
    return sf.info(path).duration


def main():
    day = sys.argv[1]; render = '--no-render' not in sys.argv
    D = datetime.date.fromisoformat(day); nday = (D - FIRST_DAY).days + 1
    os.makedirs(OUT, exist_ok=True)
    rk = parse_rankings(get('https://galuchastats.com/rankings'))
    users = parse_users(get('https://galuchastats.com/estadisticas'))
    assert len(rk['primera']) >= 16 and len(rk['primera_b']) >= 10, f"rankings raro: {len(rk['primera'])}/{len(rk['primera_b'])}"
    counts = {slug: n for div in rk.values() for slug, _, _, n in div}
    prev = prev_snapshot(day)
    pc = prev.get('clubes', {}) if prev else {}
    pusers = prev.get('usuarios_publicos') if prev else None

    I = {slug: info(slug, name, color) for div in rk.values() for slug, name, color, _ in div}
    unknown = [s for s, x in I.items() if not x['known'] and counts[s] > 0]
    # orden: por hinchas (desc), empate por orden del sitio
    def ordered(div):
        return sorted(div, key=lambda r: -r[3])
    prim = ordered(rk['primera']); primB = [r for r in ordered(rk['primera_b']) if r[3] > 0]
    newA = [r[0] for r in prim if r[3] > 0 and pc.get(r[0], 0) == 0]
    newB = [r[0] for r in primB if pc.get(r[0], 0) == 0]
    modo = 'suman'
    if not prev:
        newA, newB = [], []
    if not newA and not newB:   # sin clubes nuevos: los que más crecen
        modo = 'crecen'
        grow = sorted([s for s in counts if counts[s] > pc.get(s, 0)], key=lambda s: -(counts[s] - pc.get(s, 0)))[:6]
        if not grow: grow = [r[0] for r in prim[:3]]; modo = 'top'
        newA = [s for s in grow if s in dict((r[0], 1) for r in rk['primera'])]; newB = [s for s in grow if s not in newA]
    withFans = sum(1 for r in prim if r[3] > 0)
    diff = users - pusers if pusers is not None else None

    def cap0(x): return x[0].upper() + x[1:]
    # ---------------- textos de voz ----------------
    FMT = nday % 5   # 0 tribuna por clubes, 1 la cancha, 2 noche de estadio, 3 la ola, 4 recorrido por la galería (rota cada día)
    # Modo vitrina (sin crecimiento): el foco es cómo se ve el estadio con los hinchas, no el conteo.
    VIT = not (diff and diff > 0); ESC = ''
    L0V = ['Así se ve el estadio GaluchaStats con nuestros hinchas, cada club en su sector.', 'Así se ve la cancha con nuestros hinchas. ¿Qué hinchada es más grande?',
           'Noche de estadio. Así se ve la galería con nuestros hinchas.', '¡La ola! Así se ve la galería con nuestros hinchas.', 'Recorrido por la galería. Así se ve, sector por sector.'][FMT]
    L0 = L0V if VIT else [f'Somos {users} en el estadio, cada hinchada en su sector.', f'¿Qué hinchada es más grande? Bajamos a los {users} a la cancha.', f'Noche de estadio. {users} hinchas, cada club en su sector.',
          f'¡La ola! {users} hinchas la hacen en la galería.', f'Recorrido por la galería: {users} hinchas, sector por sector.'][FMT] + (f' {diff} más que ayer.' if diff and diff > 0 else '')
    if modo == 'suman':
        parts = []
        if newA: parts.append('Hoy se suman ' + join_es([I[s]['say'] for s in newA]) + '.')
        if newB: parts.append(('Y en la B: ' if newA else 'Hoy se suman, en la B: ') + join_es([I[s]['say'] for s in newB]) + '.')
        L1 = ' '.join(parts); titulo = 'hoy se suman'
    else:
        L1 = ('Hoy crece ' if len(newA + newB) == 1 else 'Hoy crecen ') + join_es([I[s]['say'] for s in newA + newB]) + '.'; titulo = ('hoy crece' if len(newA + newB) == 1 else 'hoy crecen') if modo == 'crecen' else 'los que mandan'
        if modo == 'top': L1 = 'Mandan ' + join_es([I[s]['say'] for s in newA + newB]) + '.'
    if VIT:   # sin hinchas nuevos: gira por las hinchadas (6 por día, rotando para pasar por todas), con los nombres a la vista
        todos = [r[0] for r in prim if r[3] > 0] + [r[0] for r in primB]
        K = min(6, len(todos)); st = (nday * K) % len(todos); pick = set((todos + todos)[st:st + K])
        newA = [r[0] for r in prim if r[0] in pick]; newB = [r[0] for r in primB if r[0] in pick]
        modo = 'gira'; ESC = ['gira', 'pista'][nday % 2]   # días seguidos sin nuevos: alterna la gira por la galería y la vuelta olímpica por la pista
        titulo = 'de visita en la galería' if ESC == 'gira' else 'vuelta olímpica'
        L1 = ('Pasamos por cada galería. ' + ' '.join(cap0(I[s]['say']) + ', presente.' for s in newA + newB)) if ESC == 'gira' else \
             ('¡Vuelta olímpica por la pista! ' + ' '.join('Corre ' + I[s]['say'] + '.' for s in newA + newB))
    top = prim[:3]
    def cap(s): return s[0].upper() + s[1:]
    # sectores del Nacional (pedido 28-dic): 30 sectores repartidos por D'Hondt según hinchas; cada club domina un tramo seguido
    NSEC = 30
    def sectores(cnt):
        cl = [x for x in cnt if cnt[x] > 0]; st = {x: 0 for x in cl}
        for _ in range(NSEC if cl else 0):
            w = max(cl, key=lambda x: (cnt[x] / (st[x] + 1), cnt[x])); st[w] += 1
        out, k = [], 1
        for x in sorted([x for x in cl if st[x]], key=lambda x: (-st[x], -cnt[x])): out.append((x, k, k + st[x] - 1)); k += st[x]
        return out
    SEC = sectores(counts); nsp = {x: b - a + 1 for x, a, b in sectores(pc)} if pc else {}
    def rango(a, b, art=True): return (f'el sector {a}' if a == b else f'los sectores {a} al {b}') if art else (f'sector {a}' if a == b else f'sectores {a}-{b}')
    def nsec(a, b): n = b - a + 1; return 'uno' if n == 1 else str(n)
    L2 = f"De los {NSEC} sectores del Nacional, " + I[SEC[0][0]]['say'] + f" domina {nsec(SEC[0][1], SEC[0][2])}" + ''.join((' y ' if n == len(SEC[1:3]) - 1 else ', ') + f"{I[x]['say']} {nsec(a, b)}" for n, (x, a, b) in enumerate(SEC[1:3])) + '.'
    gan = [(x, a, b) for x, a, b in SEC if (b - a + 1) > nsp.get(x, 0)] if nsp else []
    gtxt = ''
    if gan:
        x, a, b = max(gan, key=lambda g: ((g[2] - g[1] + 1) - nsp.get(g[0], 0), counts[g[0]]))
        gtxt = (f"Hoy {I[x]['say']} conquista su primer sector." if not nsp.get(x) else f"Hoy {I[x]['say']} gana un sector.")
        L2 += ' ' + gtxt
    tSEC = ', '.join(f"{I[x]['short']} {b - a + 1}" for x, a, b in SEC[:3])
    # Primera B: quién lidera (pedido 11-dic)
    LB, tB = '', ''
    if primB:
        b0 = primB[0]
        if len(primB) > 1 and primB[1][3] == b0[3]:
            LB = f"En la B, {I[b0[0]]['say']} y {I[primB[1][0]]['say']} empatan con {b0[3]}."; tB = f"En la B: {I[b0[0]]['short']} y {I[primB[1][0]]['short']} empatan con {b0[3]}."
        else:
            b1 = f" {cap(I[primB[1][0]]['say'])}, {primB[1][3]}." if len(primB) > 1 else ''
            LB = f"En la B, lidera {I[b0[0]]['say']} con {b0[3]}." + b1
            tB = f"En la B lidera {I[b0[0]]['short']} con {b0[3]}" + (f", después {I[primB[1][0]]['short']} {primB[1][3]}" if len(primB) > 1 else '') + '.'
        L2 = L2 + ' ' + LB
    faltan = [r[0] for r in prim if r[3] == 0]
    if not faltan: falta_txt, falta_say = '', ''   # hito de los 16 clubes ya pasó (8 dic): no se menciona más
    elif len(faltan) == 1: falta_txt, falta_say = f"solo falta {I[faltan[0]]['short']}", f"Solo falta {I[faltan[0]]['say']}. ¿Quién es el primero?"
    elif len(faltan) <= 3: falta_txt, falta_say = 'faltan ' + join_es([I[s]['short'] for s in faltan]), 'Faltan ' + join_es([I[s]['say'] for s in faltan]) + '.'
    else: falta_txt, falta_say = '', ''
    L3 = f'Día {nday} de 365 para llenar el Nacional con hinchas del fútbol chileno.' if not faltan else f'{users}, de 45.000. {withFans} de 16 clubes.' + (' ' + falta_say if falta_say else '')
    clubes_txt = '' if not faltan else f"Ya son {withFans} de 16 clubes de Primera." + (f" {falta_say}" if falta_say else '')
    clubes_x = '' if not faltan else f"{withFans} de 16 clubes de Primera ya tienen hinchas." + (f" {falta_say}" if falta_say else '')
    L4 = 'Súmate para llenarlo. Entra a galuchastats.com'
    if VIT:
        L3 = ['Cada hincha tiene su nombre en la galería. ¿Te encontraste?', 'Ahí están, con su nombre arriba. ¿Te encontraste en la galería?'][nday % 2]
        L4 = 'Arma tu galería. Entra a galuchastats.com'
    # ---------------- trivia ----------------
    TST = f'{HIN}/trivia.json'
    tname = lambda slug, say=False: (I[slug]['say'] if say else I[slug]['short']) if slug in I else slug
    primset = {r[0] for r in rk['primera']}
    focus = [x for x in newA + newB if x in primset] + [r[0] for r in prim[:3]]
    rivals = [r[0] for r in prim if r[3] > 0 and r[0] not in focus]
    prevq = trivia.ayer(TST, day)
    try:
        tq, tst = trivia.make(day, TST, tname, list(dict.fromkeys(focus)), rivals)
    except Exception as e:
        print('trivia falló:', e); tq, tst = None, None
    LETRAS = 'ABC'
    if prevq: L0 += f" La trivia de ayer: era la {LETRAS[prevq['ok']]}."
    LT = (tq['say'] + ' Comenta A, B o C.') if tq else ''

    vo = f'{BASE}/vo'; os.makedirs(vo, exist_ok=True)
    texts = [L0, L1, L2, L3] + ([LT] if tq else []) + [L4]; durs = [tts(t, f'{vo}/J{i}.wav') for i, t in enumerate(texts)]
    dT = durs[4] if tq else 0; d4 = durs[-1]
    # tiempos de escena según la voz
    C1 = max(3.0, 0.3 + durs[0] + 0.5)
    C2 = C1 + max(9.0 if VIT else 5.0, 0.2 + durs[1] + (1.4 if VIT else 0.9))
    C3 = C2 + max(4.0, durs[2] + 0.6)
    C4 = C3 + max(4.4, durs[3] + 1.0)
    C5 = C4 + (max(5.5, dT + 2.0) if tq else 0)
    DUR = C5 + max(4.6, d4 + 1.2)
    # cada club entra cuando la voz lo nombra (proporcional a la posición en el texto)
    newt = []
    for s in newA + newB:
        pos = L1.find(I[s]['say']); newt.append(round(C1 + 0.2 + durs[1] * max(0, pos) / len(L1) - 0.1, 2))
    for i in range(1, len(newt)): newt[i] = max(newt[i], newt[i - 1] + (0.9 if VIT else 0.45))

    TAGS = club_tags([r[0] for r in prim if r[3] > 0] + [r[0] for r in primB], nday)
    tag = f'DÍA {nday} DE 365'
    def js(s): return json.dumps(s, ensure_ascii=False)
    lines = ['// GENERADO por daily/run_daily.py — no editar a mano', "import { KITS, INK } from './gs_common.js';", 'export default {',
             f'  sectores: [' + ', '.join(f"[{js(I[x]['short'])}, {a}, {b}, {js(I[x]['c1'])}, {js(I[x]['c2'])}]" for x, a, b in SEC) + f'], secGain: {js(gtxt)}, nsec: {NSEC}, dia: {nday},\n'
             f'  tag: {js(tag)}, users: {users}, titulo: {js(titulo)}, modo: {js(modo)}, falta: {js(falta_txt)}, faltaKit: ' + (I[faltan[0]]['kit'] if len(faltan) == 1 else 'null') + ',',
             f'  prev: {pusers if pusers is not None else 0}, diff: {diff or 0}, variant: {nday % 4}, fmt: {FMT}, vitrina: {js(VIT)}, escena: {js(ESC)},',
             f'  C: [{C1:.2f}, {C2:.2f}, {C3:.2f}, {C4:.2f}, {C5:.2f}, {DUR:.2f}], newt: {json.dumps(newt)},',
             '  trivia: ' + (js({'q': tq['q_lines'], 'opts': tq['opts']}) if tq else 'null') + ',',
             '  ayer: ' + (js({'letra': LETRAS[prevq['ok']], 'answer': prevq['answer']}) if prevq else 'null') + ',',
             '  primera: [' + ', '.join(f"[{js(I[s]['short'])}, {n}, {js(I[s]['c1'])}, {js(I[s]['c2'])}, {I[s]['kit']}]" for s, _, _, n in prim) + '],',
             '  primeraB: [' + ', '.join(f"[{js(I[s]['short'])}, {n}, {I[s]['kit']}, {js(I[s]['c1'])}, {js(I[s]['c2'])}]" for s, _, _, n in primB) + '],',
             '  nuevos: [' + ', '.join(f"[{js(I[s]['label'] + (' +' + str(counts[s] - pc.get(s, 0)) if modo == 'crecen' else ''))}, {js(I[s]['pbg'])}, {js(I[s]['pfg'])}, {I[s]['kit']}, {js('A' if s in newA else 'B')}, {js(I[s]['short'])}]" for s in newA + newB) + '],',
             '  tags: {' + ', '.join(f"{js(I[c]['short'])}: {js(us)}" for c, us in TAGS.items() if c in I) + '},',
             '};']
    open(f'{ENG}/dayJ.js', 'w').write('\n'.join(lines) + '\n')
    keys = [I[s]['say'].split()[-1] for s in newA + newB] + [I[r[0]]['say'].split()[-1] for r in top]
    subs = {'dur': round(DUR, 2), 'keys': keys, 'lines': [
        {'t': 0.3, 'text': L0, 'wav': f'{vo}/J0.wav'}, {'t': round(C1 + 0.2, 2), 'text': L1, 'wav': f'{vo}/J1.wav', 'mv': 110},
        {'t': round(C2 + 0.2, 2), 'text': L2, 'wav': f'{vo}/J2.wav', 'mv': 70}, {'t': round(C3 + 0.2, 2), 'text': L3, 'wav': f'{vo}/J3.wav'},
] + ([{'t': round(C4 + 0.3, 2), 'text': LT, 'wav': f'{vo}/J4.wav', 'nosub': True}] if tq else []) + [
        {'t': round(C5 + 0.2, 2), 'text': L4, 'wav': f'{vo}/J{len(texts) - 1}.wav'}]}
    json.dump(subs, open(f'{BASE}/subs/J.json', 'w'), ensure_ascii=False)

    # ---------------- textos para redes ----------------
    nombres = lambda ss: join_es([I[s]['short'] for s in ss])
    if modo == 'suman':
        hoy = ('Hoy se suman hinchas de ' + nombres(newA) + '.' if newA else '') + ((' En la B: ' if newA else 'Hoy se suman en la B: ') + nombres(newB) + '.' if newB else '')
    elif modo == 'gira':
        hoy = ('Hoy pasamos por la galería de ' + nombres(newA + newB) + '. ¿Te encontraste?') if ESC == 'gira' else ('Vuelta olímpica por la pista: corren ' + nombres(newA + newB) + '. ¿Te encontraste?')
    elif modo == 'top':
        hoy = 'Mandan ' + nombres(newA + newB) + '.'
    else:
        hoy = ('Hoy crece ' if len(newA + newB) == 1 else 'Hoy crecen ') + nombres(newA + newB) + '.'
    t3 = ', '.join(f"{I[s]['short']} {n}" for s, _, _, n in top)
    tags = ['#futbolchileno', '#hinchas', '#galuchastats'] + ['#' + re.sub(r'[^a-z]', '', H.unescape(I[s]['short']).lower().replace('ñ', 'n').replace('á', 'a').replace('é', 'e').replace('í', 'i').replace('ó', 'o').replace('ú', 'u')) for s in (newA + newB)[:2]]
    cab = ['Así se ve el estadio con nuestros hinchas 👀', 'Así se ve la galería con nuestros hinchas 👀', '¿Te encontraste en la galería? 👀'][nday % 3]
    cuerpo = f"Día {nday} de 365 para llenar el Nacional con hinchas del fútbol chileno 🏟️\n" + (cab if VIT else f"Ya somos {users}" + (f" ({diff:+d} desde ayer)" if diff else '') + '.') + f"\n{hoy}\nSectores del Nacional ({NSEC}): {tSEC}." + (f" {gtxt}" if gtxt else '') + (f"\n{tB}" if tB else '') + (f" {clubes_txt}" if clubes_txt else '')
    triv = ''
    if prevq: triv += f"\n✅ Trivia de ayer: era la {LETRAS[prevq['ok']]}, {prevq['answer']}."
    if tq: triv += f"\n🧠 Trivia de hoy: {tq['q']}\n" + '\n'.join(f"{LETRAS[i]}) {o}" for i, o in enumerate(tq['opts'])) + "\nComenta A, B o C 👇 Mañana la respuesta."
    post = {
        'fecha': day, 'dia': nday, 'cover_ms': int((C1 - 0.4) * 1000), 'variant': nday % 4, 'fmt': FMT, 'users': users, 'diff': diff, 'modo': modo, 'unknown_colors': unknown,
        'video': f'Estadio_GaluchaStats_{day}.mp4',
        'trivia': tq, 'trivia_ayer': prevq,
        'ig': cuerpo + triv + ("\nBusca tu nombre en la galería. Arma la tuya: link en la bio.\n\n" if VIT else "\n¿Nos ayudas a llenarlo? Link en la bio. Mañana, nuevo conteo.\n\n") + ' '.join(tags[:5]),
        'tiktok': cuerpo + triv + ("\nBusca tu nombre en la galería. Arma la tuya en galuchastats.com\n\n" if VIT else "\n¿Nos ayudas a llenarlo? galuchastats.com\n\n") + ' '.join(tags[:5]),
        'youtube': cuerpo + triv + ("\nBusca tu nombre en la galería. Arma la tuya en galuchastats.com\n\n" if VIT else "\n¿Nos ayudas a llenarlo? galuchastats.com\n\n") + ' '.join(['#Shorts'] + tags[:5]),
        'yt_title': ((f"Día {nday} de 365 para llenar el Nacional: así se ve con nuestros hinchas 🏟️ #Shorts") if VIT else (f"Día {nday} de 365 para llenar el Nacional: ya somos {users} hinchas 🏟️ #Shorts"))[:100],
        'x': f"🏟️ Estadio GaluchaStats, día {nday}: ya somos {users} hinchas" + (f" ({diff:+d} desde ayer)" if diff else '') + f".\n\n{hoy}\n\nArriba: {t3}." + (f" {tB}" if tB else '') + f"\n{(clubes_x + ' ') if clubes_x else ''}Quedan {f'{45000 - users:,}'.replace(',', '.')} asientos por llenar." + triv.replace('\n✅', '\n\n✅').replace('\n🧠', '\n\n🧠') + "\n\n¿Y tu club? galuchastats.com",
    }
    json.dump(post, open(f'{OUT}/{day}.post.json', 'w'), ensure_ascii=False, indent=1)
    if tst is not None and tq: trivia.save(TST, tst, day, tq)
    # foto del día (para comparar mañana)
    json.dump({'fecha': day, 'usuarios_publicos': users, 'clubes': counts}, open(f'{HIN}/{day}.json', 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: post[k] for k in ('users', 'diff', 'modo', 'unknown_colors')}, ensure_ascii=False)); print(texts); print('C', C1, C2, C3, C4, DUR, 'newt', newt)

    if not render: return
    env = dict(os.environ, CHROME='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', PAGE='gs.html', XQ='&v=J&nocaps=1')
    subprocess.run(['python3', f'{BASE}/subs/mksubs.py', f'{BASE}/subs/J.json', f'{BASE}/subs/J.ass'], check=True, cwd=BASE)
    subprocess.run(['node', 'render.cjs', 'out/videoJ.mp4', '1080', '1920', '30'], check=True, cwd=ENG, env=env, stdout=subprocess.DEVNULL)
    ts = ' '.join(str(l['t']) for l in subs['lines'])
    subprocess.run(['bash', f'{BASE}/final.sh', 'J', f'{OUT}/{post["video"]}', ts], check=True, cwd=BASE)
    print('VIDEO', f'{OUT}/{post["video"]}')


if __name__ == '__main__':
    main()
