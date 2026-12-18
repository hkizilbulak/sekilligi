import * as C from '../core.js';
import { bowlingGame } from '../games/bowling.js';
C.setSeed(21003);
C.setupIntro(3, 'BOWLING');
C.HUD.introRecord = (k) => 'Hafta: 1 galibiyet';
const g = bowlingGame(C.INTRO, [
  { b: 'X', n: 9, xf: 0.07 }, { b: 'O', n: 8, xf: -0.1 },
  { b: 'X', n: 7, xf: 0.16 }, { b: 'O', n: 10, xf: 0.02 },
  { b: 'X', n: 10, xf: -0.02 }, { b: 'O', n: 9, xf: 0.08 },
  { b: 'X', n: 8, xf: -0.12 }, { b: 'O', n: 9, xf: 0.05 },
  { b: 'X', n: 9, xf: 0.06 }, { b: 'O', n: 8, xf: -0.09, wobbleStand: true },
]);
C.addTitle({ text: 'LOBUT DÜŞERSE', sub: 'BERABERE!', a: g.last.impact + 0.15, b: g.last.impact + 1.0, fill: C.GOLD, size: 60 });
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'X', teaser: ['YARIN · GÜN 4', 'HALAT ÇEKME'] });
Object.assign(C.HUD, { day: 3, game: 'BOWLING', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'FRAME', weekBefore: { X: 1, O: 1 }, dayResults: ['X', 'O'] });
C.finalize(pod.END); C.ready();
