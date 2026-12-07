// Video K 3D: "Así terminó la Liga 2026" — resultados de la fecha 30, los que bajan a la B y el ascenso (Cobreloa listo, el último cupo en la liguilla).
// Resultados verificados (6 dic 2026): con ellos la tabla final calza con la oficial (Colo-Colo 65 ... Calera 33, UdeC 26).
import * as THREE from 'three';
import { V, clamp, eio, eOut, eBack, lerp, scene, look, shake, sunAt, makeFan, KITS, face, place, cheer, hide, TL, text, pill, ctx, S, INK, makeFrame, canvasTex, roundRect, toScreen, SR } from './gs_common.js';
import { buildEstadio } from './gs_estadio.js';

const E = buildEstadio(scene, { cap: 45000 });
const SUN = V(-0.62, 0.62, -0.42);
const T = { cobresal: ['COBRESAL', '#ff6a00', KITS.cobresal], colo: ['COLO-COLO', '#9ca3af', KITS.albo], udechile: ['U. DE CHILE', '#1638b0', KITS.azul], calera: ['LA CALERA', '#e60000', KITS.calera],
  ohiggins: ["O'HIGGINS", '#5bbcf2', KITS.celeste], coquimbo: ['COQUIMBO', '#ffd700', KITS.pirata], udec: ['U. DE CONCE', '#facc15', KITS.udec], uc: ['U. CATÓLICA', '#2a5bd7', KITS.cruzado],
  palestino: ['PALESTINO', '#15803d', KITS.palestino], everton: ['EVERTON', '#2464bf', KITS.everton], limache: ['LIMACHE', '#ee1111', KITS.limache], conce: ['D. CONCEPCIÓN', '#6d28d9', KITS.morado],
  huachi: ['HUACHIPATO', '#2060af', KITS.huachipato], nuble: ['ÑUBLENSE', '#ee1111', KITS.nublense], serena: ['LA SERENA', '#a50d12', KITS.serena], audax: ['AUDAX', '#0a9a6a', KITS.audax] };
const RES = [['cobresal', 'colo', 1, 0], ['udechile', 'calera', 0, 1], ['ohiggins', 'coquimbo', 2, 1], ['udec', 'uc', 0, 3],
  ['palestino', 'everton', 0, 3], ['limache', 'conce', 1, 0], ['huachi', 'nuble', 1, 1], ['serena', 'audax', 0, 0]];
const cardTex = ([a, b, ga, gb]) => canvasTex(720, 200, (g, w, h) => { g.fillStyle = INK; roundRect(g, 0, 0, w, h, 36); g.fill(); g.fillStyle = '#fff'; roundRect(g, 8, 8, w - 16, h - 16, 30); g.fill();
  g.textBaseline = 'middle';
  [[a, ga, gb, 62], [b, gb, ga, 140]].forEach(([k, x, y, yy]) => { g.fillStyle = T[k][1]; roundRect(g, 26, yy - 26, 52, 52, 12); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    g.fillStyle = x < y ? '#6b7280' : INK; g.textAlign = 'left'; g.font = '700 48px Poppins'; g.fillText(T[k][0], 98, yy + 2); g.textAlign = 'right'; g.font = '700 64px Poppins'; g.fillText(String(x), w - 40, yy + 3); });
  g.fillStyle = '#e5e7eb'; g.fillRect(26, 99, w - 52, 3); });
const cards = RES.map(r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.0), new THREE.MeshBasicMaterial({ map: cardTex(r), transparent: true, toneMapped: false, side: THREE.DoubleSide })); scene.add(m); return m; });
// hinchas
const F = { cobresal: makeFan(KITS.cobresal, 1), colo: makeFan(KITS.albo, 2), everton: makeFan(KITS.everton, 3), palestino: makeFan(KITS.palestino, 4),
  calera: makeFan(KITS.calera, 5), udec: makeFan(KITS.udec, 6), audax: makeFan(KITS.audax, 7), ohiggins: makeFan(KITS.ohiggins || KITS.celeste, 8), cobreloa: makeFan(KITS.cobreloa, 9),
  q: makeFan({ c: '#9ca3af', c2: '#7b828e', trim: '#e5e7eb', legs: '#6b7280' }, 10) };
// el hoyo
const hole = new THREE.Group(); { const pit = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48), new THREE.MeshBasicMaterial({ color: '#07070b' })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.04; hole.add(pit);
  const rim = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 48), new THREE.MeshStandardMaterial({ color: '#5a3d22', roughness: 1 })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.05; hole.add(rim);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.9, 48), new THREE.MeshBasicMaterial({ color: '#dc2626', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.045; hole.add(glow); hole.userData.glow = glow; }
hole.position.set(0, 0, -0.3); scene.add(hole);
// podio del ascenso: columna naranja (Cobreloa) y columna gris con "?" (liguilla)
const colG = new THREE.BoxGeometry(1.6, 1, 1.6); colG.translate(0, 0.5, 0);
const mkCol = c => { const m = new THREE.Mesh(colG, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: c, emissiveIntensity: 0.3 })); const o = new THREE.Mesh(colG, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); o.scale.setScalar(1.04); m.add(o); scene.add(m); return m; };
const colA = mkCol('#ff6600'), colB = mkCol('#9ca3af');
const qSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = INK; roundRect(g, 0, 0, w, h, 40); g.fill(); g.fillStyle = '#fcd34d'; roundRect(g, 10, 10, w - 20, h - 20, 32); g.fill(); g.fillStyle = INK; g.font = '700 180px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 + 10); }), transparent: true, toneMapped: false, side: THREE.DoubleSide })); scene.add(qSign);
const CONF = 160, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), CONF); { const cl = new THREE.Color(); for (let i = 0; i < CONF; i++) conf.setColorAt(i, cl.set(['#ff6600', '#ffffff', '#fcd34d', '#ff9a4d'][i % 4])); } scene.add(conf);
const M = new THREE.Matrix4(), Qd = new THREE.Quaternion(), EU = new THREE.Euler();

const C1 = 3.5, C2 = 8.0, C3 = 13.05, C4 = 17.9, C5 = 24.45, DUR = 29.2;
TL.cuts.push({ t: C1, color: '#00a3e0' }, { t: C2, color: '#fcd34d' }, { t: C3, color: '#dc2626' }, { t: C4, color: '#ff6600' }, { t: C5, color: '#fcd34d' }); TL.dur = DUR;
function hideAll() { Object.values(F).forEach(hide); cards.forEach(c => c.visible = false); hole.visible = false; colA.visible = colB.visible = qSign.visible = conf.visible = false; }
const tilt = (c, t, a) => { c.root.rotation.x = Math.sin(t * 5 + c.phase * 3) * a; c.root.updateMatrixWorld(true); };

function results(t, base, i0, win, lose) {   // 4 tarjetas con marcador + un hincha feliz y uno triste
  const lt = t - base;
  for (let j = 0; j < 4; j++) { const c = cards[i0 + j], k = eBack((lt - 0.15 - j * 0.3) / 0.45); if (k <= 0.01) continue; c.visible = true; c.position.set(0, 5.25 - j * 1.06, -1.2); c.scale.setScalar(k * 0.9); c.rotation.set((1 - clamp(k)) * Math.PI, 0, 0); }
  place(F[win], V(-1.45, 0, 1.3), 0.3); F[win].root.scale.setScalar(0.7); cheer(F[win], t, 'jump'); face(F[win], 'laugh');
  place(F[lose], V(1.45, 0, 1.3), -0.3); F[lose].root.scale.setScalar(0.7); SR.clipAt(F[lose], 'idle', t); tilt(F[lose], t, 0.05); SR.updateLimbs(F[lose]); face(F[lose], 'pale');
  const k = eio(lt / 5); look(V(lerp(-0.4, 0.4, k), 2.9, lerp(10.2, 9.6, k)).add(shake(t, 1)), V(0, 3.05, -1), 54); sunAt(V(0, 1, 0), SUN, 10);
}

function shot(t) {
  hideAll();
  if (t < C1) {   // gancho: las 8 tarjetas giran en anillo
    cards.forEach((c, i) => { const a = i / 8 * Math.PI * 2 + t * 0.45, k = eBack((t - 0.1 - i * 0.1) / 0.45); if (k <= 0.01) return; c.visible = true; c.position.set(Math.sin(a) * 3.7, 2.2 + Math.sin(t * 2 + i) * 0.15, Math.cos(a) * 3.7); c.lookAt(0, c.position.y + 3, 12); c.scale.setScalar(k * 0.85); });
    look(V(0, lerp(7.5, 5.5, eio(t / C1)), 11).add(shake(t, 1.5)), V(0, 1.8, 0), 52); sunAt(V(0, 1, 0), SUN, 10); return;
  }
  if (t < C2) return results(t, C1, 0, 'cobresal', 'colo');
  if (t < C3) return results(t, C2, 4, 'everton', 'palestino');
  if (t < C4) {   // descenso: Calera y UdeC caen al hoyo; Cobresal y Audax se salvan
    const lt = t - C3; hole.visible = true; hole.userData.glow.material.opacity = 0.1 + 0.06 * Math.sin(t * 6);
    [['calera', -0.45, 1.0], ['udec', 0.45, 1.8]].forEach(([k, a, t0]) => { const c = F[k], r = 2.75, p = V(Math.sin(a) * r, 0, -0.3 + Math.cos(a) * r);
      const f = eio((lt - t0) / 0.9); const q = V(lerp(p.x, p.x * 0.35, f), -3.2 * f * f, lerp(p.z, -0.3 + (p.z + 0.3) * 0.35, f));
      place(c, q, Math.atan2(-p.x, -(p.z + 0.3)) + Math.PI); if (f > 0.01) { cheer(c, t, 'hold'); face(c, 'wide'); } else { SR.clipAt(c, 'idle', t); tilt(c, t, 0.14); SR.updateLimbs(c); face(c, 'pale'); } });
    [['cobresal', -1.75], ['audax', 1.75]].forEach(([k, x], j) => { const c = F[k]; place(c, V(x, 0, 3.4), -x * 0.15); if (lt > 2.4) { cheer(c, t + j, 'clap'); face(c, 'grin'); } else { SR.clipAt(c, 'idle', t); SR.updateLimbs(c); face(c, 'pale'); } });
    const k = eio(lt / 4.8); look(V(lerp(-0.8, 0.8, k), lerp(5.6, 4.8, k), lerp(11.8, 11.0, k)).add(shake(t, lt > 1.0 && lt < 2.8 ? 3 : 1)), V(0, 0.6, 0.6), 52); sunAt(V(0, 0, 0), SUN, 9); return;
  }
  // ascenso: Cobreloa sube en su columna con confeti; al lado la columna gris con "?"
  const lt = t - C4, hA = 2.2 * eOut(clamp((lt - 0.3) / 1.2)), hB = 1.3 * eOut(clamp((lt - 2.2) / 1.0));
  colA.visible = true; colA.position.set(-1.3, 0, -0.6); colA.scale.y = Math.max(0.01, hA);
  place(F.cobreloa, V(-1.3, hA, -0.6), 0.15); if (lt > 1.3) { cheer(F.cobreloa, t, 'jump'); face(F.cobreloa, 'laugh'); } else { cheer(F.cobreloa, t, 'clap'); face(F.cobreloa, 'grin'); }
  if (lt > 2.2) { colB.visible = true; colB.position.set(1.3, 0, -0.6); colB.scale.y = Math.max(0.01, hB); place(F.q, V(1.3, hB, -0.6), -0.15); SR.clipAt(F.q, 'idle', t); SR.updateLimbs(F.q); face(F.q, 'wide');
    const hc = F.q.head.getWorldPosition(V(0, 0, 0)); qSign.visible = true; qSign.scale.setScalar(eBack((lt - 2.6) / 0.4) * 0.8); qSign.position.copy(hc).add(V(0, 0.95, 0)); qSign.lookAt(qSign.position.clone().add(V(0, 0, 1))); }
  if (lt > 1.3) { conf.visible = true; const ct = (lt - 1.3) % 3.2; for (let i = 0; i < CONF; i++) { const a = i * 2.4, sp = 1.2 + (i % 7) * 0.4; const p = V(-1.3 + Math.cos(a) * sp * ct, hA + 1.2 + (5.5 - (i % 5)) * ct - 4.9 * ct * ct * 0.35, -0.6 + Math.sin(a) * sp * ct * 0.6); Qd.setFromEuler(EU.set(t * 5 + i, t * 3 + i * 0.7, 0)); M.compose(p, Qd, V(1, 1, 1)); conf.setMatrixAt(i, M); } conf.instanceMatrix.needsUpdate = true; }
  const k = eio(clamp(lt / 6)); look(V(lerp(-0.6, 0.4, k), lerp(3.0, 3.6, k), lerp(9.8, 9.2, k)).add(shake(t, lt > 1.3 && lt < 1.7 ? 5 : 1)), V(0, 2.4, -0.6), 54); sunAt(V(0, 1, 0), SUN, 10);
}

function overlay(t) {
  if (t < C1) { pill('LIGA DE PRIMERA · FECHA 30', 540, 240, 40, '#fcd34d', INK, eBack(t / 0.3)); text('ASÍ TERMINÓ', 540, 360, 110, { stroke: 20, scale: eBack((t - 0.1) / 0.3) }); text('la última fecha', 540, 480, 72, { stroke: 14, color: '#fcd34d', scale: eBack((t - 0.3) / 0.3) }); }
  else if (t < C3) { const lt = t < C2 ? t - C1 : t - C2; text('resultados', 540, 250, 80, { stroke: 16, color: '#fcd34d', scale: eBack(lt / 0.3) }); }
  else if (t < C4) { const lt = t - C3; pill('BAJAN A LA B', 540, 250, 72, '#dc2626', '#fff', eBack(lt / 0.3));
    if (lt > 0.9) text('LA CALERA · 33 pts', 540, 380, 64, { stroke: 13, scale: eBack((lt - 0.9) / 0.3) });
    if (lt > 0.9) text('por diferencia de gol', 540, 450, 44, { stroke: 10, color: '#fca5a5', scale: eBack((lt - 0.8) / 0.3) });
    if (lt > 1.3) text('U. DE CONCE · 26 pts', 540, 550, 64, { stroke: 13, scale: eBack((lt - 1.3) / 0.3) }); }
  else if (t < C5) { const lt = t - C4; pill('SUBE A PRIMERA', 540, 250, 64, '#ff6600', '#fff', eBack(lt / 0.3)); text('COBRELOA', 540, 380, 120, { stroke: 22, color: '#ffb27a', scale: eBack((lt - 0.2) / 0.3) });
    if (lt > 2.6) pill('EL ÚLTIMO CUPO: LIGUILLA', 540, 1450, 46, '#fcd34d', INK, eBack((lt - 2.6) / 0.3)); }
  else { const lt = t - C5; text('¿quién', 540, 280, 130, { stroke: 22, scale: eBack(lt / 0.3) }); text('sube?', 540, 430, 150, { stroke: 22, color: '#fcd34d', scale: eBack((lt - 0.1) / 0.3) }); if (lt > 1.0) pill('COMENTA', 540, 590, 60, '#fcd34d', INK, eBack((lt - 1.0) / 0.3)); text('galuchastats.com', 540, 1510, 52, { stroke: 12 }); }
}

TL.events = TL.cuts.map(c => ({ type: 'whoosh', t: c.t - 0.12 })).concat([{ type: 'hit', t: 0.15 },
  ...[0, 1, 2, 3].map(j => ({ type: 'pop', t: C1 + 0.2 + j * 0.3 })), ...[0, 1, 2, 3].map(j => ({ type: 'pop', t: C2 + 0.2 + j * 0.3 })),
  { type: 'hit', t: C3 + 1.2 }, { type: 'hit', t: C3 + 2.0 }, { type: 'crowd', t: C4 + 1.3 }, { type: 'hit', t: C4 + 1.3 }, { type: 'pop', t: C4 + 2.65 }, { type: 'hit', t: C5 + 1.0 }]);
window.TLX = { dur: DUR, events: TL.events };
window.frame = makeFrame(shot, overlay); window.DUR = DUR; window.ready = true;
