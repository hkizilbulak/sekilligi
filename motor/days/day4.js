import * as C from '../core.js';
import { rpsGame } from '../games/rps.js';
C.setSeed(4444);
C.setupIntro(4, 'TAŞ-KAĞIT-MAKAS');
C.HUD.introRecord = (k) => `Hafta: ${k === 'X' ? '2 galibiyet' : '1 galibiyet'}`;
const g = rpsGame(C.INTRO, [
  { throws: [['makas', 'makas'], ['makas', 'makas'], ['makas', 'makas'], ['makas', 'taş']], res: 1.8 },
  { throws: [['taş', 'taş'], ['kağıt', 'taş']], res: 1.6 },
  { throws: [['kağıt', 'kağıt'], ['kağıt', 'makas']], res: 1.8 },
  { throws: [['taş', 'taş'], ['makas', 'makas'], ['taş', 'kağıt']], res: 2.3, dramatic: true, label: '4. SET', sub: 'MAÇ SAYISI' },
]);
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'O', teaser: ['YARIN · GÜN 5', 'PENALTI'] });
Object.assign(C.HUD, { day: 4, game: 'TAŞ-KAĞIT-MAKAS', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 2, O: 1 }, dayResults: ['X', 'O', 'X'] });
C.finalize(pod.END); C.ready();
