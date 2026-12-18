import * as C from '../core.js';
import { c4Game } from '../games/c4.js';
import { C4W2 } from '../games/c4data_w2.js';
C.setSeed(21005);
C.setupIntro(5, 'DÖRT TAŞ');
C.HUD.introRecord = (k) => (k === 'X' ? 'Hafta: 3 galibiyet' : 'Hafta: 1 galibiyet');
C.addTitle({ text: 'TOMBİ İÇİN', sub: 'KAZAN YA DA BİTİR', a: 3.0, b: 5.0, fill: C.GOLD, size: 56 });
const D = (i) => ({ seq: C4W2[i][0], win: C4W2[i][1] });
const g = c4Game(C.INTRO, [
  { ...D(0), iv: 0.36, res: 1.6 },
  { ...D(1), iv: 0.36, res: 1.5 },
  { ...D(2), iv: 0.36, res: 1.6 },
  { ...D(3), iv: 0.36, res: 1.6 },
  { ...D(4), iv: 0.42, res: 2.3, dramatic: true, label: 'SON SET', sub: 'KARAR ANI' },
]);
const pod = C.setupPodium({ start: g.end - 0.4, winner: 'O', teaser: ['YARIN · GÜN 6', 'TAŞ-KAĞIT-MAKAS'] });
Object.assign(C.HUD, { day: 5, game: 'DÖRT TAŞ', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 3, O: 1 }, dayResults: ['X', 'O', 'X', 'X'] });
C.finalize(pod.END); C.ready();
