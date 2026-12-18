// Brand assets for ŞEKİL LİGİ: logo, profile picture, YouTube banner
window.LEAGUE = {
  week: 1, myst: 'hex',
  X: { shape: 'cube', name: 'KÜPO', tag: '', color: 0xff5a5f, dark: 0xb8323a, css: '#ff5a5f', grad: ['#ffb3b5', '#ff5a5f'], mark: 'K' },
  O: { shape: 'ball', name: 'TOMBİ', tag: '', color: 0x1fc2b0, dark: 0x11857a, css: '#1fc2b0', grad: ['#8ff7e8', '#1fc2b0'], mark: 'T' },
};
const SIVRI = { shape: 'tri', name: 'SİVRİ', color: 0xa463ff, dark: 0x6b34c4 };

const C = await import('./core.js');
const { THREE } = C;
C.renderer.domElement.style.display = 'none';

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xe4e6ff, 0x4a3770, 1.35));
const key = new THREE.DirectionalLight(0xfff0dc, 2.8); key.position.set(3, 8, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); key.shadow.radius = 6; key.shadow.bias = -0.0005;
scene.add(key);
const r1 = new THREE.DirectionalLight(0xff7be6, 2.2); r1.position.set(-6, 4, -5); scene.add(r1);
const r2 = new THREE.DirectionalLight(0x5fe8ff, 2.0); r2.position.set(6, 4, -5); scene.add(r2);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.38 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const take = (c) => { C.scene.remove(c.root); scene.add(c.root); return c; };
const K = take(C.CH.X), T = take(C.CH.O), S = take(C.makeChar('X', SIVRI));
const myst = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x1a1430, roughness: 0.5, emissive: 0x3a1670, emissiveIntensity: 0.6 }));
  body.position.y = 0.65; body.castShadow = true; myst.add(body);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe14d })); e.scale.set(1.3, 0.6, 0.5); e.position.set(s * 0.17, 0.78, 0.56); myst.add(e); }
  scene.add(myst);
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

const EXP = {
  grin: { brow: -0.25, lift: 0.04, mouth: 1, open: 0.9, eye: 0.62 },
  smile: { brow: -0.1, lift: 0.02, mouth: 1, open: 0, eye: 1 },
  smug: { brow: -0.55, lift: 0.0, mouth: 1, open: 0, eye: 0.72 },
};
function pose(Ch, o) {
  Ch.root.position.set(o.x || 0, o.y || 0, o.z || 0);
  Ch.body.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
  Ch.body.scale.set(1, 1, 1);
  const az = o.armZ || [-0.12, 0.12], ax = o.armX || [0, 0];
  for (let i = 0; i < 2; i++) Ch.arms[i].rotation.set(ax[i], 0, az[i]);
  const e = EXP[o.face || 'smile'];
  for (let i = 0; i < 2; i++) { const s = i === 0 ? -1 : 1; Ch.brows[i].rotation.z = -s * 0.42 * e.brow; Ch.brows[i].position.y = Ch.browY + e.lift; }
  const mc = e.mouth * (1 - e.open);
  Ch.mouth.scale.set(Ch.shape === 'tri' ? 0.85 : 1, -Math.max(0.08, mc), 1); Ch.mouth.visible = e.open < 0.3;
  Ch.openM.scale.set(Math.max(0.001, e.open * 1.45), Math.max(0.001, e.open * 0.95), Math.max(0.001, e.open * 0.6));
  for (const ey of Ch.eyes) ey.scale.set(1, e.eye, 1);
  Ch._eye = e.eye;
  if (Ch.prop) Ch.prop.rotation.y = o.prop ?? 0.6;
}
function look(Ch, target) {
  Ch.root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) {
    const eye = Ch.eyes[i]; const wp = new THREE.Vector3(); eye.getWorldPosition(wp);
    const dir = target.clone().sub(wp); const q = new THREE.Quaternion(); eye.getWorldQuaternion(q); q.invert();
    dir.applyQuaternion(q).normalize(); dir.z = Math.max(dir.z, 0.45); dir.normalize();
    Ch.pupils[i].position.copy(dir.multiplyScalar(Ch.shape === 'tri' ? 0.083 : 0.1)); Ch.pupils[i].scale.set(1, 1 / Math.max(Ch._eye, 0.1), 1);
  }
}
function shot(w, h, camPos, tgt, fov, poses, showMyst = null) {
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.set(...camPos); cam.lookAt(...tgt); cam.updateMatrixWorld(true);
  const all = { K, T, S };
  for (const k in all) all[k].root.visible = !!poses[k];
  for (const k in poses) pose(all[k], poses[k]);
  for (const k in poses) look(all[k], poses[k].lookAt ? new THREE.Vector3(...poses[k].lookAt) : cam.position.clone());
  myst.visible = !!showMyst; if (showMyst) { myst.position.set(...showMyst.p); myst.rotation.y = showMyst.ry || 0; }
  renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c;
}

// ---------- 2D helpers ----------
const FONT = '"Archivo Black"';
function bgArena(g, w, h, cx, cy) {
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
  gr.addColorStop(0, '#3d2c88'); gr.addColorStop(0.5, '#231a52'); gr.addColorStop(1, '#0f0c24');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.save(); g.strokeStyle = 'rgba(150,120,255,0.10)'; g.lineWidth = Math.max(1, w / 900);
  const step = Math.round(w / 34);
  for (let x = (cx % step); x < w; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = (cy % step); y < h; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
}
function beam(g, x, y, w, h, ang, col) {
  g.save(); g.translate(x, y); g.rotate(ang); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-w * 0.08, 0); g.lineTo(w * 0.08, 0); g.lineTo(w / 2, h); g.lineTo(-w / 2, h); g.closePath(); g.fill(); g.restore();
}
function glow(g, x, y, r, col) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function title(g, txt, x, y, size, fill = ['#fff3a8', '#ffc21a', '#ff9500'], maxW = Infinity) {
  g.save(); g.font = `${size}px ${FONT}`; const w0 = g.measureText(txt).width; if (w0 > maxW) size *= maxW / w0; g.font = `${size}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(8,4,24,0.6)'; g.fillText(txt, x, y + size * 0.1);
  g.lineWidth = size * 0.2; g.strokeStyle = '#1a1236'; g.strokeText(txt, x, y);
  const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); fill.forEach((c, i) => gr.addColorStop(i / (fill.length - 1), c));
  g.fillStyle = gr; g.fillText(txt, x, y);
  g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.save(); g.beginPath(); g.rect(x - 2000, y - size / 2, 4000, size * 0.28); g.clip(); g.fillText(txt, x, y); g.restore();
  g.restore(); return size;
}
function shapesRow(g, x, y, s) { // tiny cube / circle / triangle icons
  const cols = ['#ff5a5f', '#1fc2b0', '#a463ff']; g.save();
  g.fillStyle = cols[0]; g.beginPath(); g.roundRect(x - s * 2.4 - s / 2, y - s / 2, s, s, s * 0.2); g.fill();
  g.fillStyle = cols[1]; g.beginPath(); g.arc(x, y, s * 0.55, 0, Math.PI * 2); g.fill();
  g.fillStyle = cols[2]; g.beginPath(); g.moveTo(x + s * 2.4, y - s * 0.6); g.lineTo(x + s * 2.4 + s * 0.62, y + s * 0.5); g.lineTo(x + s * 2.4 - s * 0.62, y + s * 0.5); g.closePath(); g.fill();
  g.restore();
}
function sub(g, txt, x, y, size, col = '#ffffff', maxW = Infinity) {
  g.save(); g.font = `${size}px ${FONT}`; const w0 = g.measureText(txt).width; if (w0 > maxW) size *= maxW / w0; g.font = `${size}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * 0.22; g.strokeStyle = 'rgba(16,10,40,0.9)'; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); g.restore();
}

const TRIO = {
  K: { x: -1.3, z: -0.1, ry: 0.32, armZ: [-2.5, -0.3], armX: [0, -0.3], face: 'grin' },
  T: { x: 0, z: 0.35, ry: 0, armZ: [-2.6, 2.6], face: 'grin', prop: 0.9 },
  S: { x: 1.3, z: -0.1, ry: -0.32, armZ: [0.3, 2.5], armX: [-0.3, 0], face: 'smug' },
};

window.renderBrand = () => {
  const out = {};
  // ----- LOGO (1024) -----
  {
    const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    bgArena(g, N, N, N / 2, N * 0.42);
    beam(g, N * 0.22, -40, 520, 900, -0.35, 'rgba(255,79,216,0.28)'); beam(g, N * 0.78, -40, 520, 900, 0.35, 'rgba(95,232,255,0.26)');
    glow(g, N / 2, N * 0.58, 420, 'rgba(255,190,90,0.25)');
    g.save(); g.lineWidth = 16; const rg = g.createLinearGradient(0, 0, N, N); rg.addColorStop(0, '#ff4fd8'); rg.addColorStop(1, '#5fe8ff');
    g.strokeStyle = rg; g.shadowColor = '#ff4fd8'; g.shadowBlur = 30; g.beginPath(); g.arc(N / 2, N / 2, N / 2 - 30, 0, Math.PI * 2); g.stroke(); g.restore();
    const chars = shot(900, 620, [0, 1.2, 6.9], [0, 0.8, 0], 30, TRIO);
    g.drawImage(chars, (N - 900) / 2, 150);
    title(g, 'ŞEKİL LİGİ', N / 2, 815, 140, undefined, 760);
    shapesRow(g, N / 2, 912, 30);
    out.logo = cv.toDataURL('image/png');
  }
  // ----- PROFILE (circle-safe, characters only) -----
  {
    const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    bgArena(g, N, N, N / 2, N / 2);
    beam(g, N * 0.2, -40, 520, 900, -0.35, 'rgba(255,79,216,0.26)'); beam(g, N * 0.8, -40, 520, 900, 0.35, 'rgba(95,232,255,0.24)');
    glow(g, N / 2, N * 0.55, 430, 'rgba(255,190,90,0.22)');
    const chars = shot(800, 560, [0, 1.15, 7.4], [0, 0.8, 0], 30, TRIO);
    g.drawImage(chars, 112, 210);
    title(g, 'ŞEKİL LİGİ', N / 2, 815, 110, undefined, 600);
    out.profile = cv.toDataURL('image/png');
  }
  // ----- YOUTUBE BANNER 2560x1440 (safe area 1546x423 centered) -----
  {
    const Wd = 2560, Ht = 1440, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht; const g = cv.getContext('2d');
    bgArena(g, Wd, Ht, Wd / 2, Ht / 2);
    for (const [x, a, c] of [[300, -0.3, 'rgba(255,79,216,0.22)'], [900, 0.15, 'rgba(95,232,255,0.16)'], [1660, -0.15, 'rgba(255,79,216,0.16)'], [2260, 0.3, 'rgba(95,232,255,0.22)']]) beam(g, x, -60, 700, 1500, a, c);
    // neon stage line
    g.save(); g.shadowColor = '#ff4fd8'; g.shadowBlur = 40; g.fillStyle = '#ff4fd8'; g.fillRect(0, 915, Wd, 6); g.restore();
    g.fillStyle = 'rgba(10,6,28,0.45)'; g.fillRect(0, 921, Wd, Ht - 921);
    glow(g, Wd / 2, 720, 760, 'rgba(255,190,90,0.16)');
    // characters: left pair, right pair (visible on desktop/TV, outside the mobile crop)
    const left = shot(500, 560, [0, 1.0, 6.7], [0, 0.85, 0], 30, {
      K: { x: -0.75, z: 0, ry: 0.35, armZ: [-2.5, -0.3], armX: [0, -0.3], face: 'grin' },
      T: { x: 0.75, z: 0.2, ry: -0.1, armZ: [-0.4, 2.5], face: 'smile', prop: 1.2 },
    });
    g.drawImage(left, 0, 920 - 560 + 70);
    const right = shot(500, 560, [0, 1.0, 6.7], [0, 0.85, 0], 30, {
      S: { x: -0.7, z: 0.2, ry: 0.15, armZ: [-2.5, 0.3], armX: [0, -0.2], face: 'smug' },
    }, { p: [0.85, 0, -0.2], ry: -0.3 });
    g.drawImage(right, Wd - 500, 920 - 560 + 70);
    sub(g, '?', Wd - 500 + 362, 585, 90, '#ffe14d');
    // safe-area text
    title(g, 'ŞEKİL LİGİ', Wd / 2, 662, 150, undefined, 1100);
    shapesRow(g, Wd / 2, 768, 28);
    sub(g, 'HER GÜN YENİ OYUN  •  HER HAFTA YENİ RAKİP', Wd / 2, 838, 44, '#ffffff', 1300);
    out.banner = cv.toDataURL('image/png');
  }
  return out;
};
document.fonts.load('80px "Archivo Black"').then(() => { window.ready = true; });
