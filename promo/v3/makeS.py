"""Video especial: llega la Segunda División (motor engine/gs_videoS.js). python3 makeS.py [--stills]"""
import json, os, subprocess, sys
import soundfile as sf
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ENG = f'{BASE}/engine'; vo = f'{BASE}/vo'
def tts(say, path):
    if not os.path.exists(path):
        subprocess.run([sys.executable, '-c', f'''
import soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('/tmp/kk/kokoro-v1.0.onnx','/tmp/kk/voices-v1.0.bin')
a,sr=k.create({say!r}, voice='em_alex', speed=1.0, lang='es')
sf.write({path!r}, a, sr)'''], check=True)
    return sf.info(path).duration
G = lambda s: s.replace('galuchastats.com', 'Galúcha Estats punto com').replace('GaluchaStats', 'Galúcha Estats').replace('1.838', 'mil ochocientos treinta y ocho')
L = ['Afuera del Nacional, los hinchas de la Segunda División querían entrar... pero no podían.',
     'Les faltaba algo: su división.',
     'Nos lo pidieron tantas veces... que los escuchamos.',
     '¡Se abren las puertas! Llegó la Segunda División a GaluchaStats.',
     'Trece clubes y 1.838 partidos, para marcar en tu carnet de hincha.',
     'Y vamos a seguir cargando más temporadas. Entra a galuchastats.com']
D = [tts(G(t), f'{vo}/S{i}.wav') for i, t in enumerate(L)]
C1 = 0.3 + D[0] + 0.3; C1b = C1 + D[1] + 0.5; C2 = C1b + D[2] + 0.5; C3 = C2 + max(5.2, D[3] + 0.8); C4 = C3 + max(5.5, D[4] + 1.0); DUR = C4 + max(5.0, D[5] + 1.4)
T = [0.3, C1 + 0.05, C1b + 0.05, C2 + 0.2, C3 + 0.2, C4 + 0.2]
open(f'{ENG}/dayS.js', 'w').write(f'export default {{ C: {json.dumps([round(x, 2) for x in (C1, C1b, C2, C3, C4, DUR)])} }};\n')
json.dump({'dur': round(DUR, 2), 'keys': ['Segunda', 'escuchamos', 'temporadas'], 'lines': [dict(t=round(T[i], 2), text=L[i], wav=f'{vo}/S{i}.wav') for i in range(len(L))]}, open(f'{BASE}/subs/S.json', 'w'), ensure_ascii=False)
print('C', C1, C1b, C2, C3, C4, DUR)
env = dict(os.environ, CHROME='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', PAGE='gs.html', XQ='&v=S&nocaps=1')
if '--stills' in sys.argv:
    st = [str(round(x, 2)) for x in (2.0, C1 + 0.8, C1b + 1.2, C2 + 1.0, C2 + 3.0, C3 + 2.5, C4 + 2.5)]
    subprocess.run(['node', 'render.cjs', 'out/s/s.mp4', '540', '960', '30', *st], check=True, cwd=ENG, env=env); print(st); sys.exit()
subprocess.run(['python3', f'{BASE}/subs/mksubs.py', f'{BASE}/subs/S.json', f'{BASE}/subs/S.ass'], check=True, cwd=BASE)
subprocess.run(['node', 'render.cjs', 'out/videoS.mp4', '1080', '1920', '30'], check=True, cwd=ENG, env=env, stdout=subprocess.DEVNULL)
subprocess.run(['bash', f'{BASE}/final.sh', 'S', f'{BASE}/out_daily/Segunda_Division_GaluchaStats.mp4', ' '.join(str(round(x, 2)) for x in T)], check=True, cwd=BASE)
