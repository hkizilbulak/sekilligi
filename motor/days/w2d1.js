import * as C from '../core.js';
import { penaltyGame } from '../games/penalty.js';
C.setSeed(21001);
C.setupIntro(1, 'PENALTI');
C.HUD.introRecord = (k) => (k === 'X' ? 'YENİ RAKİP' : '1. hafta şampiyonu');
C.addTitle({ text: 'ŞAMPİYON', sub: 'YENİ RAKİBİYLE', a: 3.0, b: 5.0, fill: C.GOLD, size: 56 });
const shots = [
  { s: 'X', out: 'goal', tx: -0.6, ty: 0.4, dive: 1 }, { s: 'O', out: 'goal', tx: 0.55, ty: 0.3, dive: -1 },
  { s: 'X', out: 'goal', tx: 0.62, ty: 0.65, dive: -1 }, { s: 'O', out: 'save', tx: -0.5, ty: 0.35, dive: -1 },
  { s: 'X', out: 'post', tx: -0.9, ty: 0.5, dive: 1 }, { s: 'O', out: 'goal', tx: -0.65, ty: 0.6, dive: 1 },
  { s: 'X', out: 'goal', tx: 0.4, ty: 0.25, dive: -1 }, { s: 'O', out: 'over', tx: 0.3, ty: 0.6, dive: -1 },
  { s: 'X', out: 'goal', tx: -0.55, ty: 0.7, dive: 1, drama: true },
];
const g = penaltyGame(C.INTRO, shots);
const ls = g.last;
C.addTitle({ text: 'SON ŞUT', sub: 'SİVRİ ATARSA BİTER', a: ls.Ts - 0.75, b: ls.Ts + 0.1, fill: C.GOLD, size: 70 });
C.addTitle({ text: 'SİVRİ', sub: 'İLK GÜNÜ ALDI!', a: ls.react + 1.35, b: ls.done + 0.6, fill: C.COLFILL.X, size: 66 });
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'X', teaser: ['YARIN · GÜN 2', 'XOX'] });
const scoreAt = (t) => { let s = { X: 0, O: 0 }; for (const S of g.shots) if (t >= S.react) s = S.score; return s; };
const popAt = (k, t) => { let p = 0; for (const S of g.shots) if (S.s === k && S.out === 'goal') p = Math.max(p, C.bump(t, S.react, S.react + 0.45)); return p; };
const pips = (t) => {
  const rows = { X: [], O: [] };
  for (const S of g.shots) { const done = t >= S.react; const cur = t >= S.Ts - 0.2 && !done; rows[S.s].push(done ? { col: S.out === 'goal' ? C.CSS[S.s] : 'rgba(120,110,150,0.55)', mark: S.out === 'goal' ? '' : '×' } : { cur }); }
  while (rows.O.length < 5) rows.O.push({}); while (rows.X.length < 5) rows.X.push({});
  return [...rows.X, ...rows.O];
};
Object.assign(C.HUD, { day: 1, game: 'PENALTI', score: scoreAt, pop: popAt, pips, pipRows: 2, rowLabels: ['X', 'O'], weekBefore: { X: 0, O: 0 }, dayResults: [] });
C.finalize(pod.END); C.ready();
