import { THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, easeOutBack, popIn, rnd, sfx, CH, COL, NAMES,
  overlays, looks, updates, postUpdates, CAM, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, COLFILL, headOf, other, camera } from '../core.js';

const HEAD_Z = -1.55, ROWD = 0.18, PX = 0.21, LANE_Y = 0.06, BR = 0.12;
const WATCH = { X: { x: -1.2, z: -0.5, ry: 0.35 }, O: { x: 1.2, z: -0.5, ry: -0.35 } };
const BOWL = { x: 0.35, z: 2.45, ry: Math.PI };
const PINS = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) PINS.push({ r, x: (i - r / 2) * PX, z: HEAD_Z - r * ROWD });

// rolls: [{b:'X'|'O', n, xf, wobble}], frames formed by pairs.  opts.asSet
export function bowlingGame(start, rolls, opts = {}) {
  const lane = new THREE.Group(); scene.add(lane);
  {
    const wood = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.06, 5.0, 2, 0.02), mat(0xe0b073, 0.45))); wood.position.set(0, 0.03, 0.1); lane.add(wood);
    for (let i = 0; i < 9; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.002, 4.9), mat(0xc0925a, 0.5)); st.position.set(-0.44 + i * 0.11, 0.061, 0.1); lane.add(st); }
    for (const s of [-1, 1]) { const gt = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.03, 5.0, 2, 0.01), mat(0x262040, 0.6))); gt.position.set(s * 0.59, 0.02, 0.1); lane.add(gt); }
    for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 3), mat(0x7a4b20, 0.5)); a.rotation.x = -Math.PI / 2; a.rotation.z = 0; a.position.set((i - 2) * 0.16, 0.065, 0.9 - Math.abs(i - 2) * 0.08); lane.add(a); }
    const foul = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.004, 0.03), mat(0x2a1d3a, 0.5)); foul.position.set(0, 0.062, 1.9); lane.add(foul);
    const back = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.5, 0.2, 2, 0.05), mat(0x1c1640, 0.7))); back.position.set(0, 0.25, -2.55); lane.add(back);
  }
  const pts = [[0, 0], [0.045, 0], [0.06, 0.05], [0.07, 0.12], [0.05, 0.2], [0.03, 0.25], [0.04, 0.3], [0.035, 0.34], [0, 0.36]].map(([r, y]) => new THREE.Vector2(r, y));
  const pinGeo = new THREE.LatheGeometry(pts, 20), pinMat = mat(0xfafafa, 0.3), bandMat = mat(0xff3b6b, 0.4);
  const pinMeshes = PINS.map((p) => { const g = new THREE.Group(); g.add(shadowy(new THREE.Mesh(pinGeo, pinMat))); const b = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.008, 6, 16), bandMat); b.rotation.x = Math.PI / 2; b.position.y = 0.245; g.add(b); scene.add(g); return g; });
  const balls = { X: shadowy(new THREE.Mesh(new THREE.SphereGeometry(BR, 28, 18), new THREE.MeshStandardMaterial({ color: COL.X, roughness: 0.15, metalness: 0.2 }))), O: shadowy(new THREE.Mesh(new THREE.SphereGeometry(BR, 28, 18), new THREE.MeshStandardMaterial({ color: COL.O, roughness: 0.15, metalness: 0.2 }))) };
  scene.add(balls.X); scene.add(balls.O);

  const R = []; let t = start + 1.0;
  rolls.forEach((d, i) => {
    const wob = d.wobble || d.wobbleStand;
    const Tr = t, release = Tr + 0.75, impact = Tr + 2.0, react = Tr + 2.2, done = wob ? Tr + 4.3 : Tr + 3.0;
    const order = PINS.map((p, j) => ({ j, s: Math.abs(p.x - d.xf) + 0.22 * p.r + 0.08 * rnd() })).sort((a, b) => a.s - b.s);
    const fall = new Set(order.slice(0, d.n).map((o) => o.j));
    const pin = PINS.map((p, j) => {
      const dx = (p.x - d.xf) * 2.2 + (rnd() - 0.5) * 0.5; const dir = new THREE.Vector3(dx, 0, -1).normalize();
      return { falls: fall.has(j), delay: 0.03 + 0.09 * p.r + 0.25 * Math.abs(p.x - d.xf) + 0.05 * rnd(), dir, slide: 0.15 + 0.25 * rnd(), spin: (rnd() - 0.5) * 3 };
    });
    let late = -1;
    if (d.wobble) { late = 9; pin[late].delay = 0.95; pin[late].wob = true; }
    if (d.wobbleStand) { late = PINS.findIndex((p, j) => !fall.has(j)); pin[late].wobStand = true; }
    const r = { ...d, wobble: wob, i, Tr, release, impact, react, done, pin, late };
    sfx(release, 'roll', { d: impact - release }); sfx(impact, d.n === 10 && !d.wobble ? 'strike' : 'pins', { n: d.n });
    if (d.wobble) { sfx(impact + 0.95, 'pins', { n: 1 }); }
    const title = d.n === 10 ? 'STRIKE!' : `${d.n} LOBUT`;
    const at = wob ? impact + 1.05 : react;
    addTitle({ text: title, a: at, b: done, fill: d.n === 10 ? GOLD : COLFILL[d.b], size: d.n === 10 ? 120 : 96, snd: d.n === 10 ? 'fanfare' : 'none' });
    if (d.n >= 9) exprEv(d.b, at, done, EX.HAPPY); else if (d.n <= 7) exprEv(d.b, at, done, EX.ANNOY);
    exprEv(d.b, Tr, release, EX.FOCUS);
    if (wob) { exprEv(other(d.b), impact + 0.2, impact + 0.95, EX.WORRY); exprEv(d.b, impact + 0.2, impact + 0.95, EX.SHOCK); sfx(impact + 0.15, 'drum'); }
    R.push(r); t = Tr + 3.7;
  });
  // frames
  const FR = [];
  for (let f = 0; f < R.length / 2; f++) {
    const a = R[2 * f], b = R[2 * f + 1];
    const winner = a.n > b.n ? a.b : b.b;
    const S = { start: a.Tr - 0.5, end: b.done - 0.05, clear: b.done + 0.6, winner, celebrate: false, resultText: 'FRAME', mark: winner, big: f === R.length / 2 - 1 };
    if (opts.asSet) { S.resultText = null; }
    if (!opts.asSet) { registerSet(S); addTitle({ text: f === R.length / 2 - 1 ? 'SON FRAME' : `${f + 1}. FRAME`, a: a.Tr - 0.55, b: a.Tr + 0.35, fill: f === R.length / 2 - 1 ? GOLD : WHITE, size: 76 }); }
    FR.push(S);
  }
  const last = R[R.length - 1];
  const end = last.done + 0.8;
  stations.push({ t0: start - 0.2, t1: end, X: WATCH.X, O: WATCH.O });
  CAM.push([start + 0.4, { x: 0.35, y: 5.0, z: 7.0, tx: 0, ty: 0.0, tz: -0.7 }], [end - 0.2, { x: 0.35, y: 5.0, z: 7.0, tx: 0, ty: 0.0, tz: -0.7 }]);
  if (last.wobble) CAM.push([last.release, { x: 0.35, y: 5.0, z: 7.0, tx: 0, ty: 0.0, tz: -0.7 }], [last.impact + 0.1, { x: 0.5, y: 1.5, z: 0.9, tx: 0, ty: 0.2, tz: -1.85 }], [last.impact + 1.4, { x: 0.5, y: 1.5, z: 0.9, tx: 0, ty: 0.2, tz: -1.85 }], [last.done + 0.3, { x: 0.35, y: 5.0, z: 7.0, tx: 0, ty: 0.0, tz: -0.7 }]);

  const rollAt = (t) => { for (let i = R.length - 1; i >= 0; i--) if (t >= R[i].Tr - 0.75) return R[i]; return null; };
  const posFor = (k, r, t) => {
    if (r.b !== k) return WATCH[k];
    const u = sm(seg(t, r.Tr + 0.15, r.release - 0.05));
    return { x: BOWL.x, z: lerp(BOWL.z, BOWL.z - 0.4, u), ry: BOWL.ry };
  };
  const ballPos = (r, t, handW) => {
    if (t < r.release) return handW;
    const u = seg(t, r.release, r.impact);
    if (u < 1) return new THREE.Vector3(lerp(BOWL.x - 0.5, r.xf, Math.sqrt(u)), LANE_Y + BR, lerp(BOWL.z - 0.55, HEAD_Z + 0.05, u));
    const q = t - r.impact; return new THREE.Vector3(r.xf, LANE_Y + BR, HEAD_Z - 0.1 - q * 1.6);
  };
  updates.push((t) => {
    const s = popIn(t, start - 0.1, start + 0.5) * (1 - sm(seg(t, end - 0.2, end + 0.3))); lane.visible = s > 0.001; lane.scale.setScalar(Math.max(s, 0.0001));
    const r = rollAt(t);
    PINS.forEach((p, j) => {
      const g = pinMeshes[j];
      g.visible = s > 0.01; g.position.set(p.x, LANE_Y, p.z); g.quaternion.identity(); g.scale.setScalar(Math.max(0.0001, s));
      if (!r) return;
      const P = r.pin[j];
      const back = popIn(t, r.done, r.done + 0.35); // reset
      if (t > r.done) { g.scale.setScalar(Math.max(0.0001, back * s)); return; }
      if (t < r.impact) { if (t < r.Tr - 0.4) g.scale.setScalar(Math.max(0.0001, popIn(t, r.Tr - 0.75, r.Tr - 0.4))); return; }
      const q = t - r.impact;
      if (P.falls) {
        let u = seg(q, P.delay, P.delay + 0.3); u = 1 - (1 - u) * (1 - u);
        if (P.wob && q < P.delay) { g.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0.3).normalize(), 0.22 * Math.sin(q * 16) * Math.min(1, q * 3)); return; }
        const ax = new THREE.Vector3(P.dir.z, 0, -P.dir.x).normalize();
        g.quaternion.setFromAxisAngle(ax, -u * Math.PI / 2);
        g.position.add(P.dir.clone().multiplyScalar(P.slide * u)); g.position.y += 0.06 * u;
        g.rotateY(P.spin * u);
      } else if (P.wobStand) {
        g.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0.3).normalize(), 0.24 * Math.sin(q * 15) * Math.min(1, q * 3) * Math.max(0, 1 - q / 1.0));
      } else {
        g.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.12 * bump(q, 0.05, 0.35));
      }
    });
    for (const k of ['X', 'O']) balls[k].visible = false;
  });
  // ball follows hand after characters posed
  const postBall = (t) => {
    const r = rollAt(t); if (!r || t > end - 0.3) return;
    const b = balls[r.b];
    if (t < r.Tr - 0.3 || t > r.done) return;
    const hw = new THREE.Vector3(); CH[r.b].hands[1].getWorldPosition(hw); hw.y -= 0.05;
    b.visible = true; b.position.copy(ballPos(r, t, hw)); b.rotation.x = t > r.release ? -(t - r.release) * 20 : 0;
    b.scale.setScalar(Math.max(0.0001, Math.min(seg(t, r.Tr - 0.3, r.Tr), 1 - seg(t, r.impact + 0.3, r.impact + 0.6))));
  };
  postUpdates.push(postBall);
  overlays.push((k, t, P) => {
    if (t < start - 0.2 || t > end) return;
    const r = rollAt(t); if (!r) return;
    const prev = R[r.i - 1];
    const cur = posFor(k, r, t);
    const from = prev ? (prev.b === k ? { x: BOWL.x, z: BOWL.z - 0.4, ry: 0 } : WATCH[k]) : WATCH[k];
    const u = seg(t, r.Tr - 0.7, r.Tr - 0.05);
    const moving = Math.hypot(from.x - cur.x, from.z - cur.z) > 0.1;
    let x = lerp(from.x, cur.x, sm(u)), z = lerp(from.z, cur.z, sm(u)), ry = lerp(from.ry, cur.ry, sm(u));
    if (moving && u > 0 && u < 1) P.y += 0.28 * Math.abs(Math.sin(Math.PI * u * 3));
    if (r === last && t > last.done) { const v = seg(t, last.done, last.done + 0.6); x = lerp(x, WATCH[k].x, sm(v)); z = lerp(z, WATCH[k].z, sm(v)); ry = lerp(ry, WATCH[k].ry, sm(v)); }
    if (r.b === k) {
      // swing: right arm back then forward
      if (t > r.Tr + 0.15 && t < r.release + 0.4) {
        const sw = t < r.release ? lerp(0, 1.2, sm(seg(t, r.Tr + 0.2, r.release - 0.15))) - (t > r.release - 0.15 ? lerp(0, 2.4, sm(seg(t, r.release - 0.15, r.release))) : 0) : lerp(-1.2, -0.3, sm(seg(t, r.release, r.release + 0.4)));
        P.armX[1] = sw; P.rotX += 0.25 * sm(seg(t, r.release - 0.3, r.release)) * (1 - sm(seg(t, r.release + 0.2, r.release + 0.6)));
        P.sy *= 1 - 0.1 * bump(t, r.release - 0.3, r.release + 0.3);
      }
      const at = r.wobble ? r.impact + 1.05 : r.react;
      if (t > at - 0.2) {
        const turn = sm(seg(t, at - 0.2, at + 0.3)); ry = lerp(ry, 0, turn);
        const f = win01(t, at, r.done + 0.2, 0.2);
        if (r.n === 10) { P.y += Math.abs(Math.sin(Math.PI * (t - at) * 2.3)) * 0.45 * f; P.armZ[0] = lerp(P.armZ[0], -2.6, f); P.armZ[1] = lerp(P.armZ[1], 2.6, f); P.armX[1] = lerp(P.armX[1], 0, f); }
        else if (r.n >= 8) { P.armZ[k === 'X' ? 1 : 0] = lerp(P.armZ[k === 'X' ? 1 : 0], k === 'X' ? 2.5 : -2.5, f); P.armX[1] = lerp(P.armX[1], 0, f); P.y += 0.12 * bump(t, at, at + 0.4); }
        else { P.armX[0] = lerp(P.armX[0], -2.7, f); P.armX[1] = lerp(P.armX[1], -2.7, f); P.armZ[0] = lerp(P.armZ[0], 0.5, f); P.armZ[1] = lerp(P.armZ[1], -0.5, f); }
      }
    } else if (r.wobble && t > r.impact && t < r.impact + 1.0) { P.armX[0] = lerp(P.armX[0], -2.4, 1); P.armX[1] = lerp(P.armX[1], -2.4, 1); }
    P.x = x; P.z = z; P.rotY = ry;
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    const r = rollAt(t); if (!r) return null;
    if (t > r.Tr && t < r.impact + 0.6) return balls[r.b].visible ? balls[r.b].position.clone() : new THREE.Vector3(0, 0.2, HEAD_Z);
    if (r.wobble && t < r.impact + 1.1) return new THREE.Vector3(PINS[r.late].x, 0.2, PINS[r.late].z);
    return r.b === k ? camera.position.clone() : headOf(r.b);
  });
  return { end, rolls: R, frames: FR, last };
}
