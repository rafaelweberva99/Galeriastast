"""Arma los videos "previa en el estadio" (motor engine/gs_videoM.js).
python3 makeM.py <nombre> [--stills]  -> escribe engine/dataM.js, la voz, subtítulos, renderiza y deja <v3d>/out_semana/<archivo>.mp4
"""
import json, os, subprocess, sys
import soundfile as sf

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ENG = f'{BASE}/engine'; OUT = f'{BASE}/out_semana'
CHROME = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
Y = '#fcd34d'; GR = '#d1d5db'
TEAM = {
    'antofagasta': dict(label='ANTOFAGASTA', bg='#5aaee0', fg='#fff', kit="{ c: '#5aaee0', c2: '#4690bd', trim: '#ffffff', legs: '#f2f2f2' }"),
    'sanluis': dict(label='SAN LUIS', bg='#ffd800', fg='#1d3d8f', kit='KITS.sanluis'),
    'colo': dict(label='COLO-COLO', bg='#f4f4f4', fg='#141414', kit='KITS.albo'),
    'ohiggins': dict(label="O'HIGGINS", bg='#5bbcf2', fg='#fff', kit='KITS.celeste'),
    'udechile': dict(label='U. DE CHILE', bg='#1638b0', fg='#fff', kit='KITS.azul'),
    'coquimbo': dict(label='COQUIMBO', bg='#ffd700', fg='#141414', kit='KITS.pirata'),
}
CTA = lambda y: dict(t='galuchastats.com', y=1510, size=52)

VIDEOS = {
 'semana': dict(file='Semana_decisiva_3D.mp4', teams=['antofagasta', 'sanluis', 'colo', 'ohiggins', 'udechile', 'coquimbo'], cols=3, rows=6,
   keys=['Antofagasta', 'Luis', 'Colo-Colo', 'Copa', 'domingo', 'ascenso', 'todo'],
   scenes=[
    dict(say='Esta semana se define todo.', cam='wide', items=[dict(pill='ESTA SEMANA EN EL ESTADIO', y=200), dict(t='SE DEFINE', y=330, size=120), dict(t='TODO', y=470, size=160, color=Y)]),
    dict(say='Miércoles: Antofagasta y San Luis, ida de la final por el ascenso.', cam='track', focus=[0, 1], flash='#5aaee0',
         items=[dict(pill='MIÉRCOLES 9 · 20:00', y=210), dict(t='final del ascenso · ida', y=320, size=60, color=Y, d=0.2), dict(row=[0, 1], y=450, d=0.5)]),
    dict(say='Jueves: Colo-Colo y la U defienden su ventaja en la Copa Chile.', cam='trackR', focus=[2, 3, 4, 5], flash='#1638b0',
         items=[dict(pill='JUEVES 10 · 18:00', y=210), dict(t='Copa Chile · semis de vuelta', y=320, size=56, color=Y, d=0.2), dict(row=[3, 2], mid='2-5', y=450, d=0.5), dict(row=[5, 4], mid='0-2', y=560, d=0.8), dict(t='así quedó la ida', y=650, size=40, color=GR, d=1.1)]),
    dict(say='Y el domingo, la final de la Copa y la vuelta del ascenso.', cam='crane', flash='#16a34a',
         items=[dict(pill='DOMINGO 13', y=210), dict(t='FINAL DE LA', y=330, size=80, d=0.2), dict(t='COPA CHILE', y=430, size=100, color=Y, d=0.3), dict(t='y la vuelta del ascenso', y=540, size=52, d=0.7)]),
    dict(say='¿A cuál vas? Márcalo en GaluchaStats.', cam='close', confetti=True, last=True,
         items=[dict(t='¿a cuál', y=300, size=130), dict(t='vas?', y=450, size=160, color=Y, d=0.1), dict(pill='MÁRCALO EN GALUCHASTATS', y=610, size=44, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="Esta semana se define todo 🏟️\n🗓️ Miércoles 9, 20:00: Antofagasta vs San Luis, ida de la final por el ascenso.\n🗓️ Jueves 10, 18:00: vuelta de las semis de Copa Chile. Colo-Colo llega 5-2 ante O'Higgins y la U 2-0 ante Coquimbo.\n🗓️ Domingo 13: final de la Copa Chile y vuelta del ascenso en Quillota.\n¿A cuál vas? Márcalo en GaluchaStats, link en la bio.\n\n#futbolchileno #copachile #primerab #galuchastats #hinchas",
    tiktok="Esta semana se define todo 🏟️\n🗓️ Miércoles 9: Antofagasta vs San Luis, ida de la final por el ascenso.\n🗓️ Jueves 10: vuelta de las semis de Copa Chile (Colo-Colo llega 5-2, la U 2-0).\n🗓️ Domingo 13: final de la Copa Chile y vuelta del ascenso.\n¿A cuál vas? Márcalo en galuchastats.com\n\n#futbolchileno #copachile #primerab #galuchastats #hinchas",
    x="🏟️ Semana decisiva en el fútbol chileno:\n\n🗓️ Mié 9, 20:00 · Antofagasta vs San Luis (final del ascenso, ida)\n🗓️ Jue 10, 18:00 · Colo-Colo vs O'Higgins (ida 5-2) y U. de Chile vs Coquimbo (ida 2-0), semis de Copa Chile\n🗓️ Dom 13 · Final de Copa Chile y vuelta del ascenso\n\n¿A cuál vas? galuchastats.com")),
 'ascenso': dict(file='Final_ascenso_Antofagasta_SanLuis_3D.mp4', teams=['antofagasta', 'sanluis'], cols=7, rows=8, warm=True,
   keys=['Antofagasta', 'Luis', 'Cobreloa', 'Quillota', 'cupo', 'Primera', 'casa'],
   scenes=[
    dict(say='Antofagasta o San Luis: uno sube a Primera.', cam='wide', items=[dict(pill='FINAL DEL ASCENSO', y=200, size=48), dict(vs=[0, 1], y=330, size=60), dict(t='uno sube a Primera', y=560, size=62, color=Y)]),
    dict(say='Cobreloa ya está arriba. Queda un solo cupo.', cam='close', focus=[0, 1], flash='#ff6600',
         items=[dict(pill='COBRELOA YA SUBIÓ', y=220, size=50, bg='#ff6600', fg='#fff'), dict(t='queda', y=350, size=80, d=0.6), dict(t='1 cupo', y=480, size=150, color=Y, d=0.8)]),
    dict(say='Este año, cada uno ganó en su casa: Antofagasta tres a uno, y San Luis dos a uno.', cam='track', focus=[0, 1], dark=0.55, flash='#ffd800',
         items=[dict(t='este año', y=220, size=70), dict(row=[0, 1], mid='3-1', y=360, d=0.3), dict(t='en Antofagasta', y=430, size=40, color=GR, d=0.3), dict(row=[1, 0], mid='2-1', y=560, d=0.9), dict(t='en Quillota', y=630, size=40, color=GR, d=0.9), dict(t='cada uno ganó en su casa', y=760, size=56, color=Y, d=1.6)]),
    dict(say='Ida el miércoles en Antofagasta, y vuelta el domingo en Quillota.', cam='trackR', flash='#5aaee0',
         items=[dict(pill='IDA · MIÉRCOLES 9 · 20:00', y=230, size=44), dict(t='en Antofagasta', y=320, size=58, d=0.1), dict(pill='VUELTA · DOMINGO 13 · 20:30', y=460, size=44, d=1.4), dict(t='en Quillota', y=550, size=58, d=1.5)]),
    dict(say='¿Quién sube? Comenta, y sigue la final en GaluchaStats.', cam='crane', confetti=True, last=True,
         items=[dict(t='¿quién', y=300, size=130), dict(t='sube?', y=450, size=160, color=Y, d=0.1), dict(pill='COMENTA', y=610, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="Antofagasta o San Luis: uno sube a Primera ⬆️\nCobreloa ya está arriba y queda un solo cupo.\nEste año cada uno ganó en su casa: Antofagasta 3-1 San Luis y San Luis 2-1 Antofagasta.\n🗓️ Ida: miércoles 9, 20:00, en Antofagasta.\n🗓️ Vuelta: domingo 13, 20:30, en Quillota.\n¿Quién sube? Comenta 👇\n\n#primerab #ascenso #antofagasta #sanluis #futbolchileno #galuchastats",
    tiktok="Antofagasta o San Luis: uno sube a Primera ⬆️\nCobreloa ya está arriba, queda un cupo. Este año cada uno ganó en su casa (3-1 y 2-1).\n🗓️ Ida: miércoles 9 en Antofagasta. Vuelta: domingo 13 en Quillota.\n¿Quién sube? Comenta 👇\n\n#primerab #ascenso #antofagasta #sanluis #futbolchileno #galuchastats",
    x="⬆️ Final del ascenso: Antofagasta vs San Luis. Uno sube a Primera (Cobreloa ya está arriba).\n\nEste año cada uno ganó en su casa:\nAntofagasta 3-1 San Luis\nSan Luis 2-1 Antofagasta\n\n🗓️ Ida: mié 9, 20:00 (Antofagasta)\n🗓️ Vuelta: dom 13, 20:30 (Quillota)\n\n¿Quién sube? 👇")),
 'semis': dict(file='Semis_Copa_Chile_vuelta_3D.mp4', teams=['colo', 'ohiggins', 'udechile', 'coquimbo'], cols=4, rows=7, sky=['#2f6fc4', '#7fb6ea', '#e8f2fb'],
   keys=['Superclásico', 'Colo-Colo', 'Rancagua', 'Coquimbo', 'domingo', 'final'],
   scenes=[
    dict(say='¿Se viene el Superclásico en la final?', cam='wide', focus=[0, 2], items=[dict(pill='COPA CHILE · SEMIS DE VUELTA', y=200), dict(t='¿SE VIENE EL', y=330, size=90), dict(t='SUPERCLÁSICO?', y=450, size=104, color=Y)]),
    dict(say='Colo-Colo ganó cinco a dos en Rancagua, y la U ganó dos a cero en Coquimbo.', cam='track', flash='#f4f4f4',
         items=[dict(t='así quedó la ida', y=220, size=66), dict(row=[1, 0], mid='2-5', y=370, d=0.3), dict(row=[3, 2], mid='0-2', y=490, d=2.0)]),
    dict(say='Hoy juegan la vuelta, a las seis de la tarde.', cam='trackR', flash='#1638b0',
         items=[dict(pill='HOY · 18:00', y=220, size=56), dict(row=[0, 1], y=370, d=0.3), dict(row=[2, 3], y=480, d=0.6)]),
    dict(say='Si pasan los dos, la final sería Colo-Colo contra la U, el domingo.', cam='close', focus=[0, 2], flash='#fcd34d',
         items=[dict(t='si pasan los dos...', y=230, size=66), dict(row=[0, 2], y=380, size=46, d=0.8), dict(pill='FINAL · DOMINGO 13', y=500, size=48, d=1.6)]),
    dict(say='¿Se da? Comenta sí o no, y sigue la Copa en GaluchaStats.', cam='crane', focus=[0, 2], confetti=True, last=True,
         items=[dict(t='¿se da?', y=330, size=150, color=Y), dict(pill='COMENTA SÍ O NO', y=500, size=52, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="¿Se viene el Superclásico en la final? 🔥\nIda: O'Higgins 2-5 Colo-Colo y Coquimbo 0-2 U. de Chile.\n🗓️ Hoy a las 18:00 se juegan las vueltas.\nSi pasan los dos, la final de la Copa Chile sería Colo-Colo vs la U, el domingo 13.\n¿Se da? Comenta SÍ o NO 👇\n\n#copachile #colocolo #udechile #superclasico #futbolchileno #galuchastats",
    tiktok="¿Se viene el Superclásico en la final? 🔥\nIda: O'Higgins 2-5 Colo-Colo y Coquimbo 0-2 U. de Chile. Hoy 18:00 las vueltas.\nSi pasan los dos: final Colo-Colo vs la U el domingo 13.\n¿Se da? Comenta SÍ o NO 👇\n\n#copachile #colocolo #udechile #superclasico #futbolchileno #galuchastats",
    x="🔥 ¿Se viene el Superclásico en la final de la Copa Chile?\n\nIda:\nO'Higgins 2-5 Colo-Colo\nCoquimbo 0-2 U. de Chile\n\nHoy a las 18:00 se juegan las vueltas. Si pasan los dos, la final sería el domingo 13.\n\n¿Se da? SÍ o NO 👇")),
}


def tts(text, path):
    from kokoro_onnx import Kokoro
    k = Kokoro('/tmp/kk/kokoro-v1.0.onnx', '/tmp/kk/voices-v1.0.bin')
    a, sr = k.create(text.replace('GaluchaStats', 'Galúcha Estats'), voice='em_alex', speed=1.0, lang='es'); sf.write(path, a, sr)
    return len(a) / sr


def main(name, stills=False):
    V = VIDEOS[name]; os.makedirs(OUT, exist_ok=True); P = f'M{name}'
    lines, t0 = [], 0.0
    for i, s in enumerate(V['scenes']):
        wav = f'{BASE}/vo/{P}{i}.wav'; d = tts(s['say'], wav)
        dur = max(4.5, 0.2 + d + 1.4) if s.get('last') else max(3.6, 0.3 + d + 0.8)
        s['dur'] = round(dur, 2); lines.append(dict(t=round(t0 + 0.3, 2), text=s['say'], wav=wav)); t0 += dur
    js = lambda o: json.dumps(o, ensure_ascii=False)
    teams = ', '.join(f"{{ label: {js(TEAM[k]['label'])}, bg: {js(TEAM[k]['bg'])}, fg: {js(TEAM[k]['fg'])}, kit: {TEAM[k]['kit']} }}" for k in V['teams'])
    sc = [{k: v for k, v in s.items() if k not in ('say', 'last')} for s in V['scenes']]
    open(f'{ENG}/dataM.js', 'w').write("// GENERADO por daily/makeM.py\nimport { KITS } from './gs_common.js';\nexport default {\n"
        f"  teams: [{teams}], cols: {V['cols']}, rows: {V['rows']}, sky: {js(V.get('sky'))}, warm: {js(V.get('warm', False))},\n  scenes: {js(sc)},\n}};\n")
    print(name, 'dur', round(t0, 2), [s['dur'] for s in V['scenes']])
    env = dict(os.environ, CHROME=CHROME, PAGE='gs.html', XQ='&v=M&nocaps=1')
    if stills:
        cut = [0]; [cut.append(cut[-1] + s['dur']) for s in V['scenes']]
        ts = [0.0] + [round(c + 2.2, 2) for c in cut[:-1]]
        subprocess.run(['node', 'render.cjs', f'out/m_{name}/x.mp4', '540', '960', '30', *map(str, ts)], check=True, cwd=ENG, env=env, stdout=subprocess.DEVNULL); return
    json.dump(dict(dur=round(t0, 2), keys=V['keys'], lines=lines), open(f'{BASE}/subs/{P}.json', 'w'), ensure_ascii=False)
    subprocess.run(['python3', f'{BASE}/subs/mksubs.py', f'{BASE}/subs/{P}.json', f'{BASE}/subs/{P}.ass'], check=True, cwd=BASE)
    subprocess.run(['node', 'render.cjs', f'out/video{P}.mp4', '1080', '1920', '30'], check=True, cwd=ENG, env=env, stdout=subprocess.DEVNULL)
    # final.sh usa video$v / audio$v / subs/$v.ass
    subprocess.run(['bash', f'{BASE}/final.sh', P, f'{OUT}/{V["file"]}', ' '.join(str(l['t']) for l in lines)], check=True, cwd=BASE)
    json.dump(dict(file=V['file'], **V['texts']), open(f'{OUT}/{name}.post.json', 'w'), ensure_ascii=False, indent=1)
    print('VIDEO', f'{OUT}/{V["file"]}')


if __name__ == '__main__':
    main(sys.argv[1], '--stills' in sys.argv)
