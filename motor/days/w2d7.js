import * as C from '../core.js';
import { xoxGame } from '../games/xox.js';
import { c4Game } from '../games/c4.js';
import { tugGame } from '../games/tug.js';
import { rpsGame } from '../games/rps.js';
import { penaltyGame } from '../games/penalty.js';
import { C4W2 } from '../games/c4data_w2.js';
C.setSeed(21007);
C.setupIntro(7, 'BÜYÜK FİNAL');
C.HUD.introRecord = (k) => 'Hafta: 3 galibiyet';
C.addTitle({ text: '5 SET · 5 FARKLI OYUN', a: 3.4, b: 5.0, fill: C.GOLD, size: 54 });
const g1 = rpsGame(C.INTRO, [{ throws: [['kağıt', 'taş']], res: 1.6, label: '1. SET', sub: 'TAŞ-KAĞIT-MAKAS' }]);
const g2 = xoxGame(g1.end + 0.8, [{ first: 'X', cells: [2, 7, 1, 0, 3, 8, 4, 6], iv: 0.42, res: 1.6, label: '2. SET', sub: 'XOX' }]);
const g3 = c4Game(g2.end + 0.8, [{ seq: C4W2[5][0], win: C4W2[5][1], iv: 0.38, res: 1.6, label: '3. SET', sub: 'DÖRT TAŞ' }]);
const g4 = penaltyGame(g3.end + 0.8, [
  { s: 'X', out: 'save', tx: 0.5, ty: 0.35, dive: 1 },
  { s: 'O', out: 'goal', tx: -0.6, ty: 0.55, dive: 1 },
], { asSet: { winner: 'O', label: '4. SET', sub: 'PENALTI' } });
const g5 = tugGame(g4.end + 0.8, [{ winner: 'X', dur: 5.0, res: 2.3, dramatic: true, label: 'SON SET', sub: 'HALAT ÇEKME' }]);
C.addTitle({ text: 'SKOR 2–2', sub: 'KAZANAN ŞAMPİYON', a: g5.sets[0].start + 1.0, b: g5.sets[0].go - 0.1, fill: C.GOLD, size: 60 });
const pod = C.setupPodium({ start: g5.end - 0.3, winner: 'X', mode: 'week', teaser: ['GELECEK HAFTA', 'YENİ RAKİP GELİYOR!'] });
Object.assign(C.HUD, { day: 7, game: 'BÜYÜK FİNAL', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 3, O: 3 }, dayResults: ['X', 'O', 'X', 'X', 'O', 'O'] });
C.finalize(pod.END, ['GELECEK HAFTA', 'YENİ RAKİP GELİYOR!']); C.ready();
