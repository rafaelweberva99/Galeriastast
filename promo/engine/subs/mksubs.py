# Subtítulos ASS sincronizados con la locución: trozos de 2-3 palabras, palabras clave en amarillo, efecto pop.
import json, re, sys, soundfile as sf
NUMW = {'33':10,'32':9,'30':6,'26':9,'25':11,'45.000':20,'7':5,'54':18,'26':9,'15':6,'2':3,'1':3,'38':14,'20':6,'8':4,'4':6,'60':7,'40':8,'10':4,'5':4}
KEY = re.compile(r"^(\d[\d.]*%?|Colo-Colo|O'Higgins|Coquimbo|U|GaluchaStats|galuchastats\.com|Nacional|cábala|yeta|VOY|final|hinchadas|semifinal|Audax|Cobresal|Calera|Cobreloa|Rangers|Felipe|Católica|Ñublense|Luis|Española|Limache|UdeC|cábala|fiel|clásicos)[.,:?!…]*$", re.I)
def w(tok): t = tok.strip('¿?¡!.,:…').replace('\u00a0', ' '); return NUMW.get(t, len(t)) + 1
STOP = {'de','la','el','se','y','a','en','los','las','que','con','tu','es','al','del','un','una','para','o'}
def chunks(text):
    toks = text.replace('la U', 'la\u00a0U').split(' ')
    out, cur, i = [], [], 0
    end = lambda t: re.search(r"[.,:?!…]$", t)
    while i < len(toks):
        cur.append(toks[i]); i += 1
        if (len(cur) >= 3 or len(' '.join(cur)) >= 15 or end(cur[-1])) and i < len(toks):
            if len(cur) > 1 and cur[-1].lower() in STOP and not end(cur[-1]): cur.pop(); i -= 1
            out.append(cur); cur = []
    if cur: out.append(cur)
    if len(out) > 1 and len(out[-1]) == 1 and len(out[-1][0]) <= 3: last = out.pop(); out[-1] += last
    j = 0
    while j < len(out) - 1:
        if len(out[j]) == 1 and len(out[j][0]) <= 3: out[j] += out.pop(j + 1)
        j += 1
    return out
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h}:{m:02d}:{s:05.2f}"
def esc(s): return s.replace('{', '(').replace('}', ')')
def main(spec, out):
    S = json.load(open(spec)); ev = []
    lines = S['lines']
    for i, L in enumerate(lines):
        if L.get('nosub'): continue
        dur = sf.info(L['wav']).duration; t0 = L['t']; nxt = lines[i + 1]['t'] if i + 1 < len(lines) else S['dur']
        cs = chunks(L['text']); tot = sum(w(x) for c in cs for x in c); acc = t0 + 0.05
        for j, c in enumerate(cs):
            d = max(0.7, dur * sum(w(x) for x in c) / tot); a = acc; b = acc + d; acc = b  # MIN_CHUNK
            if j == len(cs) - 1: b = min(nxt - 0.03, b + 0.35)
            ek = {k.lower() for k in S.get('keys', [])}
            txt = ' '.join(("{\\c&H4DD3FC&}" + esc(x) + "{\\c&HFFFFFF&}") if (KEY.match(x) or x.strip('¿?¡!.,:…').lower() in ek) else esc(x) for x in c)
            n = len(" ".join(c)); fs = min(150, int(150 * 14 / max(14, n)))
            ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Sub,,0,0,{L.get("mv", 0)},,{{\\fs{fs}\\fscx70\\fscy70\\t(0,110,\\fscx100\\fscy100)}}{txt}")
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Poppins,{S.get('size', 112)},&H00FFFFFF,&H00FFFFFF,&H001C161B,&H80000000,-1,0,0,0,100,100,0,0,1,14,5,2,70,70,{S.get('marginV', 520)},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    open(out, 'w').write(head + '\n'.join(ev) + '\n'); print(out, len(ev))
main(sys.argv[1], sys.argv[2])
