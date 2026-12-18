import * as C from '../core.js';
import { tugGame } from '../games/tug.js';
C.setSeed(3333);
C.setupIntro(3, 'HALAT ÇEKME');
C.HUD.introRecord = (k) => 'Hafta: 1 galibiyet';
const g = tugGame(C.INTRO, [
  { winner: 'X', dur: 2.6, res: 1.7 },
  { winner: 'X', dur: 2.2, res: 1.5 },
  { winner: 'O', dur: 3.0, res: 1.7 },
  { winner: 'O', dur: 2.6, res: 1.7 },
  { winner: 'X', dur: 4.6, res: 2.2, dramatic: true, label: 'SON SET', sub: 'KARAR ANI' },
]);
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'X', teaser: ['YARIN · GÜN 4', 'TAŞ-KAĞIT-MAKAS'] });
Object.assign(C.HUD, { day: 3, game: 'HALAT ÇEKME', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 1, O: 1 }, dayResults: ['X', 'O'] });
C.finalize(pod.END); C.ready();
