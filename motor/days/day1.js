import * as C from '../core.js';
import { xoxGame } from '../games/xox.js';
C.setSeed(777);
C.setupIntro(1, 'XOX');
const g = xoxGame(C.INTRO, [
  { first: 'X', cells: [4, 1, 0, 8, 6, 3, 2], iv: 0.5, res: 1.9 },
  { first: 'O', cells: [4, 3, 0, 8, 2, 1, 6], iv: 0.4, res: 1.5 },
  { first: 'X', cells: [0, 4, 8, 1, 2, 7], iv: 0.42, res: 1.9 },
  { first: 'O', cells: [1, 4, 7, 0, 8, 6, 2, 3], iv: 0.4, res: 1.9 },
  { first: 'X', cells: [0, 1, 3, 6, 7, 2, 4, 5, 8], iv: 0.62, res: 2.3, dramatic: true, label: 'SON SET', sub: 'KARAR ANI' },
]);
const pod = C.setupPodium({ start: g.end - 0.4, winner: 'X', teaser: ['YARIN · GÜN 2', 'DÖRT TAŞ'] });
Object.assign(C.HUD, { day: 1, game: 'XOX', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 0, O: 0 }, dayResults: [] });
C.finalize(pod.END); C.ready();
