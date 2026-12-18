import * as C from '../core.js';
import { xoxGame } from '../games/xox.js';
C.setSeed(21002);
C.setupIntro(2, 'XOX');
C.HUD.introRecord = (k) => (k === 'X' ? 'Hafta: 1 galibiyet' : 'Hafta: 0 galibiyet');
const g = xoxGame(C.INTRO, [
  { first: 'X', cells: [6, 1, 3, 0, 2, 4, 7, 8], iv: 0.45, res: 1.8 },
  { first: 'O', cells: [1, 2, 3, 0, 5, 4, 6, 8], iv: 0.42, res: 1.6 },
  { first: 'X', cells: [0, 3, 1, 2, 6, 5, 8, 4], iv: 0.42, res: 1.8 },
  { first: 'O', cells: [7, 8, 2, 1, 5, 0, 4, 3, 6], iv: 0.6, res: 2.3, dramatic: true, label: '4. SET', sub: 'MAÇ SAYISI' },
]);
const pod = C.setupPodium({ start: g.end - 0.4, winner: 'O', teaser: ['YARIN · GÜN 3', 'BOWLING'] });
Object.assign(C.HUD, { day: 2, game: 'XOX', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 1, O: 0 }, dayResults: ['X'] });
C.finalize(pod.END); C.ready();
