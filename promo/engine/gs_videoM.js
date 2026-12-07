// Video M 3D: "previa en el estadio" — la tribuna dividida en bloques con la camiseta de cada club; en cada escena saltan los hinchas de los clubes que juegan.
// Todo sale de dataM.js (escenas, textos, clubes, tiempos). Sirve para previas de partidos, agenda de la semana y finales.
import * as THREE from 'three';
import { V, clamp, eio, eOut, eBack, lerp, seeded, scene, look, shake, sunAt, makeFan, KITS, face, place, cheer, hide, TL, text, pill, ctx, S, INK, makeFrame, canvasTex, SR, hemi, sun } from './gs_common.js';
import { buildEstadio, R0, rowY } from './gs_estadio.js';
import D from './dataM.js';

const E = buildEstadio(scene, { cap: 45000 });
const SUN = V(-0.62, 0.62, -0.42);
if (D.sky) { const s = D.sky; scene.background = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, s[0]); gr.addColorStop(0.55, s[1]); gr.addColorStop(1, s[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); scene.fog.color.set(s[2]); }
if (D.warm) { sun.color.set('#ffd2a1'); sun.intensity = 2.6; hemi.color.set('#ffe2c8'); }

// ---- bloques de la tribuna: un club por bloque ----
const T = D.teams, NT = T.length, COLS = D.cols || Math.max(3, Math.round(16 / NT)), ROWS = D.rows || 7, GAP = 0.9;
const blockW = COLS * 1.15, span = NT * blockW + (NT - 1) * GAP;
const zc = i => -span / 2 + i * (blockW + GAP) + blockW / 2;
const fans = [];
T.forEach((tm, ti) => { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const z = zc(ti) + (c - (COLS - 1) / 2) * 1.15 + (r % 2) * 0.3; const sp = E.spot(3 + r, z);
  const f = makeFan(tm.kit, ti * 97 + r * COLS + c); f.home = sp.p; f.ry = sp.ry; f.team = ti; f.kind = ['jump', 'wave', 'fists'][(r + c) % 3]; f.mood = ['shout', 'laugh', 'grin'][(r * 2 + c) % 3]; fans.push(f); } });
// lienzo con el nombre del club frente a cada bloque
T.forEach((tm, ti) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(blockW, 1.25), new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide, map: canvasTex(1024, Math.round(1024 * 1.25 / blockW), (g, w, h) => {
  g.fillStyle = tm.bg; g.fillRect(0, 0, w, h); g.fillStyle = tm.fg; g.fillRect(0, h * 0.82, w, h * 0.18); g.fillStyle = tm.fg; g.font = `700 ${Math.round(h * 0.52)}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = Math.round(h * 0.52); while (g.measureText(tm.label).width > w * 0.9 && fs > 20) { fs -= 4; g.font = `700 ${fs}px Poppins`; } g.fillText(tm.label, w / 2, h * 0.43); }) }));
  m.position.set(R0 + 1.45, 1.25, zc(ti)); m.rotation.y = -Math.PI / 2; scene.add(m); });
// confeti para el cierre
const CONF = 140, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), CONF);
{ const cl = new THREE.Color(); for (let i = 0; i < CONF; i++) conf.setColorAt(i, cl.set(T[i % NT].bg)); } scene.add(conf);
// tifo: los asientos de cada bloque se pintan con el color del club (toda la altura de la tribuna)
const mix = (a, b, f) => '#' + [1, 3, 5].map(j => Math.round(parseInt(a.slice(j, j + 2), 16) * (1 - f) + parseInt(b.slice(j, j + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const hex6 = c => c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c;
const TIFO = T.map(tm => { const c = hex6(tm.bg); return [c, mix(c, '#6b7280', 0.55)]; });
const seatTeam = new Int8Array(E.seatCount).fill(-1);
for (let i = 0; i < E.seatCount; i++) { const x = E.seatPos[i * 3], z = E.seatPos[i * 3 + 2]; if (x <= R0) continue;
  for (let ti = 0; ti < NT; ti++) { const dz = Math.abs(z - zc(ti)); if (dz <= (blockW + GAP) / 2) { seatTeam[i] = dz > (blockW + GAP) / 2 - 0.3 ? -2 : ti; break; } } }
let lastFocus = 'x';
function paintTifo(focus) { const key = JSON.stringify(focus || null); if (key === lastFocus) return; lastFocus = key;
  E.paintSeats(i => { const tt = seatTeam[i]; if (tt === -2) return '#ffffff'; if (tt < 0) return null; return TIFO[tt][!focus || focus.includes(tt) ? 0 : 1]; }); }
const M4 = new THREE.Matrix4(), Qd = new THREE.Quaternion(), EU = new THREE.Euler();

// ---- escenas ----
const SC = D.scenes, CUT = [0]; SC.forEach(s => CUT.push(CUT[CUT.length - 1] + s.dur)); const DUR = CUT[CUT.length - 1];
SC.forEach((s, i) => { if (i) TL.cuts.push({ t: CUT[i], color: s.flash || '#fcd34d' }); }); TL.dur = DUR;
const sceneAt = t => { let i = 0; while (i < SC.length - 1 && t >= CUT[i + 1]) i++; return i; };
const focusZ = f => f && f.length ? f.reduce((a, i) => a + zc(i), 0) / f.length : 0;
const focusW = f => f && f.length ? Math.max(...f.map(zc)) - Math.min(...f.map(zc)) + blockW : span;

function poseFans(t, focus) {
  fans.forEach((c, i) => { place(c, c.home, c.ry); const on = !focus || focus.includes(c.team);
    if (on) { cheer(c, t, c.kind, 1); face(c, c.mood); } else { SR.clipAt(c, 'idle', t + c.phase * 3); SR.updateLimbs(c); face(c, 'grin'); } });
}
function shot(t) {
  conf.visible = false;
  const si = sceneAt(t), s = SC[si], lt = t - CUT[si], k = eio(clamp(lt / s.dur)), z = focusZ(s.focus), w = focusW(s.focus);
  poseFans(t, s.focus); paintTifo(s.focus);
  const back = Math.max(7.5, w * 1.05), cam = s.cam || 'track';
  const tgt = V(R0 + 4.2, rowY(7) + 0.6, z);
  if (cam === 'track') look(V(R0 - back * 0.75, lerp(3.6, 4.6, k), z + lerp(-2.5, 2.5, k)).add(shake(t, 1.2)), tgt, 52);
  else if (cam === 'trackR') look(V(R0 - back * 0.75, lerp(4.6, 3.8, k), z + lerp(2.5, -2.5, k)).add(shake(t, 1.2)), tgt, 52);
  else if (cam === 'crane') look(V(R0 - back * lerp(1.15, 0.8, k), lerp(11, 5.5, k), z + lerp(-3, 0, k)).add(shake(t, 1)), tgt, 50);
  else if (cam === 'close') look(V(lerp(R0 - 1.6, R0 - back * 0.7, k), lerp(rowY(4) + 1.0, 4.4, k), z + lerp(0.6, -0.8, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(5) + 0.4, z), lerp(44, 52, k));
  else if (cam === 'wide') look(V(R0 - Math.max(11, span * 0.62), lerp(6.0, 5.0, k), lerp(-2.5, 2.5, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(8), z * 0.5), 52);
  sunAt(V(R0 + 4, 3, z), SUN, 16);
  if (s.confetti && lt > 0.3) { conf.visible = true; const ct = (lt - 0.3) % 3.4; for (let i = 0; i < CONF; i++) { const a = i * 2.4, sp = 1.4 + (i % 7) * 0.45;
      const p = V(R0 + 1.5 + Math.sin(a) * sp * ct * 0.5, 1.0 + (6 - (i % 5)) * ct - 4.9 * ct * ct * 0.35, z + Math.cos(a) * sp * ct); Qd.setFromEuler(EU.set(t * 5 + i, t * 3 + i * 0.7, 0)); M4.compose(p, Qd, V(1, 1, 1)); conf.setMatrixAt(i, M4); } conf.instanceMatrix.needsUpdate = true; }
}

const dark = (lt, a) => { ctx.save(); ctx.globalAlpha = a * clamp(lt / 0.25); ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1080 * S, 1920 * S); ctx.restore(); };
function overlay(t) {
  const si = sceneAt(t), s = SC[si], lt = t - CUT[si];
  // la primera escena se ve completa desde el cuadro 0 (portada); las demás entran con pop
  const K = d => si === 0 ? 1 : eBack((lt - d) / 0.3);
  if (s.dark) dark(si === 0 ? 1 : lt, s.dark);
  (s.items || []).forEach(it => { const d = it.d || 0; if (si && lt < d) return; const k = K(d);
    if (it.pill) pill(it.pill, 540, it.y, it.size || 44, it.bg || '#fcd34d', it.fg || INK, k);
    else if (it.vs) { const [a, b] = it.vs, ta = T[a], tb = T[b], sz = it.size || 48; pill(ta.label, 540, it.y, sz, ta.bg, ta.fg, k); text('vs', 540, it.y + sz * 1.25, sz * 0.8, { stroke: 10, scale: k, color: '#e5e7eb' }); pill(tb.label, 540, it.y + sz * 2.5, sz, tb.bg, tb.fg, k); }
    else if (it.row) { const [a, b] = it.row, ta = T[a], tb = T[b], sz = it.size || 40; pill(ta.label, 540 - 255, it.y, sz, ta.bg, ta.fg, k); text(it.mid || 'vs', 540, it.y, sz * 1.1, { stroke: 10, scale: k, color: it.midColor || '#fff' }); pill(tb.label, 540 + 255, it.y, sz, tb.bg, tb.fg, k); }
    else text(it.t, 540, it.y, it.size || 80, { stroke: Math.max(8, (it.size || 80) * 0.18), color: it.color || '#fff', scale: k }); });
}

TL.events = TL.cuts.map(c => ({ type: 'whoosh', t: c.t - 0.12 })).concat([{ type: 'crowd', t: 0.2 }]);
SC.forEach((s, i) => (s.items || []).forEach(it => { if (i && (it.pill || it.vs || it.row)) TL.events.push({ type: 'pop', t: CUT[i] + (it.d || 0) }); }));
SC.forEach((s, i) => { if (s.confetti) TL.events.push({ type: 'hit', t: CUT[i] + 0.3 }, { type: 'crowd', t: CUT[i] + 0.35 }); });
window.TLX = { dur: DUR, events: TL.events };
window.frame = makeFrame(shot, overlay); window.DUR = DUR; window.ready = true;
