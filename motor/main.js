const q = new URLSearchParams(location.search);
const day = q.get('day') || '1', week = q.get('week') || '1';
const TOMBI = { shape: 'ball', name: 'TOMBİ', tag: 'Yuvarlak, sakin, sinsi', color: 0x1fc2b0, dark: 0x11857a, css: '#1fc2b0', grad: ['#8ff7e8', '#1fc2b0'] };
if (week === '2') {
  window.LEAGUE = {
    week: 2, myst: 'hex',
    X: { shape: 'tri', name: 'SİVRİ', tag: 'Keskin zekâlı, gösterişli', color: 0xa463ff, dark: 0x6b34c4, css: '#a463ff', grad: ['#e2ccff', '#a463ff'], mark: 'S' },
    O: { ...TOMBI, mark: 'T' },
  };
}
import(day === 'trailer' ? './days/trailer.js' : week === '1' ? `./days/day${day}.js` : `./days/w${week}d${day}.js`).catch((e) => console.log('IMPORT ERR', e.message, e.stack));
