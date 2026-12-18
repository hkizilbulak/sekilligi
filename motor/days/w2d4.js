import * as C from '../core.js';
import { tugGame } from '../games/tug.js';
C.setSeed(21004);
C.setupIntro(4, 'HALAT ÇEKME');
C.HUD.introRecord = (k) => (k === 'X' ? 'Hafta: 2 galibiyet' : 'Hafta: 1 galibiyet');
const g = tugGame(C.INTRO, [
  { winner: 'X', dur: 2.4, res: 1.7 },
  { winner: 'O', dur: 3.2, res: 1.7 },
  { winner: 'X', dur: 2.6, res: 1.7 },
  { winner: 'X', dur: 4.8, res: 2.3, dramatic: true, label: '4. SET', sub: 'MAÇ SAYISI' },
]);
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'X', teaser: ['YARIN · GÜN 5', 'DÖRT TAŞ'] });
Object.assign(C.HUD, { day: 4, game: 'HALAT ÇEKME', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 2, O: 1 }, dayResults: ['X', 'O', 'X'] });
C.finalize(pod.END); C.ready();
