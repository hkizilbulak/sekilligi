import * as C from '../core.js';
import { xoxGame } from '../games/xox.js';
import { c4Game } from '../games/c4.js';
import { tugGame } from '../games/tug.js';
import { rpsGame } from '../games/rps.js';
import { penaltyGame } from '../games/penalty.js';
import { C4G } from '../games/c4data.js';
C.setSeed(7777);
C.setupIntro(7, 'BÜYÜK FİNAL');
C.HUD.introRecord = (k) => 'Hafta: 3 galibiyet';
C.addTitle({ text: '5 SET · 5 FARKLI OYUN', a: 3.4, b: 5.0, fill: C.GOLD, size: 54 });
const g1 = xoxGame(C.INTRO, [{ first: 'X', cells: [0, 4, 8, 2, 6, 3, 7], iv: 0.45, res: 1.6, label: '1. SET', sub: 'XOX' }]);
const g2 = c4Game(g1.end + 0.8, [{ seq: C4G[2][0], win: C4G[2][1], iv: 0.36, res: 1.6, label: '2. SET', sub: 'DÖRT TAŞ' }]);
const g3 = tugGame(g2.end + 0.8, [{ winner: 'X', dur: 2.8, res: 1.6, label: '3. SET', sub: 'HALAT ÇEKME' }]);
const g4 = rpsGame(g3.end + 0.8, [{ throws: [['taş', 'taş'], ['taş', 'kağıt']], res: 1.6, label: '4. SET', sub: 'TAŞ-KAĞIT-MAKAS' }]);
const g5 = penaltyGame(g4.end + 0.8, [
  { s: 'X', out: 'over', tx: 0.3, ty: 0.6, dive: -1 },
  { s: 'O', out: 'goal', tx: -0.62, ty: 0.3, dive: 1, drama: true },
], { asSet: { winner: 'O', label: 'SON SET', sub: 'PENALTI · ANİ ÖLÜM' } });
const ls = g5.last;
C.addTitle({ text: 'SKOR 2–2', sub: 'TOMBİ ATARSA ŞAMPİYON', a: ls.Ts - 0.75, b: ls.Ts + 0.1, fill: C.GOLD, size: 64 });
const pod = C.setupPodium({ start: g5.end - 0.3, winner: 'O', mode: 'week', teaser: ['GELECEK HAFTA', 'YENİ RAKİP GELİYOR!'] });
Object.assign(C.HUD, { day: 7, game: 'BÜYÜK FİNAL', score: C.setScoreAt, pop: C.setPop, pips: C.setPips(5), pipsLabel: 'SETLER', weekBefore: { X: 3, O: 3 }, dayResults: ['X', 'O', 'X', 'O', 'X', 'O'] });
C.finalize(pod.END, ['GELECEK HAFTA', 'YENİ RAKİP GELİYOR!']); C.ready();
