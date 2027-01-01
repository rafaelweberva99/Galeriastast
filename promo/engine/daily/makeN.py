"""Video especial Año Nuevo 2027 (motor engine/gs_videoN.js). python3 makeN.py [--stills]"""
import json, os, re, subprocess, sys
import soundfile as sf
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ENG = f'{BASE}/engine'; vo = f'{BASE}/vo'; os.makedirs(vo, exist_ok=True)
DJ = open(f'{ENG}/dayJ.js').read(); USERS = int(re.search(r'users: (\d+)', DJ).group(1))
def tts(text, say, path):
    subprocess.run([sys.executable, '-c', f'''
import soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('/tmp/kk/kokoro-v1.0.onnx','/tmp/kk/voices-v1.0.bin')
a,sr=k.create({say!r}, voice='em_alex', speed=1.0, lang='es')
sf.write({path!r}, a, sr)'''], check=True)
    return sf.info(path).duration
G = lambda s: s.replace('galuchastats.com', 'Galúcha Estats punto com').replace('GaluchaStats', 'Galúcha Estats').replace('2026', 'dos mil veintiséis').replace('2027', 'dos mil veintisiete')
L = [f'Última noche del 2026. Los {USERS} hinchas de GaluchaStats llenan su galería para despedir el año.',
     'Gracias a cada uno por ser parte de esta galería desde el primer día.',
     '¿Listos?', '¡Tres!', '¡Dos!', '¡Uno!', '¡Feliz 2027!',
     'La temporada 2027 se viene recargada de fútbol: Primera, Primera B y muy pronto, la Segunda División.',
     'Vive el 2027 con tu club. Entra a galuchastats.com']
D = [tts(t, G(t), f'{vo}/N{i}.wav') for i, t in enumerate(L)]
C1 = max(4.5, 0.3 + D[0] + 0.6); C2 = C1 + max(4.5, 0.2 + D[1] + 0.8)
tc = [C2 + 1.4, C2 + 2.4, C2 + 3.4, C2 + 4.4]; C3 = tc[3] + max(4.0, D[6] + 2.6)
C4 = C3 + max(6.0, 0.2 + D[7] + 1.4); DUR = C4 + max(4.6, D[8] + 1.4)
T = [0.3, C1 + 0.2, C2 + 0.2, tc[0], tc[1], tc[2], tc[3] + 0.05, C3 + 0.2, C4 + 0.2]
open(f'{ENG}/dayN.js', 'w').write(DJ.rstrip().rstrip('};').rstrip() + f'\n  fmt: 2, vitrina: false, escena: "", prev: {USERS}, diff: 0, nuevos: [], C: [{C1:.2f}, {C2:.2f}, {C3:.2f}, {C4:.2f}, {DUR:.2f}], tc: {json.dumps([round(x, 2) for x in tc])},\n}};\n')
subs = {'dur': round(DUR, 2), 'keys': ['2027', 'recargada', 'Segunda'], 'lines': [dict(t=round(T[i], 2), text=L[i], wav=f'{vo}/N{i}.wav', **({'nosub': True} if 2 <= i <= 6 else {})) for i in range(len(L))]}
json.dump(subs, open(f'{BASE}/subs/N.json', 'w'), ensure_ascii=False)
print('C', C1, C2, tc, C3, C4, DUR)
env = dict(os.environ, CHROME='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', PAGE='gs.html', XQ='&v=N&nocaps=1')
if '--stills' in sys.argv:
    st = [str(round(x, 2)) for x in (2.5, C1 + 2, tc[0] + 0.3, tc[3] + 1.2, C3 + 3, C4 + 2)]
    subprocess.run(['node', 'render.cjs', 'out/n/n.mp4', '540', '960', '30', *st], check=True, cwd=ENG, env=env); print(st); sys.exit()
subprocess.run(['python3', f'{BASE}/subs/mksubs.py', f'{BASE}/subs/N.json', f'{BASE}/subs/N.ass'], check=True, cwd=BASE)
subprocess.run(['node', 'render.cjs', 'out/videoN.mp4', '1080', '1920', '30'], check=True, cwd=ENG, env=env, stdout=subprocess.DEVNULL)
subprocess.run(['bash', f'{BASE}/final.sh', 'N', f'{BASE}/out_daily/Feliz_2027_GaluchaStats.mp4', ' '.join(str(round(x, 2)) for x in T)], check=True, cwd=BASE)
