// Estadio Nacional (Santiago) en 3D, estilizado: óvalo de una sola bandeja continua (baja + alta) alrededor de la pista atlética,
// sin techo salvo la marquesina de Tribuna Pacífico (poniente), dos pantallas LED en las cabeceras, torres de iluminación,
// la Escotilla n.º 8 (tablones de madera originales, sin uso) en la galería norte, parque arbolado alrededor y la cordillera de
// los Andes al oriente. Eje largo norte-sur (z), oriente = +x.
import * as THREE from 'three';
import { canvasTex, seeded, V } from './gs_common.js';

export const LH = 42.2, RT = 36.5, TRACKW = 11, R0 = RT + TRACKW + 1.5;   // recta/2, radio interior pista, ancho pista, borde de la grada
export const ROWS_LO = 30, ROWS_HI = 24;
// perfil de la grada: d = distancia hacia afuera desde R0, y = altura
export const rowD = r => r < ROWS_LO ? 2.6 + r * 0.82 : 2.6 + ROWS_LO * 0.82 + 3.2 + (r - ROWS_LO) * 0.82;
export const rowY = r => r < ROWS_LO ? 1.6 + r * 0.43 : 1.6 + ROWS_LO * 0.43 + 1.4 + (r - ROWS_LO) * 0.5;
// punto de la "pista" de forma estadio a una distancia R del centro; u en [0,1) recorre: recta oriente (z -LH→LH), curva sur, recta poniente, curva norte
function loopLen(R) { return 4 * LH + 2 * Math.PI * R; }
export function loopPt(u, R) {
  const L = loopLen(R); let s = ((u % 1) + 1) % 1 * L;
  if (s < 2 * LH) return { p: V(R, 0, -LH + s), n: V(1, 0, 0) }; s -= 2 * LH;
  if (s < Math.PI * R) { const a = s / R; return { p: V(R * Math.cos(a), 0, LH + R * Math.sin(a)), n: V(Math.cos(a), 0, Math.sin(a)) }; } s -= Math.PI * R;
  if (s < 2 * LH) return { p: V(-R, 0, LH - s), n: V(-1, 0, 0) }; s -= 2 * LH;
  const a = Math.PI + s / R; return { p: V(R * Math.cos(a), 0, -LH + R * Math.sin(a)), n: V(Math.cos(a), 0, Math.sin(a)) };
}
// u de un punto de la recta oriente con coordenada z
export const uEast = (z, R) => (z + LH) / loopLen(R);

function sweep(profile, R, segs, mat, o = {}) {   // barre un perfil [(d,y)] alrededor del óvalo
  const pos = [], idx = []; const n = profile.length;
  for (let i = 0; i <= segs; i++) { const u = i / segs; for (const [d, y] of profile) { const { p, n: nn } = loopPt(u, R); pos.push(p.x + nn.x * d, y, p.z + nn.z * d); } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = !!o.cast; return m;
}

export function buildEstadio(scene, { cap = 45000 } = {}) {
  const G = new THREE.Group(); scene.add(G); const E = { group: G };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.85, metalness: o.m ?? 0, side: o.side || THREE.FrontSide, emissive: o.em || '#000', emissiveIntensity: o.ei ?? 1, map: o.map || null });

  // ---- cielo + niebla ----
  scene.background = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3f86d6'); gr.addColorStop(0.55, '#8cc2ef'); gr.addColorStop(1, '#d9ecf8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#c9dcec', 400, 4200);

  // ---- césped con franjas + líneas ----
  const grass = canvasTex(1024, 1600, (g, w, h) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3f9a3a' : '#368a33'; g.fillRect(0, i * h / 16, w, h / 16); }
    const sx = w / 80, sz = h / 125, X = x => (x + 40) * sx, Z = z => (z + 62.5) * sz; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 5;
    g.strokeRect(X(-34), Z(-52.5), 68 * sx, 105 * sz); g.beginPath(); g.moveTo(X(-34), Z(0)); g.lineTo(X(34), Z(0)); g.stroke();
    g.beginPath(); g.ellipse(X(0), Z(0), 9.15 * sx, 9.15 * sz, 0, 0, 7); g.stroke();
    for (const sd of [-1, 1]) { g.strokeRect(X(-20.16), sd < 0 ? Z(-52.5) : Z(52.5 - 16.5), 40.32 * sx, 16.5 * sz); g.strokeRect(X(-9.16), sd < 0 ? Z(-52.5) : Z(52.5 - 5.5), 18.32 * sx, 5.5 * sz);
      g.beginPath(); g.ellipse(X(0), Z(sd * (52.5 - 11)), 9.15 * sx, 9.15 * sz, 0, sd < 0 ? 0.2 * Math.PI : 1.2 * Math.PI, sd < 0 ? 0.8 * Math.PI : 1.8 * Math.PI); g.stroke(); }
  });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(80, 125), std('#ffffff', { map: grass, r: 0.95 })); pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.02; pitch.receiveShadow = true; G.add(pitch);
  // pasto fuera de la cancha (interior de la pista)
  const infield = sweep([[-RT, 0.01], [0, 0.01]], RT, 160, std('#3a8f37', { r: 1 })); G.add(infield);
  // arcos
  for (const sd of [-1, 1]) { const gm = std('#ffffff', { r: 0.4 }); const z = sd * 52.5;
    for (const x of [-3.66, 3.66]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.44, 8), gm); p.position.set(x, 1.22, z); p.castShadow = true; G.add(p); }
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.32, 8), gm); b.rotation.z = Math.PI / 2; b.position.set(0, 2.44, z); b.castShadow = true; G.add(b);
    const net = new THREE.Mesh(new THREE.BoxGeometry(7.32, 2.44, 2), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.25, side: THREE.DoubleSide })); net.position.set(0, 1.22, z + sd * 1); G.add(net); }

  // ---- pista atlética (tartán) con carriles ----
  const tr = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#bf5442'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i <= 8; i++) g.fillRect(4 + i * 7, 0, 1.4, h); });
  tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.repeat.set(1, 40);
  const trackG = (() => { const segs = 220, pos = [], uv = [], idx = []; for (let i = 0; i <= segs; i++) { const u = i / segs; for (const [k, d] of [[0, 0], [1, TRACKW + 1.5]]) { const { p, n } = loopPt(u, RT); pos.push(p.x + n.x * d, 0.03, p.z + n.z * d); uv.push(k, u * 6); } }
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const apron = sweep([[TRACKW - 1, 0.025], [TRACKW + 1.6, 0.025]], RT, 220, std('#b4503f', { r: 0.95 })); G.add(apron);
  const track = new THREE.Mesh(trackG, std('#ffffff', { map: tr, r: 0.9, side: THREE.DoubleSide })); track.receiveShadow = true; G.add(track);

  // ---- graderías: muro perimetral, escalones bajos, pasillo, escalones altos, parapeto, fachada ----
  const concrete = std('#eeece7', { r: 0.95 }), conc2 = std('#cfc8bb', { r: 0.95 });
  // ordenar y limpiar el perfil (tramos rectos)
  const P = [[0, 0], [0, 1.3], [2.2, 1.3]]; for (let r = 0; r < ROWS_LO + ROWS_HI; r++) { const d = rowD(r), y = rowY(r); P.push([d - 0.82, y], [d, y]); if (r === ROWS_LO - 1) { P.push([d + 3.2, y]); } }
  const lastD = rowD(ROWS_LO + ROWS_HI - 1), lastY = rowY(ROWS_LO + ROWS_HI - 1); P.push([lastD + 0.6, lastY], [lastD + 0.6, lastY + 1.3], [lastD + 1.0, lastY + 1.3], [lastD + 1.0, 0]);
  // la escalera: cada escalón como contrahuella vertical
  const P2 = []; for (let i = 0; i < P.length; i++) { const [d, y] = P[i]; if (i && y > P[i - 1][1] + 0.01 && d > P[i - 1][0] + 0.01) P2.push([P[i - 1][0], y]); P2.push([d, y]); }
  const bowl = sweep(P2, R0, 260, concrete, { cast: true }); G.add(bowl);
  E.outerD = lastD + 1.0; E.topY = lastY + 1.3;
  // franja oscura de la fachada (columnas) por fuera
  const fac = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3f46'; for (let i = 0; i < 8; i++) { g.fillRect(i * 64 + 12, 30, 40, 26); g.fillRect(i * 64 + 8, 78, 48, 46); } g.fillStyle = '#dcdad4'; g.fillRect(0, 0, w, 10); });
  fac.wrapS = THREE.RepeatWrapping; fac.repeat.set(60, 1);
  { const segs = 260, pos = [], uv = [], idx = []; const R = R0 + E.outerD + 0.05; for (let i = 0; i <= segs; i++) { const { p, n } = loopPt(i / segs, R); pos.push(p.x, 0, p.z, p.x, E.topY, p.z); uv.push(i / segs, 0, i / segs, 1); }
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    G.add(new THREE.Mesh(g, std('#ffffff', { map: fac, side: THREE.DoubleSide }))); }

  // ---- asientos: exactamente `cap` asientos, con pasillos de escalera; Escotilla 8 sin asientos (tablones) ----
  const rowsInfo = []; let tot = 0;
  for (let r = 0; r < ROWS_LO + ROWS_HI; r++) { const R = R0 + rowD(r) - 0.45; rowsInfo.push({ r, R, L: loopLen(R) }); tot += loopLen(R); }
  const spacing = tot / (cap * 1.085);   // margen para pasillos + escotilla
  const ESC = { u0: 0.905, u1: 0.93, r1: ROWS_LO - 1 };   // galería norte (curva norte, lado oriente), parte baja
  const isEsc = (u, r) => r <= ESC.r1 && u > ESC.u0 && u < ESC.u1;
  const seats = []; let left = cap;
  for (const ri of rowsInfo) { const n = Math.floor(ri.L / spacing); for (let k = 0; k < n; k++) { const u = k / n; const aisle = (k % 24) < 2; if (aisle || isEsc(u, ri.r)) continue; seats.push([u, ri.r, ri.R]); } }
  // recortar/ajustar a cap exacto (quitando asientos repartidos)
  while (seats.length > cap) { const step = seats.length / (seats.length - cap); for (let i = seats.length - 1; i >= 0 && seats.length > cap; i -= Math.max(1, Math.round(step))) seats.splice(i, 1); }
  E.seatCount = seats.length;
  const sg = new THREE.BoxGeometry(0.46, 0.42, 0.42); sg.translate(0, 0.21, 0);
  const sm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const seatMesh = new THREE.InstancedMesh(sg, sm, seats.length); seatMesh.receiveShadow = true; seatMesh.castShadow = false;
  const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), Sx = V(1, 1, 1), col = new THREE.Color();
  E.seatPos = new Float32Array(seats.length * 3); E.seatU = new Float32Array(seats.length); E.seatRow = new Uint8Array(seats.length);
  const baseCol = [];
  seats.forEach(([u, r, R], i) => { const { p, n } = loopPt(u, R); Qq.setFromUnitVectors(V(0, 0, 1), n.clone().negate()); M.compose(V(p.x, rowY(r), p.z), Qq, Sx); seatMesh.setMatrixAt(i, M);
    E.seatPos.set([p.x, rowY(r) + 0.5, p.z], i * 3); E.seatU[i] = u; E.seatRow[i] = r;
    // colores: azul profundo con franjas por sector (estilizado)
    const sector = Math.floor(u * 24); const westC = p.x < -R0 && Math.abs(p.z) < 16 && r < ROWS_LO + 6; let c = sector % 2 ? '#c42b38' : '#cf3342'; if (r % 7 === 6) c = '#b3242f'; if (westC) c = (r % 6 < 2) ? '#f1f1f1' : '#1f4fa8'; baseCol.push(c); col.set(c); seatMesh.setColorAt(i, col); });
  seatMesh.instanceMatrix.needsUpdate = true; seatMesh.instanceColor.needsUpdate = true; G.add(seatMesh);
  E.seatMesh = seatMesh; E.baseCol = baseCol;
  E.paintSeats = (fn) => { for (let i = 0; i < E.seatCount; i++) { col.set(fn(i) || baseCol[i]); seatMesh.setColorAt(i, col); } seatMesh.instanceColor.needsUpdate = true; };

  // ---- Escotilla n.º 8: tablones de madera originales ----
  { const wood = std('#8a6a48', { r: 0.95 }), plank = new THREE.BoxGeometry(1, 0.12, 0.38);
    const cnt = []; for (let r = 0; r <= ESC.r1; r++) { const R = R0 + rowD(r) - 0.45, L = loopLen(R); for (let s = ESC.u0 * L + 0.6; s < ESC.u1 * L - 0.6; s += 1.0) cnt.push([s / L, r, R]); }
    const im = new THREE.InstancedMesh(plank, wood, cnt.length); cnt.forEach(([u, r, R], i) => { const { p, n } = loopPt(u, R); Qq.setFromUnitVectors(V(0, 0, 1), n.clone().negate()); M.compose(V(p.x, rowY(r) + 0.36, p.z), Qq, Sx); im.setMatrixAt(i, M); });
    im.receiveShadow = true; G.add(im);
    // cartel de memoria sobre la escotilla
    const { p, n } = loopPt((ESC.u0 + ESC.u1) / 2, R0 + rowD(ESC.r1) + 2.6);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 190, (g, w, h) => { g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; g.font = '700 52px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESCOTILLA N.º 8', w / 2, 62); g.font = '700 34px Poppins'; g.fillText('Un pueblo sin memoria es un pueblo sin futuro', w / 2, 135); }), toneMapped: false }));
    sign.position.set(p.x, rowY(ESC.r1) + 2.2, p.z); sign.lookAt(0, rowY(ESC.r1) + 2.2, 0); G.add(sign); E.escotilla = sign.position.clone(); }

  // ---- marquesina de Tribuna Pacífico (poniente) ----
  { const roofM = std('#f4f4f2', { r: 0.6, side: THREE.DoubleSide }); const segs = 30, pos = [], idx = [];
    for (let i = 0; i <= segs; i++) { const z = -LH * 0.55 + LH * 1.1 * i / segs; for (const [d, dy] of [[rowD(ROWS_LO) + 4, -1.2], [E.outerD + 1.5, 0]]) pos.push(-(R0 + d), E.topY + 6 + dy, z); }
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const roof = new THREE.Mesh(g, roofM); roof.castShadow = true; G.add(roof);
    for (let i = 0; i <= 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 7, 8), conc2); c.position.set(-(R0 + E.outerD + 0.6), E.topY + 2.6, -LH * 0.55 + LH * 1.1 * i / 6); G.add(c); }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.6, LH * 1.1), std('#2d3a4a', { r: 0.2, m: 0.3 })); cab.position.set(-(R0 + E.outerD - 0.4), E.topY + 1.3, 0); G.add(cab); }

  E.screens = []; E.setScreen = () => {};

  // ---- torres de iluminación (4 esquinas) ----
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const { p, n } = loopPt(sx > 0 ? (sz < 0 ? 0.93 : 0.32) : (sz > 0 ? 0.43 : 0.82), R0 + E.outerD + 8); const x = p.x, z = p.z;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 58, 10), std('#f2f2f0', { r: 0.5 })); tw.position.set(x, 29, z); tw.castShadow = true; G.add(tw);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 1.4), std('#2a2c30', { r: 0.5 })); hd.position.set(x, 60, z); hd.lookAt(0, 20, 0); G.add(hd);
    const lamps = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8.2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#3a3c40'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e9e6d8'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) g.fillRect(3 + i * 10, 3 + j * 10, 7, 7); }), toneMapped: false })); lamps.position.copy(hd.position); lamps.lookAt(0, 20, 0); lamps.translateZ(0.75); G.add(lamps); }

  // explanada gris alrededor del estadio + palmeras
  { const pl = new THREE.Mesh(new THREE.RingGeometry(R0 + E.outerD - 2, R0 + E.outerD + 40, 96), std('#b9b6b0', { r: 1 })); pl.rotation.x = -Math.PI / 2; pl.scale.set(1, 1.35, 1); pl.position.y = 0.02; pl.receiveShadow = true; G.add(pl);
    const trunkM = std('#8a7356'), leafM = std('#3d7a35'); const rgp = seeded(3);
    for (let i = 0; i < 26; i++) { const { p } = loopPt(i / 26 + rgp() * 0.01, R0 + E.outerD + 22); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 9, 6), trunkM); tk.position.set(p.x, 4.5, p.z); G.add(tk);
      for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.7, 5, 4), leafM); lf.position.set(p.x, 9, p.z); lf.rotation.set(1.9, k * 0.9, 0); lf.translateY(2.2); G.add(lf); } }
    // torre-silo pintada (mural) al nor-poniente
    const mur = canvasTex(512, 256, (g, w, h) => { const cs = ['#1d4fd8', '#e11d48', '#fcd34d', '#16a34a', '#0ea5e9', '#111']; for (let i = 0; i < 40; i++) { g.fillStyle = cs[i % cs.length]; g.beginPath(); g.ellipse((i * 97) % w, (i * 53) % h, 30 + (i * 13) % 50, 20 + (i * 7) % 40, i, 0, 7); g.fill(); } g.strokeStyle = '#111'; g.lineWidth = 6; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i * 131) % w, (i * 71) % h, 40, 0, 4); g.stroke(); } });
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 30, 24), new THREE.MeshStandardMaterial({ map: mur, roughness: 0.8 })); silo.position.set(-(R0 + 40), 15, -(LH + 60)); G.add(silo); }

  // ---- parque alrededor (suelo, árboles) y ciudad ----
  const ground = new THREE.Mesh(new THREE.CircleGeometry(2600, 64), std('#6f9a55', { r: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; G.add(ground);
  { const rg = seeded(5), tg = new THREE.IcosahedronGeometry(1, 0), tm = std('#3f7a3a', { r: 1 }); const N = 900; const im = new THREE.InstancedMesh(tg, tm, N); let k = 0;
    while (k < N) { const a = rg() * Math.PI * 2, r = 140 + rg() * 420; const x = Math.cos(a) * r * 1.0, z = Math.sin(a) * r * 1.25; const s = 4 + rg() * 5; M.compose(V(x, s * 0.9, z), Qq.set(0, 0, 0, 1), V(s, s * 1.15, s)); im.setMatrixAt(k, M); im.setColorAt(k, col.set(rg() < 0.5 ? '#3d7537' : '#4f8a3f')); k++; }
    im.castShadow = false; G.add(im);
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0); const bm = std('#cfc9c0', { r: 0.9 }); const NB = 700; const ib = new THREE.InstancedMesh(bg, bm, NB);
    for (let i = 0; i < NB; i++) { const a = rg() * Math.PI * 2, r = 650 + rg() * 1500; const x = Math.cos(a) * r, z = Math.sin(a) * r * 1.3; const h = 10 + Math.pow(rg(), 2.2) * (r < 1300 ? 110 : 60);
      M.compose(V(x, 0, z), Qq.setFromAxisAngle(V(0, 1, 0), rg() * 3), V(18 + rg() * 30, h, 18 + rg() * 30)); ib.setMatrixAt(i, M); ib.setColorAt(i, col.set(['#d8d2c8', '#c4bfb6', '#e4ddd2', '#b9b4ab'][i % 4])); }
    G.add(ib); }

  // ---- cordillera de los Andes al oriente (con nieve) ----
  { const W = 9000, segX = 220, segZ = 30, g = new THREE.PlaneGeometry(W, 1400, segX, segZ); g.rotateX(-Math.PI / 2); const pa = g.attributes.position; const cols = [];
    const rg = seeded(9); const peaks = Array.from({ length: 40 }, () => [(rg() - 0.5) * W, 650 + rg() * 750, 110 + rg() * 220]);
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); const back = (z + 700) / 1400;   // 0 = frente, 1 = fondo (al revés por rotación)
      let h = 0; for (const [px, ph, pw] of peaks) h = Math.max(h, ph * Math.exp(-((x - px) ** 2) / (2 * pw * pw)));
      h = h * (0.45 + 0.55 * back) + 160 * Math.sin(x * 0.004) * Math.sin(x * 0.0013 + 1) + 80 * Math.sin(x * 0.011 + z * 0.01); h = Math.max(0, h) * Math.pow(Math.sin(Math.PI * Math.min(1, back * 1.25)), 0.5);
      pa.setY(i, h); const snow = h > 900 ? 1 : h > 720 ? (h - 720) / 180 : 0; const c = new THREE.Color('#6e6a86').lerp(new THREE.Color('#f4f7fb'), snow); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const mtn = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, fog: true })); mtn.rotation.y = Math.PI / 2; mtn.position.set(1700, -20, 0); G.add(mtn); E.andes = mtn; }

  // lugar de pie en la grada oriente (Tribuna Andes): fila r, coordenada z → posición del pie (frente al asiento) y orientación (mirando al poniente)
  E.spot = (r, z) => { const R = R0 + rowD(r) - 0.1; return { p: V(R, rowY(r), z), ry: -Math.PI / 2 }; };
  E.seatsNear = (r0, r1, z0, z1) => { const out = []; for (let i = 0; i < E.seatCount; i++) { const r = E.seatRow[i], x = E.seatPos[i * 3], z = E.seatPos[i * 3 + 2]; if (r >= r0 && r <= r1 && x > 0 && Math.abs(x) > R0 && z >= z0 && z <= z1) out.push(i); } return out; };
  return E;
}
