// Video J 3D: "Estadio GaluchaStats" — serie diaria. Cada día: quiénes se suman, cómo van las hinchadas y cuántos clubes ya tienen hinchas.
// Los datos de cada día salen de dayJ.js, que escribe daily/run_daily.py.
import * as THREE from 'three';
import { roundRect } from './gs_common.js';
import { camera } from './gs_common.js';
import { V, vl, clamp, eio, eOut, eBack, lerp, fmt, seeded, scene, look, shake, sunAt, makeFan, KITS, face, place, cheer, hide, TL, text, pill, ctx, S, INK, makeFrame, canvasTex } from './gs_common.js';
import { buildEstadio, R0, rowY, loopPt, RT, rowD, ROWS_LO, ROWS_HI } from './gs_estadio.js';
import { hemi, sun } from './gs_common.js';

// ---------------- datos del día (generados por daily/run_daily.py) ----------------
import DAY from './dayJ.js';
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

const [C1, C2, C3, C4, C5, DUR] = DAY.C;
const NEWT = i => DAY.newt[i];   // en sincronía con la voz
TL.cuts.push({ t: C1, color: '#16a34a' }, { t: C2, color: '#1638b0' }, { t: C3, color: '#00a3e0' }, { t: C4, color: DAY.trivia ? '#a855f7' : '#fcd34d' }); if (DAY.trivia) TL.cuts.push({ t: C5, color: '#fcd34d' }); TL.dur = DUR;

function shot(t) {
  E.paintSeats(seatCol); beams.visible = false; news.forEach(hide); OLA = FMT === 3 && !(t >= C1 && t < C2) && !(t >= C3 && t < C4);
  const T1 = FMT === 1, ZA = -WA / 2, ZB = WA / 2;   // Primera: de la más grande (izq.) a la más chica (der.)
  if (t < C1) {   // 1) la toma de apertura: se llena el estadio, cada club en lo suyo
    const k = eio(t / C1); poseFans(t, 0.3);
    if (T1) { look(V(lerp(-62, -44, k), lerp(46, 15, k), lerp(-26, -8, k)).add(shake(t, 1)), V(lerp(-12, -18, k), 0, lerp(-6, 0, k)), 50); sunAt(V(-15, 0, 0), SUN, 40); }
    else if (FMT === 3) { const zw = olaZ(t, WA); look(V(R0 - 8, lerp(3.6, 3.0, k), clamp(zw - 8, ZA - 4, ZB - 6)).add(shake(t, 1)), V(R0 + 6, rowY(5) + 4.2, clamp(zw + 1, ZA + 4, ZB + 4)), 58); sunAt(V(R0 + 4, 3, 0), SUN, 30); }
    else if (FMT === 4) { const z = lerp(ZA - 2, ZB - 4, k); look(V(R0 - 3.5, lerp(3.6, 3.3, k), z - 3).add(shake(t, 0.6)), V(R0 + 6.5, rowY(5) + 3.4, z + 4), 56); sunAt(V(R0 + 4, 3, z), SUN, 16); }
    else if (FMT === 2) { look(V(lerp(R0 - 30, R0 - 13, k), lerp(15, 6.5, k), lerp(-30, -12, k)).add(shake(t, 1)), V(R0 + 5, rowY(5), lerp(-14, -3, k)), lerp(54, 50, k)); sunAt(V(R0 + 4, 3, 0), SUN, 30); }
    else if (VAR === 0) { look(V(lerp(R0 - 12, R0 - 9, k), lerp(6.5, 5.2, k), lerp(ZA + 2, ZA + 18, k)).add(shake(t, 1.5)), V(R0 + 4.2, rowY(5) + 0.2, lerp(ZA + 8, ZA + 22, k)), 52); sunAt(V(R0 + 4, 3, ZA + 15), SUN, 20); }
    else if (VAR === 1) { look(V(lerp(R0 - 24, R0 - 12, k), lerp(22, 8, k), lerp(-14, -3, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(5), lerp(-6, 0, k)), 54); sunAt(V(R0 + 4, 3, 0), SUN, 30); }
    else if (VAR === 2) { look(V(lerp(R0 - 5, R0 - 14, k), lerp(rowY(4) + 1.2, 6.5, k), lerp(ZA + 4, ZA + 12, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(5) + 0.6, ZA + lerp(5, 14, k)), lerp(44, 56, k)); sunAt(V(R0 + 4, 3, ZA + 10), SUN, 22); }
    else { look(V(lerp(R0 - 9, R0 - 12, k), lerp(5, 6.2, k), lerp(ZB, ZB - 18, k)).add(shake(t, 1.5)), V(R0 + 4.2, rowY(5) + 0.4, lerp(ZB - 6, ZB - 22, k)), 52); sunAt(V(R0 + 4, 3, ZB - 12), SUN, 20); }
  } else if (t < C2 && PISTA) {   // 2p) vuelta olímpica por la pista atlética
    poseFans(t, -10, 'clap');
    RUN.forEach(r => { const sd = packS(r.pack, t) - r.back, { p, n, yaw } = trackAt(sd); place(r.f, p.clone().add(n.clone().multiplyScalar(r.side)), yaw); cheer(r.f, t, 'run'); });
    const nn = DAY.nuevos.length; let cur = 0; for (let i = 0; i < nn; i++) if (t >= NEWT(i) - 0.3) cur = i;
    const camAt = i => { const { p, n } = trackAt(packS(i, t) - 2.6), q = p.clone().add(V(0, 1.3, 0)); return { p: p.clone().add(n.clone().multiplyScalar(-9.0)).add(V(0, 3.4, 0)), q }; };
    const A = camAt(cur), P = cur > 0 ? camAt(cur - 1) : A, k = eio((t - NEWT(cur) + 0.3) / 0.7);
    look(vl(P.p, A.p, k).add(shake(t, 0.8)), vl(P.q, A.q, k), 56); sunAt(A.q, SUN, 18);
  } else if (t < C2 && DAY.vitrina) {   // 2v) gira por las hinchadas: la cámara visita el sector de cada club, con los nombres a la vista
    poseFans(t, -10, 'wave');
    const nn = DAY.nuevos.length; let cur = 0; for (let i = 0; i < nn; i++) if (t >= NEWT(i) - 0.3) cur = i;
    const camOf = i => { const c = CL.find(x => x.n === DAY.nuevos[i][5]) || CL[0];
      if (FMT === 1) { const s = c.div === 'A' ? -1 : 1, L = CL.filter(x => x.div === c.div), zc = (L.indexOf(c) - (L.length - 1) / 2) * (c.div === 'A' ? 3.6 : 3.4);
        return { s, p: V(s * 14, 3.2, zc - 5.5), q: V(s * 24, 1.3, zc) }; }
      const s = c.div === 'A' ? 1 : -1; return { s, p: V(s * (R0 - 4.2), 3.4, c.zc - 3.2), q: V(s * (R0 + 6.5), rowY(5) + 2.8, c.zc + 0.6) }; };
    const A = camOf(cur), P = cur > 0 ? camOf(cur - 1) : A, k = P.s === A.s ? eio((t - NEWT(cur) + 0.3) / 0.6) : 1, dr = Math.sin((t - C1) * 0.6) * 0.5;
    look(vl(P.p, A.p, k).add(V(0, 0, dr)).add(shake(t, 0.6)), vl(P.q, A.q, k), 54); sunAt(A.q, SUN, 16);
  } else if (t < C2) {   // 2) hoy se suman: los nuevos saltan, uno por uno
    const lt = t - C1, k = eio(lt / (C2 - C1)); poseFans(t, -10, 'clap');
    const nn = news.length, zOf = i => (i - (nn - 1) / 2) * 1.05;
    let cur = 0; for (let i = 0; i < nn; i++) if (t >= NEWT(i) - 0.25) cur = i;
    const zc = cur === 0 ? zOf(0) : lerp(zOf(cur - 1), zOf(cur), eio((t - NEWT(cur) + 0.25) / 0.5));
    news.forEach((c, i) => { const d = t - NEWT(i); if (d < 0) return; const kk = eBack(d / 0.35);
      place(c, V(NX, (1 - kk) * 2.5 + (d < 0.35 ? Math.sin(kk * Math.PI) * 0.6 : 0), zOf(i)), -Math.PI / 2); cheer(c, t + i, d < 0.9 ? 'jump' : ['wave', 'fists', 'jump'][i % 3], 1); face(c, d < 0.9 ? 'shout' : 'laugh'); });
    look(V(NX - 4.9, FMT === 2 ? 1.5 : 1.9, zc + (FMT === 2 ? -1.2 : 0)).add(shake(t, 1)), V(NX, 2.25, zc), 50); sunAt(V(NX, 2, zc), SUN, 12);
  } else if (t < C3 && SECS.length) {   // 3s) ¿quién domina cada sector? el Nacional pintado por sectores, vista aérea que gira
    const lt = t - C2, k = eio(lt / (C3 - C2)), a = lerp(-2.0, -1.3, k), r = lerp(105, 95, k); poseFans(t, -10, 'clap');
    const fill = clamp((lt - 0.2) / 1.6); E.paintSeats(i => (E.seatU[i] < fill ? SECCOL[i] : '#d8d4cc'));
    look(V(Math.cos(a) * r, lerp(330, 310, k), Math.sin(a) * r).add(shake(t, 1.2)), V(0, 0, 0), 46); sunAt(V(0, 0, 0), SUN, 160);
  } else if (t < C3) {   // 3) así van
    const lt = t - C2, k = eio(lt / (C3 - C2)); poseFans(t, -10, 'clap');
    if (T1) look(V(lerp(-48, -40, k), 24, lerp(-30, 30, k)), V(-14, 0, lerp(-12, 12, k)), 50);
    else if (FMT === 3) look(V(lerp(R0 - 26, R0 - 20, k), lerp(9, 11, k), lerp(ZA - 14, ZB + 10, k)), V(R0 + 5, rowY(5), lerp(ZA + 6, ZB - 6, k)), 50);
    else if (FMT === 4) look(V(-(R0 - 10), lerp(4, 7, k), lerp(-WB / 2 + 4, WB / 2 - 4, k)), V(-(R0 + 4), rowY(5), lerp(-WB / 2 + 10, WB / 2 - 10, k)), 52);
    else look(V(R0 - 10, lerp(4, 7, k), lerp(ZA + 4, ZB - 4, k)), V(R0 + 4, rowY(5), lerp(ZA + 10, ZB - 10, k)), 52);
    sunAt(V(GROUP.x, 3, 0), SUN, 30);
  } else if (t < C4 && DAY.vitrina) {   // 4v) vitrina: paseo cerca de los hinchas, con sus nombres
    const lt = t - C3, k = eio(lt / (C4 - C3)); poseFans(t, -10, lt > 0.5 ? 'wave' : 'jump');
    if (T1) look(V(-37, lerp(3.4, 4.6, k), lerp(-16, 10, k)).add(shake(t, 0.8)), V(-24, 1.4, lerp(-12, 8, k)), 52);
    else if (FMT === 4) { const z = lerp(WB / 2 - 6, -WB / 2 + 4, k); look(V(-(R0 - 3.5), 3.4, z + 2.5).add(shake(t, 0.6)), V(-(R0 + 6.5), rowY(5) + 3.0, z - 4), 56); }
    else { const z = lerp(ZB - 4, ZA + 4, k); look(V(R0 - 3.8, 3.5, z + 3).add(shake(t, 0.6)), V(R0 + 6.5, rowY(5) + 3.2, z - 4), 56); }
    sunAt(V(GROUP.x, 3, 0), SUN, 30);
  } else if (t < C4) {   // 4) dron cenital: el estadio a oscuras y los sectores de cada club encendidos
    const lt = t - C3, a = -0.9 + lt * 0.14; poseFans(t, -10);
    const wave = clamp(lt / 1.5), dim = clamp((lt - 1.7) / 0.35);
    E.paintSeats(i => { const own = SEATC.get(i); if (dim > 0) return own || (dim >= 1 ? '#140a0d' : ((((i * 2654435761) >>> 0) / 4294967296) < dim ? '#140a0d' : '#ffe9ec')); return own || (E.seatU[i] < wave ? '#ffe9ec' : null); });
    beams.visible = dim > 0.2; beams.children.forEach((b, j) => { b.scale.y = 70 * eOut((lt - 1.9 - (ORD[j] % 60) * 0.015) / 0.5) + 0.01; });
    const r = lerp(150, 125, eio(lt / 4.5)); look(V(Math.cos(a) * r, lerp(240, 215, lt / 4.5), Math.sin(a) * r * 1.1).add(shake(t, 1.5)), V(T1 ? 0 : 12, 0, 0), 46); sunAt(V(0, 0, 0), SUN, 160);
  } else {   // 5) de vuelta con ellos: saludan a cámara
    const lt = t - (t >= C5 ? C5 : C4), k = eio(lt / 4.5); poseFans(t, -10, lt > 0.4 ? 'wave' : 'jump');
    if (T1) look(V(-37, lerp(3.2, 5.5, k), lerp(-14, 8, k)).add(shake(t, 1.2)), V(-24, 1.4, lerp(-10, 6, k)), 50);
    else if (FMT === 3) { const zw = olaZ(t, WA); look(V(R0 - 8, lerp(3.4, 4.2, k), clamp(zw - 8, ZA - 2, ZB - 4)).add(shake(t, 1)), V(R0 + 6, rowY(5) + 4.2, clamp(zw + 1, ZA + 4, ZB + 2)), 56); }
    else if (FMT === 4) { const z = lerp(-WB / 2 + 2, WB / 2 - 6, k); look(V(-(R0 - 3.5), 3.4, z - 2.5).add(shake(t, 0.6)), V(-(R0 + 6.5), rowY(5) + 3.0, z + 4), 56); }
    else if (FMT === 2) look(V(lerp(R0 - 16, R0 - 9, k), lerp(9, 5, k), lerp(ZA * 0.6, ZA * 0.2, k)).add(shake(t, 1.2)), V(R0 + 4, rowY(5) + 0.4, lerp(ZA * 0.5, 0, k)), 52);
    else { const a = lerp(-0.45, 0.3, k), r = lerp(14, 18, k); look(V(GROUP.x - Math.cos(a) * r, lerp(4.5, 6.5, k), ZA + 12 + Math.sin(a) * r).add(shake(t, 1.2)), V(GROUP.x, rowY(5) + 0.4, ZA + 12), 50); }
    sunAt(V(GROUP.x, 3, 0), SUN, 30);
  }
  updateTags(fans, t, !(t >= C1 && t < (DAY.trivia ? C5 : C4)) || (DAY.vitrina && ((t >= C3 + 0.3 && t < C4) || (t >= C1 + 0.2 && t < C2)))); updateTags(news, t); TAG_T = t;
  return { glow: t >= C3 && t < C4 ? 1 : 0 };
}

const dark = (lt, a = 0.72) => { ctx.save(); ctx.globalAlpha = a * clamp(lt / 0.25); ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1080 * S, 1920 * S); ctx.restore(); };
function overlay(t) {
  if (t < C1) { const cnt = String(Math.round(lerp(PREV, USERS, eOut(clamp((t - 0.3) / 1.6))))), pop = 1 + 0.12 * Math.max(0, 1 - Math.abs(t - 1.95) / 0.25);
    if (DAY.vitrina) { const lab = ['ESTADIO GALUCHASTATS', 'EN LA CANCHA', 'NOCHE DE ESTADIO', '¡LA OLA!', 'RECORRIDO POR LA GALERÍA'][FMT], col = ['#fcd34d', '#4ade80', '#a855f7', '#f97316', '#ffffff'][FMT];
      pill(lab, 540, 200, 46, col, col === '#a855f7' || col === '#f97316' ? '#fff' : INK, 1);
      text('así se ve', 540, 330, 104, { stroke: 20, scale: pop }); text(FMT === 1 ? 'la cancha' : FMT === 0 ? 'el estadio' : 'la galería', 540, 450, 112, { stroke: 20, color: '#fcd34d', scale: pop });
      text('con nuestros hinchas', 540, 565, 62, { stroke: 13 }); pill(DAY.tag, 540, 680, 40, '#ffffff', INK, 1); }
    else if (FMT === 1) { text('¿qué hinchada', 540, 200, 84, { stroke: 17 }); text('es más grande?', 540, 300, 84, { stroke: 17, color: '#fcd34d' }); text(cnt, 540, 470, 230, { color: '#fff', stroke: 24, scale: pop }); text('hinchas bajan a la cancha', 540, 615, 54, { stroke: 12 }); pill(DAY.tag, 540, 720, 40, '#fcd34d', INK, 1); }
    else if (FMT === 3) { pill('¡LA OLA!', 540, 200, 50, '#f97316', '#fff', 1); text(cnt, 540, 365, 240, { color: '#fff', stroke: 24, scale: pop }); text('hinchas hacen la ola', 540, 520, 66, { stroke: 14 }); text('en la galería', 540, 605, 66, { stroke: 14, color: '#fcd34d' }); pill(DAY.tag, 540, 705, 40, '#fcd34d', INK, 1); }
    else if (FMT === 4) { text('recorrido por', 540, 200, 78, { stroke: 16 }); text('la galería', 540, 295, 96, { stroke: 18, color: '#fcd34d' }); text(cnt, 540, 465, 220, { color: '#fff', stroke: 24, scale: pop }); text('hinchas, sector por sector', 540, 610, 54, { stroke: 12 }); pill(DAY.tag, 540, 705, 40, '#ffffff', INK, 1); }
    else if (FMT === 2) { pill('NOCHE DE ESTADIO', 540, 200, 46, '#a855f7', '#fff', 1); text(cnt, 540, 360, 240, { color: '#fcd34d', stroke: 24, scale: pop }); text('hinchas, cada club', 540, 515, 66, { stroke: 14 }); text('en su sector', 540, 600, 66, { stroke: 14, color: '#fcd34d' }); pill(DAY.tag, 540, 705, 40, '#ffffff', INK, 1); }
    else if (VAR === 0) { pill(DAY.tag, 540, 200, 46, '#fcd34d', INK, 1); text(cnt, 540, 340, 230, { color: '#fcd34d', stroke: 24, scale: pop }); text('hinchas en el estadio de', 540, 500, 60, { stroke: 13 }); text('GALUCHASTATS', 540, 600, 104, { stroke: 19, color: '#fcd34d' }); }
    else if (VAR === 1) { pill('ESTADIO GALUCHASTATS', 540, 200, 46, '#ffffff', INK, 1); text(cnt, 540, 350, 240, { color: '#ffffff', stroke: 24, scale: pop }); text('hinchas y contando', 540, 505, 70, { stroke: 14, color: '#fcd34d' }); pill(DAY.tag, 540, 615, 40, '#fcd34d', INK, 1); }
    else if (VAR === 2) { text('¿cuántos somos hoy?', 540, 210, 74, { stroke: 15 }); text(cnt, 540, 380, 250, { color: '#4ade80', stroke: 24, scale: pop }); pill(DAY.tag, 540, 545, 42, '#4ade80', INK, 1); text('estadio GaluchaStats', 540, 640, 58, { stroke: 12 }); }
    else { pill(DAY.tag, 540, 200, 46, '#a855f7', '#fff', 1); text('ESTADIO', 540, 320, 92, { stroke: 18 }); text('GALUCHASTATS', 540, 420, 96, { stroke: 18, color: '#fcd34d' }); text(cnt, 540, 590, 210, { color: '#fff', stroke: 22, scale: pop }); text('hinchas', 540, 720, 60, { stroke: 13 }); }
    if (DIFF > 0 && t > 1.9) pill(`+${DIFF} desde ayer`, 540, FMT ? 800 : VAR === 3 ? 820 : 735, 44, '#16a34a', '#fff', eBack((t - 1.9) / 0.3));
    if (DAY.ayer && t > 1.6) { const k = eBack((t - 1.6) / 0.3); const ya = FMT ? 900 : VAR === 3 ? 930 : 850; pill(`TRIVIA DE AYER: ERA LA ${DAY.ayer.letra}`, 540, ya, 40, '#a855f7', '#fff', k); text(DAY.ayer.answer, 540, ya + 78, 46, { stroke: 11, scale: k }); } }
  else if (t < C2 && DAY.vitrina) { const lt = t - C1; text(PISTA ? 'vuelta olímpica' : 'de visita en', 540, 200, 70, { stroke: 14, scale: eBack(lt / 0.3) }); text(PISTA ? 'por la pista' : 'la galería', 540, 290, 92, { stroke: 18, color: PISTA ? '#fcd34d' : '#4ade80', scale: eBack((lt - 0.1) / 0.3) });
    let cur = -1; DAY.nuevos.forEach((x, i) => { if (t >= NEWT(i)) cur = i; });
    if (cur >= 0) { const [n, bg, fg, , , sh] = DAY.nuevos[cur], c = CL.find(x => x.n === sh), d = t - NEWT(cur), k = eBack(d / 0.3);
      pill(n, 540, 410, 54, bg, fg, k); if (c) text(`${c.v} ${c.v === 1 ? 'hincha' : 'hinchas'}`, 540, 500, 50, { stroke: 11, scale: k }); } }
  else if (t < C2) { const lt = t - C1; text(DAY.titulo, 540, 250, 96, { stroke: 18, color: '#4ade80', scale: eBack(lt / 0.3) });
    const A = DAY.nuevos.filter(x => x[4] === 'A'), B = DAY.nuevos.filter(x => x[4] === 'B');
    const grid = (list, i, y0, per, dx, dy) => { const r = Math.floor(i / per), inRow = Math.min(per, list.length - r * per); return [540 + (i % per - (inRow - 1) / 2) * dx, y0 + r * dy]; };
    const yB = A.length ? 390 + Math.ceil(A.length / 3) * 70 + 30 : 350;
    DAY.nuevos.forEach(([n, bg, fg, , div], i) => { const d = t - NEWT(i); if (d < 0) return; const k = eBack(d / 0.3);
      const [x, y] = div === 'A' ? grid(A, i, 390, 3, 330, 70) : grid(B, i - A.length, yB + 90, 2, 420, 76); pill(n, x, y, div === 'A' ? (A.length > 1 ? 30 : 38) : (B.length > 1 ? 34 : 38), bg, fg, k); });
    if (B.length && t > NEWT(A.length) - 0.6) text('en la B', 540, yB, 50, { stroke: 11, color: '#d1d5db', scale: eBack((t - NEWT(A.length) + 0.6) / 0.3) }); }
  else if (t < C3 && SECS.length) { const lt = t - C2; dark(lt, 0.78);   // mapa 2D del Nacional: 30 sectores, cada uno del color de la hinchada que lo domina
    text('¿quién manda', 540, 140, 76, { stroke: 15, scale: eBack(lt / 0.3) }); text('en el Nacional?', 540, 232, 84, { stroke: 17, color: '#fcd34d', scale: eBack((lt - 0.1) / 0.3) });
    if (lt > 0.4) text(`${NSEC} sectores · se reparten según los hinchas`, 540, 318, 38, { stroke: 9, scale: eBack((lt - 0.4) / 0.3) });
    const CX = 540, CY = 830, LH2 = 140, RI = 185, RO = 300, P = (u, R) => { const Lp = 4 * LH2 + 2 * Math.PI * R; let q = ((u % 1) + 1) % 1 * Lp;   // óvalo vertical (rectas a los lados)
      if (q < 2 * LH2) return [CX + R, CY - LH2 + q]; q -= 2 * LH2; if (q < Math.PI * R) { const a = q / R; return [CX + R * Math.cos(a), CY + LH2 + R * Math.sin(a)]; } q -= Math.PI * R;
      if (q < 2 * LH2) return [CX - R, CY + LH2 - q]; q -= 2 * LH2; const a = Math.PI + q / R; return [CX + R * Math.cos(a), CY - LH2 + R * Math.sin(a)]; };
    ctx.save(); ctx.fillStyle = '#2f8f3a'; roundRect(ctx, (CX - RI + 22) * S, (CY - LH2 - RI + 22) * S, (2 * RI - 44) * S, (2 * LH2 + 2 * RI - 44) * S, (RI - 22) * S); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4 * S; ctx.strokeRect((CX - 110) * S, (CY - 230) * S, 220 * S, 460 * S); ctx.beginPath(); ctx.moveTo((CX - 110) * S, CY * S); ctx.lineTo((CX + 110) * S, CY * S); ctx.stroke(); ctx.restore();
    const per = 1.9 / NSEC;
    for (let k = 0; k < NSEC; k++) { const dk = lt - 0.5 - k * per; if (dk < 0) continue; const o = SECOWN[k], sc = 0.6 + 0.4 * eBack(clamp(dk / 0.25)), u0 = k / NSEC, u1 = (k + 1) / NSEC, um = (u0 + u1) / 2, [mx, my] = P(um, (RI + RO) / 2);
      ctx.save(); ctx.translate(mx * S, my * S); ctx.scale(sc, sc); ctx.translate(-mx * S, -my * S); ctx.beginPath();
      for (let m = 0; m <= 8; m++) { const [x, y] = P(u0 + (u1 - u0) * m / 8, RO); m ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S); }
      for (let m = 8; m >= 0; m--) { const [x, y] = P(u0 + (u1 - u0) * m / 8, RI); ctx.lineTo(x * S, y * S); } ctx.closePath();
      ctx.fillStyle = o ? o.c1 : '#4b5563'; ctx.fill(); ctx.lineWidth = 5 * S; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
      if (o && o.c2 && o.c2.toLowerCase() !== o.c1.toLowerCase()) { ctx.save(); ctx.beginPath(); for (let m = 0; m <= 8; m++) { const [x, y] = P(u0 + (u1 - u0) * m / 8, RO - 14); m ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S); } ctx.lineWidth = 9 * S; ctx.strokeStyle = o.c2; ctx.globalAlpha = clamp(dk / 0.2); ctx.stroke(); ctx.restore(); }
      text(String(k + 1), mx, my + 2, 40, { stroke: 9, scale: sc }); }
    const tEnd = 0.5 + 1.9 + 0.3;   // leyenda: club y cuántos sectores domina
    const L = SECS.slice(0, 6), lx = [278, 802], ly0 = 1318;
    L.forEach(([n, a, b, c1, c2], j) => { const d0 = lt - tEnd - j * 0.45; if (d0 < 0) return; const x = lx[j % 2], y = ly0 + Math.floor(j / 2) * 66, k = eBack(d0 / 0.3), ns = b - a + 1;
      ctx.save(); ctx.globalAlpha = clamp(d0 / 0.15); ctx.fillStyle = c1; roundRect(ctx, (x - 250) * S, (y - 21) * S, 42 * S, 42 * S, 9 * S); ctx.fill(); ctx.lineWidth = 5 * S; ctx.strokeStyle = INK; ctx.stroke();
      text(n, x - 196, y - 2, 32, { align: 'left', stroke: 8, scale: k }); text(`${ns} ${ns === 1 ? 'sector' : 'sectores'}`, x + 250, y - 2, 32, { align: 'right', stroke: 8, color: '#fcd34d', scale: k }); ctx.restore(); });
    if (DAY.secGain) { const d0 = lt - tEnd - L.length * 0.45 - 0.2; if (d0 > 0) pill(DAY.secGain.toUpperCase(), 540, 1528, 34, '#4ade80', INK, eBack(d0 / 0.3)); } }
  else if (t < C3) { const lt = t - C2; dark(lt, 0.66);
    text('así van', 540, 160, 66, { stroke: 14, scale: eBack(lt / 0.3) }); text('las hinchadas', 540, 245, 76, { stroke: 16, color: '#fcd34d', scale: eBack((lt - 0.1) / 0.3) });
    const rows = [...DAY.primera.filter(c => c[1] > 0).map(c => ({ n: c[0], v: c[1], c1: c[2], c2: c[3] })), ...(DAY.primeraB.length ? [{ head: 'PRIMERA B' }] : []), ...DAY.primeraB.map(c => ({ n: c[0], v: c[1], c1: c[3], c2: c[4] }))];
    const mx = rows[0].v, x0 = 340, wMax = 540, rh = Math.min(48, 1150 / rows.length), y0 = 335, fz = rh / 48;
    rows.forEach((r, i) => { const d = lt - 0.3 - i * 0.08, k = eBack(d / 0.3); if (k <= 0) return; const y = y0 + i * rh;
      ctx.save(); ctx.globalAlpha = clamp(d / 0.15);
      if (r.head) { text(r.head, 540, y + 4, 34 * fz, { stroke: 8, color: '#d1d5db' }); ctx.restore(); return; }
      text(r.n, x0 - 22, y, 29 * Math.max(0.8, fz), { align: 'right', stroke: 8 });
      const w = wMax * r.v / mx * eOut(d / 0.6); ctx.fillStyle = r.c1; roundRect(ctx, x0 * S, (y - 17 * fz) * S, Math.max(8, w) * S, 34 * fz * S, 10 * fz * S); ctx.fill(); ctx.lineWidth = 5 * S; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = r.c2; ctx.fillRect(x0 * S + 5 * S, (y + 7 * fz) * S, Math.max(0, w - 10) * S, 5 * S);
      text(String(Math.round(r.v * eOut(d / 0.6))), x0 + w + 38, y, 38 * Math.max(0.8, fz), { stroke: 8, color: i === 0 ? '#fcd34d' : '#fff' }); ctx.restore(); }); }
  else if (t < C4) { const lt = t - C3;
    if (DAY.vitrina) { text('cada uno', 540, 290, 110, { stroke: 20, scale: eBack(lt / 0.3) }); text('con su nombre', 540, 410, 96, { stroke: 18, color: '#fcd34d', scale: eBack((lt - 0.15) / 0.3) });
      if (lt > 1.0) text('¿te encontraste?', 540, 530, 70, { stroke: 14, scale: eBack((lt - 1.0) / 0.3) });
      if (lt > 1.8) pill(`${CL.length} hinchadas distintas`, 540, 650, 46, '#4ade80', INK, eBack((lt - 1.8) / 0.3)); }
    else if (lt < 1.7) { text(`día ${Math.max(1, Math.round(clamp(lt / 1.2) * DAY.dia))}`, 540, 290, 140, { stroke: 22 }); text('de 365', 540, 410, 70, { stroke: 14, color: '#fcd34d' }); }
    else { const k = eBack((lt - 1.75) / 0.3); text(`día ${DAY.dia} de 365`, 540, 270, 104, { color: '#fcd34d', stroke: 20, scale: k }); text('para llenar el Nacional', 540, 385, 60, { stroke: 13, scale: k }); text('con hinchas del fútbol chileno', 540, 460, 46, { stroke: 11, scale: k });
      if (lt > 2.6) pill(`${USERS} hinchas · ${CL.length} hinchadas`, 540, 560, 46, '#4ade80', INK, eBack((lt - 2.6) / 0.3));
      if (DAY.falta && lt > 3.4) pill(DAY.falta.toUpperCase(), 540, 650, 50, '#fcd34d', INK, eBack((lt - 3.4) / 0.3)); } }
  else if (DAY.trivia && t < C5) { const lt = t - C4; dark(lt, 0.8);
    pill('TRIVIA DEL DÍA', 540, 270, 50, '#a855f7', '#fff', eBack(lt / 0.3));
    DAY.trivia.q.forEach((ln, i) => text(ln, 540, 400 + i * 92, 74, { stroke: 15, scale: eBack((lt - 0.15 - i * 0.08) / 0.3) }));
    const y0 = 400 + DAY.trivia.q.length * 92 + 70;
    DAY.trivia.opts.forEach((o, i) => { const d = lt - 0.8 - i * 0.35; if (d < 0) return; pill(`${'ABC'[i]}   ${o}`, 540, y0 + i * 120, 48, '#ffffff', INK, eBack(d / 0.3)); });
    if (lt > 2.2) text('comenta A, B o C', 540, y0 + 3 * 120 + 60, 62, { stroke: 13, color: '#fcd34d', scale: eBack((lt - 2.2) / 0.3) }); }
  else if (DAY.vitrina) { const lt = t - C5; pill(DAY.tag, 540, 240, 48, '#fcd34d', INK, eBack(lt / 0.3)); text('arma tu', 540, 400, 128, { stroke: 22, scale: eBack((lt - 0.1) / 0.3) }); text('galería', 540, 550, 128, { stroke: 22, color: '#fcd34d', scale: eBack((lt - 0.3) / 0.3) });
    text('galuchastats.com', 540, 1510, 52, { stroke: 12, scale: eBack((lt - 1.1) / 0.3) }); }
  else { const lt = t - C5; pill(DAY.tag, 540, 240, 48, '#fcd34d', INK, eBack(lt / 0.3)); text('súmate', 540, 400, 128, { stroke: 22, scale: eBack((lt - 0.1) / 0.3) }); text('para llenarlo', 540, 550, 118, { stroke: 22, color: '#fcd34d', scale: eBack((lt - 0.3) / 0.3) });
    text(`faltan ${fmt(CAP - USERS)}`, 540, 690, 66, { stroke: 13, scale: eBack((lt - 0.8) / 0.3) }); text('galuchastats.com', 540, 1510, 52, { stroke: 12, scale: eBack((lt - 1.1) / 0.3) }); }
}

TL.events = TL.cuts.map(c => ({ type: 'whoosh', t: c.t - 0.12 }));
for (let i = N0; i < N; i += 2) { const tp = appearAt(i, 0.3); if (tp < C1 - 0.2) TL.events.push({ type: 'pop', t: tp }); } if (DIFF > 0) TL.events.push({ type: 'hit', t: 1.9 });
DAY.nuevos.forEach((_, i) => TL.events.push({ type: 'hit', t: NEWT(i) }));
Array.from({ length: Math.min(30, DAY.primera.filter(c => c[1] > 0).length + DAY.primeraB.length + 1) }, (_, i) => TL.events.push({ type: 'pop', t: C2 + 0.3 + i * 0.08 }));
TL.events.push({ type: 'hit', t: C3 + 1.75 }, { type: 'pop', t: C3 + 1.9 }, { type: 'pop', t: C3 + 2.6 }); if (DAY.falta) TL.events.push({ type: 'hit', t: C3 + 3.4 });
TL.events.push({ type: 'hit', t: C2 + 0.5 }, { type: 'hit', t: C3 + 0.1 }, { type: 'hit', t: C5 + 0.1 }, { type: 'hit', t: C5 + 0.3 }, { type: 'crowd', t: 0.4 }, { type: 'crowd', t: C1 + 0.4 }, { type: 'crowd', t: C5 + 0.2 }); if (DAY.trivia) TL.events.push({ type: 'hit', t: C4 + 0.1 }, ...[0, 1, 2].map(i => ({ type: 'pop', t: C4 + 0.8 + i * 0.35 }))); if (DAY.ayer) TL.events.push({ type: 'pop', t: 1.6 });
window.TLX = { dur: DUR, events: TL.events };
window.frame = makeFrame(shot, overlay); window.DUR = DUR; window.ready = true;
