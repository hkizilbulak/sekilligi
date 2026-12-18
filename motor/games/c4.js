import { THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, easeOutBack, popIn, rnd, sfx, CH, COL,
  overlays, looks, updates, CAM, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, headOf, other, camera } from '../core.js';

const S_ = 0.32, DR = 0.13, BASE = 0.25, Y0 = BASE + 0.12 + S_ / 2, TOP = 2.75, GRAV = 14;
const HOME = { X: { x: -1.85, z: 0.3, ry: 0.3 }, O: { x: 1.85, z: 0.3, ry: -0.3 } };

// defs: [{seq:[[p,c,r],...], win:[[c,r]x4], iv, res, dramatic, label, sub}]
export function c4Game(start, defs, opts = {}) {
  const frame = new THREE.Group(); scene.add(frame);
  {
    const w = 7 * S_ + 0.24, h = 6 * S_ + 0.24;
    const shape = new THREE.Shape(); const rr = 0.1, x0 = -w / 2;
    shape.moveTo(x0 + rr, 0); shape.lineTo(x0 + w - rr, 0); shape.quadraticCurveTo(x0 + w, 0, x0 + w, rr);
    shape.lineTo(x0 + w, h); shape.lineTo(x0, h); shape.lineTo(x0, rr); shape.quadraticCurveTo(x0, 0, x0 + rr, 0);
    for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const hole = new THREE.Path(); hole.absarc((c - 3) * S_, 0.12 + S_ / 2 + r * S_, DR + 0.012, 0, Math.PI * 2, true); shape.holes.push(hole); }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 18 });
    const fm = mat(0xffc93c, 0.4);
    const front = shadowy(new THREE.Mesh(geo, fm)); front.position.set(0, BASE, 0.07); frame.add(front);
    const back = shadowy(new THREE.Mesh(geo, fm)); back.position.set(0, BASE, -0.14); frame.add(back);
    for (const s of [-1, 1]) {
      const post = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.18, h + 0.3, 0.36, 2, 0.06), mat(0xf0a92a, 0.45))); post.position.set(s * (w / 2 + 0.06), BASE + (h + 0.3) / 2 - 0.25, 0); frame.add(post);
      const foot = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.16, 1.1, 2, 0.06), mat(0xf0a92a, 0.45))); foot.position.set(s * (w / 2 + 0.06), 0.08, 0); frame.add(foot);
    }
  }
  const discGeo = new THREE.CylinderGeometry(DR, DR, 0.1, 32);
  const SETS = []; const DISCS = [];
  let t = start;
  defs.forEach((d, si) => {
    const S = { start: t, discs: [], big: !!d.dramatic, mark: null };
    let tm = t + 1.0;
    d.seq.forEach(([p, c, r], i) => {
      const last = i === d.seq.length - 1;
      let gap = d.iv * (0.8 + 0.4 * rnd());
      if (d.dramatic && last) gap += 0.9;
      if (i > 0) tm += gap;
      const fl = 0.36, sy = Y0 + r * S_, tf = Math.sqrt(2 * (TOP - sy) / GRAV);
      const m = new THREE.MeshStandardMaterial({ color: COL[p], roughness: 0.3, emissive: COL[p], emissiveIntensity: 0 });
      const mesh = shadowy(new THREE.Mesh(discGeo, m)); mesh.visible = false; scene.add(mesh);
      const win = d.win.some(([a, b]) => a === c && b === r);
      const D = { p, c, r, ts: tm, fl, sy, tf, land: tm + fl + tf, mesh, m, win, i, S, think: gap > 0.6 ? Math.min(0.5, gap - 0.3) : 0 };
      sfx(tm, 'whoosh', { d: fl }); sfx(D.land, 'clack', { p });
      S.discs.push(D); DISCS.push(D);
    });
    const last = S.discs[S.discs.length - 1];
    S.winner = last.p; S.end = last.land + 0.08; S.clear = S.end + d.res; t = S.clear + 0.75;
    S.dump = S.clear;
    const ln = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.12, 1, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffc21a, emissiveIntensity: 1.5 }));
    const ws = [...d.win].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const pa = new THREE.Vector3((ws[0][0] - 3) * S_, Y0 + ws[0][1] * S_, 0.2), pb = new THREE.Vector3((ws[3][0] - 3) * S_, Y0 + ws[3][1] * S_, 0.2);
    ln.position.copy(pa).add(pb).multiplyScalar(0.5); ln.rotation.set(0, 0, Math.atan2(pb.y - pa.y, pb.x - pa.x) - Math.PI / 2); ln.userData.len = pa.distanceTo(pb) + 0.3;
    ln.visible = false; scene.add(ln); S.line = ln;
    if (d.label !== null) addTitle({ text: d.label || `${(opts.setBase || 0) + si + 1}. SET`, sub: d.sub, a: S.start + 0.05, b: S.start + 1.05, fill: d.dramatic ? GOLD : WHITE, size: d.sub ? 66 : 76 });
    registerSet(S); SETS.push(S);
    sfx(S.dump, 'rattle');
    if (d.dramatic) {
      sfx(last.ts - 1.0, 'drum'); SHAKES.push([S.end, 0.08]);
      exprEv(other(S.winner), S.discs[S.discs.length - 2].land, S.end, EX.WORRY);
      CAM.push([last.ts - 0.9, { x: 0.2, y: 3.1, z: 12.4, tx: 0, ty: 1.25, tz: 0 }], [S.end - 0.05, { x: 0, y: 2.6, z: 10.2, tx: 0, ty: 1.3, tz: 0 }], [S.end + 0.8, { x: 0, y: 2.6, z: 10.2, tx: 0, ty: 1.3, tz: 0 }]);
    }
  });
  const end = SETS[SETS.length - 1].clear + 0.5;
  stations.push({ t0: start - 0.2, t1: end, X: HOME.X, O: HOME.O });
  CAM.push([start + 0.5, { x: 0, y: 3.2, z: 12.8, tx: 0, ty: 1.25, tz: 0 }]);
  if (!defs[defs.length - 1].dramatic) CAM.push([end - 0.3, { x: 0.2, y: 3.1, z: 12.4, tx: 0, ty: 1.25, tz: 0 }]);

  const handPos = (k) => { const h = HOME[k]; return new THREE.Vector3(h.x + (k === 'X' ? 0.55 : -0.55), 1.1, h.z + 0.35); };
  const discPos = (D, t) => {
    const p = new THREE.Vector3(); const colX = (D.c - 3) * S_;
    if (t < D.ts + D.fl) { const u = seg(t, D.ts, D.ts + D.fl); p.lerpVectors(handPos(D.p), new THREE.Vector3(colX, TOP, 0), u); p.y += 4 * 0.7 * u * (1 - u); }
    else { const s = Math.min(t - D.ts - D.fl, D.tf); p.set(colX, TOP - 0.5 * GRAV * s * s, 0); }
    return p;
  };
  updates.push((t) => {
    const s = popIn(t, start - 0.1, start + 0.5) * (1 - sm(seg(t, end - 0.2, end + 0.3))); frame.visible = s > 0.001; frame.scale.setScalar(Math.max(s, 0.0001));
    for (const D of DISCS) {
      const S = D.S;
      if (t < D.ts || t > S.dump + 1.2) { D.mesh.visible = false; continue; }
      D.mesh.visible = true;
      const p = discPos(D, t);
      const sc = t < D.ts + D.fl ? lerp(0.6, 1, sm(seg(t, D.ts, D.ts + D.fl))) : 1;
      const rz = t < D.ts + D.fl ? (1 - seg(t, D.ts, D.ts + D.fl)) * 6 : 0;
      if (t >= D.land) p.y = D.sy + 0.05 * bump(t, D.land, D.land + 0.16);
      if (t > S.dump) { const q = t - S.dump - 0.03 * (6 - D.r); if (q > 0) p.y -= 0.5 * GRAV * q * q; if (p.y < -0.3) D.mesh.visible = false; }
      D.mesh.position.copy(p); D.mesh.scale.setScalar(sc); D.mesh.rotation.set(Math.PI / 2, rz, 0);
      D.m.emissiveIntensity = D.win && t > S.end && t < S.dump ? 0.35 + 0.25 * Math.sin((t - S.end) * 9) : 0;
    }
    for (const S of SETS) {
      const u = seg(t, S.end + 0.05, S.end + 0.4); S.line.visible = u > 0 && t < S.dump;
      S.line.scale.set(1, Math.max(0.001, S.line.userData.len * easeOutBack(u)), 1); S.line.material.emissiveIntensity = 1.2 + 0.4 * Math.sin(t * 9);
    }
  });
  overlays.push((k, t, P) => {
    if (t < start - 0.2 || t > end) return;
    const inner = P.inner, outer = 1 - inner, isX = k === 'X';
    for (const D of DISCS) {
      if (D.p !== k) continue;
      const big = D.S.big && D.i === D.S.discs.length - 1, pre = big ? 0.4 : 0.15;
      if (t > D.ts - pre && t < D.ts) { const u = sm(seg(t, D.ts - pre, D.ts)); P.sy *= 1 - (big ? 0.22 : 0.14) * u; P.armZ[inner] = lerp(P.armZ[inner], isX ? 0.6 : -0.6, u); }
      if (t >= D.ts && t < D.ts + 0.4) { const u = seg(t, D.ts, D.ts + 0.4); P.y += (big ? 0.5 : 0.3) * Math.sin(Math.PI * u); }
      if (t >= D.ts && t < D.ts + 0.75) { const u = seg(t, D.ts, D.ts + 0.75); const a = u < 0.3 ? lerp(0.6, 2.6, sm(u / 0.3)) : lerp(2.6, 0.12, sm((u - 0.3) / 0.7)); P.armZ[inner] = isX ? a : -a; }
      if (D.think > 0) { const th = win01(t, D.ts - D.think - 0.1, D.ts - 0.05, 0.12); P.armX[outer] = lerp(P.armX[outer], -2.2, th); P.armZ[outer] = lerp(P.armZ[outer], isX ? -0.35 : 0.35, th); }
    }
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    for (const S of SETS) {
      if (t < S.start || t > S.clear) continue;
      let tgt = new THREE.Vector3(0, 1.3, 0);
      for (const D of S.discs) {
        if (D.think > 0 && D.p === k && t > D.ts - D.think - 0.1 && t < D.ts - 0.1) { const ph = Math.floor((t - D.ts) * 4); tgt = new THREE.Vector3(((ph * 3 + D.c) % 7 - 3) * S_, Y0 + 2 * S_, 0); break; }
        if (t > D.ts - 0.3 && t < D.land + 0.25) { tgt = discPos(D, Math.min(t, D.land)); break; }
      }
      if (t > S.end + 0.3) tgt = S.winner === k ? camera.position.clone() : new THREE.Vector3(0, 1.3, 0.2);
      return tgt;
    }
    return null;
  });
  return { end, sets: SETS };
}
