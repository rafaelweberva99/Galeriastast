// Video especial 2-ene-2027: los hinchas de la Segunda División esperan afuera del Nacional sin poder entrar; se abren las puertas y llenan su galería.
import * as THREE from 'three';
import { V, clamp, eio, eOut, eBack, lerp, seeded, scene, camera, look, shake, sunAt, makeFan, face, place, cheer, hide, yawTo, TL, text, pill, ctx, S, INK, makeFrame, canvasTex, roundRect } from './gs_common.js';
import { buildEstadio, R0, rowY } from './gs_estadio.js';
import DAY from './dayS.js';
const [C1, C1b, C2, C3, C4, DUR] = DAY.C;
const E = buildEstadio(scene, { cap: 45000 });
const kit = (c, trim, legs, st) => ({ c, c2: c, trim, legs, stripe: ['kit', { vneck: trim, ...(st || { sides: trim, hem: trim }) }] });
const CL = [
  ['Atlético Colina', '#e8e600', '#035096', kit('#e8e600', '#035096', '#035096')],
  ['Brujas de Salamanca', '#0b6238', '#ffffff', kit('#f4f4f4', '#0b6238', '#0b6238', { vstr: ['#0b6238', 6] })],
  ['Concón National', '#ffd200', '#111111', kit('#ffd200', '#111111', '#111111', { vstr: ['#111111', 6] })],
  ['Deportes Colchagua', '#f4f4f4', '#002d62', kit('#f4f4f4', '#002d62', '#002d62')],
  ['Deportes Linares', '#e30613', '#ffffff', kit('#f4f4f4', '#e30613', '#e30613', { vstr: ['#e30613', 6] })],
  ['Deportes Rengo', '#f5c400', '#1b2f8f', kit('#f5c400', '#1b2f8f', '#1b2f8f')],
  ['General Velásquez', '#00612f', '#ffffff', kit('#00612f', '#ffffff', '#f4f4f4')],
  ['Lota Schwager', '#f4f4f4', '#111111', kit('#f4f4f4', '#111111', '#111111', { band: ['#111111', 0.44, 0.6] })],
  ['Provincial Osorno', '#1e3a8a', '#ffffff', kit('#1e3a8a', '#ffffff', '#1e3a8a')],
  ['Provincial Ovalle', '#009966', '#ffffff', kit('#009966', '#ffffff', '#009966')],
  ['Real San Joaquín', '#0434b1', '#ffffff', kit('#0434b1', '#ffffff', '#0434b1')],
  ['Santiago City', '#f9a7d2', '#111111', kit('#f9a7d2', '#111111', '#111111')],
  ['Santiago Morning', '#f4f4f4', '#111111', kit('#f4f4f4', '#111111', '#111111')],
].map(([n, c1, c2, k]) => ({ n, c1, c2, kit: k }));
const K = 6, ROWSB = 3, CW = 1.15, GAP = 0.9;
CL.forEach(c => { c.w = 2 * CW; }); { const W = CL.reduce((s, c) => s + c.w, 0) + GAP * (CL.length - 1); let z = -W / 2; CL.forEach(c => { c.z0 = z; c.z1 = z + c.w; c.zc = z + c.w / 2; z += c.w + GAP; }); }
const ZA = CL[0].z0, ZB = CL[CL.length - 1].z1;

// ---- la puerta en la fachada oriente ----
const RF = R0 + E.outerD + 0.05, GW = 8, GH = 5.2, GATE = V(RF, 0, 0);
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: o.m || 0, emissive: o.em || '#000', map: o.map || null, side: THREE.DoubleSide });
const glow = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshBasicMaterial({ color: '#15151c', toneMapped: false })); glow.rotation.y = Math.PI / 2; glow.position.set(RF + 0.06, GH / 2, 0); scene.add(glow);
const frameM = std('#2b2f36'); [[0, GH + 0.25, 0, 0.5, GW + 1], [0, GH / 2, -GW / 2 - 0.25, GH + 0.5, 0.5], [0, GH / 2, GW / 2 + 0.25, GH + 0.5, 0.5]].forEach(([x, y, z, h, w]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, w), frameM); m.position.set(RF + 0.3, y, z); scene.add(m); });
const barsTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6b7480'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a515b'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 10, 0, 12, h); g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); g.fillRect(0, h / 2 - 8, w, 16); });
const doors = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, GH, GW / 2), std('#ffffff', { map: barsTex, m: 0.3 })); m.castShadow = true; scene.add(m); m.s = s; return m; });
const signC = canvasTex(1024, 300, (g, w, h) => { g.fillStyle = '#fcd34d'; roundRect(g, 6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 70px Poppins'; g.fillText('ACCESO', w / 2, 80); g.font = '700 112px Poppins'; g.fillText('SEGUNDA DIVISIÓN', w / 2, 190); });
const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.9), new THREE.MeshBasicMaterial({ map: signC, toneMapped: false, side: THREE.DoubleSide })); sign.rotation.y = Math.PI / 2; sign.position.set(RF + 0.7, GH + 2.2, 0); scene.add(sign);
const stTex = (bg, s) => canvasTex(700, 160, (g, w, h) => { g.fillStyle = bg; roundRect(g, 6, 6, w - 12, h - 12, 70); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.font = '700 96px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 4); });
const ST_C = stTex('#e11d2e', 'CERRADO'), ST_O = stTex('#16a34a', 'ABIERTO');
const status = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.96), new THREE.MeshBasicMaterial({ map: ST_C, toneMapped: false, side: THREE.DoubleSide })); status.rotation.y = Math.PI / 2; status.position.set(RF + 0.75, GH + 0.2 + 0.1, 0); scene.add(status);
const OPEN = C2 + 1.3;   // se abren las puertas
function gate(t) { const k = eio((t - OPEN) / 1.1); doors.forEach(d => d.position.set(RF + 0.45, GH / 2, d.s * (GW / 4 + k * (GW / 2 + 0.2))));
  const on = t >= C2 + 0.9; status.material.map = on ? ST_O : ST_C; status.scale.setScalar(on ? 1 + 0.25 * Math.max(0, 1 - (t - C2 - 0.9) / 0.3) : 1);
  glow.material.color.set(k > 0 ? new THREE.Color('#15151c').lerp(new THREE.Color('#fff6cf'), k) : '#15151c'); }

// ---- los hinchas: 6 por club, agrupados afuera frente a la puerta ----
const rg = seeded(22), fans = [];
CL.forEach((c, ci) => { const a = lerp(-1.15, 1.15, ci / (CL.length - 1)), d = 8 + (ci % 2) * 4.2, cx = RF + Math.cos(a) * d, cz = Math.sin(a) * d * 1.25;
  for (let j = 0; j < K; j++) { const f = makeFan(c.kit, ci * K + j); f.club = ci;
    f.out = V(cx + (j % 3 - 1) * 1.05 + (rg() - 0.5) * 0.3, 0, cz + (Math.floor(j / 3) - 0.5) * 1.2 + (rg() - 0.5) * 0.3); f.outRy = yawTo(f.out, V(RF, 0, f.out.z * 0.6));
    const row = 3 + (j % ROWSB), col = Math.floor(j / ROWSB), z = c.z0 + (col + 0.5) * CW + (row % 2) * 0.25, sp = E.spot(row, z); f.home = sp.p; f.ry = sp.ry;
    f.mood = ['shout', 'laugh', 'grin'][j % 3]; f.kind = ['jump', 'wave', 'fists'][(j + ci) % 3]; f.go = 0.25 + (ci * K + j) * 0.034 + (rg() - 0.5) * 0.15; fans.push(f); } });
// orden de entrada: los más cerca de la puerta primero
fans.slice().sort((a, b) => a.out.distanceTo(GATE) - b.out.distanceTo(GATE)).forEach((f, r) => { f.go = OPEN + 0.5 + r * 0.045; });
const VRUN = 6.2;
function runPos(f, t) { const a = t - f.go; if (a < 0) return null; const door = V(RF + 0.6, 0, clamp(f.out.z * 0.35, -GW / 2 + 0.8, GW / 2 - 0.8)), inn = V(RF - 3, 0, door.z);
  const l1 = f.out.distanceTo(door), s = a * VRUN; if (s < l1) return { p: f.out.clone().lerp(door, s / l1), ry: yawTo(f.out, door) };
  if (s < l1 + 3) return { p: door.clone().lerp(inn, (s - l1) / 3), ry: -Math.PI / 2, gone: true }; return { done: true }; }

// carteles de cada club en el muro frente a su sector, y asientos pintados
function signTex(c, w, h) { return canvasTex(Math.round(160 * w), Math.round(160 * h), (g, W, H) => { g.fillStyle = c.c1; g.fillRect(0, 0, W, H); g.fillStyle = c.c2; g.fillRect(0, H - 12, W, 12); g.fillRect(0, 0, W, 8);
  const lum = parseInt(c.c1.slice(1, 3), 16) * 0.299 + parseInt(c.c1.slice(3, 5), 16) * 0.587 + parseInt(c.c1.slice(5, 7), 16) * 0.114; g.fillStyle = lum > 150 ? '#111' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = c.n.toUpperCase().split(' '), l1 = words.slice(0, Math.ceil(words.length / 2)).join(' '), l2 = words.slice(Math.ceil(words.length / 2)).join(' ');
  let fs = H * 0.36; g.font = `700 ${fs}px Poppins`; while (Math.max(g.measureText(l1).width, g.measureText(l2).width) > W * 0.92) { fs -= 2; g.font = `700 ${fs}px Poppins`; }
  g.fillText(l1, W / 2, H * 0.32); g.fillText(l2, W / 2, H * 0.68); }); }
CL.forEach(c => { const w = c.w + GAP - 0.2, h = 1.15, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(c, w, h), toneMapped: false, side: THREE.DoubleSide }));
  m.position.set(R0 - 0.06, 0.7, c.zc); m.rotation.y = -Math.PI / 2; scene.add(m); });
const SEATC = new Map(); CL.forEach(c => { for (let i = 0; i < E.seatCount; i++) { const r = E.seatRow[i], x = E.seatPos[i * 3], z = E.seatPos[i * 3 + 2];
  if (r >= 2 && r <= 3 + ROWSB && x > R0 && z >= c.z0 - 0.5 && z <= c.z1 + 0.5) SEATC.set(i, r === 3 + ROWSB || r === 2 ? c.c2 : c.c1); } });
E.paintSeats(i => SEATC.get(i) || '#a3a9b2');

// nombre del club sobre un hincha de cada grupo (estilo sims)
function tagSprite(name, dot) { const fs = 64, pad = 30, m = document.createElement('canvas').getContext('2d'); m.font = `700 ${fs}px Poppins`; const W = Math.ceil(m.measureText(name).width + pad * 2 + 52), H = 104;
  const tex = canvasTex(W, H, (g, w, h) => { g.fillStyle = '#fff'; roundRect(g, 5, 5, w - 10, h - 10, (h - 10) / 2); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.fillStyle = dot; g.beginPath(); g.arc(pad + 16, h / 2, 15, 0, Math.PI * 2); g.fill(); g.lineWidth = 3; g.stroke(); g.fillStyle = INK; g.font = `700 ${fs}px Poppins`; g.textBaseline = 'middle'; g.fillText(name, pad + 44, h / 2 + 3); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); const hh = 0.42; sp.scale.set(hh * W / H, hh, 1); sp.center.set(0.5, 0); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return sp; }
CL.forEach((c, ci) => { const f = fans[ci * K + 1]; f.tag = tagSprite(c.n, c.c1 === '#f4f4f4' ? c.c2 : c.c1); });
const _v = new THREE.Vector3();
function tags(on) { const boxes = []; camera.updateMatrixWorld(); const ppu = 1920 / (2 * Math.tan(camera.fov * Math.PI / 360));
  fans.filter(f => f.tag).map(f => { f.faceMesh.getWorldPosition(_v); _v.y += 0.35; f.tag.position.copy(_v); return { f, d: _v.distanceTo(camera.position), p: _v.clone().project(camera) }; })
    .sort((a, b) => a.d - b.d).forEach(({ f, d, p }) => { f.tag.visible = false; if (!on || !f.root.visible || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return;
      const x = (p.x + 1) * 540, y = (1 - p.y) * 960, w = f.tag.scale.x * ppu / d, h = f.tag.scale.y * ppu / d; if (h < 26 || h > 70) return; const r = [x - w / 2, y - h, x + w / 2, y];
      if (y < 700 || boxes.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return; boxes.push(r); f.tag.visible = true; }); }

const SUNO = V(0.7, 0.62, 0.35), SUNI = V(-0.62, 0.62, -0.42);
TL.cuts.push({ t: C2, color: '#fcd34d' }, { t: C3, color: '#4ade80' }, { t: C4, color: '#fcd34d' }); TL.dur = DUR;
function outside(t, mood) { fans.forEach(f => { place(f, f.out, f.outRy); face(f, mood(f)); cheer(f, t, t < C1b ? 'idle' : 'fists', 0.6); }); }
function shot(t) {
  gate(t);
  if (t < C1) {   // 1) afuera del Nacional: la multitud frente a la puerta cerrada
    const k = eio(t / C1); outside(t, f => f.club % 2 ? 'pale' : 'wide');
    look(V(RF + lerp(40, 27, k), lerp(16, 9, k), lerp(-22, -12, k)).add(shake(t, 0.6)), V(RF + 3, 3.2, lerp(-1, 0, k)), 50); sunAt(V(RF + 8, 0, 0), SUNO, 22);
  } else if (t < C2) {   // 2) de cerca: golpean la puerta, les falta su división
    const k = eio((t - C1) / (C2 - C1)); outside(t, f => t < C1b ? 'pale' : 'angry');
    look(V(RF + lerp(21, 17, k), lerp(2.6, 3.0, k), lerp(8, -4, k)).add(shake(t, 0.5)), V(RF + 2, lerp(6.6, 7.2, k), 0), 56); sunAt(V(RF + 6, 0, 0), SUNO, 16);
  } else if (t < C3) {   // 3) se abren las puertas y entran corriendo
    const k = eio((t - C2) / (C3 - C2));
    fans.forEach(f => { const r = runPos(f, t); if (!r) { place(f, f.out, f.outRy); face(f, t > C2 + 0.9 ? 'laugh' : 'angry'); cheer(f, t, t > C2 + 0.9 ? 'jump' : 'fists', 0.8); return; }
      if (r.done) { hide(f); return; } place(f, r.p, r.ry); face(f, 'shout'); cheer(f, t, 'run'); });
    look(V(RF + lerp(22, 14, k), lerp(7, 4.5, k), lerp(-9, -5, k)).add(shake(t, 0.8)), V(RF + 1, 7.4, 0), 58); sunAt(V(RF + 6, 0, 0), SUNO, 20);
  } else if (t < C4) {   // 4) adentro: su galería, club por club
    const k = eio((t - C3) / (C4 - C3)), z = lerp(ZB - 1, ZA + 3, k);
    fans.forEach((f, i) => { const a = clamp((t - C3 - 0.02 * i) / 0.3); if (a <= 0) return hide(f); const p = f.home.clone(); p.y -= (1 - eBack(a)) * 2; place(f, p, f.ry); face(f, f.mood); cheer(f, t, f.kind); });
    look(V(R0 - 4.2, 3.4, z + 3).add(shake(t, 0.6)), V(R0 + 6.5, rowY(4) + 2.6, z - 4), 56); sunAt(V(R0 + 4, 3, z), SUNI, 18);
  } else {   // 5) cierre: toda la Segunda en su galería
    const k = eio((t - C4) / (DUR - C4)); fans.forEach(f => { place(f, f.home, f.ry); face(f, f.mood); cheer(f, t, 'jump'); });
    look(V(lerp(R0 - 22, R0 - 16, k), lerp(8, 6, k), lerp(-10, -4, k)).add(shake(t, 1)), V(R0 + 4, rowY(4) + 2, lerp(-2, 0, k)), 52); sunAt(V(R0 + 4, 3, 0), SUNI, 26);
  }
  tags((t > 0.8 && t < C3) || (t >= C3 + 0.6 && t < C4));
  return {};
}

const dark = (lt, a = 0.5) => { ctx.save(); ctx.globalAlpha = a * clamp(lt / 0.25); ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1080 * S, 1920 * S); ctx.restore(); };
function overlay(t) {
  if (t < C1) { pill('AFUERA DEL NACIONAL', 540, 210, 46, '#fcd34d', INK, eBack(t / 0.35)); text('querían entrar...', 540, 360, 92, { stroke: 18, scale: eBack((t - 0.3) / 0.35) }); }
  else if (t < C2) { const lt = t - C1; text('les faltaba', 540, 250, 96, { stroke: 18, scale: eBack(lt / 0.3) });
    pill('🔒 su división', 540, 400, 64, '#e11d2e', '#fff', eBack((lt - 0.25) / 0.35));
    if (t >= C1b) { const l2 = t - C1b; dark(l2, 0.25); pill('LOS ESCUCHAMOS 💬', 540, 560, 60, '#fcd34d', INK, eBack(l2 / 0.35)); } }
  else if (t < C3) { const lt = t - C2; if (lt > 1.1) { dark(lt - 1.1, 0.3); text('¡LLEGÓ LA', 540, 280, 110, { stroke: 20, scale: eBack((lt - 1.1) / 0.3) }); text('SEGUNDA', 540, 420, 150, { stroke: 26, color: '#fcd34d', scale: eBack((lt - 1.25) / 0.3), rot: -0.03 });
    text('DIVISIÓN!', 540, 570, 150, { stroke: 26, color: '#fcd34d', scale: eBack((lt - 1.4) / 0.3), rot: -0.03 }); } }
  else if (t < C4) { const lt = t - C3; text('13 clubes', 540, 240, 110, { stroke: 20, scale: eBack(lt / 0.3) });
    text('1.838 partidos', 540, 380, 96, { stroke: 18, color: '#fcd34d', scale: eBack((lt - 0.8) / 0.3) }); if (lt > 1.6) pill('temporadas 2014-15 a 2025', 540, 500, 44, '#4ade80', INK, eBack((lt - 1.6) / 0.3)); }
  else { const lt = t - C4, k = eBack(lt / 0.35); dark(lt, 0.35);
    ctx.save(); ctx.translate(540 * S, 560 * S); ctx.rotate(-0.03); ctx.scale(k, k); ctx.fillStyle = '#fff'; roundRect(ctx, -430 * S, -190 * S, 860 * S, 380 * S, 40 * S); ctx.fill(); ctx.lineWidth = 9 * S; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
    text('📌 Iremos cargando', 540, 470, 66, { stroke: 0, color: INK, scale: k, rot: -0.03 }); text('más temporadas', 540, 565, 84, { stroke: 0, color: '#0f7a3a', scale: k, rot: -0.03 }); text('de Segunda División', 540, 660, 60, { stroke: 0, color: INK, scale: k, rot: -0.03 });
    if (lt > 1.2) pill('galuchastats.com', 540, 1480, 64, '#fcd34d', INK, eBack((lt - 1.2) / 0.3)); }
}
TL.events = TL.cuts.map(c => ({ type: 'whoosh', t: c.t - 0.12 }));
TL.events.push({ type: 'crowd', t: 0.2 }, { type: 'hit', t: C1b }, { type: 'hit', t: C2 + 0.9 }, { type: 'whoosh', t: OPEN }, { type: 'crowd', t: OPEN + 0.3 }, { type: 'crowd', t: OPEN + 2.0 }, { type: 'hit', t: C2 + 1.2 }, { type: 'crowd', t: C3 + 0.3 }, { type: 'pop', t: C4 + 0.1 }, { type: 'crowd', t: C4 + 0.5 });
for (let i = 0; i < 6; i++) TL.events.push({ type: 'hit', t: C1 + 0.4 + i * 0.55 });
window.TLX = { dur: DUR, events: TL.events };
window.frame = makeFrame(shot, overlay); window.DUR = DUR; window.ready = true;
