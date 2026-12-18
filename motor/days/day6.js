import * as C from '../core.js';
import { bowlingGame } from '../games/bowling.js';
C.setSeed(6666);
C.setupIntro(6, 'BOWLING');
C.HUD.introRecord = (k) => `Hafta: ${k === 'X' ? '3 galibiyet' : '2 galibiyet'}`;
const g = bowlingGame(C.INTRO, [
  { b: 'X', n: 7, xf: 0.13 }, { b: 'O', n: 9, xf: -0.05 },
  { b: 'X', n: 9, xf: 0.06 }, { b: 'O', n: 6, xf: 0.2 },
  { b: 'X', n: 8, xf: -0.1 }, { b: 'O', n: 10, xf: 0.02 },
  { b: 'X', n: 10, xf: 0.03 }, { b: 'O', n: 8, xf: -0.12 },
  { b: 'X', n: 9, xf: 0.08 }, { b: 'O', n: 10, xf: 0.03, wobble: true },
]);
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'O', teaser: ['HAFTA 3–3 BERABERE!', 'YARIN: BÜYÜK FİNAL'] });
Object.assign(C.HUD, { day: 6, game: 'BOWLING', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'FRAME', weekBefore: { X: 3, O: 2 }, dayResults: ['X', 'O', 'X', 'O', 'X'] });
C.finalize(pod.END, ['YARIN BÜYÜK FİNAL!']); C.ready();
