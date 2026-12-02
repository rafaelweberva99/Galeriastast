#!/usr/bin/env python3
"""Primera B de Chile 1997-2013 desde RSSSF (rsssf.org/tablesc/chileYY.html): partidos de la segunda división.

Uso: python3 scripts/primera_b/rsssf.py [--cache DIR] [--no-fetch] [--report]
  1. Descarga la página de cada temporada a DIR (por defecto data/raw/rsssf, que no se versiona).
  2. Toma la sección de la segunda división ("Second Level" / "Primera B") y lee los partidos:
     líneas de fecha "[Feb 26]" o "(Feb 26)", y líneas "Local  2-1 Visita".
  3. Escribe data/matches/primera-b-1997-2013.csv. Si RSSSF no trae la fecha de un partido, queda la del
     último día conocido de esa ronda (y se anota "fecha aproximada" en la fuente).
Después: npm run data:ingest.
"""
import argparse, csv, html, os, re, sys, time, urllib.request

YEARS = range(1997, 2014)
MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
OUT = "data/matches/primera-b-1997-2013.csv"
FIELDS = "date,competition_id,season,tournament,stage,home,away,home_goals,away_goals,home_pens,away_pens,is_final,venue,source".split(",")

def url_for(y): return [f"https://www.rsssf.org/tablesc/chile{str(y)[2:]}.html", f"https://www.rsssf.org/tablesc/chile{y}.html"]

def fetch(y, cache, no_fetch):
    p = os.path.join(cache, f"rs_{y}.html")
    if os.path.exists(p): return open(p, "rb").read().decode("latin1")
    if no_fetch: return None
    for u in url_for(y):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "GaluchaStats-data/1.0"}), timeout=30).read()
            open(p, "wb").write(b); time.sleep(1.5); return b.decode("latin1")
        except Exception: continue
    return None

END = re.compile(r"^(Third Level|Tercera Divisi|Segunda Divisi[oó]n|Copa Chile|Liguilla Pre|First Level|Primera Divisi[oó]n\s*\d{4}|Chile (Third|First))", re.I)

def sections(txt):
    """Candidatas a sección de la segunda división (puede haber índice, notas y la sección real): cada una hasta el próximo encabezado de otra división."""
    t = html.unescape(re.sub(r"<[^>]+>", "", txt))
    lines = t.splitlines(); out = []
    for i, l in enumerate(lines):
        s = l.strip()
        if re.match(r"^(Chile )?(Second Level|Primera B\b)", s) and len(s) < 60:
            end = len(lines)
            for j in range(i + 1, len(lines)):
                if END.match(lines[j].strip()): end = j; break
            out.append(lines[i:end])
    return out

def b_section(txt):
    cands = sections(txt)
    return max(cands, key=lambda c: sum(1 for l in c if MATCH.match(l)), default=[])


# Nombres de RSSSF → nombre usado en el resto de la base (o en data/catalog/teams.json). Los que no están
# (clubes que hoy no existen o no juegan en el profesionalismo) se crean solos al ingerir.
ALIAS = {
  "U. San Felipe": "Unión San Felipe", "San Felipe": "Unión San Felipe",
  "Dep. Melipilla": "Deportes Melipilla", "Melipilla": "Deportes Melipilla",
  "Dep. Linares": "Deportes Linares", "Linares": "Deportes Linares",
  "U. La Calera": "Unión La Calera", "La Calera": "Unión La Calera", "Union La Calera": "Unión La Calera", "U. la Calera": "Unión La Calera", "Unión Calera": "Unión La Calera",
  "Dep. Ovalle": "Deportes Ovalle", "Ovalle": "Deportes Ovalle",
  "Dep. Arica": "San Marcos de Arica", "Arica": "San Marcos de Arica", "Deporte Arica": "San Marcos de Arica", "Deportes Arica": "San Marcos de Arica",  # mismo club (se llamó Deportes Arica 2001-2006)
  "Prov. Curicó Unido": "Curicó Unido", "Provincial Curicó Unido": "Curicó Unido",
  "Prov. Osorno": "Provincial Osorno", "Osorno": "Provincial Osorno", "Provicial Osorno": "Provincial Osorno", "P. Osorno": "Provincial Osorno",
  "Dep. Temuco": "Deportes Temuco", "Temuco": "Deportes Temuco",
  "Stgo. Wanderers": "Santiago Wanderers", "Stgo. Morning": "Santiago Morning",
  "Dep. Copiapó S.A.": "Deportes Copiapó", "Deportes Copiapó S.A.": "Deportes Copiapó", "Dep. Copiapó": "Deportes Copiapó", "Deportes Copiapó SA": "Deportes Copiapó", "Dep. Copiapó SA": "Deportes Copiapó", "Dep Copiapó S.A.": "Deportes Copiapó",
  "Dep. Concepción": "Deportes Concepción", "Dep.  Concepción": "Deportes Concepción", "D. Concepcion": "Deportes Concepción",
  "Fernandez Vial": "Fernández Vial", "Fdez. Vial": "Fernández Vial", "F. Vial": "Fernández Vial", "F.Vial": "Fernández Vial",
  "Deportes Talcahuano": "Naval", "Dep. Talcahuano": "Naval", "Talcahuano": "Naval", "Derportes Talcahuano": "Naval",
  "Dep. La Serena": "Deportes La Serena",
  "S.M. de Arica": "San Marcos de Arica", "SM de Arica": "San Marcos de Arica", "S. M. de Arica": "San Marcos de Arica", "CD San Marcos de Arica": "San Marcos de Arica",
  "Dep. Iquique": "Deportes Iquique", "Mun. Iquique": "Deportes Iquique", "Iquique": "Deportes Iquique", "Municipal Iquique": "Deportes Iquique",
  "Magallanes S.A.": "Magallanes", "Nublense": "Ñublense",
  "U. de Concepcion": "Universidad de Concepción", "U. de Concepción": "Universidad de Concepción", "Univ. de Concepción": "Universidad de Concepción", "U.de Concepción": "Universidad de Concepción",
  "Univ. de Concepcion": "Universidad de Concepción", "U. Concepción": "Universidad de Concepción", "U.de Concepcion": "Universidad de Concepción", "Universidad de Concepcion": "Universidad de Concepción", "U.Concepción": "Universidad de Concepción", "U Concepción": "Universidad de Concepción",
  "Atacama": "Regional Atacama", "Reg. Atacama": "Regional Atacama", "R. Atacama": "Regional Atacama",
  "Dep. Colchagua": "Deportes Colchagua", "U. Española": "Unión Española", "U. Espanola": "Unión Española", "Union Espanola": "Unión Española", "U.Española": "Unión Española",
  "O'higgins": "O'Higgins", "Iberia": "Deportes Iberia", "Dep. Valdivia": "Deportes Valdivia", "Antofagasta": "Deportes Antofagasta",
  "San Luis": "San Luis de Quillota", "Arturo Fernández Vial": "Fernández Vial", "Deportivo Temuco": "Deportes Temuco",
  "Deportes Barnechea": "Barnechea", "Santa Cruz": "Unión Santa Cruz", "Deportes Puerto Montt": "Deportes Puerto Montt", "Puerto Montt": "Deportes Puerto Montt",
}
def canon(n):
    n = re.sub(r"\s+", " ", n.replace("´", "")).strip()
    n = re.sub(r"\s*\([^)]*\)\s*$", "", n).strip()  # quita "(Viña del Mar)" y similares
    return ALIAS.get(n, n)

DATE = re.compile(r"^[\[(]\s*([A-Z][a-z]{2})\s+(\d{1,2})\b[^\])]*[\])]")
MATCH = re.compile(r"^(?!\s*\d+\.)\s*([A-ZÁÉÍÓÚÑa-z'][^\d\[\]()]*?)\s+(\d{1,2})\s*-\s*(\d{1,2})\s+([A-ZÁÉÍÓÚÑ][^\[\]()0-9]*?)\s*(?:[\[(].*)?$")
STAGE = re.compile(r"^(Round|Fecha|Matchday|Jornada)\s+(\d+)", re.I)

GOAL_SKIP = re.compile(r"^\[(in |at |abandoned|awarded|originally|played|match |[0-9]+-[0-9]+ pen|aet|asdet|awd|\*)", re.I)

def parse(y, txt):
    import datetime as dt
    out = []; date = None; stage = ""; approx = False; last = None
    for raw in b_section(txt):
        l = raw.rstrip()
        m = STAGE.match(l.strip())
        if m:
            stage = f"Fecha {m.group(2)}"
            dm = re.search(r"[\[(]\s*([A-Z][a-z]{2})\s+(\d{1,2})", l)
            if dm and dm.group(1) in MON: date = f"{y}-{MON[dm.group(1)]:02d}-{int(dm.group(2)):02d}"; approx = False
            else: date = None  # ronda sin fecha: se estima al leer su primer partido
            continue
        if re.match(r"^\s*(First|Second|Third|Final) (Phase|Stage|Legs?|Round)|^\s*(Apertura|Clausura|Liguilla|Play-?offs?|Promotion)", l, re.I) and not MATCH.match(l):
            stage = re.sub(r"\s*[\[(].*$", "", l.strip())[:40]
            dm = re.search(r"[\[(]\s*([A-Z][a-z]{2})\s+(\d{1,2})", l)
            if dm and dm.group(1) in MON: date = f"{y}-{MON[dm.group(1)]:02d}-{int(dm.group(2)):02d}"; approx = False
            elif re.match(r"^\s*(First|Second|Third|Final) Legs?|^\s*Final", l, re.I): date = None
            continue
        hm = re.match(r"^\s*([A-Za-z][^\[\]()]*?)\s*[\[(]\s*([A-Z][a-z]{2})\s+(\d{1,2})\b[^\])]*[\])]\s*$", l)
        if hm and hm.group(2) in MON and not MATCH.match(l):  # encabezado con fecha: "Fourth Place Match [Dec 8]"
            stage = hm.group(1).strip()[:40]; date = f"{y}-{MON[hm.group(2)]:02d}-{int(hm.group(3)):02d}"; approx = False
            continue
        d = DATE.match(l.strip())
        if d and d.group(1) in MON:
            date = f"{y}-{MON[d.group(1)]:02d}-{int(d.group(2)):02d}"; approx = False
            rest = l.strip()[d.end():].strip()
            if not rest: continue
            l = rest
        mm = MATCH.match(l)
        if not mm:
            st = raw.strip()
            if out and (st.startswith("[") or out[-1]["_goals"].count("[") > out[-1]["_goals"].count("]")) and raw.startswith(" ") and not GOAL_SKIP.match(st):
                out[-1]["_goals"] += " " + st
            continue
        h, hg, ag, a = canon(mm.group(1)), int(mm.group(2)), int(mm.group(3)), canon(mm.group(4))
        if len(h) < 3 or len(a) < 3 or re.search(r"\b(bye|free|Free|libre)\b", a): continue
        if date is None:
            # Sin fecha en RSSSF: una semana después de la ronda anterior (o el 1 de marzo si es la primera).
            date = (dt.date.fromisoformat(last) + dt.timedelta(days=7)).isoformat() if last else f"{y}-03-01"; approx = True
        if not approx: last = date
        elif last is None or date > last: last = date
        hp = ap_ = ""
        pm = re.search(r"\[(\d+)-(\d+)\s*pen", raw)
        if pm: hp, ap_ = pm.group(1), pm.group(2)
        venue = ""
        vm = re.search(r"\[in ([^\]]+)\]", raw)
        if vm: venue = vm.group(1).strip()
        out.append({"_goals": "", "date": date, "competition_id": "primera-b", "season": str(y), "tournament": f"Primera B {y}",
                    "stage": stage, "home": h, "away": a, "home_goals": hg, "away_goals": ag, "home_pens": hp, "away_pens": ap_,
                    "is_final": 0, "venue": venue,
                    "source": f"rsssf:chile{y}" + (" (fecha aproximada)" if approx else "")})
    return out

# ---------- goleadores ----------
MIN = re.compile(r"^(.*?)\s*(\d{1,3})(?:\+(\d+))?\s*(pen|og|p)?\.?$", re.I)

def scorers(text):
    """'[A 11, B 42, 75, C 86pen; D 43og]' → ([(jugador, minuto, og, pen), ...] local, [...] visita) o None si no se entiende."""
    m = re.search(r"\[([^\[\]]*)\]", text)
    if not m: return None
    sides = m.group(1).split(";")
    if len(sides) > 2: return None
    out = []
    for side in sides + ([""] if len(sides) == 1 else []):
        goals, last = [], None
        for tok in [t.strip() for t in side.split(",") if t.strip()]:
            mm = MIN.match(tok)
            if not mm: return None
            name = mm.group(1).strip() or last
            if not name or re.search(r"\d", name): return None
            last = name
            goals.append((name, int(mm.group(2)), (mm.group(4) or "").lower() == "og", (mm.group(4) or "").lower() in ("pen", "p")))
        out.append(goals)
    return out[0], out[1]

def goal_rows(rows, tid):
    out = []
    for r in rows:
        hg, ag = int(r["home_goals"]), int(r["away_goals"])
        if hg + ag == 0: continue
        sc = scorers(r["_goals"]) if r["_goals"] else None
        if sc and hg == 0 and not sc[1] and len(sc[0]) == ag: sc = ([], sc[0])  # sin ";": si el local no hizo goles, son todos de la visita
        if not sc or len(sc[0]) != hg or len(sc[1]) != ag: continue  # solo partidos donde los goles suman el marcador
        h, a = tid(r["home"]), tid(r["away"]); mid = f"{r['date']}_{h}_{a}"
        for team, goals in ((h, sc[0]), (a, sc[1])):
            for name, minute, og, pen in goals:
                out.append({"match_id": mid, "date": r["date"], "home_team_id": h, "away_team_id": a, "scoring_team_id": team,
                            "player": name, "minute": minute, "own_goal": int(og), "penalty": int(pen), "source": f"rsssf:chile{r['season']}"})
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", default="data/raw/rsssf"); ap.add_argument("--no-fetch", action="store_true"); ap.add_argument("--report", action="store_true")
    o = ap.parse_args(); os.makedirs(o.cache, exist_ok=True)
    # Partidos que ya están en otros archivos (p. ej. las liguillas de promoción contra clubes de Primera): no se duplican.
    import json, unicodedata
    cat = {}
    for t in json.load(open("data/catalog/teams.json", encoding="utf-8")):
        for n in [t["id"], t["name"], *(t.get("aliases") or [])]: cat[n.lower()] = t["id"]
    def tid(n):
        if n.lower() in cat: return cat[n.lower()]
        a = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode().lower()
        return re.sub(r"[^a-z0-9]+", "-", a).strip("-")
    seen = set()
    for f in os.listdir("data/matches"):
        if f.endswith(".csv") and os.path.join("data/matches", f) != OUT:
            for r in csv.DictReader(open(os.path.join("data/matches", f), encoding="utf-8")):
                seen.add((r["season"], tid(r["home"]), tid(r["away"]), r["home_goals"], r["away_goals"]))
    rows = []
    for y in YEARS:
        t = fetch(y, o.cache, o.no_fetch)
        r = [m for m in (parse(y, t) if t else []) if (m["season"], tid(m["home"]), tid(m["away"]), str(m["home_goals"]), str(m["away_goals"])) not in seen]
        print(y, len(r), "partidos", "(sin página)" if t is None else "")
        rows += r
    if not o.report:
        with open(OUT, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\r\n", extrasaction="ignore"); w.writeheader(); w.writerows(rows)
        print("→", OUT, len(rows))
        g = goal_rows(rows, tid)
        GF = "match_id,date,home_team_id,away_team_id,scoring_team_id,player,minute,own_goal,penalty,source".split(",")
        with open("data/goals/goals-primera-b.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=GF, lineterminator="\r\n"); w.writeheader(); w.writerows(g)
        print("→ data/goals/goals-primera-b.csv", len(g), "goles en", len({x["match_id"] for x in g}), "partidos")
