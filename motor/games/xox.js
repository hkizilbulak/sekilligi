import { LEAGUE, THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, easeOutBack, popIn, rnd, sfx, CH, COL, XCOL, OCOL,
  overlays, looks, updates, CAM, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, headOf, other, camera } from '../core.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const BZ = 0.75, BOARD_TOP = 0.16;
const HOME = { X: { x: -1.3, z: -1.6, ry: 0 }, O: { x: 1.3, z: -1.6, ry: 0 } };
const cellPos = (i) => new THREE.Vector3((i % 3) - 1, BOARD_TOP, BZ + Math.floor(i / 3) - 1);

function makeTriPiece(col) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, emissive: col, emissiveIntensity: 0 });
  const t = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 14, 3), m)); t.rotation.x = -Math.PI / 2; t.rotation.z = Math.PI / 2; g.add(t);
  g.userData = { m, half: 0.085 }; return g;
}
function makePiece(slot) {
  const sh = LEAGUE[slot].shape;
  if (sh === 'tri') return makeTriPiece(LEAGUE[slot].color);
  return sh === 'cube' ? makeXPiece(LEAGUE[slot].color) : makeOPiece(LEAGUE[slot].color);
}
function makeXPiece(XCOL) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: XCOL, roughness: 0.35, emissive: XCOL, emissiveIntensity: 0 });
  for (const r of [Math.PI / 4, -Math.PI / 4]) { const b = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.16, 0.2, 3, 0.07), m)); b.rotation.y = r; g.add(b); }
  g.userData = { m, half: 0.08 }; return g;
}
function makeOPiece(OCOL) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: OCOL, roughness: 0.35, emissive: OCOL, emissiveIntensity: 0 });
  const t = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.09, 18, 44), m)); t.rotation.x = Math.PI / 2; g.add(t);
  g.userData = { m, half: 0.09 }; return g;
}

// defs: [{first, cells, iv, res, dramatic, label}]
export function xoxGame(start, defs, opts = {}) {
  const board = new THREE.Group(); board.position.set(0, 0, BZ); scene.add(board);
  {
    const base = shadowy(new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.14, 3.4, 4, 0.06), mat(0xfff8ec, 0.5))); base.position.y = 0.09; board.add(base);
    const lm = mat(0x5e4fa2, 0.4);
    for (const s of [-0.5, 0.5]) {
      const a = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.06, 3.0, 2, 0.03), lm)); a.position.set(s, BOARD_TOP + 0.02, 0); board.add(a);
      const b = shadowy(new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.06, 0.09, 2, 0.03), lm)); b.position.set(0, BOARD_TOP + 0.02, s); board.add(b);
    }
  }
  const ringGeo = new THREE.RingGeometry(0.36, 0.44, 40);
  const SETS = []; const MOVES = [];
  let t = start;
  defs.forEach((d, si) => {
    const S = { start: t, moves: [], big: !!d.dramatic };
    const oth = other(d.first);
    let tm = t + 1.0; const bd = Array(9).fill('');
    d.cells.forEach((c, i) => {
      const p = i % 2 === 0 ? d.first : oth;
      let gap = d.iv * (0.85 + 0.3 * rnd());
      const last = i === d.cells.length - 1;
      if (d.dramatic && last) gap += 0.9;
      if (d.dramatic && i >= d.cells.length - 3) gap += 0.25;
      if (i > 0) tm += gap;
      const think = d.dramatic ? Math.min(0.55, gap * 0.8) : gap > 0.5 ? 0.25 : 0;
      const fl = d.dramatic && last ? 0.6 : Math.min(0.36, d.iv * 0.8);
      const mv = { p, c, ts: tm, fl, land: tm + fl, i, think, S };
      bd[c] = p; S.moves.push(mv); MOVES.push(mv);
      sfx(mv.ts, 'whoosh', { d: fl }); sfx(mv.land, p === 'X' ? 'popX' : 'popO');
      mv.mesh = makePiece(p); mv.mesh.visible = false; scene.add(mv.mesh);
      mv.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      mv.ring.rotation.x = -Math.PI / 2; const cp = cellPos(c); mv.ring.position.set(cp.x, BOARD_TOP + 0.005, cp.z); scene.add(mv.ring);
    });
    const lastMv = S.moves[S.moves.length - 1];
    S.winner = lastMv.p; S.line = LINES.find((l) => l.every((k) => bd[k] === lastMv.p));
    S.end = lastMv.land; S.clear = S.end + d.res; t = S.clear + 0.55;
    const lm = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 1, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffc21a, emissiveIntensity: 1.2, roughness: 0.3 }));
    const a = cellPos(S.line[0]), b = cellPos(S.line[2]);
    lm.position.copy(a).add(b).multiplyScalar(0.5); lm.position.y = BOARD_TOP + 0.22; lm.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); lm.userData.len = a.distanceTo(b) + 0.6;
    lm.visible = false; scene.add(lm); S.lineMesh = lm;
    if (d.label !== null) addTitle({ text: d.label || `${(opts.setBase || 0) + si + 1}. SET`, sub: d.sub, a: S.start + 0.05, b: S.start + 1.05, fill: d.dramatic ? GOLD : WHITE, size: d.sub ? 66 : 76 });
    registerSet(S); SETS.push(S);
    if (d.dramatic) {
      const lastM = S.moves[S.moves.length - 1];
      sfx(lastM.ts - 1.1, 'drum');
      exprEv(other(S.winner), S.moves[S.moves.length - 2].land + 0.1, S.end, EX.WORRY);
      CAM.push([S.start, { x: 0.3, y: 5.2, z: 9.1, tx: 0, ty: 0.85, tz: -0.2 }], [lastM.ts - 0.9, { x: -0.3, y: 5.0, z: 8.7, tx: 0, ty: 0.85, tz: -0.2 }],
        [S.end - 0.05, { x: 0.2, y: 3.9, z: 7.2, tx: 0, ty: 0.75, tz: -0.1 }], [S.end + 0.6, { x: 0.2, y: 3.9, z: 7.2, tx: 0, ty: 0.75, tz: -0.1 }]);
      SHAKES.push([S.end, 0.1]);
    }
  });
  const end = SETS[SETS.length - 1].clear + 0.2;
  stations.push({ t0: start - 0.6, t1: end, X: HOME.X, O: HOME.O });
  CAM.push([start + 0.6, { x: 0, y: 5.3, z: 9.3, tx: 0, ty: 0.85, tz: -0.2 }]);
  if (!defs[defs.length - 1].dramatic) CAM.push([end - 0.3, { x: 0.3, y: 5.2, z: 9.1, tx: 0, ty: 0.85, tz: -0.2 }]);

  const handPos = (k) => { const h = HOME[k]; return new THREE.Vector3(h.x + (k === 'X' ? 0.55 : -0.55), 1.05, h.z + 0.55); };
  updates.push((t) => {
    const s = popIn(t, start - 0.2, start + 0.35) * (1 - sm(seg(t, end - 0.1, end + 0.35))); board.visible = s > 0.001; board.scale.setScalar(Math.max(s, 0.0001));
    for (const mv of MOVES) {
      const S = mv.S, g = mv.mesh;
      if (t < mv.ts || t > S.clear + 0.9) { g.visible = false; mv.ring.material.opacity = 0; continue; }
      g.visible = true;
      const endP = cellPos(mv.c); endP.y += g.userData.half;
      const u = seg(t, mv.ts, mv.land);
      let s = 1, sx = 1, sy = 1, ry = 0;
      if (u < 1) {
        g.position.lerpVectors(handPos(mv.p), endP, u); g.position.y += 4 * (mv.fl > 0.5 ? 1.8 : 1.2) * u * (1 - u);
        ry = (1 - u) * Math.PI * 2 * (mv.p === 'X' ? 1 : -1); s = lerp(0.55, 1, sm(u));
      } else { g.position.copy(endP); const v = seg(t, mv.land, mv.land + 0.32); const q = Math.sin(Math.PI * v) * (1 - v); sy = 1 - 0.45 * q; sx = 1 + 0.25 * q; }
      { const v = seg(t, mv.land, mv.land + 0.4); mv.ring.material.opacity = v > 0 && v < 1 ? 0.75 * (1 - v) : 0; mv.ring.scale.setScalar(0.6 + 1.3 * v); }
      if (t > S.clear) { const v = seg(t, S.clear + 0.04 * mv.i, S.clear + 0.04 * mv.i + 0.38); g.position.y += 1.6 * v * v; s *= 1 - sm(v); ry += v * 5; if (v >= 1) g.visible = false; }
      g.scale.set(Math.max(s * sx, 0.0001), Math.max(s * sy, 0.0001), Math.max(s * sx, 0.0001)); g.rotation.y = ry;
      g.userData.m.emissiveIntensity = t > S.end && S.line.includes(mv.c) && mv.p === S.winner && t < S.clear ? 0.35 + 0.25 * Math.sin((t - S.end) * 9) : 0;
    }
    for (const S of SETS) {
      const m = S.lineMesh; const u = seg(t, S.end + 0.05, S.end + 0.4); const o = 1 - sm(seg(t, S.clear, S.clear + 0.3));
      m.visible = u > 0 && o > 0.01; m.scale.set(o, o, Math.max(0.001, easeOutBack(u) * m.userData.len * o)); m.material.emissiveIntensity = 1.0 + 0.4 * Math.sin(t * 9);
    }
  });
  overlays.push((k, t, P) => {
    if (t < start - 0.6 || t > end) return;
    const inner = P.inner, outer = 1 - inner;
    for (const mv of MOVES) {
      if (mv.p !== k) continue;
      const big = mv.S.big && mv.i === mv.S.moves.length - 1; const pre = big ? 0.45 : 0.15;
      if (t > mv.ts - pre && t < mv.ts) { const u = seg(t, mv.ts - pre, mv.ts); P.sy *= 1 - (big ? 0.22 : 0.15) * sm(u); P.armX[inner] = lerp(0, 0.8, sm(u)); }
      if (t >= mv.ts && t < mv.ts + 0.38) { const u = seg(t, mv.ts, mv.ts + 0.38); P.y += (big ? 0.5 : 0.3) * Math.sin(Math.PI * u); P.sy *= 1 + 0.12 * Math.sin(Math.PI * u); }
      if (t >= mv.ts && t < mv.ts + 0.7) { const u = seg(t, mv.ts, mv.ts + 0.7); P.armX[inner] = u < 0.25 ? lerp(0.8, -1.8, sm(u / 0.25)) : lerp(-1.8, 0, sm((u - 0.25) / 0.75)); }
      if (mv.think > 0) { const th = win01(t, mv.ts - mv.think - 0.15, mv.ts - 0.05, 0.12); P.armX[outer] = lerp(P.armX[outer], -2.2, th); P.armZ[outer] = lerp(P.armZ[outer], k === 'X' ? -0.35 : 0.35, th); P.rotZ += th * 0.08 * (k === 'X' ? 1 : -1); }
    }
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    for (const S of SETS) {
      if (t < S.start || t > S.clear) continue;
      let tgt = new THREE.Vector3(0, BOARD_TOP, BZ);
      for (const mv of S.moves) {
        if (mv.think > 0 && mv.p === k && t > mv.ts - mv.think - 0.15 && t < mv.ts - 0.1) { const ph = Math.floor((t - (mv.ts - mv.think)) * 5) + mv.c * 3; tgt = cellPos((ph * 5 + 2) % 9); break; }
        if (t > mv.ts - 0.3 && t < mv.land + 0.35) { tgt = cellPos(mv.c); break; }
      }
      if (t > S.end + 0.3) tgt = S.winner === k ? camera.position.clone() : (S.idx % 2 ? headOf(other(k)) : new THREE.Vector3(0, BOARD_TOP, BZ));
      return tgt;
    }
    return null;
  });
  return { end, sets: SETS };
}
