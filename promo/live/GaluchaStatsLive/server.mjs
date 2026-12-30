// GaluchaStats LIVE: lee los comentarios del LIVE de TikTok y, si alguien escribe su usuario de GaluchaStats,
// muestra su carnet (https://galuchastats.com/hincha/<usuario>/tarjeta) en la pantalla del LIVE.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SITE = 'https://galuchastats.com';
const cfgPath = path.join(DIR, 'config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const PORT = cfg.puerto || 3939, SHOW_S = cfg.segundosPorCarnet || 9;

// ---------- verificar usuarios contra el sitio (con caché) ----------
const known = new Map();   // usuario(lower) -> { ok, name, png, t }
async function lookup(u) {
  const k = u.toLowerCase(), c = known.get(k);
  if (c && Date.now() - c.t < (c.ok ? 30 : 10) * 60e3) return c;
  let r = { ok: false, t: Date.now() };
  try {
    const res = await fetch(`${SITE}/hincha/${encodeURIComponent(u)}/tarjeta`, { headers: { 'User-Agent': 'GaluchaStatsLive/1.0' } });
    if (res.ok && (res.headers.get('content-type') || '').startsWith('image/')) r = { ok: true, name: u, png: Buffer.from(await res.arrayBuffer()), t: Date.now() };
  } catch (e) { console.log('  (no pude consultar el sitio:', e.message, ')'); }
  known.set(k, r); return r;
}
// palabras del comentario que podrían ser un usuario: "@rafa", "soy rafa_99", "rafa.cl"
function candidates(comment) {
  return [...new Set(String(comment).split(/[\s,;:!?¡¿()"']+/).map(w => w.replace(/^@+/, '').replace(/[.\-_]+$/, '')).filter(w => /^[A-Za-z0-9_.\-]{3,30}$/.test(w)))].slice(0, 3);
}

// ---------- cola de carnets y pantalla (SSE) ----------
const queue = [], recent = new Map(), clients = new Set(), history = [];
let current = null, until = 0, status = 'iniciando';
const send = (ev, data) => { const s = `event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) c.write(s); };
const state = () => ({ current, queue: queue.map(q => q.user), status, tiktok: cfg.tiktok, recientes: history.slice(-8).map(h => h.user) });
async function pedir(text, by) {
  for (const w of candidates(text)) {
    const k = w.toLowerCase();
    if (recent.has(k) && Date.now() - recent.get(k) < 10 * 60e3) continue;   // el mismo usuario, máximo una vez cada 10 min
    if (queue.some(q => q.key === k) || current?.key === k) continue;
    const r = await lookup(w);
    if (!r.ok) continue;
    recent.set(k, Date.now()); queue.push({ key: k, user: r.name, by: by || '' });
    console.log(`  + ${r.name}${by ? ' (pedido por @' + by + ')' : ''}`);
    send('state', state()); return true;
  }
  return false;
}
setInterval(() => {
  if (current && Date.now() < until) return;
  if (queue.length) { current = queue.shift(); until = Date.now() + SHOW_S * 1000; history.push(current); send('state', state()); }
  else if (current && Date.now() >= until) { current = null; send('state', state()); }
}, 300);

// ---------- servidor local: pantalla, panel de control y carnets ----------
const page = f => fs.readFileSync(path.join(DIR, f));
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === '/' || url.pathname === '/pantalla') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(page('pantalla.html')); }
  if (url.pathname === '/control') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(page('control.html')); }
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: state\ndata: ${JSON.stringify(state())}\n\n`); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname === '/agregar') { const ok = await pedir(url.searchParams.get('u') || '', url.searchParams.get('por') || ''); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok })); }
  if (url.pathname === '/saltar') { until = 0; res.writeHead(200); return res.end('ok'); }
  const m = url.pathname.match(/^\/carnet\/([^/]+)$/);
  if (m) { const r = await lookup(decodeURIComponent(m[1])); if (!r.ok) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=600' }); return res.end(r.png); }
  res.writeHead(404); res.end();
}).listen(PORT, () => {
  console.log(`\nPantalla del LIVE:   http://localhost:${PORT}`);
  console.log(`Panel de control:    http://localhost:${PORT}/control   (para agregar usuarios a mano)\n`);
});

// ---------- conexión al LIVE de TikTok ----------
async function conectar() {
  if (!cfg.tiktok) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    cfg.tiktok = (await rl.question('Usuario de TikTok que hace el LIVE (sin @): ')).trim().replace(/^@/, ''); rl.close();
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  }
  let TikTokLiveConnection, WebcastEvent;
  try { ({ TikTokLiveConnection, WebcastEvent } = await import('tiktok-live-connector')); }
  catch { status = 'falta instalar (npm install)'; send('state', state()); console.log('Falta instalar las dependencias: ejecuta "npm install" en esta carpeta.'); return; }
  const intentar = async () => {
    const conn = new TikTokLiveConnection(cfg.tiktok);
    try {
      status = 'conectando'; send('state', state());
      const st = await conn.connect();
      status = 'conectado'; send('state', state()); console.log(`Conectado al LIVE de @${cfg.tiktok} (sala ${st.roomId}). Esperando comentarios...`);
    } catch (e) {
      status = 'sin LIVE'; send('state', state());
      console.log(`No pude conectarme al LIVE de @${cfg.tiktok} (¿ya empezó el LIVE?). Reintento en 20 s. Detalle: ${e?.message || e}`);
      return setTimeout(intentar, 20e3);
    }
    conn.on(WebcastEvent.CHAT, d => pedir(d.comment, d.user?.uniqueId));
    conn.on('disconnected', () => { status = 'desconectado'; send('state', state()); console.log('Se cortó la conexión. Reintento en 10 s.'); setTimeout(intentar, 10e3); });
    conn.on(WebcastEvent.STREAM_END, () => { status = 'LIVE terminado'; send('state', state()); console.log('El LIVE terminó.'); });
  };
  intentar();
}
conectar();
