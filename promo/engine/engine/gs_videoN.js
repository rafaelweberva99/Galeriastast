// Video J 3D: "Estadio GaluchaStats" — serie diaria. Cada día: quiénes se suman, cómo van las hinchadas y cuántos clubes ya tienen hinchas.
// Los datos de cada día salen de dayJ.js, que escribe daily/run_daily.py.
import * as THREE from 'three';
import { roundRect } from './gs_common.js';
import { camera } from './gs_common.js';
import { V, vl, clamp, eio, eOut, eBack, lerp, fmt, seeded, scene, look, shake, sunAt, makeFan, KITS, face, place, cheer, hide, TL, text, pill, ctx, S, INK, makeFrame, canvasTex } from './gs_common.js';
import { buildEstadio, R0, rowY, loopPt, RT, rowD, ROWS_LO, ROWS_HI } from './gs_estadio.js';
import { hemi, sun } from './gs_common.js';

// ---------------- datos del día (generados por daily/run_daily.py) ----------------
import DAY from './dayN.js';
const CAP = 45000, USERS = DAY.users;   // USERS: hinchas con perfil público (/estadisticas, sin contar doble a quien tiene 2 clubes)
const withFans = DAY.primera.filter(c => c[1] > 0).length;

const E = buildEstadio(scene, { cap: CAP });
// ---- formato del día (rota cada día: 0 tribuna por clubes, 1 la cancha, 2 noche, 3 la ola, 4 recorrido por la galería) y variación de luz ----
const FMT = (DAY.fmt ?? 0) % 5, VAR = (DAY.variant ?? 0) % 4, PREV = Math.min(USERS, DAY.prev || 0), DIFF = DAY.diff || 0;
const SKY = FMT === 3 ? ['#ff7a3d', '#ffb066', '#ffe1b3'] : FMT === 4 ? ['#3b2a7a', '#c0628a', '#ffc58f'] : FMT === 2 ? ['#040817', '#101a3f', '#2b2a5e'] : FMT === 1 ? ['#1f63c2', '#6fb0ee', '#e3f0fb'] : [null, ['#ff8a4c', '#ffb36b', '#ffe0b0'], ['#2f6fc4', '#7fb6ea', '#e8f2fb'], ['#6a4fb3', '#e07a8f', '#ffcf99']][VAR];
if (SKY) { scene.background = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, SKY[0]); gr.addColorStop(0.55, SKY[1]); gr.addColorStop(1, SKY[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog.color.set(SKY[2]); }
if (FMT === 0 && VAR === 1) { sun.color.set('#ffd2a1'); sun.intensity = 2.6; hemi.color.set('#ffe2c8'); }
if (FMT === 0 && VAR === 3) { sun.color.set('#ffc9a8'); sun.intensity = 2.3; hemi.color.set('#f3d6ff'); hemi.intensity = 1.2; }
if (FMT === 2) { sun.color.set('#e6ecff'); sun.intensity = 1.7; hemi.color.set('#8fa2d6'); hemi.groundColor.set('#2c3a2a'); hemi.intensity = 0.75; }
if (FMT === 3) { sun.color.set('#ffd2a1'); sun.intensity = 2.6; hemi.color.set('#ffe2c8'); }
if (FMT === 4) { sun.color.set('#ffc9a8'); sun.intensity = 2.2; hemi.color.set('#f3d6ff'); hemi.intensity = 1.15; }
const SUN = V(-0.62, 0.62, -0.42);
const lum = h => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const ink = (bg, alt) => alt && Math.abs(lum(alt) - lum(bg)) > 0.35 ? alt : (lum(bg) > 0.6 ? '#111111' : '#ffffff');

// ---- los clubes: cada uno con su sector (Primera en la Tribuna Andes, Primera B al frente) o su fila en la cancha ----
const CL = [...DAY.primera.filter(c => c[1] > 0).map(c => ({ n: c[0], v: c[1], c1: c[2], c2: c[3], kit: c[4], div: 'A' })), ...DAY.primeraB.map(c => ({ n: c[0], v: c[1], kit: c[2], c1: c[3], c2: c[4], div: 'B' }))];
const TOT = CL.reduce((s, c) => s + c.v, 0), NMAX = Math.min(USERS, 170);
CL.forEach(c => { c.k = c.v; });   // un mono por hincha (cada uno con su @)
const ROWSB = 6, CW = 1.15, GAP = 0.9;
function layout(div) { const L = CL.filter(c => c.div === div); L.forEach(c => { c.cols = Math.max(2, Math.ceil(c.k / ROWSB)); c.w = c.cols * CW; });
  const W = L.reduce((s, c) => s + c.w, 0) + GAP * (L.length - 1); let z = -W / 2; L.forEach(c => { c.z0 = z; c.z1 = z + c.w; c.zc = z + c.w / 2; z += c.w + GAP; }); return W; }
const WA = layout('A'), WB = layout('B');
const WZ = WA / 12;
const fans = []; let fi = 0;
const rgSeat = seeded(7);
CL.forEach((c, ci) => { for (let j = 0; j < c.k; j++) { const f = makeFan(c.kit, fi++); f.club = ci;
  if (FMT === 1) {   // la cancha: cada club una fila de a dos, mirando a su cartel (Primera desde x=-26 hacia el centro, la B desde x=+26)
    const s = c.div === 'A' ? -1 : 1, L = CL.filter(x => x.div === c.div), idx = L.indexOf(c), sp = c.div === 'A' ? 3.6 : 3.4, zc = (idx - (L.length - 1) / 2) * sp;
    f.home = V(s * (26 - Math.floor(j / 2) * 1.05) + (rgSeat() - 0.5) * 0.12, 0, zc + (j % 2 - 0.5) * 1.1 + (rgSeat() - 0.5) * 0.12); f.ry = s < 0 ? -Math.PI / 2 : Math.PI / 2;
  } else {   // tribuna: el sector del club, de abajo hacia arriba
    const col = Math.floor(j / ROWSB), row = 3 + (j % ROWSB), z = c.z0 + (col + 0.5) * CW + (row % 2) * 0.25;
    const sp = E.spot(row, z); if (c.div === 'B') { sp.p.x = -sp.p.x; sp.ry = Math.PI / 2; } f.home = sp.p; f.ry = sp.ry; }
  f.mood = ['shout', 'laugh', 'grin', 'shout', 'laugh'][fi % 5]; f.kind = ['jump', 'wave', 'fists', 'jump', 'wave'][fi % 5]; face(f, f.mood); fans.push(f); } });
const N = fans.length;
// cada hincha con su @ (los nombres públicos de /rankings/<club>, en orden); tarjeta 3D sobre la cabeza, legible solo cuando la cámara está cerca
const lightC = h => ['#f4f4f4', '#f2f2ee', '#f6f6f6', '#ffffff'].includes(h.toLowerCase());
function tagSprite(name, dot) { const fs = 64, pad = 30, cv0 = document.createElement('canvas').getContext('2d'); cv0.font = `700 ${fs}px Poppins`;
  const tw = cv0.measureText(name).width, W = Math.ceil(tw + pad * 2 + 52), H = 104;
  const tex = canvasTex(W, H, (g, w, h) => { g.fillStyle = '#ffffff'; roundRect(g, 5, 5, w - 10, h - 10, (h - 10) / 2); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = dot; g.beginPath(); g.arc(pad + 16, h / 2, 15, 0, Math.PI * 2); g.fill(); g.lineWidth = 3; g.stroke();
    g.fillStyle = INK; g.font = `700 ${fs}px Poppins`; g.textBaseline = 'middle'; g.fillText(name, pad + 44, h / 2 + 3); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); const hh = 0.34; sp.scale.set(hh * W / H, hh, 1); sp.center.set(0.5, 0); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return sp; }
const dotOf = (c1, c2) => lightC(c1) ? (c2 && !lightC(c2) ? c2 : INK) : c1;
{ const byClub = {}; fans.forEach((f, j) => (byClub[f.club] = byClub[f.club] || []).push(j));   // los nombres primero en las filas de adelante (las que más se ven)
  Object.entries(byClub).forEach(([ci, js]) => { const cc = CL[ci], L = (DAY.tags || {})[cc.n] || [], j0 = js[0];
    js.sort((a, b) => ((a - j0) % ROWSB) - ((b - j0) % ROWSB) || a - b).forEach((j, k) => { if (L[k]) fans[j].tag = tagSprite('@' + L[k], dotOf(cc.c1, cc.c2)); }); }); }
const _hv = new THREE.Vector3(), _pv = new THREE.Vector3(); let TAG_T = -1; const TOPY = 1050;
// muestra las tarjetas de los más cercanos a cámara sin que se monten (las tapadas se desvanecen); estado suave entre cuadros seguidos
function updateTags(list, t, on = true) {
  const dt = t - TAG_T, step = dt > 0 && dt < 0.2 ? dt * 7 : 1; const boxes = [], cand = [];
  camera.updateMatrixWorld(); const ppu = 1920 / (2 * Math.tan(camera.fov * Math.PI / 360));   // pixeles por unidad a distancia 1
  list.forEach(c => { if (!c.tag) return; let want = 0;
    if (on && c.root.visible) { c.faceMesh.getWorldPosition(_hv); _hv.y += 0.3; c.tag.position.copy(_hv); const d = _hv.distanceTo(camera.position);
      _pv.copy(_hv).project(camera); const hpx = c.tag.scale.y * ppu / d;
      if (_pv.z < 1 && !((t < C1 || (DAY.vitrina && t < C4 && (t < C2 || t >= C3))) && (1 - _pv.y) / 2 * 1920 < (t < C1 ? TOPY : t < C2 ? 560 : 760)) && Math.abs(_pv.x) < 1.1 && Math.abs(_pv.y) < 1.1 && hpx > 34) cand.push({ c, d, x: (_pv.x + 1) / 2 * 1080, y: (1 - _pv.y) / 2 * 1920, w: c.tag.scale.x * ppu / d, h: hpx }); }
    c.tagWant = 0; });
  cand.sort((a, b) => ((b.c.tagA || 0) > 0.5) - ((a.c.tagA || 0) > 0.5) || a.d - b.d);   // los que ya se ven mantienen su lugar (no parpadean)
  for (const k of cand) { const r = [k.x - k.w / 2 - 4, k.y - k.h - 4, k.x + k.w / 2 + 4, k.y + 2]; if (boxes.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; boxes.push(r); k.c.tagWant = 1; }
  list.forEach(c => { if (!c.tag) return; c.tagA = step >= 1 ? c.tagWant : clamp((c.tagA || 0) + Math.sign(c.tagWant - (c.tagA || 0)) * Math.min(step, Math.abs(c.tagWant - (c.tagA || 0))));
    c.tag.material.opacity = c.tagA; c.tag.visible = c.tagA > 0.02 && c.root.visible; });
}
// orden de aparición al azar (los de ayer ya están; aparecen los nuevos)
const ORD = new Array(N); { const rg = seeded(33), p = [...Array(N).keys()]; for (let r = 0; r < N; r++) ORD[p.splice(Math.floor(rg() * p.length), 1)[0]] = r; }

// asientos del sector pintados con los colores del club (mosaico)
const SEATC = new Map();
if (FMT !== 1) for (const c of CL) { const sgn = c.div === 'A' ? 1 : -1;
  for (let i = 0; i < E.seatCount; i++) { const r = E.seatRow[i], x = E.seatPos[i * 3], z = E.seatPos[i * 3 + 2];
    if (r >= 2 && r <= 3 + ROWSB && x * sgn > R0 && z >= c.z0 - 0.15 && z <= c.z1 + 0.15) SEATC.set(i, r === 3 + ROWSB || r === 2 ? (c.c2 || c.c1) : c.c1); } }
const ours = [...SEATC.keys()];
const BASE_SEAT = FMT === 1 ? null : FMT === 2 ? '#5d6470' : FMT === 4 ? '#8d8aa0' : '#a3a9b2';   // el resto del estadio en gris: así resaltan los sectores
const seatCol = i => SEATC.get(i) || BASE_SEAT;
// sectores del Nacional (pedido 28-dic): NSEC tramos alrededor del óvalo, cada uno pintado con el club que lo domina
const SECS = DAY.sectores || [], NSEC = DAY.nsec || 30, SECOWN = []; SECS.forEach(([n, a, b, c1, c2], j) => { for (let k = a; k <= b; k++) SECOWN[k - 1] = { n, c1, c2, j, a, b }; });
const SECCOL = new Array(E.seatCount); for (let i = 0; i < E.seatCount; i++) { const k = Math.min(NSEC - 1, Math.floor(E.seatU[i] * NSEC)), o = SECOWN[k]; const edge = (E.seatU[i] * NSEC) % 1; SECCOL[i] = !o ? '#3a3f48' : (edge < 0.05 || edge > 0.95) ? '#f4f1ea' : (E.seatRow[i] % 5 === 4 ? (o.c2 || o.c1) : o.c1); }
const SECRING = R0 + rowD(Math.round((ROWS_LO + ROWS_HI) * 0.55)), SECY = rowY(Math.round((ROWS_LO + ROWS_HI) * 0.55)) + 2;

// carteles de cada club (en el muro frente a su sector, o parados en el pasto en el formato cancha)
function signTex(c, w, h) { return canvasTex(Math.round(160 * w), Math.round(160 * h), (g, W, H) => { g.fillStyle = c.c1; g.fillRect(0, 0, W, H); g.fillStyle = c.c2 || '#fff'; g.fillRect(0, H - 14, W, 14); g.fillRect(0, 0, W, 8);
  const fg = ink(c.c1, c.c2); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = H * 0.42; g.font = `700 ${fs}px Poppins`; const lab = c.n.toUpperCase();
  while (g.measureText(lab).width > W * 0.9 && fs > 14) { fs -= 2; g.font = `700 ${fs}px Poppins`; } g.fillText(lab, W / 2, H * 0.34);
  g.font = `700 ${H * 0.36}px Poppins`; g.fillText(String(c.v), W / 2, H * 0.72); }); }
const signs = new THREE.Group(); scene.add(signs);
CL.forEach(c => { const w = FMT === 1 ? 3.0 : c.w - 0.12, h = FMT === 1 ? 1.5 : 1.15;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(c, w, h), toneMapped: false, side: THREE.DoubleSide }));
  if (FMT === 1) { const s = c.div === 'A' ? -1 : 1, L = CL.filter(x => x.div === c.div), idx = L.indexOf(c), sp = c.div === 'A' ? 3.6 : 3.4; m.position.set(s * 28.2, 0.9, (idx - (L.length - 1) / 2) * sp); m.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2; m.rotation.x = 0; }
  else { const s = c.div === 'A' ? 1 : -1; m.position.set(s * (R0 - 0.06), 0.7, c.zc); m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; }
  signs.add(m); });
if (FMT === 1) { const lab = (t, x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 188, (g, w, h) => { g.fillStyle = '#fcd34d'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.font = '700 110px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 4); }), toneMapped: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(x, 0.05, 0); scene.add(m); }; lab('PRIMERA', -31.5); lab('PRIMERA B', 31.5); }

const NX = FMT === 1 ? -31.2 : R0 - 1.3;   // dónde caen los nuevos (frente a la tribuna, o frente a la Primera en la cancha)
const GROUP = FMT === 1 ? V(-18, 1.2, 0) : V(E.spot(5, 0).p.x, rowY(5) + 1, 0);
// los nuevos: bajan a la pista frente a la tribuna
const news = DAY.nuevos.map((n, i) => { const c = makeFan(n[3], 60 + i); face(c, 'laugh'); const L = (DAY.tags || {})[n[5]] || []; if (L.length) c.tag = tagSprite('@' + L[L.length - 1], dotOf(n[1], n[2])); return c; });

// vuelta olímpica (vitrina, escena 'pista'): las hinchadas del día corren por la pista, club tras club, con sus nombres
const PISTA = DAY.vitrina && DAY.escena === 'pista', RL = RT + 3.2, LLEN = 4 * 42.2 + 2 * Math.PI * RL, VRUN = 4.2;
const RUN = []; if (PISTA) DAY.nuevos.forEach((n, i) => { const ci = CL.findIndex(x => x.n === n[5]); if (ci < 0) return;
  const mine = fans.filter(f => f.club === ci).sort((a, b) => (b.tag ? 1 : 0) - (a.tag ? 1 : 0)).slice(0, 8);
  mine.forEach((f, j) => RUN.push({ f, pack: i, back: Math.floor(j / 2) * 1.8 + (j % 2) * 0.9, side: (j % 2 ? 1.0 : -1.0) })); });
const packS = (i, t) => 52 + (t - C1) * VRUN - i * 10.5;   // metros recorridos por el pack i (el primero adelante)
const trackAt = sd => { const a = loopPt(sd / LLEN, RL), b = loopPt((sd + 0.5) / LLEN, RL); return { p: a.p, n: a.n, yaw: Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z) }; };
const beams = new THREE.Group(); { const g = new THREE.CylinderGeometry(0.22, 0.22, 1, 8, 1, true); g.translate(0, 0.5, 0);
  fans.forEach(f => { const c = CL[f.club]; const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c.c1 === '#f4f4f4' || lum(c.c1) > 0.85 ? '#ffd84a' : c.c1, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); b.position.copy(f.home); beams.add(b); }); } scene.add(beams);

const STEP = 0.04 * Math.min(1, 50 / N);
const N0 = Math.floor(N * PREV / Math.max(1, USERS));   // los de ayer ya están desde el primer cuadro; solo aparecen los nuevos
const appearAt = (r, a) => r < N0 ? -10 : a + (r - N0) * STEP * Math.max(1, N / Math.max(8, N - N0)) * 0.5;
// la ola (formato 3): una cresta que recorre cada tribuna de punta a punta; los hinchas se paran y levantan los brazos al pasar
const OLA_V = 15, olaZ = (t, W) => -W / 2 - 6 + ((t * OLA_V) % (W + 14));
const olaAt = (t, c) => { const W = CL[c.club].div === 'A' ? WA : WB, d = c.home.z - olaZ(t, W); return Math.exp(-d * d / 5); };
let OLA = false;
function poseFans(t, appear = 0, kindOverride) {
  fans.forEach((c, i) => { const k = eBack((t - (appear < -1 ? appear + i * STEP : appearAt(ORD[i], appear))) / 0.32); if (k <= 0.001) { hide(c); return; }
    const p = c.home.clone(); p.y -= (1 - k) * 2.2; const w = OLA ? olaAt(t, c) : 0; p.y += w * 1.1; place(c, p, c.ry); cheer(c, t, w > 0.35 ? 'fists' : (kindOverride || c.kind), 1); });
}

// ================= Año Nuevo: la galería despide el 2026 y recibe el 2027 =================
const [C1, C2, C3, C4, DUR] = DAY.C;   // C1 fin apertura · C2 inicio cuenta regresiva · C3 fin "feliz 2027" · C4 inicio cierre
const TCOUNT = DAY.tc;                 // [t3, t2, t1, tFeliz] en sincronía con la voz
const TF = TCOUNT[3];
TL.cuts.push({ t: C1, color: '#a855f7' }, { t: C2, color: '#fcd34d' }, { t: C3, color: '#4ade80' }, { t: C4, color: '#fcd34d' }); TL.dur = DUR;

// fuegos artificiales: explosiones precalculadas sobre el estadio
const FW = []; { const rg = seeded(2027), COLS = ['#ffd84a', '#ff4d6d', '#4ade80', '#60a5fa', '#f472b6', '#ffffff', '#fb923c', '#a78bfa'];
  const add = (t0, n) => { for (let i = 0; i < n; i++) FW.push({ t: t0 + rg() * 0.9 + i * 0.22, p: V(R0 - 5 + rg() * 45, 26 + rg() * 30, (rg() - 0.5) * 70), c: new THREE.Color(COLS[Math.floor(rg() * COLS.length)]), s: 9 + rg() * 8 }); };
  for (let t0 = 0.4; t0 < C1; t0 += 1.6) add(t0, 1);
  for (let t0 = TF - 0.1; t0 < DUR; t0 += 0.9) add(t0, t0 < C3 ? 5 : 3); }
const PER = 70, fwGeo = new THREE.BufferGeometry(), fwPos = new Float32Array(FW.length * PER * 3), fwCol = new Float32Array(FW.length * PER * 3);
fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3)); fwGeo.setAttribute('color', new THREE.BufferAttribute(fwCol, 3));
const DIRS = []; { const rg = seeded(5); for (let i = 0; i < PER; i++) { const u = rg() * 2 - 1, a = rg() * Math.PI * 2, r = Math.sqrt(1 - u * u); DIRS.push(V(r * Math.cos(a), u, r * Math.sin(a)).multiplyScalar(0.75 + rg() * 0.25)); } }
const dotTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const fwPts = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 3.6, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
fwPts.frustumCulled = false; scene.add(fwPts);
function fireworks(t, gain = 1) { let o = 0;
  FW.forEach(b => { const a = t - b.t, life = 2.0; for (let i = 0; i < PER; i++, o += 3) {
    if (a < 0 || a > life) { fwPos[o + 1] = -999; continue; }
    const e = 1 - Math.exp(-a * 2.6), d = DIRS[i]; fwPos[o] = b.p.x + d.x * b.s * e; fwPos[o + 1] = b.p.y + d.y * b.s * e - 3.2 * a * a; fwPos[o + 2] = b.p.z + d.z * b.s * e;
    const f = gain * Math.max(0, 1 - a / life) * (a < 0.08 ? 1.6 : 1); fwCol[o] = b.c.r * f; fwCol[o + 1] = b.c.g * f; fwCol[o + 2] = b.c.b * f; } });
  fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true; }

const ZA = -WA / 2, ZB = WA / 2;
function shot(t) {
  E.paintSeats(seatCol); beams.visible = false; news.forEach(hide); fireworks(t);
  if (t < C1) {   // 1) última noche del 2026: el estadio de noche, cada club en su sector
    const k = eio(t / C1); poseFans(t, -10, 'wave');
    look(V(lerp(R0 - 30, R0 - 14, k), lerp(16, 7, k), lerp(-30, -12, k)).add(shake(t, 0.8)), V(R0 + 5, rowY(5) + 2, lerp(-14, -3, k)), lerp(56, 52, k)); sunAt(V(R0 + 4, 3, 0), SUN, 30);
  } else if (t < C2) {   // 2) paseo por la galería: cada uno con su nombre
    const k = eio((t - C1) / (C2 - C1)), z = lerp(ZB - 4, ZA + 4, k); poseFans(t, -10, 'wave');
    look(V(R0 - 3.8, 3.5, z + 3).add(shake(t, 0.6)), V(R0 + 6.5, rowY(5) + 3.2, z - 4), 56); sunAt(V(R0 + 4, 3, z), SUN, 18);
  } else if (t < C3) {   // 3) cuenta regresiva y ¡feliz 2027!: desde la cancha mirando la tribuna y el cielo
    const lt = t - C2, k = eio(lt / (C3 - C2)), boom = t >= TF; poseFans(t, -10, boom ? 'jump' : 'clap');
    look(V(lerp(-6, -14, k), lerp(2.2, 3.4, k), lerp(-10, 8, k)).add(shake(t, boom ? 2.2 : 0.6)), V(R0 + 8, lerp(12, 22, k), lerp(-4, 4, k)), 66); sunAt(V(R0, 3, 0), SUN, 30);
  } else if (t < C4) {   // 4) la temporada 2027: dron sobre el Nacional con fuegos y los sectores encendidos
    const lt = t - C3, a = -0.9 + lt * 0.12; poseFans(t, -10, 'jump');
    E.paintSeats(i => SEATC.get(i) || '#140a0d'); beams.visible = true; beams.children.forEach(b => { b.scale.y = 70; });
    const r = lerp(150, 120, eio(lt / (C4 - C3))); look(V(Math.cos(a) * r, lerp(200, 170, lt / (C4 - C3)), Math.sin(a) * r * 1.1).add(shake(t, 1.2)), V(10, 20, 0), 50); sunAt(V(0, 0, 0), SUN, 160);
  } else {   // 5) cierre: de vuelta con ellos, saludan
    const lt = t - C4, k = eio(lt / (DUR - C4)); poseFans(t, -10, lt > 0.4 ? 'wave' : 'jump');
    look(V(lerp(R0 - 16, R0 - 9, k), lerp(9, 5, k), lerp(ZA * 0.6, ZA * 0.2, k)).add(shake(t, 1)), V(R0 + 4, rowY(5) + 2.4, lerp(ZA * 0.5, 0, k)), 54); sunAt(V(R0 + 4, 3, 0), SUN, 30);
  }
  updateTags(fans, t, (t >= C1 + 0.2 && t < C2) || t >= C4 + 0.3 || t < C1); TAG_T = t;
  return {};
}

const dark = (lt, a = 0.72) => { ctx.save(); ctx.globalAlpha = a * clamp(lt / 0.25); ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1080 * S, 1920 * S); ctx.restore(); };
function overlay(t) {
  if (t < C1) { const k = eBack(t / 0.35);
    pill('ÚLTIMA NOCHE DEL 2026', 540, 200, 46, '#a855f7', '#fff', k);
    text(String(USERS), 540, 360, 230, { color: '#fcd34d', stroke: 24, scale: eBack((t - 0.15) / 0.35) });
    text('hinchas en el Nacional', 540, 515, 64, { stroke: 14, scale: eBack((t - 0.3) / 0.35) }); text('despiden el año', 540, 600, 64, { stroke: 14, color: '#fcd34d', scale: eBack((t - 0.45) / 0.35) }); }
  else if (t < C2) { const lt = t - C1;
    text('gracias por', 540, 250, 100, { stroke: 20, scale: eBack(lt / 0.3) }); text('estar acá', 540, 370, 110, { stroke: 20, color: '#fcd34d', scale: eBack((lt - 0.15) / 0.3) });
    if (lt > 1.0) pill(`${CL.length} hinchadas · un solo estadio`, 540, 490, 44, '#4ade80', INK, eBack((lt - 1.0) / 0.3)); }
  else if (t < C3) {
    if (t < TF) { let n = 3; for (let i = 0; i < 3; i++) if (t >= TCOUNT[i]) n = 3 - i; const t0 = t >= TCOUNT[0] ? TCOUNT[3 - n] : C2, d = t - t0;
      dark(t - C2, 0.35); if (t >= TCOUNT[0]) text(String(n), 540, 760, 520, { stroke: 40, color: n === 1 ? '#fcd34d' : '#fff', scale: lerp(1.5, 1, eOut(clamp(d / 0.25))) });
      else text('¿listos?', 540, 760, 150, { stroke: 24, scale: eBack((t - C2) / 0.3) }); }
    else { const lt = t - TF, k = eBack(lt / 0.35), pulse = 1 + 0.04 * Math.sin(lt * 9);
      text('¡FELIZ', 540, 560, 190, { stroke: 30, scale: k * pulse }); text('2027!', 540, 790, 300, { stroke: 36, color: '#fcd34d', scale: eBack((lt - 0.12) / 0.35) * pulse });
      if (lt > 0.9) text('les desea GaluchaStats', 540, 990, 58, { stroke: 13, scale: eBack((lt - 0.9) / 0.3) }); } }
  else if (t < C4) { const lt = t - C3; dark(lt, 0.45);
    text('la temporada 2027', 540, 300, 76, { stroke: 16, scale: eBack(lt / 0.3) });
    text('se viene', 540, 420, 100, { stroke: 20, scale: eBack((lt - 0.15) / 0.3) }); text('RECARGADA', 540, 560, 150, { stroke: 26, color: '#fcd34d', scale: eBack((lt - 0.35) / 0.3), rot: -0.04 });
    text('de fútbol', 540, 700, 100, { stroke: 20, scale: eBack((lt - 0.55) / 0.3) });
    [['PRIMERA', '#1638b0', '#fff'], ['PRIMERA B', '#4ade80', INK], ['SEGUNDA DIVISIÓN · MUY PRONTO', '#fcd34d', INK]].forEach(([s, bg, fg], i) => { const d = lt - 1.3 - i * 0.45; if (d > 0) pill(s, 540, 870 + i * 115, 46, bg, fg, eBack(d / 0.3)); }); }
  else { const lt = t - C4; pill('¡FELIZ 2027!', 540, 240, 52, '#fcd34d', INK, eBack(lt / 0.3));
    text('vive el 2027', 540, 400, 110, { stroke: 20, scale: eBack((lt - 0.1) / 0.3) }); text('con tu club', 540, 530, 110, { stroke: 20, color: '#fcd34d', scale: eBack((lt - 0.3) / 0.3) });
    text('galuchastats.com', 540, 1510, 56, { stroke: 12, scale: eBack((lt - 1.0) / 0.3) }); }
}

TL.events = TL.cuts.map(c => ({ type: 'whoosh', t: c.t - 0.12 }));
TCOUNT.slice(0, 3).forEach(t => TL.events.push({ type: 'hit', t }));
TL.events.push({ type: 'hit', t: TF }, { type: 'crowd', t: TF }, { type: 'crowd', t: TF + 1.5 }, { type: 'crowd', t: 0.3 }, { type: 'crowd', t: C4 + 0.2 }, { type: 'hit', t: C3 + 0.4 });
FW.forEach((b, i) => { if (i % 2 === 0) TL.events.push({ type: 'pop', t: b.t }); });
window.TLX = { dur: DUR, events: TL.events };
window.frame = makeFrame(shot, overlay); window.DUR = DUR; window.ready = true;
