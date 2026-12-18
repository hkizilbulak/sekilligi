import { THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, easeOutBack, popIn, rnd, sfx, CH,
  overlays, looks, updates, postUpdates, CAM, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, headOf, other, camera } from '../core.js';

const HOME = { X: { x: -1.0, z: 0.4, ry: 0.55 }, O: { x: 1.0, z: 0.4, ry: -0.55 } };
const BEATS = ['TAŞ!', 'KAĞIT!', 'MAKAS!'];
const BEATS_EN = 0.38;
const beats = (a, b) => ({ 'taş': 'makas', 'makas': 'kağıt', 'kağıt': 'taş' }[a] === b);

function makeIcon(kind) {
  const g = new THREE.Group();
  if (kind === 'taş') {
    const m = new THREE.MeshStandardMaterial({ color: 0x9a96a8, roughness: 0.8, flatShading: true });
    const r = shadowy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), m)); r.scale.set(1.05, 0.85, 0.95); g.add(r);
  } else if (kind === 'kağıt') {
    const p = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.4, 0.025, 2, 0.01), mat(0xfdfdf6, 0.7))); g.add(p);
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.03), mat(0x9fb4d9, 0.6)); l.position.set(0, 0.12 - i * 0.07, 0.002); g.add(l); }
  } else {
    const bm = mat(0xcfd6e6, 0.25, 0.8), hm = mat(0xff3b6b, 0.45);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.rotation.z = s * 0.32; g.add(arm);
      const blade = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.3, 0.02, 2, 0.01), bm)); blade.position.y = 0.12; arm.add(blade);
      const ring = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 10, 22), hm)); ring.position.y = -0.1; arm.add(ring);
    }
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10), mat(0x555566, 0.4)); pin.rotation.x = Math.PI / 2; g.add(pin);
  }
  g.visible = false; scene.add(g); return g;
}

// defs: [{throws:[[x,o],...], res, dramatic, label, sub}]
export function rpsGame(start, defs, opts = {}) {
  const SETS = []; const THROWS = [];
  let t = start;
  defs.forEach((d, si) => {
    const S = { start: t, throws: [], big: !!d.dramatic };
    let tt = t + 1.0;
    d.throws.forEach(([xs, os], i) => {
      const draw = xs === os; const winner = draw ? null : beats(xs, os) ? 'X' : 'O';
      const T0 = tt;
      const TH = { T0, reveal: T0 + 1.14, resolve: T0 + 1.5, xs, os, draw, winner, S, icons: { X: makeIcon(xs), O: makeIcon(os) } };
      TH.done = draw ? T0 + 2.05 : T0 + 1.75;
      for (let b = 0; b < 3; b++) { addTitle({ text: BEATS[b], a: T0 + b * BEATS_EN, b: T0 + b * BEATS_EN + 0.34, fill: WHITE, size: 96, snd: 'beat' }); }
      sfx(TH.reveal, 'reveal');
      if (draw) { addTitle({ text: 'BERABERE', a: TH.resolve, b: TH.done, fill: WHITE, size: 70, small: true, snd: 'boop' }); exprEv('X', TH.resolve, TH.done + 0.1, EX.SHOCK); exprEv('O', TH.resolve, TH.done + 0.1, EX.SHOCK); }
      else sfx(TH.resolve + 0.2, { 'taş': 'smash', 'kağıt': 'wrap', 'makas': 'snip' }[winner === 'X' ? xs : os]);
      S.throws.push(TH); THROWS.push(TH);
      tt = draw ? T0 + 2.2 : T0 + 1.75;
    });
    const last = S.throws[S.throws.length - 1];
    S.winner = last.winner; S.end = last.done; S.clear = S.end + d.res; t = S.clear + 0.5;
    if (d.label !== null) addTitle({ text: d.label || `${(opts.setBase || 0) + si + 1}. SET`, sub: d.sub, a: S.start + 0.05, b: S.start + 0.95, fill: d.dramatic ? GOLD : WHITE, size: d.sub ? 66 : 76 });
    registerSet(S); SETS.push(S);
    if (d.dramatic) { SHAKES.push([S.end, 0.08]); CAM.push([last.T0, { x: 0, y: 2.3, z: 8.4, tx: 0, ty: 0.95, tz: 0.4 }], [last.resolve, { x: 0, y: 1.9, z: 6.3, tx: 0, ty: 1.0, tz: 0.5 }], [S.end + 1.0, { x: 0, y: 1.9, z: 6.3, tx: 0, ty: 1.0, tz: 0.5 }]); }
  });
  const end = SETS[SETS.length - 1].clear + 0.2;
  stations.push({ t0: start - 0.2, t1: end, X: HOME.X, O: HOME.O });
  CAM.push([start + 0.5, { x: 0, y: 2.3, z: 8.4, tx: 0, ty: 0.95, tz: 0.4 }]);
  if (!defs[defs.length - 1].dramatic) CAM.push([end - 0.2, { x: 0.2, y: 2.3, z: 8.3, tx: 0, ty: 0.95, tz: 0.4 }]);

  const cur = (t) => THROWS.find((th) => t >= th.T0 - 0.15 && t <= (th.winner ? th.S.clear : th.done + 0.1));
  overlays.push((k, t, P) => {
    if (t < start - 0.2 || t > end) return;
    const th = cur(t); if (!th) return;
    const arm = P.inner;
    if (t < th.reveal) {
      const p = (t - th.T0) / BEATS_EN; const f = p - Math.floor(p);
      if (p > -0.4) { P.armX[arm] = -0.7 - 1.3 * Math.sin(Math.PI * f); P.y += 0.05 * Math.sin(Math.PI * f); P.sy *= 1 - 0.05 * Math.sin(Math.PI * f); }
    } else if (t < th.done + 0.1) {
      const e = sm(seg(t, th.reveal - 0.06, th.reveal + 0.08));
      P.armX[arm] = lerp(-0.7, -1.45, e); P.armZ[arm] = lerp(P.armZ[arm], k === 'X' ? 0.25 : -0.25, e);
      P.rotX += 0.08 * e;
    }
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    const th = cur(t); if (!th) return headOf(other(k));
    if (t > th.reveal - 0.1 && t < th.done) return th.icons[other(k)].position.clone();
    if (th.winner && t > th.done + 0.3) return th.winner === k ? camera.position.clone() : th.icons[k].position.clone();
    return headOf(other(k));
  });
  postUpdates.push((t) => {
    for (const th of THROWS) {
      for (const k of ['X', 'O']) {
        const g = th.icons[k];
        const vis = t >= th.reveal && t <= (th.winner ? th.S.clear + 0.3 : th.done + 0.15);
        g.visible = vis; if (!vis) continue;
        const base = new THREE.Vector3(k === 'X' ? -0.4 : 0.4, 1.0, 1.0);
        let s = 1.45 * easeOutBack(seg(t, th.reveal, th.reveal + 0.25));
        g.position.copy(base); g.lookAt(camera.position); g.rotateZ(0.12 * Math.sin(t * 7 + (k === 'X' ? 0 : 2)));
        const toward = (k === 'X' ? 1 : -1);
        if (th.draw) {
          const b = bump(t, th.resolve, th.resolve + 0.3); g.position.x += toward * 0.14 * b;
          if (t > th.done - 0.15) s *= 1 - seg(t, th.done - 0.15, th.done + 0.15);
        } else if (k === th.winner) {
          const u = sm(seg(t, th.resolve, th.resolve + 0.25)) * (1 - sm(seg(t, th.done + 0.2, th.done + 0.5)));
          const target = th.icons[other(k)].userData.home || base;
          g.position.lerp(target, u * 0.75); s *= 1 + 0.25 * bump(t, th.resolve + 0.2, th.resolve + 0.5);
          if (t > th.S.clear - 0.2) s *= 1 - seg(t, th.S.clear - 0.2, th.S.clear + 0.2);
        } else {
          g.userData.home = base.clone();
          const u = seg(t, th.resolve + 0.22, th.resolve + 0.7);
          if (u > 0) { g.position.y -= 0.9 * u * u; g.rotateZ(u * 4); g.rotateX(u * 2); s *= Math.max(0.0001, 1 - u * 0.7); if (th[(k === 'X' ? 'xs' : 'os')] === 'makas' || th.winner) g.scale.set(1, 1, 1); }
          if (u >= 1) g.visible = false;
        }
        g.scale.multiplyScalar(0); g.scale.setScalar(Math.max(s, 0.0001));
        if (k !== th.winner && !th.draw && t > th.resolve + 0.22 && (th.winner === 'X' ? th.xs : th.os) === 'taş') g.scale.y *= Math.max(0.15, 1 - 3 * seg(t, th.resolve + 0.22, th.resolve + 0.4));
      }
    }
  });
  return { end, sets: SETS };
}
