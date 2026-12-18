import { THREE, RoundedBoxGeometry, scene, mat, shadowy, seg, sm, lerp, bump, win01, easeOutBack, popIn, rnd, sfx, CH, CSS, NAMES,
  overlays, looks, updates, CAM, camHooks, SHAKES, stations, registerSet, addTitle, exprEv, EX, GOLD, WHITE, COLFILL, headOf, other, camera } from '../core.js';

const GZ = -1.7, GW = 1.9, GH = 0.95, SPOT = 1.0, BR = 0.11;
const NEUTRAL = { X: { x: -0.75, z: 1.6, ry: 0 }, O: { x: 0.75, z: 1.6, ry: 0 } };

function netTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function ballTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1b1830';
  const pts = [[32, 30], [96, 64], [160, 30], [224, 64], [32, 98], [160, 98], [96, 8], [224, 8], [96, 120], [224, 120]];
  for (const [x, y] of pts) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 18); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// shots: [{s:'X'|'O', out:'goal'|'save'|'post'|'over', tx, ty, dive}]   opts: {asSet:{winner,label,sub}}
export function penaltyGame(start, shots, opts = {}) {
  const pitch = new THREE.Group(); scene.add(pitch);
  {
    const grass = shadowy(new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.03, 4.9, 2, 0.01), mat(0x2f9e5a, 0.9))); grass.position.set(0, 0.03, -0.05); pitch.add(grass);
    for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.005, 0.41), mat(0x39ad66, 0.9)); st.position.set(0, 0.047, -2.2 + i * 0.82); pitch.add(st); }
    const lm = mat(0xffffff, 0.6);
    const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.01, d), lm); m.position.set(x, 0.052, z); pitch.add(m); };
    line(3.6, 0.04, 0, GZ); line(2.8, 0.04, 0, GZ + 1.3); line(0.04, 1.3, -1.4, GZ + 0.65); line(0.04, 1.3, 1.4, GZ + 0.65);
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 16), lm); spot.position.set(0, 0.053, SPOT); pitch.add(spot);
    const pm = mat(0xffffff, 0.3);
    for (const s of [-1, 1]) {
      const post = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, GH, 16), pm)); post.position.set(s * GW / 2, GH / 2 + 0.05, GZ); pitch.add(post);
      const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, GH * 0.7, 8), pm); bp.position.set(s * GW / 2, GH * 0.35 + 0.05, GZ - 0.5); pitch.add(bp);
    }
    const bar = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, GW + 0.09, 16), pm)); bar.rotation.z = Math.PI / 2; bar.position.set(0, GH + 0.05, GZ); pitch.add(bar);
  }
  const nt = netTex();
  const netMat = new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.7 });
  const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH * 0.7, 8, 4), netMat); nt.repeat.set(6, 3);
  netBack.position.set(0, GH * 0.35 + 0.05, GZ - 0.5); pitch.add(netBack);
  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GW, 0.56), netMat); netTop.position.set(0, GH * 0.85 + 0.05, GZ - 0.25); netTop.rotation.x = Math.PI / 2 - 0.55; pitch.add(netTop);
  for (const s of [-1, 1]) { const ns = new THREE.Mesh(new THREE.PlaneGeometry(0.5, GH), netMat); ns.position.set(s * GW / 2, GH / 2 + 0.05, GZ - 0.25); ns.rotation.y = Math.PI / 2; pitch.add(ns); }
  const ball = shadowy(new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.4 }))); scene.add(ball);

  const SH = []; let t = start + 1.2; const goals = { X: 0, O: 0 };
  shots.forEach((d, i) => {
    const s = d.s, k = other(s);
    const Ts = t; const kick = Ts + 0.8, arrive = kick + 0.45, react = arrive + 0.1;
    const dive = d.dive ?? (d.out === 'save' ? Math.sign(d.tx) : (rnd() < 0.5 ? -1 : 1) * (d.out === 'goal' ? -Math.sign(d.tx || 1) : 1));
    const S = { ...d, i, k, Ts, kick, arrive, react, dive, done: Ts + 2.7 };
    if (d.out === 'goal') goals[s]++;
    S.score = { ...goals };
    sfx(Ts + 0.15, 'whistle'); sfx(kick, 'kick');
    if (d.out === 'goal') { sfx(arrive, 'net'); sfx(arrive + 0.05, 'crowd'); addTitle({ text: 'GOL!', a: react, b: react + 1.3, fill: COLFILL[s], size: 130, snd: 'none' }); exprEv(s, react, S.done, EX.HAPPY); exprEv(k, react, S.done, EX.ANNOY); }
    if (d.out === 'save') { sfx(arrive - 0.05, 'save'); addTitle({ text: 'KURTARDI!', sub: NAMES[k], a: react, b: react + 1.3, fill: COLFILL[k], size: 66, snd: 'aww' }); exprEv(k, react, S.done, EX.HAPPY); exprEv(s, react, S.done, EX.SAD); }
    if (d.out === 'post') { sfx(arrive - 0.05, 'post'); addTitle({ text: 'DİREK!', a: react, b: react + 1.3, fill: GOLD, size: 120, snd: 'aww' }); exprEv(s, react, S.done, EX.SAD); exprEv(k, react, S.done, EX.SMUG); }
    if (d.out === 'over') { addTitle({ text: 'AUT!', a: react, b: react + 1.3, fill: WHITE, size: 120, snd: 'aww' }); exprEv(s, react, S.done, EX.SAD); exprEv(k, react, S.done, EX.SMUG); }
    exprEv(s, Ts, kick + 0.1, EX.FOCUS); exprEv(k, Ts, arrive, EX.WORRY);
    SH.push(S); t = Ts + 3.4;
    if (d.drama) { sfx(Ts - 0.3, 'drum'); SHAKES.push([arrive, 0.08]); }
  });
  const last = SH[SH.length - 1];
  const end = last.done + 0.7;
  stations.push({ t0: start - 0.2, t1: end, X: NEUTRAL.X, O: NEUTRAL.O });
  CAM.push([start + 0.4, { x: 0.3, y: 4.2, z: 7.0, tx: 0, ty: 0.35, tz: -0.7 }], [end - 0.2, { x: 0.3, y: 4.2, z: 7.0, tx: 0, ty: 0.35, tz: -0.7 }]);
  for (const S of SH) { if (S.drama) CAM.push([S.Ts, { x: 0.3, y: 4.2, z: 7.0, tx: 0, ty: 0.35, tz: -0.7 }], [S.arrive, { x: 0.6, y: 3.5, z: 5.6, tx: 0.25, ty: 0.45, tz: -1.4 }], [S.done - 0.3, { x: 0.6, y: 3.5, z: 5.6, tx: 0.25, ty: 0.45, tz: -1.4 }]); }
  if (opts.asSet) {
    const Sset = { start: start, end: last.react, clear: last.done, winner: opts.asSet.winner, celebrate: false, big: true, resultText: null };
    registerSet(Sset);
    if (opts.asSet.label) addTitle({ text: opts.asSet.label, sub: opts.asSet.sub, a: start + 0.05, b: start + 1.05, fill: GOLD, size: 66 });
  }

  const role = (k, S) => (S.s === k ? 'shooter' : 'keeper');
  const rolePos = (r, S, t) => {
    if (r === 'keeper') return { x: 0, z: GZ + 0.3, ry: 0 };
    const u = sm(seg(t, S.Ts + 0.2, S.kick));
    return { x: lerp(-0.8, -0.28, u), z: lerp(SPOT + 0.95, SPOT + 0.32, u), ry: Math.PI - 0.5 };
  };
  const shotAt = (t) => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].Ts - 0.8) return SH[i]; return null; };
  const ballPos = (S, t) => {
    const p0 = new THREE.Vector3(0, BR + 0.05, SPOT);
    if (t < S.kick) return p0;
    const tgt = new THREE.Vector3(S.out === 'post' ? Math.sign(S.tx) * (GW / 2 - 0.02) : S.tx, S.out === 'over' ? GH + 0.35 : S.ty, GZ);
    if (t < S.arrive) { const u = seg(t, S.kick, S.arrive); const p = p0.clone().lerp(tgt, u); p.y += 0.25 * Math.sin(Math.PI * u); return p; }
    const q = t - S.arrive;
    if (S.out === 'goal') { const u = seg(q, 0, 0.25); const p = tgt.clone(); p.z = lerp(GZ, GZ - 0.45, sm(u)); p.y = Math.max(BR + 0.05, tgt.y - 2.5 * Math.max(0, q - 0.15) ** 2 * 4); return p; }
    if (S.out === 'over') { const p = tgt.clone(); p.z -= q * 3; p.y += q * 1.2; return p; }
    const dir = S.out === 'save' ? new THREE.Vector3(S.dive * 1.2, 0, 1.3) : new THREE.Vector3(Math.sign(S.tx) * 1.6, 0, 1.0);
    const u = Math.min(q, 0.8); const p = tgt.clone().add(dir.clone().multiplyScalar(u * 1.2));
    p.y = Math.max(BR + 0.05, tgt.y + 1.2 * u - 4.5 * u * u); return p;
  };
  updates.push((t) => {
    const s = popIn(t, start - 0.1, start + 0.5) * (1 - sm(seg(t, end - 0.2, end + 0.3))); pitch.visible = s > 0.001; pitch.scale.setScalar(Math.max(s, 0.0001));
    const S = shotAt(t);
    if (!S || t > end - 0.3) { ball.visible = false; return; }
    ball.visible = t > S.Ts - 0.2 && t < S.done + 0.2 && !(S.out === 'over' && t > S.arrive + 0.6);
    ball.position.copy(ballPos(S, t)); ball.scale.setScalar(Math.min(1, Math.max(0.001, seg(t, S.Ts - 0.2, S.Ts)) * (1 - seg(t, S.done, S.done + 0.2))) || 0.001);
    ball.rotation.x = -(t - S.kick) * 14 * (t > S.kick ? 1 : 0);
    // net bulge
    const nb = S.out === 'goal' ? bump(t, S.arrive, S.arrive + 0.5) : 0; netBack.position.z = GZ - 0.5 - 0.2 * nb;
  });
  overlays.push((k, t, P) => {
    if (t < start - 0.2 || t > end) return;
    const S = shotAt(t); if (!S) return;
    const r = role(k, S); const cur = rolePos(r, S, t);
    // transition from previous role (or neutral) into this role
    const prevS = SH[S.i - 1];
    const fromP = prevS ? rolePos(role(k, prevS), prevS, prevS.done) : NEUTRAL[k];
    const u = seg(t, S.Ts - 0.75, S.Ts - 0.05);
    let x = lerp(fromP.x, cur.x, sm(u)) + Math.sin(Math.PI * u) * 0.65 * (k === 'X' ? -1 : 1), z = lerp(fromP.z, cur.z, sm(u));
    let ry = lerp(prevS ? (role(k, prevS) === 'shooter' ? 0 : 0) : 0, cur.ry, sm(u));
    P.y += u > 0 && u < 1 ? 0.28 * Math.abs(Math.sin(Math.PI * u * 3)) : 0;
    // back to neutral at the end
    if (S === last && t > last.done) { const v = seg(t, last.done, last.done + 0.6); x = lerp(x, NEUTRAL[k].x, sm(v)); z = lerp(z, NEUTRAL[k].z, sm(v)); ry = lerp(ry, 0, sm(v)); P.y += 0.28 * Math.abs(Math.sin(Math.PI * v * 2)) * (v < 1 ? 1 : 0); }
    if (r === 'shooter') {
      if (t > S.Ts + 0.2 && t < S.kick) { P.y += 0.08 * Math.abs(Math.sin((t - S.Ts) * 18)); P.rotX += 0.15; }
      if (t >= S.kick - 0.08 && t < S.kick + 0.35) { const b = bump(t, S.kick - 0.08, S.kick + 0.35); P.rotX += 0.35 * b; P.y += 0.15 * b; }
      if (t > S.react - 0.1) {
        const turn = sm(seg(t, S.react - 0.1, S.react + 0.35)); ry = lerp(ry, 0, turn);
        if (S.out === 'goal') { const f = win01(t, S.react, S.done, 0.2); P.y += Math.abs(Math.sin(Math.PI * (t - S.react) * 2.3)) * 0.4 * f; P.armZ[0] = lerp(P.armZ[0], -2.6, f); P.armZ[1] = lerp(P.armZ[1], 2.6, f); }
        else { const f = win01(t, S.react, S.done, 0.2); P.armX[0] = lerp(P.armX[0], -2.7, f); P.armX[1] = lerp(P.armX[1], -2.7, f); P.armZ[0] = lerp(P.armZ[0], 0.5, f); P.armZ[1] = lerp(P.armZ[1], -0.5, f); P.rotX += 0.15 * f; }
      }
    } else {
      // keeper: crouch & sway, then dive
      const ready = sm(seg(t, S.Ts - 0.1, S.Ts + 0.3));
      P.sy *= 1 - 0.1 * ready; P.armZ[0] = lerp(P.armZ[0], -1.1, ready); P.armZ[1] = lerp(P.armZ[1], 1.1, ready);
      if (t < S.kick) x += 0.1 * Math.sin((t - S.Ts) * 7) * ready;
      const dv = sm(seg(t, S.kick + 0.03, S.kick + 0.4));
      const up = 1 - sm(seg(t, S.done - 0.9, S.done - 0.4));
      x += S.dive * 0.7 * dv * up; P.rotZ += -S.dive * 1.25 * dv * up; P.y += 0.3 * bump(t, S.kick + 0.03, S.kick + 0.5) + 0.12 * dv * up;
      if (dv > 0) { P.armZ[0] = lerp(P.armZ[0], -2.6, dv * up); P.armZ[1] = lerp(P.armZ[1], 2.6, dv * up); }
      if (t > S.react && S.out !== 'goal') { const f = win01(t, S.done - 0.4, S.done + 0.6, 0.2); P.y += Math.abs(Math.sin(Math.PI * (t - S.done) * 2.3)) * 0.3 * f; }
    }
    P.x = x; P.z = z; P.rotY = ry;
  });
  looks.push((k, t) => {
    if (t < start || t > end) return null;
    const S = shotAt(t); if (!S) return null;
    if (t > S.Ts && t < S.react + 0.3) return ball.position.clone();
    if (t >= S.react + 0.3) return S.s === k ? camera.position.clone() : headOf(S.s);
    return null;
  });
  return { end, shots: SH, last };
}
