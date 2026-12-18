import { THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, kf, fillKF, popIn, rnd, sfx, CH,
  overlays, looks, updates, postUpdates, CAM, camHooks, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, headOf, other, camera } from '../core.js';

const HOME = { X: { x: -1.0, z: 0.6, ry: 1.05 }, O: { x: 1.0, z: 0.6, ry: -1.05 } };

// defs: [{winner, dur, res, dramatic, label, sub}]
export function tugGame(start, defs, opts = {}) {
  const tape = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.03, 2.6, 2, 0.01), mat(0xffd23f, 0.5)));
  tape.position.set(0, 0.035, 0.6); scene.add(tape);
  const ropeMat = mat(0xd9a066, 0.8); let ropeMesh = null;
  const ribbon = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.34, 0.06, 2, 0.02), mat(0xff3b6b, 0.5))); scene.add(ribbon);
  const SETS = [];
  let t = start;
  defs.forEach((d, si) => {
    const S = { start: t, big: !!d.dramatic, winner: d.winner };
    const sgn = d.winner === 'O' ? 1 : -1;
    S.grab = t + 0.3; S.go = t + 1.1; S.yank = S.go + d.dur; S.end = S.yank + 0.45; S.clear = S.end + d.res; S.reset = S.clear + 0.7; t = S.reset + 0.15;
    // profile: random walk, final value leans to the loser for drama
    const keys = [[S.go, { d: 0 }]]; let v = 0; const n = Math.max(3, Math.round(d.dur / 0.6));
    for (let i = 1; i <= n; i++) {
      const tt = S.go + (d.dur * i) / n;
      if (i === n) v = -sgn * (0.25 + 0.15 * rnd());
      else { v = (rnd() - 0.5) * 0.8; if (i === n - 1) v = sgn * 0.2; }
      keys.push([tt, { d: v }]);
    }
    keys.push([S.end, { d: sgn * 0.95 }]);
    S.keys = fillKF(keys);
    if (d.label !== null) addTitle({ text: d.label || `${(opts.setBase || 0) + si + 1}. SET`, sub: d.sub, a: S.start + 0.05, b: S.start + 0.95, fill: d.dramatic ? GOLD : WHITE, size: d.sub ? 66 : 76 });
    addTitle({ text: 'ÇEK!', a: S.go - 0.05, b: S.go + 0.6, fill: GOLD, size: 120, snd: 'go' });
    registerSet(S); SETS.push(S);
    exprEv('X', S.go, S.yank, EX.STRAIN); exprEv('O', S.go, S.yank, EX.STRAIN);
    exprEv(other(d.winner), S.yank + 0.05, S.clear, { ...EX.SAD, eye: 0.25 });
    sfx(S.yank - 0.05, 'yank'); sfx(S.end, 'thud');
    for (let q = S.go + 0.2; q < S.yank - 0.2; q += 0.37) sfx(q, 'creak');
    SHAKES.push([S.end, 0.1]);
    if (d.dramatic) CAM.push([S.go, { x: 0, y: 3.6, z: 11.2, tx: 0, ty: 0.8, tz: 0.6 }], [S.yank - 0.2, { x: 0, y: 3.1, z: 9.6, tx: 0, ty: 0.8, tz: 0.6 }], [S.clear, { x: 0, y: 3.4, z: 10.4, tx: 0, ty: 0.85, tz: 0.6 }]);
  });
  const end = SETS[SETS.length - 1].reset + 0.1;
  stations.push({ t0: start - 0.2, t1: end, X: HOME.X, O: HOME.O });
  CAM.push([start + 0.5, { x: 0, y: 3.6, z: 11.2, tx: 0, ty: 0.8, tz: 0.6 }]);
  if (!defs[defs.length - 1].dramatic) CAM.push([end - 0.2, { x: 0, y: 3.6, z: 11.2, tx: 0, ty: 0.8, tz: 0.6 }]);

  const dAt = (t) => {
    for (const S of SETS) {
      if (t < S.start || t > S.reset) continue;
      if (t < S.go) return 0;
      let v = kf(S.keys, t).d;
      if (t < S.yank - 0.1) v += 0.03 * Math.sin(t * 23);
      if (t > S.clear) v *= 1 - sm(seg(t, S.clear, S.reset));
      return v;
    }
    return 0;
  };
  const holdAt = (t) => { for (const S of SETS) if (t >= S.start && t <= S.reset) return sm(seg(t, S.grab, S.grab + 0.6)) * (1 - sm(seg(t, S.clear, S.clear + 0.4))); return 0; };
  camHooks.push((c, t) => { if (t > start && t < end) { const f = 0.6 * dAt(t); c.x += f; c.tx += f; } });

  overlays.push((k, t, P) => {
    if (t < start - 0.2 || t > end) return;
    const S = SETS.find((s) => t >= s.start && t <= s.reset); if (!S) return;
    const hold = holdAt(t), d = dAt(t);
    P.x += d;
    P.armX[0] = lerp(P.armX[0], -0.95, hold); P.armX[1] = lerp(P.armX[1], -0.95, hold);
    P.armZ[0] = lerp(P.armZ[0], 0.25, hold); P.armZ[1] = lerp(P.armZ[1], -0.25, hold);
    const pull = sm(seg(t, S.go, S.go + 0.3)) * (t < S.yank - 0.05 ? 1 : 0);
    P.rotX -= pull * (0.38 + 0.06 * Math.sin(t * 11 + (k === 'X' ? 0 : 2)));
    P.y += pull * 0.04 * Math.abs(Math.sin(t * 13 + (k === 'X' ? 0 : 1)));
    const loser = k !== S.winner, dir = S.winner === 'O' ? 1 : -1;
    if (t > S.yank - 0.05) {
      if (loser) {
        const u = seg(t, S.yank - 0.05, S.yank + 0.35);
        const back = 1 - sm(seg(t, S.clear, S.reset));
        P.x += dir * 0.35 * sm(u) * back; P.y += 0.5 * Math.sin(Math.PI * Math.min(u, 1)) * (u < 1 ? 1 : 0);
        const fp = sm(seg(t, S.yank, S.yank + 0.3)) * back;
        P.rotX += fp * 1.35; P.y += fp * 0.18;
        P.armX[0] = lerp(P.armX[0], -2.4, fp); P.armX[1] = lerp(P.armX[1], -2.4, fp);
      } else {
        P.rotX -= bump(t, S.yank - 0.05, S.yank + 0.6) * 0.55;
      }
    }
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    const S = SETS.find((s) => t >= s.start && t <= s.reset); if (!S) return null;
    if (t > S.yank) return k === S.winner ? camera.position.clone() : new THREE.Vector3(CH[k].root.position.x + (S.winner === 'O' ? 0.5 : -0.5), 0, 0.8);
    return headOf(other(k));
  });
  updates.push((t) => {
    const s = popIn(t, start - 0.1, start + 0.4) * (1 - sm(seg(t, end - 0.3, end + 0.2)));
    tape.visible = s > 0.001; tape.scale.set(1, 1, Math.max(s, 0.0001));
  });
  postUpdates.push((t) => {
    if (ropeMesh) { ropeMesh.geometry.dispose(); scene.remove(ropeMesh); ropeMesh = null; }
    ribbon.visible = false;
    const s = popIn(t, start - 0.1, start + 0.4) * (1 - sm(seg(t, end - 0.3, end + 0.2)));
    if (s <= 0.001) return;
    const grip = (C) => { const a = new THREE.Vector3(), b = new THREE.Vector3(); C.hands[0].getWorldPosition(a); C.hands[1].getWorldPosition(b); return a.add(b).multiplyScalar(0.5); };
    const held = holdAt(t);
    const gx = grip(CH.X), go = grip(CH.O);
    const lx = new THREE.Vector3(CH.X.root.position.x + 0.5, 0.08, 0.6), lo = new THREE.Vector3(CH.O.root.position.x - 0.5, 0.08, 0.6);
    gx.lerpVectors(lx, gx, held); go.lerpVectors(lo, go, held);
    const dir = go.clone().sub(gx).normalize();
    const mid = gx.clone().add(go).multiplyScalar(0.5);
    const S = SETS.find((q) => t >= q.start && t <= q.reset);
    const tension = held * (S && t > S.go && t < S.yank ? 1 : 0.4);
    mid.y = Math.max(0.06, mid.y - lerp(0.25, 0.05, tension));
    const tailX = gx.clone().sub(dir.clone().multiplyScalar(0.55)); tailX.y = Math.max(0.06, tailX.y - 0.35);
    const tailO = go.clone().add(dir.clone().multiplyScalar(0.55)); tailO.y = Math.max(0.06, tailO.y - 0.35);
    const curve = new THREE.CatmullRomCurve3([tailX, gx, mid, go, tailO]);
    ropeMesh = shadowy(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.05 * Math.max(s, 0.01), 8, false), ropeMat)); scene.add(ropeMesh);
    const rc = curve.getPoint(0.5); ribbon.visible = true; ribbon.position.set(rc.x, Math.max(0.2, rc.y - 0.17), rc.z); ribbon.scale.setScalar(Math.max(s, 0.0001)); ribbon.rotation.z = 0.15 * Math.sin(t * 7);
  });
  return { end, sets: SETS };
}
