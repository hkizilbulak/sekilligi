// =====================================================================
// OYUN LİGİ — shared engine (scene, characters, HUD, intro, podium)
// =====================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };

export const W = 720, H = 1280;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const sm = (x) => x * x * (3 - 2 * x);
export const lerp = (a, b, u) => a + (b - a) * u;
export const bump = (t, a, b) => { const u = seg(t, a, b); return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
export const win01 = (t, a, b, f = 0.2) => sm(seg(t, a, a + f)) * (1 - sm(seg(t, b - f, b)));
export const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const popIn = (t, a, b) => (t < a ? 0 : t > b ? 1 : Math.max(0.0001, easeOutBack(seg(t, a, b))));
let seed = 777;
export const setSeed = (s) => { seed = s; };
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export function kf(list, t) {
  if (t <= list[0][0]) return { ...list[0][1] };
  for (let i = 0; i < list.length - 1; i++) {
    const [ta, a] = list[i], [tb, b] = list[i + 1];
    if (t <= tb) { const u = sm(seg(t, ta, tb)); const o = {}; for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], u); return o; }
  }
  return { ...list[list.length - 1][1] };
}
export const fillKF = (list) => { list.sort((a, b) => a[0] - b[0]); let prev = {}; for (const f of list) { f[1] = { ...prev, ...f[1] }; prev = f[1]; } return list; };
export const SFX = []; export const sfx = (t, type, extra = {}) => SFX.push({ t, type, ...extra });
export const other = (k) => (k === 'X' ? 'O' : 'X');

export const LEAGUE = window.LEAGUE || {
  week: 1, myst: 'tri',
  X: { shape: 'cube', name: 'KÜPO', tag: 'Köşeli, hırslı, hızlı', color: 0xff5a5f, dark: 0xb8323a, css: '#ff5a5f', grad: ['#ffb3b5', '#ff5a5f'], mark: 'K' },
  O: { shape: 'ball', name: 'TOMBİ', tag: 'Yuvarlak, sakin, sinsi', color: 0x1fc2b0, dark: 0x11857a, css: '#1fc2b0', grad: ['#8ff7e8', '#1fc2b0'], mark: 'T' },
};
export const NAMES = { X: LEAGUE.X.name, O: LEAGUE.O.name };
export const TAGS = { X: LEAGUE.X.tag, O: LEAGUE.O.tag };
export const XCOL = LEAGUE.X.color, OCOL = LEAGUE.O.color;
export const CSS = { X: LEAGUE.X.css, O: LEAGUE.O.css };
export const COL = { X: XCOL, O: OCOL };
export const MARK = { X: LEAGUE.X.mark, O: LEAGUE.O.mark };

// ---------- renderer / scene ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const out = document.createElement('canvas'); out.width = W; out.height = H;
export const octx = out.getContext('2d');

export const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#120f2a'); gr.addColorStop(0.55, '#2c2160'); gr.addColorStop(1, '#4a2f72');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
}
scene.fog = new THREE.Fog(0x2c2160, 22, 40);
export const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xd8dcff, 0x41305e, 1.2));
const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
key.position.set(4, 10, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
key.shadow.bias = -0.0006; key.shadow.radius = 5; scene.add(key);
const rimL = new THREE.DirectionalLight(0xb08bff, 2.0); rimL.position.set(-5, 5, -7); scene.add(rimL);
const rim2 = new THREE.DirectionalLight(0x5fe8ff, 1.2); rim2.position.set(6, 3, -5); scene.add(rim2);

export const mat = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export const shadowy = (o) => { o.castShadow = true; o.receiveShadow = true; return o; };

// arena
const table = shadowy(new THREE.Mesh(new RoundedBoxGeometry(5.8, 0.5, 5.8, 4, 0.2), mat(0x2b2350, 0.55)));
table.position.set(0, -0.25, 0.2); scene.add(table);
{
  const matTop = shadowy(new THREE.Mesh(new RoundedBoxGeometry(5.3, 0.04, 5.3, 2, 0.02), mat(0x3a2f6e, 0.8)));
  matTop.position.set(0, 0.0, 0.2); scene.add(matTop);
  const n1 = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xff4fd8 })); n1.position.set(0, -0.1, 3.11); scene.add(n1);
  const n2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 5.75), new THREE.MeshBasicMaterial({ color: 0x5fe8ff })); n2.position.set(-2.91, -0.1, 0.2); scene.add(n2);
  const n3 = n2.clone(); n3.position.x = 2.91; scene.add(n3);
}
const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 7, 40), mat(0x1c1640, 0.9)); ped.position.set(0, -4, 0.2); scene.add(ped);
const wallCanvas = document.createElement('canvas'); wallCanvas.width = 1024; wallCanvas.height = 640;
const wallTex = new THREE.CanvasTexture(wallCanvas); wallTex.colorSpace = THREE.SRGBColorSpace;
const wall = new THREE.Mesh(new THREE.PlaneGeometry(13, 8.1), new THREE.MeshBasicMaterial({ map: wallTex, fog: false }));
wall.position.set(0, 3.2, -6.5); scene.add(wall);
function drawWall(t) {
  const g = wallCanvas.getContext('2d'), w = 1024, h = 640;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d0a22'); gr.addColorStop(1, '#241a52');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,110,255,0.13)'; g.lineWidth = 2;
  for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let i = 0; i < 14; i++) { const x = ((i * 90 + t * 60) % (w + 90)) - 90; g.fillStyle = i % 2 ? 'rgba(255,79,216,0.25)' : 'rgba(95,232,255,0.25)'; g.fillRect(x, 560, 60, 14); }
  wallTex.needsUpdate = true;
}
const beamMat = new THREE.MeshBasicMaterial({ color: 0xbfaaff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const beams = [];
for (const [x, c] of [[-3.5, 0xff7be6], [3.5, 0x7beaff]]) {
  const m = beamMat.clone(); m.color.set(c);
  const b = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9, 32, 1, true), m); b.position.set(x, 4.5, -3.5); scene.add(b); beams.push(b);
}

// ---------- characters ----------
export function makeChar(kind, cfg) {
  const shape = cfg.shape, color = cfg.color, dark = cfg.dark;
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const m = mat(color, 0.38), dm = mat(dark, 0.5);
  let torso;
  if (shape === 'cube') { torso = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.0, 0.9, 5, 0.24), m); torso.position.y = 0.66; }
  else if (shape === 'ball') { torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 48, 32), m); torso.position.y = 0.66; }
  else {
    const sh = new THREE.Shape(); const B = 0.6, Ht = 1.12, r = 0.16;
    const P = [[-B, 0], [B, 0], [0, Ht]];
    const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    for (let i = 0; i < 3; i++) {
      const a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3];
      const dab = Math.hypot(b[0] - a[0], b[1] - a[1]), dbc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const p1 = lerp2(a, b, r / dab), p2 = lerp2(a, b, 1 - r / dab), p3 = lerp2(b, c, r / dbc);
      if (i === 0) sh.moveTo(p1[0], p1[1]); else sh.lineTo(p1[0], p1[1]);
      sh.lineTo(p2[0], p2[1]); sh.quadraticCurveTo(b[0], b[1], p3[0], p3[1]);
    }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 4, curveSegments: 10 });
    geo.translate(0, 0, -0.25);
    torso = new THREE.Mesh(geo, m); torso.position.y = 0.12;
  }
  shadowy(torso); body.add(torso);
  for (const s of [-1, 1]) { const f = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), dm)); f.scale.set(1, 0.6, 1.35); f.position.set(s * 0.22, 0.08, 0.06); body.add(f); }
  const L = shape === 'cube' ? { ez: 0.40, bz: 0.47, mz: 0.455, ex: 0.2, ey: 0.76, er: 0.15, by: 0.99, bw: 0.22, my: 0.55, ax: 0.5, ay: 0.66, front: 0.49 }
    : shape === 'ball' ? { ez: 0.45, bz: 0.41, mz: 0.545, ex: 0.2, ey: 0.76, er: 0.15, by: 0.99, bw: 0.22, my: 0.55, ax: 0.5, ay: 0.66, front: 0.49 }
    : { ez: 0.29, bz: 0.37, mz: 0.37, ex: 0.165, ey: 0.6, er: 0.125, by: 0.82, bw: 0.15, my: 0.4, ax: 0.44, ay: 0.5, front: 0.4 };
  const ez = L.ez, bz = L.bz, mz = L.mz;
  const white = mat(0xffffff, 0.25), black = new THREE.MeshStandardMaterial({ color: 0x14101f, roughness: 0.15 });
  const eyes = [], pupils = [], brows = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(L.er, 24, 18), white); e.position.set(s * L.ex, L.ey, ez); body.add(e); eyes.push(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(L.er * 0.53, 18, 14), black); e.add(p); pupils.push(p);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(0.03, 0.035, 0.07); p.add(hl);
    const b = new THREE.Mesh(new RoundedBoxGeometry(L.bw, 0.05, 0.05, 2, 0.02), mat(0x2a1d3a, 0.6)); b.position.set(s * L.ex, L.by, bz); body.add(b); brows.push(b);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a1d3a, roughness: 0.5, side: THREE.DoubleSide }));
  mouth.position.set(0, L.my, mz); body.add(mouth); if (shape === 'tri') mouth.scale.x = 0.85;
  const openM = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), mat(0x3a1426, 0.6)); openM.position.set(0, L.my - 0.03, mz - 0.04); body.add(openM);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(0xff7b9c, 0.5)); tongue.position.set(0, -0.06, 0.06); openM.add(tongue);
  const arms = [], hands = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * L.ax, L.ay, 0); body.add(a);
    const c = shadowy(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 6, 12), m)); c.position.y = -0.22; a.add(c);
    const h = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), m)); h.position.y = -0.42; a.add(h);
    arms.push(a); hands.push(h);
  }
  let prop = null;
  if (shape === 'tri') {
    const gm = mat(0xffcf3a, 0.2, 0.75);
    prop = new THREE.Group(); prop.position.y = 1.27; body.add(prop);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.07 : 0.17; if (i === 0) st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const star = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), gm)); star.position.set(0, 0.1, -0.025); prop.add(star);
    for (const s of [-1, 1]) { const w = shadowy(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), gm)); w.rotation.z = s * Math.PI / 2; w.position.set(s * 0.09, 0.27, L.front + 0.02); body.add(w); }
    const knot = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), gm)); knot.position.set(0, 0.27, L.front + 0.04); body.add(knot);
  } else if (shape === 'cube') {
    const bm = mat(0x1d1a3a, 0.6), wm = mat(0xffffff, 0.4);
    for (const [sx, sz, px, pz] of [[0.86, 0.06, 0, 0.462], [0.86, 0.06, 0, -0.462], [0.06, 0.76, 0.512, 0], [0.06, 0.76, -0.512, 0]]) {
      const b = shadowy(new THREE.Mesh(new RoundedBoxGeometry(sx, 0.11, sz, 2, 0.025), bm)); b.position.set(px, 1.1, pz); body.add(b);
      const w2 = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.004, 0.025, sz + 0.004), wm); w2.position.set(px, 1.1, pz); body.add(w2);
    }
    const knot = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.22, 0.06, 2, 0.03), bm)); knot.position.set(-0.3, 1.0, -0.49); knot.rotation.z = 0.5; body.add(knot);
  } else {
    const cap = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd23f, 0.45)));
    cap.position.y = 1.1; cap.scale.set(1.05, 0.62, 1.05); body.add(cap);
    const brim = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), mat(0xff5a5f, 0.5)));
    brim.position.set(0, 1.12, 0.22); brim.rotation.x = -0.25; body.add(brim);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), mat(0x444466, 0.4)); stem.position.y = 1.34; body.add(stem);
    prop = new THREE.Group(); prop.position.y = 1.4; body.add(prop);
    for (const [s, c] of [[1, 0xff5a5f], [-1, 0x5f8bff]]) { const bl = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.025, 0.09, 2, 0.012), mat(c, 0.4))); bl.position.x = s * 0.16; bl.rotation.x = s * 0.3; bl.castShadow = false; prop.add(bl); }
  }
  scene.add(root);
  return { root, body, eyes, pupils, brows, mouth, openM, arms, hands, kind, prop, browY: L.by, front: L.front, shape };
}
export const CH = { X: makeChar('X', LEAGUE.X), O: makeChar('O', LEAGUE.O) };

// ---------- registries ----------
export const SETS = [];          // {idx,start,end,clear,winner,celebrate,expr,resultText}
export const overlays = [];      // (k,t,P) game-specific pose
export const looks = [];         // (k,t) => Vector3|null   (later wins)
export const updates = [];       // (t) before characters
export const postUpdates = [];   // (t) after characters
export const camHooks = [];      // (c,t)
export const CAM = [];           // keyframes [t,{x,y,z,tx,ty,tz}]
export const SHAKES = [];        // [t, mag]
export const TITLES = [];
export const stations = [];      // {t0,t1,X:{x,z,ry},O:{x,z,ry}}
export const HUD = {};
export const INTRO = 5.4;
export const addTitle = (o) => { TITLES.push(o); sfx(o.a, o.snd || (o.small ? 'score' : 'ding')); };

// ---------- expressions ----------
export const EX = {
  N: { brow: 0, lift: 0, mouth: 0.7, open: 0, eye: 1 },
  FOCUS: { brow: -0.6, lift: -0.02, mouth: 0.2, open: 0, eye: 0.9 },
  HAPPY: { brow: -0.25, lift: 0.04, mouth: 1, open: 0.9, eye: 0.6 },
  SAD: { brow: 1, lift: 0.02, mouth: -1, open: 0, eye: 0.55 },
  ANNOY: { brow: -0.9, lift: -0.02, mouth: -0.6, open: 0, eye: 0.8 },
  SMUG: { brow: -0.5, lift: 0.02, mouth: 1, open: 0, eye: 0.75 },
  WORRY: { brow: 0.9, lift: 0.06, mouth: -0.4, open: 0, eye: 1.05 },
  STRAIN: { brow: -1, lift: -0.03, mouth: -0.7, open: 0, eye: 0.75 },
  SHOCK: { brow: 0.6, lift: 0.1, mouth: 0, open: 0.7, eye: 1.15 },
  POLITE: { brow: 0.5, lift: 0.03, mouth: 0.3, open: 0, eye: 0.85 },
};
const EXPR_EV = { X: [], O: [] };
export const exprEv = (k, a, b, e) => EXPR_EV[k].push({ a, b, e });
function exprAt(k, t) {
  const e = { ...EX.N };
  for (const ev of EXPR_EV[k]) { const w = win01(t, ev.a, ev.b, 0.18); if (w > 0) for (const q in e) e[q] = lerp(e[q], ev.e[q], w); }
  return e;
}
const BLINKS = { X: [], O: [] };

// ---------- station positions ----------
export function stationAt(k, t) {
  if (!stations.length) return { x: 0, z: 0, ry: 0, hop: 0 };
  let prev = stations[0];
  if (t <= prev.t1) return { ...prev[k], hop: 0 };
  for (let i = 1; i < stations.length; i++) {
    const s = stations[i];
    if (t < s.t0) {
      const u = seg(t, prev.t1, s.t0), a = prev[k], b = s[k];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.max(1, Math.round(dist / 0.6));
      return { x: lerp(a.x, b.x, sm(u)), z: lerp(a.z, b.z, sm(u)), ry: lerp(a.ry, b.ry, sm(u)), hop: dist > 0.05 ? 0.3 * Math.abs(Math.sin(Math.PI * u * n)) : 0, moving: true };
    }
    if (t <= s.t1) return { ...s[k], hop: 0 };
    prev = s;
  }
  return { ...prev[k], hop: 0 };
}
export const hopSfx = () => {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const dist = Math.hypot(b.X.x - a.X.x, b.X.z - a.X.z);
    if (dist < 0.05) continue;
    const n = Math.max(1, Math.round(dist / 0.6));
    for (let j = 0; j < n; j++) sfx(a.t1 + (b.t0 - a.t1) * (j + 0.5) / n, 'boing', { i: j });
  }
};

// ---------- pose ----------
let PODIUM = null;
function poseChar(C, t) {
  const k = C.kind, isX = k === 'X';
  const st = stationAt(k, t);
  const P = { x: st.x, z: st.z, y: st.hop, rotY: st.ry, rotX: 0, rotZ: 0, sy: 1 + 0.025 * Math.sin(t * 3.1 + (isX ? 0 : 1.7)), armZ: [-0.12, 0.12], armX: [0, 0], inner: isX ? 1 : 0 };
  // intro
  const land = isX ? 0.9 : 1.6;
  if (t < land) { const u = seg(t, land - 0.55, land); P.y += 7 * (1 - u * u); P.sy *= 1 + 0.15 * (1 - u); }
  { const lu = seg(t, land, land + 0.4); if (lu > 0 && lu < 1) P.sy *= 1 - 0.45 * Math.sin(Math.PI * lu) * (1 - lu); }
  if (isX) { const f = win01(t, 2.2, 3.6, 0.25); P.armZ[0] = lerp(P.armZ[0], -2.3, f); P.armZ[1] = lerp(P.armZ[1], 2.3, f); P.armX[0] = lerp(0, -0.4, f); P.armX[1] = lerp(0, -0.4, f); P.y += 0.12 * bump(t, 2.2, 2.6); }
  else { const f = win01(t, 2.8, 4.2, 0.25); P.armZ[1] = lerp(P.armZ[1], 2.5 + 0.35 * Math.sin(t * 12), f); P.rotY += easeInOut(seg(t, 2.6, 3.2)) * Math.PI * 2; }
  for (const o of overlays) o(k, t, P);
  // generic set celebration
  for (const S of SETS) {
    if (S.celebrate === false) continue;
    const f = win01(t, S.end + 0.05, S.clear - 0.1, 0.18); if (f <= 0) continue;
    if (S.winner === k) {
      P.y += Math.abs(Math.sin(Math.PI * (t - S.end) * 2.3)) * 0.4 * (S.big ? 1 : 0.65) * f;
      P.armZ[0] = lerp(P.armZ[0], -2.6 + 0.25 * Math.sin(t * 14), f); P.armZ[1] = lerp(P.armZ[1], 2.6 - 0.25 * Math.sin(t * 14 + 1), f);
      P.armX[0] = lerp(P.armX[0], 0, f); P.armX[1] = lerp(P.armX[1], 0, f);
    } else {
      P.rotX += 0.25 * f; P.sy *= 1 - 0.08 * f;
      if (S.idx % 2) { P.armX[0] = lerp(P.armX[0], -0.4, f); P.armX[1] = lerp(P.armX[1], -0.4, f); }
      else P.rotZ += 0.15 * f * Math.sin((t - S.end) * 9) * (1 - seg(t, S.end, S.end + 1));
    }
  }
  if (PODIUM) PODIUM.pose(k, t, P);

  C.root.position.set(P.x, P.y, P.z);
  C.body.scale.set(1 / Math.sqrt(P.sy), P.sy, 1 / Math.sqrt(P.sy));
  C.body.rotation.set(P.rotX, P.rotY, P.rotZ, 'YXZ');
  for (let i = 0; i < 2; i++) C.arms[i].rotation.set(P.armX[i], 0, P.armZ[i]);
  const e = exprAt(k, t);
  for (let i = 0; i < 2; i++) { const s = i === 0 ? -1 : 1; C.brows[i].rotation.z = -s * 0.42 * e.brow; C.brows[i].position.y = C.browY + e.lift; }
  const mc = e.mouth * (1 - e.open); const msy = Math.abs(mc) < 0.08 ? 0.08 * (mc < 0 ? -1 : 1) : mc;
  C.mouth.scale.set(1, -msy, 1); C.mouth.visible = e.open < 0.3;
  C.openM.scale.set(Math.max(0.001, e.open * 1.45), Math.max(0.001, e.open * (0.85 + 0.2 * Math.sin(t * 16))), Math.max(0.001, e.open * 0.6));
  let eyeY = e.eye; for (const b of BLINKS[k]) eyeY *= 1 - 0.9 * bump(t, b, b + 0.14);
  for (const ey of C.eyes) ey.scale.set(1, eyeY, 1); C._eyeY = eyeY;
  if (C.prop) C.prop.rotation.y = C.shape === 'tri' ? Math.sin(t * 2) * 0.4 + t * 9 * e.open : t * (3 + 22 * e.open) + (t > 2.6 && t < 3.4 ? 10 * seg(t, 2.6, 3.4) : 0);
}
function lookPupils(C, target) {
  C.root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    const eye = C.eyes[i]; const wp = new THREE.Vector3(); eye.getWorldPosition(wp);
    const dir = target.clone().sub(wp); const q = new THREE.Quaternion(); eye.getWorldQuaternion(q); q.invert();
    dir.applyQuaternion(q).normalize(); dir.z = Math.max(dir.z, 0.45); dir.normalize();
    C.pupils[i].position.copy(dir.multiplyScalar(0.1)); C.pupils[i].scale.set(1, 1 / Math.max(C._eyeY, 0.1), 1);
  }
}
export const headOf = (k) => CH[k].root.position.clone().add(new THREE.Vector3(0, 0.85, 0));
function lookTarget(k, t) {
  let tgt = camera.position.clone();
  if (t > 3.6 && t < INTRO - 0.3) tgt = headOf(other(k));
  for (const f of looks) { const v = f(k, t); if (v) tgt = v; }
  return tgt;
}

// ---------- confetti ----------
const CONF_COLS = [0xffd23f, 0xff5a5f, 0x1fc2b0, 0xffffff, 0x8f7bff, 0xff9ad5];
const confGeo = new THREE.PlaneGeometry(0.09, 0.15); const confetti = [];
export function burst(t0, o, n, up = 5, spread = 2.4, snd = true) {
  if (snd) sfx(t0, 'confetti');
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(confGeo, new THREE.MeshStandardMaterial({ color: CONF_COLS[i % CONF_COLS.length], side: THREE.DoubleSide, roughness: 0.6 }));
    m.visible = false;
    const ang = rnd() * Math.PI * 2, sp = 0.8 + rnd() * spread;
    confetti.push({ m, t0: t0 + rnd() * 0.1, o: o.clone(), v: new THREE.Vector3(Math.cos(ang) * sp, up + rnd() * 3.2, Math.sin(ang) * sp * 0.8),
      r: new THREE.Vector3(rnd() * 6, rnd() * 6, rnd() * 6), w: new THREE.Vector3((rnd() - 0.5) * 18, (rnd() - 0.5) * 18, (rnd() - 0.5) * 18) });
    scene.add(m);
  }
}
let floorAt = () => 0.03;
function updateConfetti(t) {
  for (const p of confetti) {
    const s = t - p.t0; if (s < 0 || s > 8) { p.m.visible = false; continue; }
    p.m.visible = true;
    const dec = (1 - Math.exp(-1.2 * s)) / 1.2;
    const x = p.o.x + p.v.x * dec, z = p.o.z + p.v.z * dec;
    let y = p.o.y + p.v.y * dec - 2.0 * s * s - 1.8 * s;
    const fl = floorAt(x, z, t);
    let landed = false; if (y < fl + 0.01) { y = fl + 0.01; landed = true; }
    if (landed && (Math.abs(x) > 2.85 || z < -2.7 || z > 3.1)) { p.m.visible = false; continue; }
    p.m.position.set(x, y, z);
    if (landed) p.m.rotation.set(-Math.PI / 2, 0, p.r.z); else p.m.rotation.set(p.r.x + p.w.x * s, p.r.y + p.w.y * s, p.r.z + p.w.z * s);
  }
}

// ---------- podium ----------
const LABELS = [];
function labelTex(txt, bg, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const draw = () => { g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg; g.font = '170px "Archivo Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 140); };
  draw(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; LABELS.push(() => { draw(); tx.needsUpdate = true; }); return tx;
}
export function setupPodium({ start, winner, mode = 'day', teaser }) {
  const loser = other(winner);
  const GOLD_X = winner === 'X' ? -0.45 : 0.45, SILVER_X = winner === 'X' ? 0.95 : -0.95, POD_Z = 0.5, GOLD_H = 0.95, SILVER_H = 0.5;
  const T = { rise: start + 0.3, hopW: start + 1.0, hopL: start + 1.35, title: start + 1.85, medal: start + 2.3, weekly: start + 2.7, teaser: start + (mode === 'week' ? 6.6 : 6.0) };
  const END = start + (mode === 'week' ? 10.6 : 8.6);
  const group = new THREE.Group(); scene.add(group);
  const gold = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.25, GOLD_H, 1.1, 3, 0.06), mat(0xffc93c, 0.3, 0.35))); gold.position.set(GOLD_X, GOLD_H / 2, POD_Z); group.add(gold);
  const silver = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.25, SILVER_H, 1.1, 3, 0.06), mat(0xc9d3e6, 0.3, 0.35))); silver.position.set(SILVER_X, SILVER_H / 2, POD_Z); group.add(silver);
  const l1 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: labelTex('1', '#ffc93c', '#7a4b00'), roughness: 0.4 })); l1.position.set(GOLD_X, GOLD_H * 0.5, POD_Z + 0.556); group.add(l1);
  const l2 = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: labelTex('2', '#c9d3e6', '#4a5670'), roughness: 0.4 })); l2.position.set(SILVER_X, SILVER_H * 0.5, POD_Z + 0.556); group.add(l2);
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 7, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  spot.position.set(GOLD_X, GOLD_H + 3.5, POD_Z); scene.add(spot);
  const spotLight = new THREE.SpotLight(0xfff1c0, 0, 14, 0.35, 0.6, 1.2); spotLight.position.set(GOLD_X, 8, POD_Z + 1); spotLight.target.position.set(GOLD_X, GOLD_H, POD_Z); scene.add(spotLight); scene.add(spotLight.target);
  // medal or trophy
  const prize = new THREE.Group(); scene.add(prize); prize.visible = false;
  if (mode === 'day') {
    const disc = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 32), mat(0xffcf3a, 0.2, 0.8))); disc.rotation.x = Math.PI / 2; disc.position.y = -0.24; prize.add(disc);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 5), mat(0xfff3b0, 0.3, 0.5)); star.rotation.x = Math.PI / 2; star.position.set(0, -0.24, 0.02); prize.add(star);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.02), mat(s < 0 ? 0xff3b6b : 0x3b6bff, 0.6)); r.position.set(s * 0.05, -0.08, 0); r.rotation.z = s * 0.35; prize.add(r); }
  } else {
    const gm = mat(0xffcf3a, 0.18, 0.85);
    const pts = []; const prof = [[0, 0], [0.2, 0], [0.2, 0.05], [0.07, 0.09], [0.05, 0.25], [0.09, 0.3], [0.26, 0.42], [0.3, 0.68], [0.28, 0.7], [0.0, 0.7]];
    for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
    const cup = shadowy(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), gm)); prize.add(cup);
    for (const s of [-1, 1]) { const hnd = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 24, Math.PI * 1.2), gm)); hnd.position.set(s * 0.3, 0.55, 0); hnd.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 1.6 - Math.PI; prize.add(hnd); }
    const base = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.1, 0.34, 2, 0.03), mat(0x3a2a5a, 0.5))); base.position.y = -0.04; prize.add(base);
  }
  // mystery challenger for weekly
  let myst = null;
  if (mode === 'week') {
    myst = new THREE.Group(); scene.add(myst);
    const body = new THREE.Mesh(LEAGUE.myst === 'hex' ? new THREE.CylinderGeometry(0.62, 0.62, 1.4, 6) : new THREE.ConeGeometry(0.7, 1.4, 3), new THREE.MeshStandardMaterial({ color: 0x15102a, roughness: 0.5, emissive: 0x3a1670, emissiveIntensity: 0.55 })); body.position.y = 0.7; body.rotation.y = Math.PI / 6; myst.add(body);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe14d })); e.scale.set(1.3, 0.6, 0.5); e.position.set(s * 0.15, 0.75, 0.36); myst.add(e); }
    myst.position.set(SILVER_X > 0 ? 2.05 : -2.05, 0, -0.3); myst.scale.setScalar(1.3); myst.visible = false;
  }
  burst(T.title, new THREE.Vector3(GOLD_X, 2.6, POD_Z), 90, 3.5, 2.6);
  burst(T.title + 0.5, new THREE.Vector3(-2.2, 0.5, 1.5), 50, 6, 1.6, false);
  burst(T.title + 0.5, new THREE.Vector3(2.2, 0.5, 1.5), 50, 6, 1.6, false);
  floorAt = (x, z, t) => t > T.rise ? (Math.abs(x - GOLD_X) < 0.62 && Math.abs(z - POD_Z) < 0.55 ? GOLD_H : Math.abs(x - SILVER_X) < 0.62 && Math.abs(z - POD_Z) < 0.55 ? SILVER_H : 0.03) : 0.03;
  const PODPOS = { [winner]: { x: GOLD_X, y: GOLD_H, z: POD_Z }, [loser]: { x: SILVER_X, y: SILVER_H, z: POD_Z } };
  exprEv(winner, start, END + 1, EX.HAPPY); exprEv(loser, start, T.title + 1.4, EX.SAD); exprEv(loser, T.title + 1.4, END + 1, EX.POLITE);
  addTitle({ text: mode === 'week' ? 'HAFTANIN BİRİNCİSİ' : 'GÜNÜN BİRİNCİSİ', sub: NAMES[winner], a: T.title, b: T.teaser - 0.05, fill: GOLD, size: 62, snd: 'fanfare2', pod: true });
  if (teaser) addTitle({ text: teaser[0], sub: teaser[1], a: T.teaser, b: END + 1, fill: GOLD, size: 56, pod: true });
  sfx(T.rise, 'rise'); sfx(T.hopW, 'boing'); sfx(T.hopL, 'boing2'); sfx(T.medal + 0.5, 'medal'); sfx(T.weekly, 'score');
  if (myst) { sfx(T.teaser + 0.2, 'mystery'); }
  CAM.push([start + 0.4, { x: 0, y: 5.0, z: 9.2, tx: 0, ty: 0.9, tz: -0.2 }], [T.hopL + 0.8, { x: 0, y: 3.6, z: 8.6, tx: winner === 'X' ? 0.15 : -0.15, ty: 1.35, tz: 0.4 }],
    ...(mode === 'day' ? [[END, { x: 0.2, y: 3.3, z: 7.4, tx: 0, ty: 1.45, tz: 0.4 }]] : []));
  if (mode === 'week') CAM.push([T.teaser - 0.1, { x: 0.2, y: 3.4, z: 7.6, tx: 0, ty: 1.4, tz: 0.4 }], [T.teaser + 1.0, { x: SILVER_X > 0 ? 0.8 : -0.8, y: 3.3, z: 10.2, tx: SILVER_X > 0 ? 0.85 : -0.85, ty: 1.15, tz: 0 }], [END, { x: SILVER_X > 0 ? 0.8 : -0.8, y: 3.2, z: 9.8, tx: SILVER_X > 0 ? 0.85 : -0.85, ty: 1.15, tz: 0 }]);
  SHAKES.push([T.medal + 0.4, 0.05]);
  looks.push((k, t) => (t > start ? (k === loser && t > T.title && t < T.title + 1.4 ? headOf(winner) : (myst && t > T.teaser + 0.4 ? myst.position.clone().add(new THREE.Vector3(0, 0.8, 0)) : null)) : null));
  updates.push((t) => {
    const s = popIn(t, T.rise, T.rise + 0.6); group.visible = s > 0.001; group.scale.set(1, Math.max(s, 0.0001), 1);
    const f = sm(seg(t, T.title - 0.2, T.title + 0.3)); spot.material.opacity = 0.16 * f * (0.85 + 0.15 * Math.sin(t * 5)); spotLight.intensity = 40 * f;
    if (myst) { const u = seg(t, T.teaser + 0.1, T.teaser + 0.9); myst.visible = u > 0; myst.position.y = lerp(-1.6, 0.02, easeOutBack(u)); }
  });
  postUpdates.push((t) => {
    const Wc = CH[winner];
    if (t < T.medal) { prize.visible = false; return; }
    prize.visible = true;
    const u = seg(t, T.medal, T.medal + 0.5);
    if (mode === 'day') {
      const chest = new THREE.Vector3(0, Wc.shape === 'tri' ? 0.38 : 0.44, Wc.front); Wc.body.localToWorld(chest);
      prize.position.lerpVectors(chest.clone().add(new THREE.Vector3(0, 3.5, 0)), chest, u * u);
      const q = new THREE.Quaternion(); Wc.body.getWorldQuaternion(q); prize.quaternion.copy(q);
      prize.rotateZ(0.12 * Math.sin(t * 8) * (1 - seg(t, T.medal + 0.5, T.medal + 2)));
    } else {
      // trophy lands in hands, held overhead
      const a = new THREE.Vector3(), b = new THREE.Vector3(); Wc.hands[0].getWorldPosition(a); Wc.hands[1].getWorldPosition(b);
      const hold = a.add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.02, 0));
      prize.position.lerpVectors(hold.clone().add(new THREE.Vector3(0, 3.5, 0)), hold, u * u);
      prize.rotation.set(0, t * 0.6, 0.05 * Math.sin(t * 6));
    }
  });
  PODIUM = {
    pose(k, t, P) {
      const hopT = k === winner ? T.hopW : T.hopL;
      if (t <= hopT) return;
      const from = stationAt(k, hopT);
      const u = seg(t, hopT, hopT + 0.65); const PP = PODPOS[k];
      P.x = lerp(from.x, PP.x, sm(u)); P.z = lerp(from.z, PP.z, sm(u));
      P.y = lerp(0, PP.y, u) + 1.4 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0);
      P.rotY = lerp(from.ry, 0, sm(u)) + (u < 1 && k === winner ? u * Math.PI * 2 : 0); P.rotX = 0; P.rotZ = 0;
      P.armX = [0, 0]; P.armZ = [-0.12, 0.12];
      const lu = seg(t, hopT + 0.65, hopT + 1.0); if (lu > 0 && lu < 1) P.sy *= 1 - 0.35 * Math.sin(Math.PI * lu) * (1 - lu);
      if (t <= T.title) return;
      if (k === winner) {
        const f = sm(seg(t, T.title, T.title + 0.3));
        const hopping = mode === 'day' ? !(t > T.medal - 0.2 && t < T.medal + 0.6) : t < T.medal - 0.2;
        P.y += Math.abs(Math.sin(Math.PI * (t - T.title) * 2.0)) * 0.35 * f * (hopping ? 1 : 0);
        if (mode === 'week' && t > T.medal - 0.4) {
          const h = sm(seg(t, T.medal - 0.4, T.medal)); // both arms up to hold trophy
          P.armZ[0] = lerp(-2.65, -2.9, h); P.armZ[1] = lerp(2.65, 2.9, h); P.armX = [lerp(0, -0.35, h), lerp(0, -0.35, h)];
          P.y += 0.06 * Math.sin(t * 6) * h;
        } else {
          P.armZ[0] = lerp(P.armZ[0], -2.65 + 0.25 * Math.sin(t * 13), f); P.armZ[1] = lerp(P.armZ[1], 2.65 - 0.25 * Math.sin(t * 13 + 1), f);
          if (mode === 'day') P.rotY += easeInOut(seg(t, T.medal + 1.2, T.medal + 1.8)) * Math.PI * 2;
        }
      } else {
        P.rotY = (winner === 'X' ? -0.35 : 0.35) * sm(seg(t, T.title, T.title + 0.4));
        const cl = win01(t, T.title + 1.4, END + 1, 0.3); const c = 0.5 + 0.5 * Math.sin(t * 22);
        P.armX[0] = lerp(P.armX[0], -1.15, cl); P.armX[1] = lerp(P.armX[1], -1.15, cl);
        P.armZ[0] = lerp(P.armZ[0], 0.35 + 0.25 * c, cl); P.armZ[1] = lerp(P.armZ[1], -0.35 - 0.25 * c, cl);
        if (myst && t > T.teaser + 0.3) { P.rotY = lerp(P.rotY, (winner === 'X' ? -1 : 1) * 2.4, sm(seg(t, T.teaser + 0.3, T.teaser + 0.8))); }
      }
    },
  };
  HUD.weeklyT = T.weekly; HUD.dayWinner = winner;
  return { T, END };
}

// ---------- titles / HUD drawing ----------
export const GOLD = ['#ffe066', '#ffb703'], WHITE = ['#ffffff', '#d9d2ff'], TEAL = ['#8ff7e8', '#1fc2b0'], CORAL = ['#ffb3b5', '#ff5a5f'];
export const COLFILL = { X: LEAGUE.X.grad, O: LEAGUE.O.grad };
function fitSize(txt, size, maxW) { octx.font = `${size}px "Archivo Black"`; const w = octx.measureText(txt).width; return w > maxW ? size * maxW / w : size; }
function drawWord(txt, size, x, y, fill, align = 'center') {
  octx.font = `${size}px "Archivo Black"`; octx.textAlign = align; octx.textBaseline = 'middle';
  const g = octx.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, fill[0]); g.addColorStop(1, fill[1]);
  octx.lineJoin = 'round'; octx.fillStyle = 'rgba(10,5,30,0.55)'; octx.fillText(txt, x, y + size * 0.09);
  octx.lineWidth = Math.max(6, size * 0.15); octx.strokeStyle = '#1a1236'; octx.strokeText(txt, x, y);
  octx.fillStyle = g; octx.fillText(txt, x, y);
}
function drawTitles(t) {
  for (const T of TITLES) {
    if (t < T.a || t > T.b) continue;
    const pin = seg(t, T.a, T.a + 0.3), pout = seg(t, T.b - 0.18, T.b);
    const sc = easeOutBack(pin) * (1 - 0.3 * pout), al = Math.min(1, pin * 3) * (1 - pout);
    if (sc <= 0.01 || al <= 0) continue;
    octx.save(); octx.globalAlpha = al; octx.translate(W / 2, T.y ?? (T.pod ? H * 0.26 : H * 0.285));
    octx.rotate(Math.sin((t - T.a) * 3) * 0.02); octx.scale(sc, sc);
    if (T.sub) {
      const s1 = fitSize(T.text, T.size * 0.62, 600), s2 = fitSize(T.sub, T.size * 1.35, 640);
      drawWord(T.text, s1, 0, -s2 * 0.55, T.small ? WHITE : (T.fill === GOLD ? WHITE : T.fill));
      drawWord(T.sub, s2, 0, s1 * 0.35, T.fill);
    } else drawWord(T.text, fitSize(T.text, T.size, 640), 0, 0, T.fill);
    octx.restore();
  }
}
function rrect(x, y, w, h, r) { octx.beginPath(); octx.roundRect(x, y, w, h, r); }
// HUD config: day (1..7), game, score(t)->{X,O}, pop(k,t), pipsLabel, pips(t)->[{col,mark,cur}], rows?, weekBefore {X,O}, dayResults [..]
function drawHUD(t) {
  if (HUD.hidden) return;
  const a = sm(seg(t, INTRO - 0.6, INTRO)) * (1 - sm(seg(t, END_T, END_T + 0.4))); if (a <= 0) return;
  octx.save(); octx.globalAlpha = a;
  octx.font = '22px "Archivo Black"'; octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.fillStyle = 'rgba(255,255,255,0.75)';
  octx.fillText(`ŞEKİL LİGİ  •  HAFTA ${LEAGUE.week}  •  ${HUD.day === 7 ? 'FİNAL' : `GÜN ${HUD.day}/7`}  •  ${HUD.game}`, W / 2, 44);
  const cx = W / 2, cy = 112, pw = 660, ph = 92;
  octx.fillStyle = 'rgba(14,10,36,0.82)'; rrect(cx - pw / 2, cy - ph / 2, pw, ph, 46); octx.fill();
  octx.lineWidth = 3; octx.strokeStyle = 'rgba(255,255,255,0.14)'; octx.stroke();
  const chip = (x, k) => { octx.fillStyle = CSS[k]; rrect(x - 125, cy - 30, 250, 60, 30); octx.fill(); octx.fillStyle = '#fff'; octx.font = '30px "Archivo Black"'; octx.textAlign = 'center'; octx.fillText(NAMES[k], x, cy + 2); };
  chip(cx - 190, 'X'); chip(cx + 190, 'O');
  const sc = HUD.score(t);
  const num = (v, x, p) => { octx.save(); octx.translate(x, cy + 2); octx.scale(1 + 0.6 * p, 1 + 0.6 * p); octx.font = '50px "Archivo Black"'; octx.fillStyle = p > 0 ? '#ffe066' : '#ffffff'; octx.textAlign = 'center'; octx.fillText(String(v), 0, 0); octx.restore(); };
  num(sc.X, cx - 36, HUD.pop('X', t)); num(sc.O, cx + 36, HUD.pop('O', t));
  octx.fillStyle = 'rgba(255,255,255,0.5)'; octx.font = '40px "Archivo Black"'; octx.textAlign = 'center'; octx.fillText(':', cx, cy);
  // pips
  const pips = HUD.pips(t); const rows = HUD.pipRows || 1; const perRow = Math.ceil(pips.length / rows);
  const r = rows > 1 ? 10 : 13, gap = rows > 1 ? 30 : 40;
  for (let i = 0; i < pips.length; i++) {
    const row = Math.floor(i / perRow), col = i % perRow;
    const py = cy + 64 + row * 26 - (rows > 1 ? 4 : 0), x = cx - ((perRow - 1) * gap) / 2 + col * gap + 30;
    const p = pips[i];
    octx.beginPath(); octx.arc(x, py, r, 0, Math.PI * 2); octx.fillStyle = p.col || 'rgba(255,255,255,0.12)'; octx.fill();
    if (p.cur) { octx.lineWidth = 3; octx.strokeStyle = `rgba(255,224,102,${0.5 + 0.5 * Math.sin(t * 8)})`; octx.stroke(); }
    if (p.mark) { octx.fillStyle = '#fff'; octx.font = `${rows > 1 ? 12 : 14}px "Archivo Black"`; octx.textAlign = 'center'; octx.fillText(p.mark, x, py + 1); }
    if (col === 0 && (row === 0 || HUD.rowLabels)) {
      octx.font = '16px "Archivo Black"'; octx.fillStyle = HUD.rowLabels ? CSS[HUD.rowLabels[row]] : 'rgba(255,255,255,0.6)'; octx.textAlign = 'right';
      octx.fillText(HUD.rowLabels ? NAMES[HUD.rowLabels[row]] : HUD.pipsLabel, x - 26, py + 1);
    }
  }
  // weekly panel
  const by = H - 118, bw = 640, bh = 150;
  octx.fillStyle = 'rgba(14,10,36,0.78)'; rrect(cx - bw / 2, by - bh / 2, bw, bh, 28); octx.fill();
  octx.lineWidth = 2; octx.strokeStyle = 'rgba(255,255,255,0.12)'; octx.stroke();
  const done = HUD.weeklyT != null && t >= HUD.weeklyT; const wpop = HUD.weeklyT != null ? bump(t, HUD.weeklyT, HUD.weeklyT + 0.5) : 0;
  const wk = { ...HUD.weekBefore }; if (done) wk[HUD.dayWinner]++;
  octx.textAlign = 'center'; octx.font = '20px "Archivo Black"'; octx.fillStyle = 'rgba(255,255,255,0.65)'; octx.fillText('HAFTALIK SKOR', cx, by - 50);
  octx.font = '30px "Archivo Black"';
  octx.fillStyle = CSS.X; octx.textAlign = 'right'; octx.fillText(NAMES.X, cx - 70, by - 12);
  octx.fillStyle = CSS.O; octx.textAlign = 'left'; octx.fillText(NAMES.O, cx + 70, by - 12);
  octx.textAlign = 'center';
  const wnum = (k, x) => { const p = done && HUD.dayWinner === k ? wpop : 0; octx.save(); octx.translate(x, by - 12); octx.scale(1 + 0.6 * p, 1 + 0.6 * p); octx.fillStyle = p > 0 ? '#ffe066' : '#fff'; octx.fillText(String(wk[k]), 0, 0); octx.restore(); };
  wnum('X', cx - 26); wnum('O', cx + 26); octx.fillStyle = 'rgba(255,255,255,0.5)'; octx.fillText('–', cx, by - 12);
  for (let d = 0; d < 7; d++) {
    const x = cx - 210 + d * 70, y = by + 40;
    const res = d < HUD.day - 1 ? HUD.dayResults[d] : d === HUD.day - 1 && done ? HUD.dayWinner : null;
    const isCur = d === HUD.day - 1 && !done;
    octx.beginPath(); octx.arc(x, y, 22, 0, Math.PI * 2);
    octx.fillStyle = res ? CSS[res] : isCur ? 'rgba(255,224,102,0.18)' : 'rgba(255,255,255,0.08)'; octx.fill();
    if (isCur) { octx.lineWidth = 3; octx.strokeStyle = `rgba(255,224,102,${0.55 + 0.45 * Math.sin(t * 5)})`; octx.stroke(); }
    else if (d === 6) { octx.lineWidth = 2; octx.strokeStyle = 'rgba(255,201,60,0.7)'; octx.stroke(); }
    octx.fillStyle = res ? '#fff' : 'rgba(255,255,255,0.55)'; octx.font = '17px "Archivo Black"';
    octx.fillText(d === 6 ? 'F' : `G${d + 1}`, x, y + 1);
  }
  octx.restore();
}
function drawEndCard(t) {
  const f = sm(seg(t, END_T, END_T + 0.45)); if (f <= 0) return;
  octx.save(); octx.globalAlpha = f;
  const gr = octx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(12,8,32,0.92)'); gr.addColorStop(1, 'rgba(30,18,70,0.92)');
  octx.fillStyle = gr; octx.fillRect(0, 0, W, H);
  const s = easeOutBack(seg(t, END_T + 0.1, END_T + 0.55));
  octx.translate(W / 2, H * 0.4); octx.scale(s, s);
  octx.save(); octx.beginPath(); octx.arc(0, 0, 230, 0, Math.PI * 2); octx.clip();
  if (LOGO.complete && LOGO.naturalWidth) octx.drawImage(LOGO, -230, -230, 460, 460);
  octx.restore();
  octx.lineWidth = 10; const rg = octx.createLinearGradient(-230, -230, 230, 230); rg.addColorStop(0, '#ff4fd8'); rg.addColorStop(1, '#5fe8ff');
  octx.strokeStyle = rg; octx.beginPath(); octx.arc(0, 0, 232, 0, Math.PI * 2); octx.stroke();
  octx.restore();
  octx.save(); octx.globalAlpha = f; octx.translate(W / 2, 0);
  const p = easeOutBack(seg(t, END_T + 0.35, END_T + 0.75));
  octx.translate(0, H * 0.68); octx.scale(p, p);
  octx.fillStyle = '#ff3b6b'; rrect(-200, -46, 400, 92, 46); octx.fill();
  octx.fillStyle = '#fff'; octx.font = '46px "Archivo Black"'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.fillText('TAKİP ET', 0, 3);
  octx.restore();
  octx.save(); octx.globalAlpha = f * sm(seg(t, END_T + 0.5, END_T + 0.8));
  drawWord('@sekil.ligi', 54, W / 2, H * 0.77, GOLD);
  END_TEXT.forEach((tx, i) => drawWord(tx, 40, W / 2, H * 0.84 + i * 54, WHITE));
  octx.restore();
}
function drawIntro(t) {
  for (const k of ['X', 'O']) {
    const a = k === 'X' ? 1.25 : 1.95;
    const f = sm(seg(t, a, a + 0.35)) * (1 - sm(seg(t, INTRO - 0.5, INTRO)));
    if (f <= 0) continue;
    const p = CH[k].root.position.clone().add(new THREE.Vector3(0, -0.15, 0.6)).project(camera);
    const sx = (p.x * 0.5 + 0.5) * W, sy = (-p.y * 0.5 + 0.5) * H;
    octx.save(); octx.globalAlpha = f; octx.translate(sx, sy + 34); const s = easeOutBack(seg(t, a, a + 0.35)); octx.scale(s, s);
    octx.fillStyle = CSS[k]; rrect(-118, -30, 236, 60, 16); octx.fill();
    octx.fillStyle = '#fff'; octx.font = '36px "Archivo Black"'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.fillText(NAMES[k], 0, 2);
    octx.fillStyle = 'rgba(14,10,36,0.8)'; rrect(-130, 36, 260, 38, 12); octx.fill();
    octx.fillStyle = 'rgba(255,255,255,0.92)'; octx.font = '17px "Archivo Black"'; octx.fillText(TAGS[k], 0, 56);
    if (HUD.introRecord) { octx.fillStyle = 'rgba(255,224,102,0.95)'; octx.font = '16px "Archivo Black"'; octx.fillText(HUD.introRecord(k), 0, 92); }
    octx.restore();
  }
  const v = sm(seg(t, 2.45, 2.75)) * (1 - sm(seg(t, INTRO - 0.5, INTRO)));
  if (v > 0) { octx.save(); octx.globalAlpha = v; octx.translate(W / 2, H * 0.47); const s = easeOutBack(seg(t, 2.45, 2.8)) * (1 + 0.04 * Math.sin(t * 6)); octx.scale(s, s); drawWord('VS', 120, 0, 0, GOLD); octx.restore(); }
}

// ---------- generic set registration ----------
export function registerSet(S) {
  S.idx = SETS.length; SETS.push(S);
  if (S.expr !== false) {
    exprEv('X', S.start + 0.6, S.end, EX.FOCUS); exprEv('O', S.start + 0.6, S.end, EX.FOCUS);
    if (S.celebrate !== false) { exprEv(S.winner, S.end, S.clear, EX.HAPPY); exprEv(other(S.winner), S.end, S.clear, S.idx === 2 ? EX.SAD : EX.ANNOY); }
  }
  if (S.resultText !== null) addTitle({ text: S.resultText || 'SETİ ALDI', sub: NAMES[S.winner], a: S.end + 0.15, b: S.clear - 0.05, fill: COLFILL[S.winner], size: 60, small: true });
  sfx(S.end, S.big ? 'fanfare' : 'setwin');
}
export const setScoreAt = (t) => { const s = { X: 0, O: 0 }; for (const S of SETS) if (t >= S.end + 0.45) s[S.winner]++; return s; };
export const setPop = (k, t) => { let p = 0; for (const S of SETS) if (S.winner === k) p = Math.max(p, bump(t, S.end + 0.45, S.end + 0.9)); return p; };
export const setPips = (n) => (t) => {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const S = SETS[i];
    if (!S) { arr.push({}); continue; }
    const done = t >= S.end + 0.45;
    arr.push({ col: done ? CSS[S.winner] : null, mark: done ? (MARK[S.winner]) : null, cur: t >= S.start && !done });
  }
  return arr;
};

// ---------- intro ----------
export function setupIntro(day, game) {
  addTitle({ text: day === 7 ? `HAFTA ${LEAGUE.week} · BÜYÜK FİNAL` : `HAFTA ${LEAGUE.week} · GÜN ${day}`, sub: game, a: 0.5, b: 2.0, fill: GOLD, size: 60 });
  exprEv('X', 2.0, INTRO, EX.SMUG); exprEv('O', 2.4, INTRO, EX.SMUG);
  sfx(0.9, 'land'); sfx(1.6, 'land'); sfx(2.2, 'flex'); sfx(2.8, 'prop'); sfx(2.45, 'vs');
  CAM.push([0, { x: 0, y: 6.5, z: 16, tx: 0, ty: 0.9, tz: -1.0 }], [1.8, { x: 0, y: 3.6, z: 8.2, tx: 0, ty: 1.0, tz: -1.4 }], [INTRO - 0.4, { x: 0.3, y: 3.4, z: 7.6, tx: 0, ty: 1.0, tz: -1.4 }]);
  stations.unshift({ t0: 0, t1: INTRO - 0.75, X: { x: -1.3, z: -1.6, ry: 0 }, O: { x: 1.3, z: -1.6, ry: 0 } });
}

// ---------- frame ----------
let END_T = 50, END_TEXT = ['YARIN YENİ MAÇ!'];
const LOGO = new Image(); LOGO.src = '/brand/Sekil_Ligi_profil.png';
export const ENDCARD = 2.2;
export function finalize(end, endText) {
  END_T = end; if (endText) END_TEXT = endText;
  sfx(end + 0.1, 'medal');
  for (let t = 1.5; t < end; t += 2.6 + rnd() * 1.6) BLINKS.X.push(t);
  for (let t = 2.2; t < end; t += 2.4 + rnd() * 1.8) BLINKS.O.push(t);
  fillKF(CAM);
  hopSfx();
  window.SFX = SFX; window.DURATION = end + ENDCARD;
}
function render3D(t) {
  drawWall(t);
  const c = kf(CAM, t);
  for (const h of camHooks) h(c, t);
  let shk = 0; for (const [a, m] of SHAKES) { const u = seg(t, a, a + 0.45); if (u > 0 && u < 1) shk += m * (1 - u); }
  camera.position.set(c.x + Math.sin(t * 0.5) * 0.12 + shk * Math.sin(t * 90), c.y + shk * Math.cos(t * 77), c.z);
  camera.lookAt(c.tx, c.ty, c.tz); camera.updateMatrixWorld(true);
  beams.forEach((b, i) => { b.rotation.z = 0.25 * Math.sin(t * 0.6 + i * 2) + (i ? -0.25 : 0.25); });
  for (const u of updates) u(t);
  poseChar(CH.X, t); poseChar(CH.O, t);
  lookPupils(CH.X, lookTarget('X', t)); lookPupils(CH.O, lookTarget('O', t));
  for (const u of postUpdates) u(t);
  updateConfetti(t);
  renderer.render(scene, camera);
}
window.renderAt = (t) => {
  render3D(t);
  octx.clearRect(0, 0, W, H); octx.drawImage(renderer.domElement, 0, 0);
  drawIntro(t); drawHUD(t); if (t < END_T + 0.2) drawTitles(t);
  if (HUD.overlay2D) HUD.overlay2D(t, octx);
  drawEndCard(t);
  return out.toDataURL('image/jpeg', 0.92);
};
export function ready() {
  document.fonts.load('80px "Archivo Black"').then(() => { LABELS.forEach((f) => f()); window.ready = true; });
}
