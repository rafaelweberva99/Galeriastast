// Video J 3D: "Estadio GaluchaStats" — serie diaria. Cada día: quiénes se suman, cómo van las hinchadas y cuántos clubes ya tienen hinchas.
// Los datos de cada día salen de dayJ.js, que escribe daily/run_daily.py.
import * as THREE from 'three';
import { roundRect } from './gs_common.js';
import { V, vl, clamp, eio, eOut, eBack, lerp, fmt, seeded, scene, look, shake, sunAt, makeFan, KITS, face, place, cheer, hide, TL, text, pill, ctx, S, INK, makeFrame, canvasTex } from './gs_common.js';
import { buildEstadio, R0, rowY } from './gs_estadio.js';
import { hemi, sun } from './gs_common.js';

// ---------------- datos del día (generados por daily/run_daily.py) ----------------
import DAY from './dayJ.js';
const CAP = 45000, USERS = DAY.users;   // USERS: hinchas con perfil público (/estadisticas, sin contar doble a quien tiene 2 clubes)
const withFans = DAY.primera.filter(c => c[1] > 0).length;

const E = buildEstadio(scene, { cap: CAP });
// ---- variación diaria (para que la grilla de Instagram no se vea siempre igual): luz del día, toma inicial y portada ----
const VAR = (DAY.variant ?? 0) % 4, PREV = Math.min(USERS, DAY.prev || 0), DIFF = DAY.diff || 0;
const SKY = [null, ['#ff8a4c', '#ffb36b', '#ffe0b0'], ['#2f6fc4', '#7fb6ea', '#e8f2fb'], ['#6a4fb3', '#e07a8f', '#ffcf99']][VAR];
if (SKY) { scene.background = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, SKY[0]); gr.addColorStop(0.55, SKY[1]); gr.addColorStop(1, SKY[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog.color.set(SKY[2]); }
if (VAR === 1) { sun.color.set('#ffd2a1'); sun.intensity = 2.6; hemi.color.set('#ffe2c8'); }
if (VAR === 3) { sun.color.set('#ffc9a8'); sun.intensity = 2.3; hemi.color.set('#f3d6ff'); hemi.intensity = 1.2; }
const SUN = V(-0.62, 0.62, -0.42);

// ---- todos los hinchas en la Tribuna Andes, cada uno con la camiseta de su club ----
const pool = []; DAY.primera.forEach(c => { for (let j = 0; j < c[1]; j++) pool.push(c[4]); }); DAY.primeraB.forEach(c => { for (let j = 0; j < c[1]; j++) pool.push(c[2]); });
const KL = []; { const rg = seeded(33); const p2 = pool.slice(); while (p2.length) KL.push(p2.splice(Math.floor(rg() * p2.length), 1)[0]); }
const N = Math.min(USERS, 120), PER = Math.max(6, Math.min(12, Math.ceil(Math.sqrt(N * 0.8)))), WZ = PER / 6;
const fans = [];
for (let i = 0; i < N; i++) { const c = makeFan(KL[i % KL.length], i); const row = 3 + Math.floor(i / PER), col = i % PER;
  const z = (col - (PER - 1) / 2) * 1.2 + (Math.floor(i / PER) % 2) * 0.55; const sp = E.spot(row, z);
  c.home = sp.p; c.ry = sp.ry; c.mood = ['shout', 'laugh', 'grin', 'shout', 'laugh'][i % 5]; c.kind = ['jump', 'wave', 'fists', 'jump', 'wave'][i % 5]; face(c, c.mood); fans.push(c); }
const GROUP = V(E.spot(5, 0).p.x, rowY(5) + 1, 0);
const ours = E.seatsNear(3, 3 + Math.ceil(USERS / PER), -4.5 * WZ, 4.5 * WZ).slice(0, USERS);
// los nuevos: bajan a la pista frente a la tribuna
const news = DAY.nuevos.map((n, i) => { const c = makeFan(n[3], 60 + i); face(c, 'laugh'); return c; });

const banner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 182, (g, w, h) => { g.fillStyle = '#fcd34d'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.font = '700 92px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GALUCHASTATS', w / 2, h / 2 + 4); }), toneMapped: false, side: THREE.DoubleSide }));
banner.position.set(R0 + 1.45, 1.3, 0); banner.rotation.y = -Math.PI / 2; scene.add(banner);
const beams = new THREE.Group(); { const g = new THREE.CylinderGeometry(0.22, 0.22, 1, 8, 1, true); g.translate(0, 0.5, 0); const m = new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const i of ours) { const b = new THREE.Mesh(g, m); b.position.set(E.seatPos[i * 3], E.seatPos[i * 3 + 1], E.seatPos[i * 3 + 2]); beams.add(b); } } scene.add(beams);
E.setScreen(canvasTex(800, 340, (g, w, h) => { g.fillStyle = '#081226'; g.fillRect(0, 0, w, h); g.fillStyle = '#fcd34d'; g.font = '700 120px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${withFans} de 16`, w / 2, 120); g.fillStyle = '#fff'; g.font = '700 54px Poppins'; g.fillText('clubes con hinchas', w / 2, 255); }));

const STEP = 0.04 * Math.min(1, 50 / N);
const N0 = Math.floor(N * PREV / Math.max(1, USERS));   // los de ayer ya están sentados desde el primer cuadro; solo aparecen los nuevos
const appearAt = (i, a) => i < N0 ? -10 : a + (i - N0) * STEP * Math.max(1, N / Math.max(8, N - N0)) * 0.5;
function poseFans(t, appear = 0, kindOverride) {
  fans.forEach((c, i) => { const k = eBack((t - (appear < -1 ? appear + i * STEP : appearAt(i, appear))) / 0.32); if (k <= 0.001) { hide(c); return; }
    const p = c.home.clone(); p.y -= (1 - k) * 2.2; place(c, p, c.ry); cheer(c, t, kindOverride || c.kind, 1); });
}

const [C1, C2, C3, C4, C5, DUR] = DAY.C;
const NEWT = i => DAY.newt[i];   // en sincronía con la voz
TL.cuts.push({ t: C1, color: '#16a34a' }, { t: C2, color: '#1638b0' }, { t: C3, color: '#00a3e0' }, { t: C4, color: DAY.trivia ? '#a855f7' : '#fcd34d' }); if (DAY.trivia) TL.cuts.push({ t: C5, color: '#fcd34d' }); TL.dur = DUR;

function shot(t) {
  E.paintSeats(() => null); beams.visible = false; news.forEach(hide);
  if (t < C1) {   // 1) desde la pista: la tribuna se llena de camisetas
    const k = eio(t / C1); poseFans(t, 0.3);
    if (VAR === 0) look(V(lerp(R0 - 4.5, R0 - 2.4, k), lerp(4.2, 4.8, k), lerp(-6.5, 2.5, k)).add(shake(t, 1.5)), V(R0 + 4.2, rowY(5) + 0.2, lerp(-0.8, 0.6, k)), 52);
    else if (VAR === 1) look(V(lerp(R0 - 16, R0 - 7, k), lerp(17, 6.5, k), lerp(-9, 0, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(5), 0), 50);   // grúa: baja desde arriba
    else if (VAR === 2) look(V(lerp(R0 - 1.2, R0 - 8.5, k), lerp(rowY(4) + 1.2, 4.5, k), lerp(0.4, -0.6, k)).add(shake(t, 1)), V(R0 + 4.2, rowY(5) + lerp(0.6, 0.6, k), 0), lerp(44, 54, k));   // primer plano que se abre
    else look(V(lerp(R0 - 3.0, R0 - 5.0, k), lerp(3.4, 5.2, k), lerp(9.5, -2.0, k)).add(shake(t, 1.5)), V(R0 + 4.2, rowY(5) + 0.4, lerp(1.5, -0.4, k)), 52);   // paneo al revés
    sunAt(V(R0 + 4, 3, 0), SUN, 14);
  } else if (t < C2) {   // 2) hoy se suman: los nuevos saltan a la pista, uno por uno
    const lt = t - C1, k = eio(lt / (C2 - C1)); poseFans(t, -10, 'clap');
    // cada nuevo cae al centro del cuadro: la cámara lo sigue por la pista y los anteriores quedan al lado
    const nn = news.length, zOf = i => (i - (nn - 1) / 2) * 1.05;
    let cur = 0; for (let i = 0; i < nn; i++) if (t >= NEWT(i) - 0.25) cur = i;
    const zc = cur === 0 ? zOf(0) : lerp(zOf(cur - 1), zOf(cur), eio((t - NEWT(cur) + 0.25) / 0.5));
    news.forEach((c, i) => { const d = t - NEWT(i); if (d < 0) return; const kk = eBack(d / 0.35);
      place(c, V(R0 - 1.3, (1 - kk) * 2.5 + (d < 0.35 ? Math.sin(kk * Math.PI) * 0.6 : 0), zOf(i)), -Math.PI / 2); cheer(c, t + i, d < 0.9 ? 'jump' : ['wave', 'fists', 'jump'][i % 3], 1); face(c, d < 0.9 ? 'shout' : 'laugh'); });
    look(V(R0 - 6.2, 1.9, zc).add(shake(t, 1)), V(R0 - 1.3, 2.25, zc), 50); sunAt(V(R0, 2, zc), SUN, 12);
  } else if (t < C3) {   // 3) así van: plano bajo de la tribuna detrás del gráfico
    const lt = t - C2, k = eio(lt / 4.2); poseFans(t, -10, 'clap');
    const a = lerp(0.5, -0.2, k), r = 12 * Math.max(1, WZ * 0.9); look(V(GROUP.x - Math.cos(a) * r, 3.2, Math.sin(a) * r), V(GROUP.x, rowY(5) + 1.5, 0), 48); sunAt(V(R0 + 4, 3, 0), SUN, 16);
  } else if (t < C4) {   // 4) dron cenital: el estadio a oscuras y nuestros asientos encendidos; arriba, los 16 clubes
    const lt = t - C3, a = -0.9 + lt * 0.14; poseFans(t, -10);
    const wave = clamp(lt / 1.5), dim = clamp((lt - 1.7) / 0.35);
    E.paintSeats(i => { const u = E.seatU[i]; if (dim > 0) return dim >= 1 ? '#140a0d' : ((((i * 2654435761) >>> 0) / 4294967296) < dim ? '#140a0d' : '#ffe9ec'); return u < wave ? '#ffe9ec' : null; });
    for (const i of ours) E.seatMesh.setColorAt(i, new THREE.Color(dim > 0 ? '#ffd23f' : '#ffe9ec'));
    beams.visible = dim > 0.2; beams.children.forEach((b, j) => { b.scale.y = 70 * eOut((lt - 1.9 - j * 0.015) / 0.5) + 0.01; });
    const r = lerp(150, 125, eio(lt / 4.5)); look(V(Math.cos(a) * r, lerp(240, 215, lt / 4.5), Math.sin(a) * r * 1.1).add(shake(t, 1.5)), V(12, 0, 0), 46); sunAt(V(0, 0, 0), SUN, 160);
  } else {   // 5) de vuelta con ellos, nuevos incluidos: saludan a cámara
    const lt = t - (t >= C5 ? C5 : C4), k = eio(lt / 4.5); poseFans(t, -10, lt > 0.4 ? 'wave' : 'jump');
    const a = lerp(-0.55, 0.35, k), r = lerp(10.5, 13.5, k) * Math.max(1, WZ * 0.9); look(V(GROUP.x - Math.cos(a) * r, lerp(4.5, 6.5, k), Math.sin(a) * r).add(shake(t, 1.2)), V(GROUP.x, rowY(5) + 0.4, 0), 50); sunAt(V(R0 + 4, 3, 0), SUN, 16);
  }
  return { glow: t >= C3 && t < C4 ? 1 : 0 };
}

const dark = (lt, a = 0.72) => { ctx.save(); ctx.globalAlpha = a * clamp(lt / 0.25); ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1080 * S, 1920 * S); ctx.restore(); };
function overlay(t) {
  if (t < C1) { const cnt = String(Math.round(lerp(PREV, USERS, eOut(clamp((t - 0.3) / 1.6))))), pop = 1 + 0.12 * Math.max(0, 1 - Math.abs(t - 1.95) / 0.25);
    if (VAR === 0) { pill(DAY.tag, 540, 200, 46, '#fcd34d', INK, 1); text(cnt, 540, 340, 230, { color: '#fcd34d', stroke: 24, scale: pop }); text('hinchas en el estadio de', 540, 500, 60, { stroke: 13 }); text('GALUCHASTATS', 540, 600, 104, { stroke: 19, color: '#fcd34d' }); }
    else if (VAR === 1) { pill('ESTADIO GALUCHASTATS', 540, 200, 46, '#ffffff', INK, 1); text(cnt, 540, 350, 240, { color: '#ffffff', stroke: 24, scale: pop }); text('hinchas y contando', 540, 505, 70, { stroke: 14, color: '#fcd34d' }); pill(DAY.tag, 540, 615, 40, '#fcd34d', INK, 1); }
    else if (VAR === 2) { text('¿cuántos somos hoy?', 540, 210, 74, { stroke: 15 }); text(cnt, 540, 380, 250, { color: '#4ade80', stroke: 24, scale: pop }); pill(DAY.tag, 540, 545, 42, '#4ade80', INK, 1); text('estadio GaluchaStats', 540, 640, 58, { stroke: 12 }); }
    else { pill(DAY.tag, 540, 200, 46, '#a855f7', '#fff', 1); text('ESTADIO', 540, 320, 92, { stroke: 18 }); text('GALUCHASTATS', 540, 420, 96, { stroke: 18, color: '#fcd34d' }); text(cnt, 540, 590, 210, { color: '#fff', stroke: 22, scale: pop }); text('hinchas', 540, 720, 60, { stroke: 13 }); }
    if (DIFF > 0 && t > 1.9) pill(`+${DIFF} desde ayer`, 540, VAR === 3 ? 820 : 735, 44, '#16a34a', '#fff', eBack((t - 1.9) / 0.3));
    if (DAY.ayer && t > 1.6) { const k = eBack((t - 1.6) / 0.3); const ya = VAR === 3 ? 930 : 850; pill(`TRIVIA DE AYER: ERA LA ${DAY.ayer.letra}`, 540, ya, 40, '#a855f7', '#fff', k); text(DAY.ayer.answer, 540, ya + 78, 46, { stroke: 11, scale: k }); } }
  else if (t < C2) { const lt = t - C1; text(DAY.titulo, 540, 250, 96, { stroke: 18, color: '#4ade80', scale: eBack(lt / 0.3) });
    const A = DAY.nuevos.filter(x => x[4] === 'A'), B = DAY.nuevos.filter(x => x[4] === 'B');
    const grid = (list, i, y0, per, dx, dy) => { const r = Math.floor(i / per), inRow = Math.min(per, list.length - r * per); return [540 + (i % per - (inRow - 1) / 2) * dx, y0 + r * dy]; };
    const yB = 390 + Math.ceil(A.length / 3) * 70 + (A.length ? 30 : -100);
    DAY.nuevos.forEach(([n, bg, fg, , div], i) => { const d = t - NEWT(i); if (d < 0) return; const k = eBack(d / 0.3);
      const [x, y] = div === 'A' ? grid(A, i, 390, 3, 330, 70) : grid(B, i - A.length, yB + 90, 2, 420, 76); pill(n, x, y, div === 'A' ? (A.length > 1 ? 30 : 38) : (B.length > 1 ? 34 : 38), bg, fg, k); });
    if (B.length && t > NEWT(A.length) - 0.6) text('en la B', 540, yB, 50, { stroke: 11, color: '#d1d5db', scale: eBack((t - NEWT(A.length) + 0.6) / 0.3) }); }
  else if (t < C3) { const lt = t - C2; dark(lt, 0.82);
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
    if (lt < 1.7) { text(fmt(Math.round(clamp(lt / 1.5) * CAP)), 540, 300, 150, { stroke: 22 }); text('asientos', 540, 420, 56, { stroke: 12 }); }
    else { const k = eBack((lt - 1.75) / 0.3); text(`${USERS} de ${fmt(CAP)}`, 540, 290, 120, { color: '#fcd34d', stroke: 22, scale: k }); text(`${(USERS / CAP * 100).toFixed(2).replace('.', ',')} % del estadio`, 540, 410, 54, { stroke: 12, scale: k });
      if (lt > 2.6) pill(`${withFans} de 16 clubes con hinchas`, 540, 540, 46, '#4ade80', INK, eBack((lt - 2.6) / 0.3));
      if (DAY.falta && lt > 3.4) pill(DAY.falta.toUpperCase(), 540, 650, 50, '#fcd34d', INK, eBack((lt - 3.4) / 0.3)); } }
  else if (DAY.trivia && t < C5) { const lt = t - C4; dark(lt, 0.8);
    pill('TRIVIA DEL DÍA', 540, 270, 50, '#a855f7', '#fff', eBack(lt / 0.3));
    DAY.trivia.q.forEach((ln, i) => text(ln, 540, 400 + i * 92, 74, { stroke: 15, scale: eBack((lt - 0.15 - i * 0.08) / 0.3) }));
    const y0 = 400 + DAY.trivia.q.length * 92 + 70;
    DAY.trivia.opts.forEach((o, i) => { const d = lt - 0.8 - i * 0.35; if (d < 0) return; pill(`${'ABC'[i]}   ${o}`, 540, y0 + i * 120, 48, '#ffffff', INK, eBack(d / 0.3)); });
    if (lt > 2.2) text('comenta A, B o C', 540, y0 + 3 * 120 + 60, 62, { stroke: 13, color: '#fcd34d', scale: eBack((lt - 2.2) / 0.3) }); }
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
