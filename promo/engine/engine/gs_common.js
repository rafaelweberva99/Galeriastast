// GaluchaStats 3D: base común (render, personajes estilo RicksClips con camiseta de club, cámara, subtítulos sobre el cuadro).
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';

export const Q = new URLSearchParams(location.search);
export const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
export const eBack = x => { x = clamp(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const vl = (a, b, k) => a.clone().lerp(b, k);
export const seeded = n => { let s = n * 9301 + 49297; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
export const fmt = n => Math.round(n).toLocaleString('es-CL');

{ const f = new FontFace('Poppins', 'url(./film/Poppins-Bold.ttf)', { weight: '700' }); await f.load(); document.fonts.add(f); }

// ---------- renderer / escena ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(45, WW / HH, 0.1, 9000);
export const hemi = new THREE.HemisphereLight('#d6e8ff', '#7d9a62', 1.35); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff3df', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
export const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb'); SR.setInkRes(WW, HH);
export const post = makePost({ renderer, scene, camera, W: WW, H: HH });
const U = post.grade.uniforms;
renderer.toneMappingExposure = 1.0; U.uSat.value = 1.14; U.uWarm.value = 0.03; U.uTeal.value = 0.0; U.uCon.value = 1.06; U.uVig.value = 0.85;
post.bloomPass.threshold = 0.95; post.bloomPass.strength = 0.3;
export const grade = U;

// sombra que sigue a la cámara
export function sunAt(target, dir = V(-0.5, 0.8, 0.35), r = 14) {
  sun.target.position.copy(target); sun.position.copy(target).add(dir.clone().normalize().multiplyScalar(60));
  const c = sun.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 160; c.updateProjectionMatrix(); sun.target.updateMatrixWorld();
}

// ---------- caras ----------
const IK = '#17141a', WH = '#fbf7ef', EX = 82, LW = 26;
const ringEyes = (g, pr = 22, px = 0) => { for (const sd of [-1, 1]) { g.fillStyle = WH; g.strokeStyle = IK; g.lineWidth = 20; g.beginPath(); g.ellipse(sd * EX, -6, 68, 82, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = IK; g.beginPath(); g.arc(sd * EX + px, 0, pr, 0, 7); g.fill(); } };
const dots = g => { g.fillStyle = IK; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * EX, -10, 30, 38, 0, 0, 7); g.fill(); } };
const brows = (g, tilt = 0, y = -112, lw = 34) => { g.strokeStyle = IK; g.lineWidth = lw; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 40, y + tilt * 34); g.quadraticCurveTo(sd * 85, y - 16, sd * 130, y - tilt * 30); g.stroke(); } };
const mOpen = (g, w = 80, h = 95, y = 185) => { w *= 0.75; h *= 0.8; g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 14; g.beginPath(); g.moveTo(-w, y - 10); g.quadraticCurveTo(0, y - 24, w, y - 10); g.quadraticCurveTo(w * 0.8, y + h, 0, y + h); g.quadraticCurveTo(-w * 0.8, y + h, -w, y - 10); g.closePath(); g.fill(); g.stroke();
  g.save(); g.clip(); g.fillStyle = '#ef3b3b'; g.beginPath(); g.ellipse(0, y + h, w * 0.55, h * 0.45, 0, 0, 7); g.fill(); g.restore(); };
const mSmile = (g, w = 70, y = 190, d = 0.6) => { g.strokeStyle = IK; g.lineWidth = LW; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y + w * d * 2, w, y); g.stroke(); };
const happyEyes = g => { g.strokeStyle = IK; g.lineWidth = 30; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * EX - 55, 12); g.quadraticCurveTo(sd * EX, -58, sd * EX + 55, 12); g.stroke(); } };
const mO = (g, r = 30, y = 215) => { g.fillStyle = '#5c1212'; g.strokeStyle = IK; g.lineWidth = 20; g.beginPath(); g.ellipse(0, y, r, r * 1.25, 0, 0, 7); g.fill(); g.stroke(); };
const FACES = {
  shout: g => { dots(g); brows(g, 0.6, -110); mOpen(g, 95, 115, 165); },
  laugh: g => { happyEyes(g); brows(g, -0.25, -125); mOpen(g, 90, 105, 155); },
  grin: g => { dots(g); brows(g, -0.2, -125); mSmile(g, 85, 180, 0.6); },
  wide: g => { ringEyes(g, 20); brows(g, -0.5, -150); mO(g, 28, 220); },
  smug: g => { dots(g); brows(g, 0.3, -100); g.strokeStyle = IK; g.lineWidth = LW; g.beginPath(); g.moveTo(-55, 195); g.quadraticCurveTo(10, 230, 75, 170); g.stroke(); },
  angry: g => { dots(g); brows(g, 1.0, -95, 40); mOpen(g, 70, 60, 190); },
  pale: g => { ringEyes(g, 18); brows(g, -0.55, -150); g.strokeStyle = IK; g.lineWidth = 24; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-72 + i * 24, 215 + (i % 2 ? -13 : 13)); g.stroke();
    g.fillStyle = '#6cc3ff'; g.strokeStyle = IK; g.lineWidth = 8; g.beginPath(); g.moveTo(300, -200); g.quadraticCurveTo(342, -110, 300, -95); g.quadraticCurveTo(258, -110, 300, -200); g.fill(); g.stroke(); },
  kiss: g => { happyEyes(g); g.fillStyle = '#c3304f'; g.strokeStyle = IK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 205, 26, 32, 0, 0, 7); g.fill(); g.stroke(); },
};
const big = f => g => { g.translate(0, -24); g.scale(1.42, 1.22); f(g); };
const FT = {}; for (const k in FACES) FT[k] = SR.faceTex(big(FACES[k]), false, true);
export function face(c, mood) { c.faceMesh.material.map = FT[mood] || FT.grin; }

// ---------- hinchas ----------
const base = { headCol: '#ffffff', headR: 0.3, bodyW: 0.82, headInk: 0.004, headInkClean: true, capBack: true, inkPx: 4.5, headLift: 0.78, headFwd: 0.55, flatHead: true, bodyInk: 0.02, headShape: 'rround', roundBottom: true, limbK: 0.6, head: 'ball', face: () => {},
  rick: true, shoe: '#111', sole: '#111', armCol: '#3a2418', legCol: '#2b2230', shoeCol: '#1d1a1c', flatCloth: true, noodle: true, mitten: true, style: 'tunic' };
// kit: { c: camiseta, c2: sombra, trim: cuello, stripe?: [kind,col], legs?: color short/pierna }
export function makeFan(kit, i = 0) {
  const o = { ...base, jacket: kit.c, jacket2: kit.c2 || kit.c, details: ['polo'], collarCol: kit.trim || '#ffffff', logoCol: kit.logo || kit.trim, legCol: kit.legs || '#24202a' };
  if (kit.stripe) o.pattern = kit.stripe;
  const c = SR.build(o); c.phase = i * 0.37 + (i % 3) * 0.11; c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(0.8); face(c, 'grin'); return c;
}
// Colores revisados contra la ficha de cada club en es.wikipedia (3 dic 2026): camiseta, cuello/detalle, short.
export const KITS = {
  azul: { c: '#1638b0', c2: '#102b8a', trim: '#e11d2e', legs: '#1638b0', stripe: ['kit', { vneck: '#e11d2e', sides: '#e11d2e', hem: '#e11d2e', num: '#ffffff' }] },          // U. de Chile: azul, detalle rojo, short azul
  albo: { c: '#f5f5f2', c2: '#d9d9d5', trim: '#141414', legs: '#141414', stripe: ['kit', { vneck: '#141414', sides: '#141414', hem: '#141414', num: '#141414' }] },   // Colo-Colo: blanca, short negro
  celeste: { c: '#5bbcf2', c2: '#3a9fd8', trim: '#ffffff', legs: '#5bbcf2' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', hem: '#ffffff', num: '#ffffff' }] }, // O'Higgins: celeste entero
  cruzado: { c: '#f2f2ee', c2: '#d3d3cf', trim: '#2a5bd7', stripe: ['kit', { band: ['#2a5bd7', 0.42, 0.66], vneck: '#2a5bd7', hem: '#2a5bd7', num: '#2a5bd7' }], legs: '#2a5bd7' }, // U. Católica: blanca con franja azul
  pirata: { c: '#ffd700', c2: '#d9b400', trim: '#111111', legs: '#111' , stripe: ['kit', { vneck: '#111111', sides: '#111111', hem: '#111111', num: '#111111' }] },   // Coquimbo: amarilla, detalles y short negros
  amarillo: { c: '#ffd100', c2: '#d9b000', trim: '#111111', legs: '#111' },
  verde: { c: '#206040', c2: '#184a31', trim: '#ffffff', legs: '#f2f2f2' },  // S. Wanderers: verde, short blanco
  rojo: { c: '#d81e2c', c2: '#ad1622', trim: '#ffffff' },
  negro: { c: '#1c1c1c', c2: '#111', trim: '#ffd200' },
  morado: { c: '#6d28d9', c2: '#5320a8', trim: '#ffffff', legs: '#6d28d9' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', hem: '#ffffff', num: '#ffffff' }] },  // D. Concepción: lila
  audax: { c: '#0a9a6a', c2: '#077a54', trim: '#ffffff', legs: '#0a9a6a' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', bands: [['#ffffff', 0.52, 0.56], ['#e11d2e', 0.47, 0.51]], num: '#ffffff' }] },   // Audax: verde
  cobresal: { c: '#ff6a00', c2: '#d45800', trim: '#ffffff', legs: '#ff6a00' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', hem: '#ffffff', num: '#ffffff' }] },  // Cobresal: naranja con blanco
  calera: { c: '#e60000', c2: '#b80000', trim: '#ffffff', legs: '#e60000' , stripe: ['kit', { vstr: ['#ffffff', 6], vneck: '#ffffff' }] },  // La Calera: roja con franjas blancas
  udec: { c: '#facc15', c2: '#d4ab0e', trim: '#0b1f5c', legs: '#0b1f5c' , stripe: ['kit', { vneck: '#0b1f5c', sides: '#0b1f5c', hem: '#0b1f5c', num: '#0b1f5c' }] },    // UdeC: amarilla, azul marino
  everton: { c: '#2464bf', c2: '#1c4f99', trim: '#ffd200', legs: '#2464bf' , stripe: ['kit', { vneck: '#ffd200', sides: '#ffd200', hem: '#ffd200', num: '#ffd200' }] },  // Everton: azul y oro
  serena: { c: '#a50d12', c2: '#820a0e', trim: '#ffffff', legs: '#a50d12' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', hem: '#ffffff', num: '#ffffff' }] },  // La Serena: granate
  palestino: { c: '#f4f4f4', c2: '#d6d6d6', trim: '#c8102e', legs: '#141414' , stripe: ['kit', { vneck: '#c8102e', sides: '#15803d', bands: [['#15803d', 0.56, 0.6], ['#111111', 0.52, 0.56], ['#c8102e', 0.48, 0.52]] }] },  // Palestino: blanca tricolor, short negro
  curico: { c: '#f4f4f4', c2: '#d6d6d6', trim: '#e60000', stripe: ['hstripes', '#e60000'], legs: '#141414' },  // Curicó: blanca con banda roja, short negro
  huachipato: { c: '#2060af', c2: '#194c8c', trim: '#111', legs: '#111' , stripe: ['kit', { vstr: ['#111111', 6], vneck: '#111111' }] },  // Huachipato: azul y negro
  nublense: { c: '#ee1111', c2: '#c00d0d', trim: '#ffffff', legs: '#ee1111' , stripe: ['kit', { vneck: '#ffffff', sides: '#ffffff', hem: '#ffffff', num: '#ffffff' }] },  // Ñublense: rojo
  limache: { c: '#ee1111', c2: '#c00d0d', trim: '#111', legs: '#111' , stripe: ['kit', { vneck: '#111111', sides: '#111111', hem: '#111111', num: '#111111' }] },          // Limache: roja, short negro
  cobreloa: { c: '#ff6600', c2: '#d45500', trim: '#ffffff', legs: '#ff6600' },  // Cobreloa: naranja
  rangers: { c: '#ee0000', c2: '#c00000', trim: '#111', stripe: ['hstripes', '#111111'], legs: '#f2f2f2' },  // Rangers: roja con franjas negras, short blanco
  sanfelipe: { c: '#f6f6f6', c2: '#d8d8d8', trim: '#d81e2c', legs: '#f6f6f6' },  // U. San Felipe: blanca con rojo
  sanluis: { c: '#ffd800', c2: '#d9b800', trim: '#1d3d8f', legs: '#1d3d8f' },  // San Luis de Quillota: amarilla, detalles y short azules
  uespanola: { c: '#d50000', c2: '#ad0000', trim: '#ffd200', legs: '#0b2a6b' },  // Unión Española: roja, short azul
};

// ---------- poses ----------
const UP = V(0, 1, 0);
export const Lw = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(V(x, y, z)); };
export const dirW = (c, x, y, z) => V(x, y, z).applyQuaternion(c.root.quaternion).normalize();
const arm = (c, s, target, hint) => SR.limb(c, s + 'Arm', s + 'ForeArm', s + 'Hand', target, hint || dirW(c, (s === 'Left' ? 1 : -1) * 0.7, -0.6, -0.3));
export function place(c, p, ry = 0) { c.root.visible = true; c.root.rotation.set(0, ry, 0); c.root.position.copy(p); c.root.updateMatrixWorld(true); }
export const yawTo = (p, tg) => Math.atan2(tg.x - p.x, tg.z - p.z);
// celebración: salta y mueve los brazos. kind: 'jump' | 'wave' | 'fists' | 'clap' | 'point'
export function cheer(c, t, kind = 'jump', amp = 1) {
  if (kind === 'run') { SR.clipAt(c, 'run', t * 1.05 + c.phase); SR.updateLimbs(c); return; }
  SR.clipAt(c, 'idle', t + c.phase * 3);
  const tt = t + c.phase, s = Math.sin(tt * 10);
  if (kind === 'jump') { const j = Math.abs(Math.sin(tt * 6.2)) * 0.32 * amp; c.root.position.y += j; c.root.updateMatrixWorld(true);
    arm(c, 'Left', Lw(c, 0.62 + 0.1 * s, 2.15, 0.1), dirW(c, 1, 0.2, -0.5)); arm(c, 'Right', Lw(c, -0.62 - 0.1 * s, 2.15, 0.1), dirW(c, -1, 0.2, -0.5)); }
  else if (kind === 'wave') { arm(c, 'Left', Lw(c, 0.75 + 0.14 * s, 2.05 + 0.06 * s, 0.12), dirW(c, 1, 0.2, -0.5)); arm(c, 'Right', Lw(c, -0.75 + 0.14 * s, 2.05 - 0.06 * s, 0.12), dirW(c, -1, 0.2, -0.5)); }
  else if (kind === 'fists') { const p = Math.max(0, Math.sin(tt * 7)); c.root.position.y += p * 0.12 * amp; c.root.updateMatrixWorld(true);
    arm(c, 'Left', Lw(c, 0.35, 1.75 + 0.45 * p, 0.25), dirW(c, 1, -0.2, -0.3)); arm(c, 'Right', Lw(c, -0.35, 1.75 + 0.45 * Math.max(0, Math.sin(tt * 7 + 1.5)), 0.25), dirW(c, -1, -0.2, -0.3)); }
  else if (kind === 'clap') { const k = (Math.sin(tt * 14) + 1) / 2; arm(c, 'Left', Lw(c, 0.05 + 0.22 * k, 1.5, 0.45), dirW(c, 1, -0.5, -0.2)); arm(c, 'Right', Lw(c, -0.05 - 0.22 * k, 1.5, 0.45), dirW(c, -1, -0.5, -0.2)); }
  else if (kind === 'point') { arm(c, 'Right', Lw(c, -0.25, 1.55, 0.85), dirW(c, -1, -0.3, 0)); arm(c, 'Left', Lw(c, 0.55, 2.1 + 0.08 * s, 0.1), dirW(c, 1, 0.2, -0.5)); }
  else if (kind === 'hold') { arm(c, 'Left', Lw(c, 0.32, 2.2, 0.2), dirW(c, 1, 0, -0.3)); arm(c, 'Right', Lw(c, -0.32, 2.2, 0.2), dirW(c, -1, 0, -0.3)); }
  if (kind !== 'hold') SR.rotWorld(c.bone('Head'), dirW(c, 1, 0, 0), -0.12 - 0.06 * s);
  SR.updateLimbs(c);
}
export function hide(c) { c.root.visible = false; SR.updateLimbs(c); }

// ---------- cartel (plano con textura de canvas) ----------
export function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function card(w, h, tex, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: o.depthWrite ?? true })); scene.add(m); return m; }
export function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------- cámara ----------
export function look(p, tg, fov = 45, roll = 0) { camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(tg); if (roll) camera.rotateZ(roll); camera.fov = fov; camera.aspect = WW / HH; camera.updateProjectionMatrix(); }
export const shake = (t, a = 1) => V(Math.sin(t * 0.9) * 0.03 * a + Math.sin(t * 2.7 + 1) * 0.012 * a, Math.sin(t * 1.3 + 2) * 0.02 * a, 0);

// ---------- capa 2D: subtítulos, textos, transiciones ----------
const OUT = document.createElement('canvas'); OUT.width = WW; OUT.height = HH; const ctx = OUT.getContext('2d');
export const S = WW / 1080;   // todo el 2D se diseña en 1080x1920
export const INK = '#1b161c';
export function text(s, x, y, size, o = {}) {
  ctx.save(); ctx.font = `700 ${size * S}px Poppins`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.translate(x * S, y * S); if (o.rot) ctx.rotate(o.rot); if (o.scale) ctx.scale(o.scale, o.scale);
  if (o.stroke !== 0) { ctx.lineJoin = 'round'; ctx.lineWidth = (o.stroke ?? size * 0.16) * S; ctx.strokeStyle = o.strokeColor || INK; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = o.color || '#fff'; ctx.fillText(s, 0, 0); ctx.restore();
}
export function pill(s, x, y, size, bg, fg, scale = 1) {
  ctx.save(); ctx.font = `700 ${size * S}px Poppins`; const w = ctx.measureText(s).width + 70 * S; ctx.translate(x * S, y * S); ctx.scale(scale, scale);
  ctx.fillStyle = bg; roundRect(ctx, -w / 2, -size * 0.9 * S, w, size * 1.8 * S, size * S); ctx.fill(); ctx.lineWidth = 7 * S; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 0); ctx.restore();
}
export const TL = { caps: [], cuts: [], events: [], dur: 10 };
export const cap = (w, t0, t1, o = {}) => TL.caps.push({ w, t0, t1, ...o });
function drawCaps(t) {
  for (const c of TL.caps) { if (t < c.t0 || t >= c.t1) continue; const k = eBack((t - c.t0) / 0.16);
    text(c.w, 540, c.y || 1330, c.size || 118, { color: c.color || '#fff', stroke: 20, scale: lerp(0.55, 1, k) }); }
}
function whip(t) {
  for (const cu of TL.cuts) { const d = t - (cu.t - 0.14); if (d < 0 || d > 0.28) continue; const k = d / 0.28, x = lerp(-1300, 2400, k) * S, W = 1080 * S, H = 1920 * S;
    ctx.save(); ctx.fillStyle = cu.color || '#fcd34d'; ctx.beginPath(); ctx.moveTo(x - 520 * S, 0); ctx.lineTo(x + 240 * S, 0); ctx.lineTo(x - 120 * S, H); ctx.lineTo(x - 880 * S, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x + 240 * S, 0); ctx.lineTo(x + 330 * S, 0); ctx.lineTo(x - 30 * S, H); ctx.lineTo(x - 120 * S, H); ctx.closePath(); ctx.fill(); ctx.restore(); }
}
export function marca() { ctx.save(); ctx.globalAlpha = 0.92; text('GALUCHASTATS', 540, 1585, 34, { stroke: 8 }); ctx.restore(); }
export { ctx };

// frame(t): la escena 3D la pone shot(t); overlay(t) dibuja lo 2D propio de cada video
export function makeFrame(shotFn, overlayFn) {
  return t => { const r = shotFn(t) || {}; post.grade.uniforms.uTime.value = t; post.render();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, WW, HH); ctx.drawImage(renderer.domElement, 0, 0);
    if (overlayFn) overlayFn(t, r); if (!Q.get('nocaps')) drawCaps(t); marca(); whip(t);
    return OUT.toDataURL('image/jpeg', 0.92); };
}
export const armTo = (c, s, target, hint) => arm(c, s, target, hint);
export function toScreen(p) { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * 1080, y: (1 - v.y) / 2 * 1920, vis: v.z < 1 }; }
