#!/usr/bin/env python3
"""Şekil Ligi – yayın kural motoru.

Bölüm listesinden (bolumler.yaml) ve kurallardan (config.json) her bölümün
YouTube / Instagram / TikTok paylaşım zamanını ve metinlerini üretir; Buffer'ın
"kanal başına en fazla 10 planlı paylaşım" sınırını gözeterek o an Buffer'a
eklenmesi gereken paylaşımları listeler. Buffer'a ekleme işini zamanlanmış
görev (Claude + Buffer bağlayıcısı) yapar ve sonucu `isaretle` ile kaydeder.

Kullanım:
  python3 yayin.py takvim                     # tüm yayın planı
  python3 yayin.py metin h1g1                 # bir bölümün paylaşım metinleri
  python3 yayin.py dogrula                    # kuralları denetle (dosya, süre, başlık uzunluğu, çakışma)
  python3 yayin.py siradaki [--simdi ISO] [--buffer posts.json]  # Buffer'a şimdi eklenecek paylaşımlar (JSON)
  python3 yayin.py isaretle h1g1 youtube POST_ID [--asset ASSET_ID] [--durum planlandi|yayinlandi|hata]
  python3 yayin.py durum                      # planlanan / yayınlanan özet
"""
import argparse
import datetime as dt
import json
import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent
TZ = dt.timezone(dt.timedelta(hours=3))  # İstanbul (yaz saati yok)
PLATFORMLAR = ('youtube', 'instagram', 'tiktok')
KADRO = {1: '🟥 KÜPO vs 🟢 TOMBİ', 2: '🟢 TOMBİ vs 🔺 SİVRİ'}
DURUM_YOLU = KOK / 'yayin' / 'durum.json'
LOG_YOLU = KOK / 'episodes' / 'log.md'


def ayar():
    return json.loads((KOK / 'config.json').read_text(encoding='utf-8'))


def bolumler():
    import yaml
    return yaml.safe_load((KOK / 'bolumler.yaml').read_text(encoding='utf-8'))


def durum_oku():
    if DURUM_YOLU.exists():
        return json.loads(DURUM_YOLU.read_text(encoding='utf-8'))
    return {'gonderiler': {}, 'assetler': {}}


def durum_yaz(d):
    DURUM_YOLU.parent.mkdir(parents=True, exist_ok=True)
    DURUM_YOLU.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


# ---------------------------------------------------------------- kurallar
def yayin_gunu(sira, b, cfg):
    """Kural 1: tanıtım başlangıç günü; bölümler başlangıçtan itibaren günde bir."""
    bas = dt.date.fromisoformat(cfg['kurallar']['baslangic'])
    if b.get('tanitim'):
        return bas
    onceki = sum(1 for x in sira if not x.get('tanitim'))
    return bas + dt.timedelta(days=onceki // cfg['kurallar']['gunde_bolum'])


def saatler(gun, b, cfg):
    """Kural 2: hafta içi / hafta sonu / tanıtım saatleri (İstanbul)."""
    tur = 'tanitim' if b.get('tanitim') else ('weekend' if gun.weekday() >= 5 else 'weekday')
    s = cfg['schedule_istanbul'][tur]
    out = {}
    for p in PLATFORMLAR:
        hh, mm = map(int, s[p].split(':'))
        out[p] = dt.datetime(gun.year, gun.month, gun.day, hh, mm, tzinfo=TZ)
    return out


def metinler(b, cfg):
    """Kural 3: platform metinleri ve uzunluk sınırları."""
    hs = cfg['hashtags']
    etiket = f"#{b['oyun'].lower().replace(' ', '').replace('-', '')}" if not b.get('tanitim') else '#yeniseri'
    bolum_adi = 'Tanıtım' if b.get('tanitim') else (
        f"{b['hafta']}. Hafta · Büyük Final" if b.get('gun') == 7 else f"{b['hafta']}. Hafta · {b['gun']}. Gün · {b['oyun']}")
    yt_baslik = f"{b['kanca_tr']} | Şekil Ligi #shorts"
    if len(yt_baslik) > cfg['kurallar']['youtube_baslik_max']:
        yt_baslik = f"{b['kanca_tr']} #shorts"
    alt = (KADRO.get(b['hafta'], '') + "\n"
           "🎮 Her gün yeni oyun, her hafta yeni rakip. 7. günün Büyük Finali'ni kazanan haftanın birincisi olur!\n"
           "👇 Sence kim kazanır? Yorumlara yaz, abone olmayı unutma 🔔")
    yt_aciklama = (f"Şekil Ligi – {bolum_adi}\n\n{b['ozet_tr']}\n\n{alt}\n\n"
                   + ' '.join(hs['brand'] + hs['tr'][:3] + [etiket]))
    ig = (f"{b['kanca_tr']}\n\n{b['kanca_en']}\n\n🏆 Şekil Ligi – {bolum_adi}\n"
          f"👇 Sence kim kazanır? Yorumlara yaz!\n\n"
          + ' '.join(hs['brand'] + hs['tr'] + hs['en'][:3] + [etiket]))
    tt = f"{b['kanca_tr']} Sence kim kazanır? 👇 #şekilligi #animasyon #oyun {etiket} #fyp"
    return {'youtube': {'baslik': yt_baslik, 'aciklama': yt_aciklama, 'madeForKids': cfg['youtube']['madeForKids'],
                        'categoryId': cfg['youtube']['categoryId']},
            'instagram': {'metin': ig},
            'tiktok': {'metin': tt}}


def takvim(cfg=None):
    cfg = cfg or ayar()
    liste = bolumler()
    out = []
    for i, b in enumerate(liste):
        gun = yayin_gunu(liste[:i], b, cfg)
        out.append({'id': b['id'], 'bolum': b, 'gun': gun, 'saatler': saatler(gun, b, cfg), 'metin': metinler(b, cfg)})
    return out


def video_suresi(yol):
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(yol)],
                           capture_output=True, text=True, check=True)
        return float(r.stdout.strip())
    except Exception:
        return None


# ---------------------------------------------------------------- komutlar
def k_takvim(a):
    for e in takvim():
        s = e['saatler']
        print(f"{e['gun']} {e['gun'].strftime('%a')}  {e['id']:8s} {e['bolum']['oyun']:16s} "
              + '  '.join(f"{p[:2].upper()} {s[p]:%H:%M}" for p in PLATFORMLAR))


def k_metin(a):
    e = next((x for x in takvim() if x['id'] == a.id), None)
    if not e:
        sys.exit(f'Bölüm bulunamadı: {a.id}')
    m = e['metin']
    print(f"== {e['id']} · {e['gun']} ==\n\n== YOUTUBE ==\nBaşlık: {m['youtube']['baslik']}\n\n{m['youtube']['aciklama']}\n"
          f"\nÇocuklar için: {'EVET' if m['youtube']['madeForKids'] else 'HAYIR'}\n\n== INSTAGRAM ==\n{m['instagram']['metin']}\n\n"
          f"== TIKTOK ==\n{m['tiktok']['metin']}")


def k_dogrula(a):
    cfg = ayar(); hatalar = []; gorulen = {}
    lo, hi = cfg['kurallar']['video_sure_sn']
    for e in takvim(cfg):
        b = e['bolum']; yol = KOK / b['dosya']
        if not yol.exists():
            hatalar.append(f"{e['id']}: video yok ({b['dosya']})")
        else:
            sure = video_suresi(yol)
            if sure is not None and not b.get('tanitim') and not (lo <= sure <= hi):
                hatalar.append(f"{e['id']}: süre {sure:.1f} sn (kural {lo}–{hi})")
        m = e['metin']
        if len(m['youtube']['baslik']) > cfg['kurallar']['youtube_baslik_max']:
            hatalar.append(f"{e['id']}: YouTube başlığı çok uzun")
        if len(m['instagram']['metin']) > cfg['kurallar']['instagram_metin_max']:
            hatalar.append(f"{e['id']}: Instagram metni çok uzun")
        if len(m['tiktok']['metin']) > cfg['kurallar']['tiktok_metin_max']:
            hatalar.append(f"{e['id']}: TikTok metni çok uzun")
        for p, z in e['saatler'].items():
            k = (p, z.isoformat())
            if k in gorulen:
                hatalar.append(f"{e['id']}: {p} {z} saati {gorulen[k]} ile çakışıyor")
            gorulen[k] = e['id']
    print('\n'.join(hatalar) if hatalar else f'Tamam: {len(takvim(cfg))} bölüm, kurallar sağlanıyor.')
    if hatalar:
        sys.exit(1)


def k_siradaki(a):
    """Kural 4: kanal başına aynı anda en fazla N planlı paylaşım; geçmiş ya da çok yakın saatler atlanır."""
    cfg = ayar(); d = durum_oku()
    simdi = dt.datetime.fromisoformat(a.simdi) if a.simdi else dt.datetime.now(TZ)
    if simdi.tzinfo is None:
        simdi = simdi.replace(tzinfo=TZ)
    sinir = cfg['buffer']['kanal_basina_planli_sinir']
    erken = simdi + dt.timedelta(minutes=cfg['kurallar']['en_erken_planlama_dk'])
    bekleyen = {p: 0 for p in PLATFORMLAR}
    mevcut = set()  # (platform, zaman) – Buffer'da zaten olan paylaşımlar
    if a.buffer:
        # list_posts çıktısı: [{channelId|channel:{id}, dueAt, status}, …]  → durum Buffer'dan okunur
        kanal = {v: k for k, v in cfg['buffer']['channels'].items()}
        veri = json.loads(Path(a.buffer).read_text(encoding='utf-8'))
        veri = veri.get('posts', veri) if isinstance(veri, dict) else veri
        for g in veri:
            cid = g.get('channelId') or (g.get('channel') or {}).get('id')
            p = kanal.get(cid)
            if not p or not g.get('dueAt'):
                continue
            z = dt.datetime.fromisoformat(g['dueAt'].replace('Z', '+00:00')).astimezone(TZ)
            mevcut.add((p, z.replace(second=0, microsecond=0)))
            if g.get('status') in ('scheduled', 'needs_approval', 'draft') and z > simdi:
                bekleyen[p] += 1
    else:
        for bid, pl in d['gonderiler'].items():
            for p, g in pl.items():
                if g.get('durum') == 'planlandi' and dt.datetime.fromisoformat(g['zaman']) > simdi:
                    bekleyen[p] += 1
    isler = []
    for e in takvim(cfg):
        for p in e['bolum'].get('platformlar', PLATFORMLAR):
            if p in d['gonderiler'].get(e['id'], {}) or (p, e['saatler'][p]) in mevcut:
                continue
            z = e['saatler'][p]
            if z < erken or bekleyen[p] >= sinir:
                continue
            bekleyen[p] += 1
            isler.append({'bolum': e['id'], 'platform': p, 'channelId': cfg['buffer']['channels'][p], 'dueAt': z.isoformat(),
                          'video': e['bolum']['dosya'], 'asset': d['assetler'].get(e['id']), 'metin': e['metin'][p]})
    isler.sort(key=lambda x: x['dueAt'])
    print(json.dumps(isler, ensure_ascii=False, indent=2))


def k_isaretle(a):
    d = durum_oku(); e = next((x for x in takvim() if x['id'] == a.id), None)
    if not e:
        sys.exit(f'Bölüm bulunamadı: {a.id}')
    if a.asset:
        d['assetler'][a.id] = a.asset
    if a.platform != '-':
        d['gonderiler'].setdefault(a.id, {})[a.platform] = {'post_id': a.post_id, 'zaman': e['saatler'][a.platform].isoformat(),
                                                            'durum': a.durum}
    durum_yaz(d); log_yaz(d)
    print('Kaydedildi.')


def log_yaz(d):
    satir = ['# Yayın günlüğü', '', '| Tarih | Bölüm | Oyun | YouTube | Instagram | TikTok |', '|---|---|---|---|---|---|']
    for e in takvim():
        g = d['gonderiler'].get(e['id'], {})
        hucre = lambda p: (f"{e['saatler'][p]:%H:%M} {'✅' if g[p]['durum'] == 'yayinlandi' else '🕒' if g[p]['durum'] == 'planlandi' else '⚠️'}"
                           if p in g else f"{e['saatler'][p]:%H:%M} –")
        satir.append(f"| {e['gun']} | {e['id']} | {e['bolum']['oyun']} | {hucre('youtube')} | {hucre('instagram')} | {hucre('tiktok')} |")
    satir += ['', '🕒 Buffer\'da planlandı · ✅ yayınlandı · ⚠️ hata · – henüz Buffer\'a eklenmedi']
    LOG_YOLU.parent.mkdir(parents=True, exist_ok=True)
    LOG_YOLU.write_text('\n'.join(satir) + '\n', encoding='utf-8')


def k_durum(a):
    d = durum_oku(); log_yaz(d); print(LOG_YOLU.read_text(encoding='utf-8'))


def main():
    ap = argparse.ArgumentParser(description='Şekil Ligi yayın kural motoru')
    sp = ap.add_subparsers(dest='komut', required=True)
    sp.add_parser('takvim').set_defaults(f=k_takvim)
    m = sp.add_parser('metin'); m.add_argument('id'); m.set_defaults(f=k_metin)
    sp.add_parser('dogrula').set_defaults(f=k_dogrula)
    s = sp.add_parser('siradaki'); s.add_argument('--simdi'); s.add_argument('--buffer', help="list_posts çıktısı (JSON); verilirse durum Buffer'dan okunur"); s.set_defaults(f=k_siradaki)
    i = sp.add_parser('isaretle'); i.add_argument('id'); i.add_argument('platform', choices=PLATFORMLAR + ('-',)); i.add_argument('post_id', nargs='?', default='')
    i.add_argument('--asset'); i.add_argument('--durum', default='planlandi', choices=['planlandi', 'yayinlandi', 'hata']); i.set_defaults(f=k_isaretle)
    sp.add_parser('durum').set_defaults(f=k_durum)
    a = ap.parse_args(); a.f(a)


if __name__ == '__main__':
    main()
