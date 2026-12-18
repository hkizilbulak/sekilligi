import * as C from '../core.js';
import { c4Game } from '../games/c4.js';
import { C4G } from '../games/c4data.js';
C.setSeed(2222);
C.setupIntro(2, 'DÖRT TAŞ');
C.HUD.introRecord = (k) => `Hafta: ${k === 'X' ? '1 galibiyet' : '0 galibiyet'}`;
const D = (i) => ({ seq: C4G[i][0], win: C4G[i][1] });
const g = c4Game(C.INTRO, [
  { ...D(0), iv: 0.5, res: 1.9 },
  { ...D(1), iv: 0.4, res: 1.6 },
  { ...D(2), iv: 0.4, res: 1.9 },
  { ...D(3), iv: 0.5, res: 2.3, dramatic: true, label: '4. SET', sub: 'MAÇ SAYISI' },
]);
const pod = C.setupPodium({ start: g.end - 0.4, winner: 'O', teaser: ['YARIN · GÜN 3', 'HALAT ÇEKME'] });
Object.assign(C.HUD, { day: 2, game: 'DÖRT TAŞ', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 1, O: 0 }, dayResults: ['X'] });
C.finalize(pod.END); C.ready();
