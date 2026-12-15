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
    'everton': dict(label='EVERTON', bg='#2464bf', fg='#ffd200', kit='KITS.everton'),
    'uc': dict(label='U. CATÓLICA', bg='#f2f2ee', fg='#2a5bd7', kit='KITS.cruzado'),
    'limache': dict(label='LIMACHE', bg='#ee1111', fg='#fff', kit='KITS.limache'),
    'serena': dict(label='LA SERENA', bg='#a50d12', fg='#fff', kit='KITS.serena'),
    'nublense': dict(label='ÑUBLENSE', bg='#ee1111', fg='#fff', kit='KITS.nublense'),
    'tu': dict(label='TÚ', bg='#1638b0', fg='#fff', kit='KITS.azul'),
    'amigo': dict(label='TU AMIGO', bg='#f4f4f4', fg='#141414', kit='KITS.albo'),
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
 'amigos': dict(file='Amigos_cara_a_cara_3D.mp4', engine='N', teams=['tu', 'amigo'], cols=7, rows=8,
   keys=['amigos', 'cara', 'yeta', 'juntos', 'yunta', 'hincha', 'GaluchaStats'],
   scenes=[
    dict(say='¿Quién es más hincha: tú, o tu amigo?', cam='wide',
         items=[dict(pill='NUEVO EN GALUCHASTATS', y=200, size=44), dict(t='¿QUIÉN ES', y=340, size=112), dict(t='MÁS HINCHA?', y=470, size=124, color=Y), dict(row=[0, 1], y=630, size=50)]),
    dict(say='Ahora puedes agregar a tus amigos en GaluchaStats.', cam='close', focus=[1], flash='#16a34a',
         items=[dict(pill='AHORA PUEDES', y=200, size=46), dict(t='agregar AMIGOS', y=320, size=92, color=Y, d=0.15), dict(card=True, y=620, d=0.5, flip=2.3, focus=[0, 1])]),
    dict(say='Y compararte con ellos, cara a cara. Partidos en el estadio, efectividad, goles vistos.', cam='track', dark=0.35, flash='#fcd34d', focus=[],
         items=[dict(pill='⚔️ CARA A CARA', y=190, size=48), dict(row=[0, 1], y=320, size=44, d=0.1),
                dict(duel=True, label='partidos en el estadio', a='48', b='31', w=0, y=510, d=1.9, focus=[0]),
                dict(duel=True, label='efectividad', a='54%', b='61%', w=1, y=720, d=3.2, focus=[1]),
                dict(duel=True, label='goles vistos', a='96', b='58', w=0, y=930, d=4.4, focus=[0]),
                dict(t='datos de ejemplo', y=1075, size=30, color=GR, stroke=0)]),
    dict(say='Racha invicta, clásicos, finales. Y al final, quién gana más estadísticas.', cam='trackR', dark=0.35, flash='#1638b0', focus=[],
         items=[dict(row=[0, 1], y=200, size=44),
                dict(duel=True, label='racha invicta más larga', a='11', b='6', w=0, y=370, d=0.2, focus=[0]),
                dict(duel=True, label='clásicos vistos', a='4', b='9', w=1, y=580, d=1.2, focus=[1]),
                dict(duel=True, label='finales vistas', a='2', b='0', w=0, y=790, d=2.1, focus=[0]),
                dict(t='GANAS', y=960, size=90, d=3.6, focus=[0]), dict(t='6 a 3', y=1080, size=130, color=Y, d=3.8)]),
    dict(say='¿Quién es la cábala, y quién es el yeta del grupo?', cam='close', flash='#dc2626',
         items=[dict(t='¿cábala o yeta?', y=230, size=92, color=Y), dict(gauges=[dict(p=74, label='CÁBALA', col='#16a34a'), dict(p=31, label='YETA', col='#dc2626')], y=620, d=0.4, focus=[0])]),
    dict(say='Además, ven a cuántos partidos fueron juntos.', cam='crane', focus=[0, 1], flash='#fcd34d',
         items=[dict(pill='PARTIDOS JUNTOS', y=220, size=50), dict(big='12', count=True, y=460, size=320, d=0.2), dict(t='récord cuando van juntos: 7-3-2', y=680, size=46, d=1.4)]),
    dict(say='Agrega a tu yunta, y compárense en GaluchaStats.', cam='wide', confetti=True, last=True, focus=[0, 1],
         items=[dict(t='agrega a', y=290, size=110), dict(t='TU YUNTA', y=420, size=140, color=Y, d=0.1), dict(pill='Y COMPÁRENSE', y=590, size=52, d=0.8), dict(pill='MENÚ › AMIGOS', y=720, size=44, bg='#ffffff', d=1.2), CTA(0)]),
   ],
   texts=dict(
    ig="¿Quién es más hincha: tú o tu amigo? ⚔️\nAhora en GaluchaStats puedes agregar a tus amigos y compararte cara a cara: partidos en el estadio, efectividad, goles vistos, racha invicta, clásicos, finales, ídolos y verdugos… y el Mufómetro: ¿quién es la cábala y quién el yeta del grupo? 🧂\nAdemás ven a cuántos partidos fueron juntos.\nEtiqueta a tu yunta de estadio 👇 y agrégalo en galuchastats.com (menú Amigos).\n\n#futbolchileno #hinchas #amigos #galuchastats #estadio",
    tiktok="¿Quién es más hincha: tú o tu amigo? ⚔️ Ahora en GaluchaStats agregas amigos y se comparan cara a cara: partidos, efectividad, goles vistos, clásicos, finales y el Mufómetro 🧂 ¿quién es el yeta? Etiqueta a tu yunta 👇 galuchastats.com\n\n#futbolchileno #hinchas #amigos #galuchastats #estadio",
    x="⚔️ Nuevo en GaluchaStats: amigos.\n\nAgrega a tu yunta de estadio y compárense cara a cara:\n🏟️ partidos en el estadio\n📈 efectividad\n⚽ goles vistos\n🔥 racha invicta, clásicos y finales\n🧂 Mufómetro: ¿quién es el yeta?\n🤝 partidos juntos\n\nMenú › Amigos en galuchastats.com")),
}

import copy as _copy
VIDEOS['amigos2'] = _a2 = _copy.deepcopy(VIDEOS['amigos'])
_a2['file'] = 'Amigos_compitan_3D.mp4'
_a2['keys'] = ['amigos', 'cara', 'penal', 'día', 'yunta', 'distintos', 'GaluchaStats']
_sc = _a2['scenes']
_sc[2]['say'] = 'Y compararte con ellos, cara a cara. Aunque sean de clubes distintos.'
_sc[2]['items'] = [dict(pill='⚔️ CARA A CARA', y=190, size=48), dict(row=[0, 1], y=320, size=44, d=0.1),
    dict(t='¿de la U y', y=560, size=96, d=0.4), dict(t='de Colo-Colo?', y=680, size=96, d=0.6),
    dict(t='IGUAL COMPITEN', y=860, size=104, color=Y, d=2.4, focus=[0, 1])]
_sc[3] = dict(say='¿Qué día va cada uno al estadio? ¿Quién vio más goles de penal, más goles agónicos, más remontadas?', cam='track', dark=0.35, flash='#fcd34d', focus=[],
    items=[dict(row=[0, 1], y=200, size=44),
           dict(duel=True, label='día favorito', a='Domingo', b='Sábado', y=370, d=0.3),
           dict(duel=True, label='goles de penal a favor', a='5', b='8', w=1, y=580, d=2.6, focus=[1]),
           dict(duel=True, label="goles agónicos (85' o más)", a='7', b='4', w=0, y=790, d=4.0, focus=[0]),
           dict(duel=True, label='remontadas vistas', a='3', b='1', w=0, y=1000, d=5.2, focus=[0]),
           dict(t='datos de ejemplo', y=1145, size=30, color=GR, stroke=0)])
_sc.insert(4, dict(say='Partidos en fin de semana, estadios distintos, de visita, finales. Y al final, quién gana más estadísticas.', cam='trackR', dark=0.35, flash='#1638b0', focus=[],
    items=[dict(row=[0, 1], y=200, size=44),
           dict(duel=True, label='estadios distintos', a='6', b='11', w=1, y=370, d=0.2, focus=[1]),
           dict(duel=True, label='de visita (más viajero)', a='9', b='15', w=1, y=580, d=1.3, focus=[1]),
           dict(duel=True, label='finales vistas', a='2', b='0', w=0, y=790, d=2.6, focus=[0]),
           dict(t='GANA TU AMIGO', y=960, size=86, d=4.2, focus=[1]), dict(t='14 a 12', y=1080, size=130, color=Y, d=4.4)]))
_a2['texts'] = dict(
    ig="¿Tú de la U y tu amigo de Colo-Colo? Igual pueden competir ⚔️\nAgrega a tus amigos en GaluchaStats y compárense cara a cara: qué día va cada uno al estadio, goles de penal, goles agónicos, remontadas, estadios distintos, de visita, finales… y el Mufómetro 🧂 ¿quién es el yeta?\nY si son del mismo club, ven a cuántos partidos fueron juntos.\nEtiqueta a tu rival de estadio 👇 galuchastats.com (menú Amigos)\n\n#futbolchileno #hinchas #amigos #galuchastats #estadio",
    youtube="¿Tú de la U y tu amigo de Colo-Colo? Igual pueden competir ⚔️\nAgrega a tus amigos en GaluchaStats y compárense cara a cara: qué día va cada uno al estadio, goles de penal, goles agónicos, remontadas, estadios distintos, finales y el Mufómetro 🧂\nEtiqueta a tu rival de estadio 👇 galuchastats.com (menú Amigos)\n\n#Shorts #futbolchileno #hinchas #amigos #galuchastats",
    yt_title="¿Quién es más hincha: tú o tu amigo? ⚔️ Compárense en GaluchaStats #Shorts",
    x="⚔️ ¿Tú de la U y tu amigo de Colo-Colo? Igual pueden competir.\n\nAgrega amigos en GaluchaStats y compárense cara a cara:\n📅 qué día va cada uno\n⚽ goles de penal y agónicos\n🔄 remontadas\n🏟️ estadios distintos y de visita\n🧂 Mufómetro\n\nMenú › Amigos en galuchastats.com")

VIDEOS['wrapped'] = dict(file='Wrapped_2026_3D.mp4', engine='N', teams=['udechile', 'colo'], cols=7, rows=8,
  keys=['Wrapped', 'galería', 'cábala', 'yeta', 'historias', 'GaluchaStats'],
  scenes=[
    dict(say='Tu 2026 en el estadio, como un Wrapped.', cam='wide',
         items=[dict(pill='NUEVO EN GALUCHASTATS', y=200, size=44), dict(t='TU WRAPPED', y=350, size=120, color=Y), dict(t='2026', y=560, size=220, d=0.3)]),
    dict(say='¿Cuántas veces fuiste a la galería este año?', cam='close', focus=[0], flash='#fcd34d',
         items=[dict(pill='ESTE AÑO FUISTE', y=220, size=48), dict(big='14', count=True, y=520, size=320, d=0.3), dict(t='veces a la galería', y=740, size=70, d=1.2)]),
    dict(say='Los goles que viste, tu goleador favorito, tu mes más cabalero y tu mejor racha.', cam='track', dark=0.4, flash='#16a34a', focus=[],
         items=[dict(pill='TARJETA POR TARJETA', y=190, size=46),
                dict(t='⚽ 31 goles vistos', y=360, size=72, d=0.3),
                dict(t='👑 tu goleador favorito', y=500, size=68, d=1.6),
                dict(t='📅 tu mes: OCTUBRE', y=640, size=72, d=3.0, color=Y),
                dict(t='🔥 racha: 6 sin perder', y=780, size=72, d=4.3),
                dict(t='datos de ejemplo', y=900, size=30, color=GR, stroke=0)]),
    dict(say='¿Fuiste cábala o yeta este año? Y compara cada temporada.', cam='close', flash='#dc2626',
         items=[dict(pill='MUFÓMETRO', y=200, size=50), dict(t='¿cábala o yeta?', y=330, size=92, color=Y),
                dict(gauges=[dict(p=71, label='CÁBALA', col='#16a34a'), dict(p=34, label='YETA', col='#dc2626')], y=680, d=0.4, focus=[0])]),
    dict(say='Y lo nuevo: tu alma gemela de galería. Un hincha que fue a los mismos partidos que tú. ¿Quién será?', cam='crane', focus=[0, 1], flash='#ef4f6a',
         items=[dict(pill='NUEVO', y=190, size=46, bg='#ef4f6a', fg='#ffffff'), dict(t='tu ALMA GEMELA', y=320, size=100, color=Y, d=0.1), dict(t='de galería ❤️', y=440, size=80, d=0.4),
                dict(big='9', count=True, y=680, size=260, d=2.0), dict(t='de tus 14 partidos, juntos', y=860, size=58, d=2.6), dict(t='¿quién será? 👀', y=990, size=80, color=Y, d=4.2)]),
    dict(say='Y tu gemelo de calendario: un hincha de otro club que fue al estadio los mismos días que tú. ¿Coincidencia?', cam='wide', dark=0.25, flash='#ff4f7b', focus=[],
         items=[dict(pill='Y TAMBIÉN', y=150, size=42, bg='#ff4f7b', fg='#ffffff'), dict(t='tu GEMELO DE CALENDARIO 📅', y=255, size=66, color=Y, d=0.1),
                dict(cal=True, year=2026, y=380, d=0.5,
                     mine=[[1, 7], [1, 22], [2, 8], [2, 21], [3, 5], [4, 12], [5, 3], [5, 24], [6, 14], [7, 5], [8, 16], [9, 20], [10, 11], [10, 25]],
                     both=[[1, 22], [3, 5], [5, 24], [8, 16], [10, 25]]),
                dict(t='los mismos 5 días, en otro estadio 👀', y=1185, size=52, color=Y, d=3.2)]),
    dict(say='Y compártelo en tus historias, como el de Spotify.', cam='track', focus=[0, 1], flash='#fcd34d',
         items=[dict(t='compártelo en', y=300, size=96), dict(t='TUS HISTORIAS', y=430, size=124, color=Y, d=0.2), dict(pill='INSTAGRAM · TIKTOK · X', y=590, size=46, d=0.8), dict(t='📲', y=780, size=200, d=1.0)]),
    dict(say='Entra a GaluchaStats: tu Wrapped 2026 ya te está esperando.', cam='wide', confetti=True, last=True, focus=[0, 1],
         items=[dict(t='mira tu', y=290, size=110), dict(t='WRAPPED 2026', y=420, size=130, color=Y, d=0.1),
                dict(pill='YA TE APARECE AL ENTRAR', y=590, size=46, d=0.8), dict(pill='MI GALERÍA › WRAPPED', y=710, size=42, bg='#ffffff', d=1.2), CTA(0)]),
  ],
  texts=dict(
    ig="Tu 2026 en el estadio, como un Wrapped 🎬\nCuántas veces fuiste a la galería, tus goleadores, tu mes más cabalero, tu racha y tu Mufómetro: ¿fuiste cábala o yeta?\nY lo nuevo: tu alma gemela de galería ❤️ el hincha que fue a los mismos partidos que tú (sin nombre… ¿quién será? 👀)\nSúbelo a tus historias como el de Spotify 📲\nEntra a GaluchaStats y ya te aparece. Link en la bio.\n\n#wrapped #wrapped2026 #futbolchileno #hinchas #galuchastats #estadio",
    youtube="Tu 2026 en el estadio, como un Wrapped 🎬\nCuántas veces fuiste a la galería, los goles que viste, tu goleador favorito, tu mes más cabalero, tu racha, tu Mufómetro y tu alma gemela de galería ❤️ ¿quién será? 👀\nMíralo y compártelo: galuchastats.com\n\n#Shorts #wrapped #futbolchileno #hinchas #galuchastats",
    yt_title="Tu Wrapped 2026 del estadio ya está listo 🎬 ¿Cábala o yeta? #Shorts",
    x="🎬 Tu Wrapped 2026 del estadio ya está listo en GaluchaStats.\n\n🏟️ veces a la galería\n⚽ goles vistos\n👑 tu goleador\n📅 tu mes más cabalero\n🔥 tu racha\n🧂 ¿cábala o yeta?\n\ngaluchastats.com"))


def tts(text, path):
    from kokoro_onnx import Kokoro
    k = Kokoro('/tmp/kk/kokoro-v1.0.onnx', '/tmp/kk/voices-v1.0.bin')
    a, sr = k.create(text.replace('GaluchaStats', 'Galúcha Estats').replace('Wrapped', 'Rap'), voice='em_alex', speed=1.0, lang='es'); sf.write(path, a, sr)
    return len(a) / sr


VIDEOS['ascenso_ida'] = dict(file='Ascenso_ida_Antofagasta1_SanLuis2_3D.mp4', teams=['antofagasta', 'sanluis'], cols=7, rows=8, warm=True,
   keys=['San Luis', 'Antofagasta', 'Quillota', 'empate', 'Primera', 'penal'],
   scenes=[
    dict(say='San Luis golpeó en Antofagasta: ganó dos a uno la ida de la final del ascenso.', cam='wide', flash='#ffd800',
         items=[dict(pill='FINAL DEL ASCENSO · IDA', y=200, size=46), dict(row=[0, 1], mid='1-2', y=350, d=0.3), dict(t='San Luis golpeó primero', y=520, size=62, color=Y, d=0.8)]),
    dict(say='Pastenes abrió a los diez minutos, Cristián Díaz empató antes del descanso, y González lo ganó de penal al final.', cam='track', focus=[0, 1], dark=0.55, flash='#5aaee0',
         items=[dict(t="10'  Pastenes", y=260, size=60, d=0.2), dict(t='0-1', y=340, size=44, color=GR, d=0.2), dict(t='Díaz, de cabeza', y=460, size=60, d=1.6), dict(t='1-1', y=540, size=44, color=GR, d=1.6), dict(t='González, de penal', y=660, size=60, color=Y, d=3.6), dict(t='1-2', y=740, size=44, color=GR, d=3.6)]),
    dict(say='El domingo en Quillota, a San Luis le basta un empate para subir. Antofagasta necesita ganar.', cam='trackR', focus=[0, 1], flash='#16a34a',
         items=[dict(pill='VUELTA · DOMINGO 13 · 20:30', y=220, size=44), dict(t='en Quillota', y=310, size=56, d=0.1), dict(t='a San Luis', y=440, size=64, d=0.8), dict(t='le basta empatar', y=530, size=72, color=Y, d=0.9), dict(t='Antofagasta tiene que ganar', y=660, size=52, d=2.6)]),
    dict(say='¿Quién sube a Primera? Comenta, y marca si vas en GaluchaStats.', cam='crane', confetti=True, last=True,
         items=[dict(t='¿quién', y=300, size=130), dict(t='sube?', y=450, size=160, color=Y, d=0.1), dict(pill='COMENTA', y=610, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="San Luis golpeó en el norte ⬆️\nFinal del ascenso, ida: Antofagasta 1-2 San Luis.\n⚽ 10' Pastenes (0-1) · Cristián Díaz de cabeza (1-1) · González de penal al final (1-2).\n🗓️ Vuelta: domingo 13, 20:30, en Quillota. A San Luis le basta un empate; Antofagasta tiene que ganar.\n¿Quién sube a Primera? Comenta 👇 y marca si vas en GaluchaStats (link en la bio).\n\n#primerab #ascenso #antofagasta #sanluis #futbolchileno #galuchastats",
    tiktok="San Luis golpeó en el norte ⬆️\nFinal del ascenso, ida: Antofagasta 1-2 San Luis.\n⚽ Pastenes, Cristián Díaz y González de penal al final.\n🗓️ Vuelta: domingo 13, 20:30, en Quillota. A San Luis le basta un empate.\n¿Quién sube? Comenta 👇 galuchastats.com\n\n#primerab #ascenso #antofagasta #sanluis #futbolchileno #galuchastats",
    youtube="Final del ascenso, ida: Antofagasta 1-2 San Luis ⬆️\n⚽ 10' Pastenes · Cristián Díaz de cabeza · González de penal al final.\n🗓️ Vuelta: domingo 13, 20:30, en Quillota. A San Luis le basta un empate; Antofagasta tiene que ganar.\n¿Quién sube a Primera? Comenta 👇 galuchastats.com\n\n#Shorts #primerab #ascenso #antofagasta #sanluis #futbolchileno #galuchastats"))

VIDEOS['ascenso_cancha'] = _ac = dict(file='Ascenso_ida_cancha_3D.mp4', engine='P', teams=['antofagasta', 'sanluis'], cols=6, rows=5, warm=True,
   keys=['San Luis', 'Antofagasta', 'Quillota', 'empate', 'Primera', 'penal'],
   scenes=[
    dict(say='San Luis golpeó en Antofagasta: ganó dos a uno la ida de la final del ascenso.', cam='wide', cel=[1], sad=[0],
         items=[dict(pill='FINAL DEL ASCENSO · IDA', y=200, size=46), dict(row=[0, 1], mid='1-2', y=350), dict(t='San Luis golpeó primero', y=500, size=62, color=Y)]),
    dict(say='A los diez minutos, gol de Pastenes.', ball=-1, cam='low', focus=[1], cel=[1], sad=[0], flash='#ffd800',
         items=[dict(pill="10' · GOL DE SAN LUIS", y=220, size=46), dict(t='Pastenes', y=340, size=96, color=Y, d=0.1), dict(row=[0, 1], mid='0-1', y=470, d=0.4)]),
    dict(say='Antes del descanso, Cristián Díaz lo empató de cabeza.', ball=1, side=-1, cam='low', focus=[0], cel=[0], sad=[1], flash='#5aaee0',
         items=[dict(pill='GOL DE ANTOFAGASTA', y=220, size=46), dict(t='Díaz, de cabeza', y=340, size=84, color=Y, d=0.1), dict(row=[0, 1], mid='1-1', y=470, d=0.4)]),
    dict(say='Y al final, González lo ganó de penal.', ball=-1, cam='low', focus=[1], cel=[1], sad=[0], flash='#ffd800',
         items=[dict(pill='PENAL · GOL DE SAN LUIS', y=220, size=46), dict(t='González', y=340, size=96, color=Y, d=0.1), dict(row=[0, 1], mid='1-2', y=470, d=0.4)]),
    dict(say='El domingo en Quillota, a San Luis le basta un empate para subir. Antofagasta tiene que ganar.', cam='orbit', cel=[0, 1], flash='#16a34a',
         items=[dict(pill='VUELTA · DOMINGO 13 · 20:30', y=220, size=44), dict(t='en Quillota', y=310, size=56, d=0.1), dict(t='a San Luis', y=440, size=64, d=0.8), dict(t='le basta empatar', y=530, size=72, color=Y, d=0.9), dict(t='Antofagasta tiene que ganar', y=650, size=52, d=2.6)]),
    dict(say='¿Quién sube a Primera? Comenta, y marca si vas en GaluchaStats.', cam='crane', cel=[0, 1], confetti=True, last=True,
         items=[dict(t='¿quién', y=300, size=130), dict(t='sube?', y=450, size=160, color=Y, d=0.1), dict(pill='COMENTA', y=610, size=56, d=0.9), CTA(0)]),
   ],
   texts=VIDEOS['ascenso_ida']['texts'])

VIDEOS['finales13'] = dict(file='Domingo_de_finales_13dic_3D.mp4', engine='P', teams=['colo', 'udechile', 'antofagasta', 'sanluis'], gz=[-15, -6, 6, 15], cols=6, rows=5, warm=True,
   keys=['Superclásico', 'Colo-Colo', 'Rancagua', 'Quillota', 'San Luis', 'Antofagasta', 'domingo', 'final'],
   scenes=[
    dict(say='Domingo de finales: la Copa Chile y el ascenso se definen el mismo día.', cam='line', cel=[0, 1, 2, 3],
         items=[dict(pill='DOMINGO 13', y=200, size=50), dict(t='DOMINGO', y=320, size=110), dict(t='DE FINALES', y=440, size=110, color=Y)]),
    dict(say='A las seis de la tarde, en Rancagua, el Superclásico define la Copa Chile: Colo-Colo contra la U.', cam='wide', focus=[0, 1], cel=[0, 1], flash='#ffd800',
         items=[dict(pill='FINAL COPA CHILE', y=200, size=48), dict(row=[0, 1], y=330, d=0.2), dict(t='18:00', y=460, size=110, color=Y, d=0.6), dict(t='El Teniente, Rancagua', y=570, size=50, d=0.9)]),
    dict(say='Colo-Colo llegó tras golear ocho a dos a O\'Higgins. La U, con un cinco a cero a Coquimbo.', cam='wideR', focus=[0, 1], cel=[0, 1], dark=0.45, flash='#1638b0',
         items=[dict(t='así llegaron', y=220, size=66), dict(t='Colo-Colo 8-2 O\'Higgins', y=360, size=62, d=0.3), dict(t='U. de Chile 5-0 Coquimbo', y=470, size=62, color=Y, d=2.6), dict(t='global de las semis', y=560, size=40, color=GR, d=2.8)]),
    dict(say='A las ocho y media, en Quillota, la vuelta del ascenso. San Luis ganó dos a uno la ida en Antofagasta.', cam='wideR', focus=[2, 3], cel=[3], sad=[2], flash='#5aaee0',
         items=[dict(pill='VUELTA DEL ASCENSO · 20:30', y=200, size=44), dict(row=[2, 3], mid='1-2', y=330, d=0.2), dict(t='así terminó la ida', y=410, size=40, color=GR, d=0.2), dict(t='en Quillota', y=540, size=80, color=Y, d=1.0)]),
    dict(say='A San Luis le basta un empate para subir a Primera. Antofagasta tiene que ganar.', cam='wide', focus=[2, 3], cel=[2, 3], flash='#16a34a',
         items=[dict(t='a San Luis', y=250, size=66), dict(t='le basta empatar', y=350, size=78, color=Y, d=0.2), dict(t='Antofagasta tiene que ganar', y=500, size=54, d=2.0)]),
    dict(say='¿A cuál vas? Márcalo en GaluchaStats.', cam='line', cel=[0, 1, 2, 3], confetti=True, last=True,
         items=[dict(t='¿a cuál', y=300, size=130), dict(t='vas?', y=450, size=160, color=Y, d=0.1), dict(pill='MÁRCALO', y=610, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="Domingo de finales 🏆⬆️\n🗓️ 18:00 · Final de la Copa Chile en El Teniente (Rancagua): Colo-Colo vs U. de Chile. Colo-Colo llegó con un 8-2 global a O'Higgins y la U con un 5-0 a Coquimbo.\n🗓️ 20:30 · Vuelta del ascenso en Quillota: San Luis vs Antofagasta. San Luis ganó 2-1 la ida; le basta un empate.\n¿A cuál vas? Márcalo en GaluchaStats, link en la bio.\n\n#copachile #superclasico #colocolo #udechile #ascenso #sanluis #antofagasta #futbolchileno #galuchastats",
    tiktok="Domingo de finales 🏆⬆️\n18:00 · Final Copa Chile en Rancagua: Colo-Colo vs la U (8-2 y 5-0 en semis).\n20:30 · Vuelta del ascenso en Quillota: San Luis vs Antofagasta (ida 2-1 para San Luis).\n¿A cuál vas? galuchastats.com\n\n#copachile #superclasico #colocolo #udechile #ascenso #futbolchileno #galuchastats",
    youtube="Domingo de finales 🏆⬆️\n🗓️ 18:00 · Final de la Copa Chile en El Teniente (Rancagua): Colo-Colo vs U. de Chile (8-2 y 5-0 en las semis).\n🗓️ 20:30 · Vuelta del ascenso en Quillota: San Luis vs Antofagasta. San Luis ganó 2-1 la ida; le basta un empate.\n¿A cuál vas? Márcalo en galuchastats.com\n\n#Shorts #copachile #superclasico #colocolo #udechile #ascenso #futbolchileno #galuchastats"))

VIDEOS['copa_final'] = dict(file='Final_Copa_Chile_Superclasico_3D.mp4', engine='P', teams=['colo', 'udechile'], gz=[-6, 6], cols=7, rows=6, warm=True,
   keys=['Superclásico', 'Colo-Colo', 'la U', 'Rancagua', 'Copa Chile', 'final', 'Supercopa'],
   scenes=[
    dict(say='Este domingo hay Superclásico, y es la final de la Copa Chile.', cam='line', cel=[0, 1], flash='#ffd800',
         items=[dict(pill='COPA CHILE · DOMINGO 13', y=200, size=46), dict(t='LA FINAL', y=330, size=120), dict(t='SUPERCLÁSICO', y=450, size=96, color=Y, d=0.3)]),
    dict(say='Colo-Colo contra la U, a las seis de la tarde, en el estadio El Teniente de Rancagua.', cam='wide', focus=[0, 1], cel=[0, 1],
         items=[dict(row=[0, 1], y=250, d=0.1), dict(t='18:00', y=400, size=120, color=Y, d=0.5), dict(t='El Teniente, Rancagua', y=520, size=52, d=0.9)]),
    dict(say='Colo-Colo llegó tras golear ocho a dos a O\'Higgins en el global. La U, con un cinco a cero a Coquimbo.', cam='wideR', focus=[0, 1], cel=[0, 1], dark=0.45, flash='#1638b0',
         items=[dict(t='así llegaron', y=220, size=66), dict(t='Colo-Colo 8-2 O\'Higgins', y=360, size=62, d=0.3), dict(t='U. de Chile 5-0 Coquimbo', y=470, size=62, color=Y, d=2.8), dict(t='global de las semis', y=560, size=40, color=GR, d=3.0)]),
    dict(say='En los últimos cinco Superclásicos, la U ganó tres y Colo-Colo dos.', cam='wide', focus=[0, 1], cel=[1], sad=[0],
         items=[dict(pill='ÚLTIMOS 5 SUPERCLÁSICOS', y=200, size=46), dict(t='U. de Chile 3', y=340, size=84, color=Y, d=0.6), dict(t='Colo-Colo 2', y=460, size=84, d=1.4)]),
    dict(say='Y la última final entre ellos fue la Supercopa 2025: la U ganó tres a cero.', cam='wideR', focus=[0, 1], cel=[1], sad=[0], flash='#1638b0',
         items=[dict(t='la última final', y=230, size=66), dict(t='Supercopa 2025', y=340, size=70, color=Y, d=0.3), dict(row=[0, 1], mid='0-3', y=470, d=1.6)]),
    dict(say='¿Revancha alba o la U repite? Márcalo en GaluchaStats.', cam='line', cel=[0, 1], confetti=True, last=True,
         items=[dict(t='¿revancha', y=280, size=110), dict(t='o repite?', y=420, size=120, color=Y, d=0.3), dict(pill='MÁRCALO', y=590, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="Final de la Copa Chile: ¡Superclásico! 🏆\n🗓️ Domingo 13 · 18:00 · El Teniente, Rancagua\nColo-Colo llegó con un 8-2 global a O'Higgins; la U, con un 5-0 a Coquimbo.\nÚltimos 5 Superclásicos: U 3, Colo-Colo 2. La última final entre ellos, la Supercopa 2025, fue 3-0 para la U.\n¿Revancha alba o la U repite? Márcalo en GaluchaStats, link en la bio.\n\n#copachile #superclasico #colocolo #udechile #futbolchileno #hinchas #galuchastats",
    tiktok="Final Copa Chile: ¡Superclásico! 🏆\nDomingo 18:00 en Rancagua. Últimos 5: U 3, Colo-Colo 2. Supercopa 2025: U 3-0.\n¿Revancha alba o la U repite? galuchastats.com\n\n#copachile #superclasico #colocolo #udechile #futbolchileno #galuchastats",
    youtube="Final de la Copa Chile: ¡Superclásico! 🏆\n🗓️ Domingo 13 · 18:00 · El Teniente, Rancagua\nColo-Colo 8-2 O'Higgins y U. de Chile 5-0 Coquimbo en las semis.\nÚltimos 5 Superclásicos: U 3, Colo-Colo 2. Supercopa 2025: U 3-0.\n¿Revancha alba o la U repite? Márcalo en galuchastats.com\n\n#Shorts #copachile #superclasico #colocolo #udechile #futbolchileno #galuchastats"))

VIDEOS['ascenso_final'] = dict(file='Final_Ascenso_SanLuis_Antofagasta_3D.mp4', engine='P', teams=['sanluis', 'antofagasta'], gz=[-6, 6], cols=7, rows=6, warm=True,
   keys=['San Luis', 'Antofagasta', 'Quillota', 'Primera', 'ascenso', 'final', 'empate'],
   scenes=[
    dict(say='Este domingo se juega la final del ascenso: San Luis contra Antofagasta.', cam='line', cel=[0, 1], flash='#ffd800',
         items=[dict(pill='DOMINGO 13 · 20:30', y=200, size=48), dict(t='FINAL DEL', y=330, size=110), dict(t='ASCENSO', y=450, size=120, color=Y, d=0.3)]),
    dict(say='A las ocho y media de la noche, en el Lucio Fariña de Quillota. El que gane sube a Primera.', cam='wide', focus=[0, 1], cel=[0, 1],
         items=[dict(row=[0, 1], y=250, d=0.1), dict(t='Lucio Fariña', y=400, size=80, color=Y, d=0.5), dict(t='Quillota', y=500, size=60, d=0.8), dict(pill='¡UNO SUBE A PRIMERA!', y=610, size=46, d=2.5)]),
    dict(say='En la ida, en Antofagasta, San Luis ganó dos a uno.', cam='wideR', focus=[0, 1], cel=[0], sad=[1], flash='#ffd800',
         items=[dict(t='la ida', y=230, size=80), dict(row=[1, 0], mid='1-2', y=360, d=0.3), dict(t='en Antofagasta', y=470, size=50, color=GR, d=0.6)]),
    dict(say='San Luis llegó eliminando a Recoleta, cuatro a tres en el global. Antofagasta dejó afuera a San Marcos, tres a uno.', cam='wide', focus=[0, 1], cel=[0, 1], dark=0.45, flash='#5aaee0',
         items=[dict(t='así llegaron', y=220, size=66), dict(t='San Luis 4-3 Recoleta', y=360, size=62, color=Y, d=0.3), dict(t='Antofagasta 3-1 San Marcos', y=470, size=58, d=3.0), dict(t='global de las semis', y=560, size=40, color=GR, d=3.2)]),
    dict(say='A San Luis le basta un empate. Antofagasta está obligado a ganar.', cam='wideR', focus=[0, 1], cel=[0], sad=[1],
         items=[dict(t='a San Luis', y=250, size=66), dict(t='le basta empatar', y=350, size=78, color=Y, d=0.2), dict(t='Antofagasta tiene que ganar', y=500, size=54, d=2.0)]),
    dict(say='¿Quién sube a Primera? Márcalo en GaluchaStats.', cam='line', cel=[0, 1], confetti=True, last=True,
         items=[dict(t='¿quién', y=280, size=120), dict(t='sube?', y=420, size=150, color=Y, d=0.2), dict(pill='MÁRCALO', y=590, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="Final del ascenso ⬆️ San Luis vs Antofagasta\n🗓️ Domingo 13 · 20:30 · Lucio Fariña, Quillota\nEn la ida San Luis ganó 2-1 en Antofagasta; le basta un empate. Antofagasta está obligado a ganar.\nEn semis: San Luis 4-3 Recoleta y Antofagasta 3-1 San Marcos (global).\n¿Quién sube a Primera? Márcalo en GaluchaStats, link en la bio.\n\n#ascenso #primerab #sanluis #antofagasta #quillota #futbolchileno #galuchastats",
    tiktok="Final del ascenso ⬆️ San Luis vs Antofagasta\nDomingo 20:30 en Quillota. Ida: 2-1 para San Luis, le basta empatar.\n¿Quién sube a Primera? galuchastats.com\n\n#ascenso #primerab #sanluis #antofagasta #futbolchileno #galuchastats",
    youtube="Final del ascenso ⬆️ San Luis vs Antofagasta\n🗓️ Domingo 13 · 20:30 · Lucio Fariña, Quillota\nIda: Antofagasta 1-2 San Luis. A San Luis le basta un empate.\nSemis: San Luis 4-3 Recoleta, Antofagasta 3-1 San Marcos.\n¿Quién sube a Primera? Márcalo en galuchastats.com\n\n#Shorts #ascenso #primerab #sanluis #antofagasta #futbolchileno #galuchastats"))

VIDEOS['copa_campeon'] = dict(file='U_campeon_Copa_Chile_2026_3D.mp4', engine='P', teams=['udechile', 'colo'], gz=[-6, 6], cols=7, rows=6, warm=True,
   keys=['la U', 'Colo-Colo', 'campeón', 'Copa Chile', 'penales', 'Rancagua', 'séptima'],
   scenes=[
    dict(say='¡La U es campeón de la Copa Chile 2026!', cam='line', cel=[0], sad=[1], confetti=True, flash='#1638b0',
         items=[dict(pill='COPA CHILE 2026', y=200, size=50), dict(t='¡LA U', y=330, size=130), dict(t='CAMPEÓN!', y=460, size=130, color=Y, d=0.2)]),
    dict(say='En el Superclásico de la final, en Rancagua, empataron uno a uno.', cam='wide', focus=[0, 1], cel=[0, 1],
         items=[dict(pill='FINAL · EL TENIENTE', y=200, size=46), dict(row=[1, 0], mid='1-1', y=330, d=0.2), dict(t='los 90 minutos', y=440, size=50, color=GR, d=0.5)]),
    dict(say='La U se puso arriba en el primer tiempo, y Colo-Colo lo empató de penal en los descuentos.', cam='wideR', focus=[0, 1], cel=[1], sad=[0], dark=0.4,
         items=[dict(t='la U arriba', y=250, size=78), dict(t='y Colo-Colo empató', y=360, size=66, color=Y, d=2.2), dict(t='de penal, en los descuentos', y=450, size=48, d=2.6)]),
    dict(say='En los penales ganó la U, tres a dos. Su arquero atajó dos.', cam='wide', focus=[0, 1], cel=[0], sad=[1], flash='#1638b0', ball=1,
         items=[dict(pill='PENALES', y=200, size=56), dict(row=[1, 0], mid='2-3', y=330, d=0.2), dict(t='¡atajó dos!', y=460, size=80, color=Y, d=1.4)]),
    dict(say='Es la séptima Copa Chile de la U, y otra final ganada a Colo-Colo, como en la Supercopa 2025.', cam='wide', focus=[0, 1], cel=[0], sad=[1],
         items=[dict(t='la séptima', y=260, size=90, color=Y), dict(t='Copa Chile de la U', y=370, size=64, d=0.2), dict(t='y otra final a Colo-Colo', y=480, size=52, d=2.6)]),
    dict(say='¿Estuviste en Rancagua? Márcalo en GaluchaStats.', cam='line', cel=[0, 1], confetti=True, last=True,
         items=[dict(t='¿estuviste', y=280, size=110), dict(t='en Rancagua?', y=410, size=100, color=Y, d=0.2), dict(pill='MÁRCALO', y=580, size=56, d=0.9), CTA(0)]),
   ],
   texts=dict(
    ig="¡La U es campeón de la Copa Chile 2026! 🏆🔵\nFinal en El Teniente (Rancagua): Colo-Colo 1-1 U. de Chile y 2-3 en penales.\nLa U se puso arriba en el primer tiempo, Colo-Colo empató de penal en los descuentos y en la tanda el arquero azul atajó dos.\nEs la séptima Copa Chile de la U y otra final ganada a Colo-Colo, como en la Supercopa 2025.\n¿Estuviste en Rancagua? Márcalo en GaluchaStats, link en la bio.\n\n#copachile #superclasico #udechile #colocolo #campeon #futbolchileno #galuchastats",
    tiktok="¡La U campeón de la Copa Chile 2026! 🏆🔵\nColo-Colo 1-1 U en Rancagua y 2-3 en penales.\nSéptima Copa Chile azul.\n¿Estuviste? Márcalo en galuchastats.com\n\n#copachile #superclasico #udechile #colocolo #futbolchileno #galuchastats",
    youtube="¡La U es campeón de la Copa Chile 2026! 🏆\nFinal en El Teniente: Colo-Colo 1-1 U. de Chile, 2-3 en penales.\nSéptima Copa Chile de la U y otra final ganada a Colo-Colo, como en la Supercopa 2025.\n¿Estuviste en Rancagua? Márcalo en galuchastats.com\n\n#Shorts #copachile #superclasico #udechile #colocolo #futbolchileno #galuchastats"))

VIDEOS['copas2027'] = dict(file='Copas_2027_clasificados_Chile_3D.mp4', engine='P', teams=['colo', 'udechile', 'coquimbo', 'everton', 'uc', 'limache', 'serena', 'nublense'], gz=[-21, -15, -9, -3, 3, 9, 15, 21], cols=3, rows=5, warm=True,
   keys=['Libertadores', 'Sudamericana', 'Colo-Colo', 'Coquimbo', 'Everton', 'Católica', 'Limache', 'Serena', 'Ñublense', '2027'],
   scenes=[
    dict(say='Se terminó la temporada 2026. Así quedaron los chilenos en las copas del 2027.', cam='line', cel=[0, 1, 2, 3, 4, 5, 6, 7],
         items=[dict(pill='TEMPORADA 2026 · FIN', y=200, size=48), dict(t='LOS CHILENOS', y=320, size=100), dict(t='EN LAS COPAS', y=440, size=100, color=Y, d=0.2), dict(t='2027', y=580, size=120, d=0.5)]),
    dict(say='A la Libertadores, directo a la fase de grupos: Colo-Colo, campeón, y la U, subcampeón.', cam='wide', focus=[0, 1], cel=[0, 1], flash='#16a34a',
         items=[dict(pill='COPA LIBERTADORES 2027', y=200, size=46), dict(t='fase de grupos', y=300, size=60, color=Y, d=0.1), dict(row=[0, 1], mid='y', y=420, d=0.3), dict(t='Chile 1 y Chile 2', y=540, size=50, color=GR, d=0.8)]),
    dict(say='Coquimbo, campeón de la Copa de la Liga, y Everton, que le ganó tres a uno a la Católica, entran en la segunda fase.', cam='wide', focus=[2, 3], cel=[2, 3], flash='#2464bf',
         items=[dict(pill='COPA LIBERTADORES 2027', y=200, size=46), dict(t='segunda fase', y=300, size=60, color=Y, d=0.1), dict(row=[2, 3], mid='y', y=420, d=0.3), dict(t='Chile 3 y Chile 4', y=540, size=50, color=GR, d=0.8), dict(t='Everton 3-1 en el Claro Arena', y=640, size=44, d=3.2)]),
    dict(say='A la Sudamericana van la Católica, Limache, La Serena y Ñublense.', cam='wideR', focus=[4, 5, 6, 7], cel=[4, 5, 6, 7], flash='#f59e0b',
         items=[dict(pill='COPA SUDAMERICANA 2027', y=200, size=46), dict(row=[4, 5], mid='y', y=330, d=0.3), dict(row=[6, 7], mid='y', y=450, d=1.2), dict(t='primera fase', y=570, size=56, color=Y, d=2.0)]),
    dict(say='Ocho clubes chilenos en las copas. ¿A cuál vas a seguir? Marca tus partidos en GaluchaStats.', cam='line', cel=[0, 1, 2, 3, 4, 5, 6, 7], confetti=True, last=True,
         items=[dict(t='8 clubes', y=280, size=120, color=Y), dict(t='¿a cuál vas', y=420, size=90, d=0.3), dict(t='a seguir?', y=530, size=90, d=0.4), dict(pill='MARCA TUS PARTIDOS', y=660, size=50, d=1.0), CTA(0)]),
   ],
   texts=dict(
    ig="Se terminó la temporada 2026: así quedaron los chilenos en las copas 2027 🏆\n🟢 Copa Libertadores, fase de grupos: Colo-Colo (campeón) y U. de Chile (subcampeón).\n🟢 Copa Libertadores, segunda fase: Coquimbo Unido (campeón de la Copa de la Liga) y Everton (le ganó 3-1 a la UC en la definición del Chile 4).\n🟠 Copa Sudamericana: U. Católica, Deportes Limache, Deportes La Serena y Ñublense.\n¿A cuál vas a seguir? Marca tus partidos en GaluchaStats, link en la bio.\n\n#copalibertadores #copasudamericana #colocolo #udechile #coquimbo #everton #futbolchileno #galuchastats",
    tiktok="Así quedaron los chilenos en las copas 2027 🏆\nLibertadores: Colo-Colo y la U (grupos), Coquimbo y Everton (segunda fase).\nSudamericana: UC, Limache, La Serena y Ñublense.\n¿A cuál vas a seguir? galuchastats.com\n\n#copalibertadores #copasudamericana #futbolchileno #galuchastats",
    youtube="Se terminó la temporada 2026: así quedaron los chilenos en las copas 2027 🏆\nLibertadores (fase de grupos): Colo-Colo y U. de Chile.\nLibertadores (segunda fase): Coquimbo Unido y Everton, que le ganó 3-1 a la UC por el Chile 4.\nSudamericana: U. Católica, Deportes Limache, Deportes La Serena y Ñublense.\nMarca tus partidos en galuchastats.com\n\n#Shorts #copalibertadores #copasudamericana #futbolchileno #galuchastats",
    yt_title="Los chilenos en la Libertadores y Sudamericana 2027 🏆 #Shorts"))

def main(name, stills=False):
    V = VIDEOS[name]; os.makedirs(OUT, exist_ok=True); EN = V.get('engine', 'M'); P = f'{EN}{name}'
    lines, t0 = [], 0.0
    for i, s in enumerate(V['scenes']):
        wav = f'{BASE}/vo/{P}{i}.wav'; d = tts(s['say'], wav)
        dur = max(4.5, 0.2 + d + 1.4) if s.get('last') else max(3.6, 0.3 + d + 0.8) + (1.5 if s.get('ball') else 0)
        s['dur'] = round(dur, 2); lines.append(dict(t=round(t0 + 0.3, 2), text=s['say'], wav=wav)); t0 += dur
    js = lambda o: json.dumps(o, ensure_ascii=False)
    teams = ', '.join(f"{{ label: {js(TEAM[k]['label'])}, bg: {js(TEAM[k]['bg'])}, fg: {js(TEAM[k]['fg'])}, kit: {TEAM[k]['kit']} }}" for k in V['teams'])
    sc = [{k: v for k, v in s.items() if k not in ('say', 'last')} for s in V['scenes']]
    open(f'{ENG}/data{EN}.js', 'w').write("// GENERADO por daily/makeM.py\nimport { KITS } from './gs_common.js';\nexport default {\n"
        f"  teams: [{teams}], cols: {V['cols']}, rows: {V['rows']}, sky: {js(V.get('sky'))}, warm: {js(V.get('warm', False))}, gz: {js(V.get('gz'))},\n  scenes: {js(sc)},\n}};\n")
    print(name, 'dur', round(t0, 2), [s['dur'] for s in V['scenes']])
    env = dict(os.environ, CHROME=CHROME, PAGE='gs.html', XQ=f'&v={EN}&nocaps=1')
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
