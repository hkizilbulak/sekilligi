import * as C from '../core.js';
import { rpsGame } from '../games/rps.js';
C.setSeed(21006);
C.setupIntro(6, 'TAŞ-KAĞIT-MAKAS');
C.HUD.introRecord = (k) => (k === 'X' ? 'Hafta: 3 galibiyet' : 'Hafta: 2 galibiyet');
const g = rpsGame(C.INTRO, [
  { throws: [['taş', 'kağıt']], res: 1.6 },
  { throws: [['makas', 'makas'], ['makas', 'kağıt']], res: 1.6 },
  { throws: [['kağıt', 'taş']], res: 1.6 },
  { throws: [['taş', 'taş'], ['kağıt', 'makas']], res: 1.6 },
  { throws: [['makas', 'makas'], ['taş', 'taş'], ['kağıt', 'kağıt'], ['taş', 'kağıt']], res: 2.3, dramatic: true, label: 'SON SET', sub: 'KARAR ANI' },
]);
const pod = C.setupPodium({ start: g.end - 0.3, winner: 'O', teaser: ['HAFTA 3–3 BERABERE!', 'YARIN: BÜYÜK FİNAL'] });
Object.assign(C.HUD, { day: 6, game: 'TAŞ-KAĞIT-MAKAS', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 3, O: 2 }, dayResults: ['X', 'O', 'X', 'X', 'O'] });
C.finalize(pod.END, ['YARIN BÜYÜK FİNAL!']); C.ready();
