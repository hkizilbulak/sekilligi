# Şekil Ligi

Şekillerin her gün yeni bir oyunda, her hafta yeni bir rakiple yarıştığı dikey 3D animasyon serisi
ve otomatik yayın sistemi (YouTube Shorts · Instagram Reels · TikTok).

## Yayın kural motoru
`bolumler.yaml` (bölüm listesi) + `config.json` (kurallar) → her bölümün yayın günü, platform saatleri ve paylaşım metinleri.

```bash
pip install pyyaml            # ffprobe de gerekli (dogrula için)
python3 yayin.py takvim       # tüm yayın planı
python3 yayin.py metin h1g1   # bir bölümün YouTube / Instagram / TikTok metinleri
python3 yayin.py dogrula      # video var mı, süre 40–60 sn mi, başlık ≤100 mü, saat çakışması var mı
python3 yayin.py siradaki     # Buffer'a ŞİMDİ eklenecek paylaşımlar (JSON)
python3 yayin.py isaretle h1g1 youtube POST_ID --asset ASSET_ID
python3 yayin.py durum        # episodes/log.md'yi günceller ve gösterir
```

### Kurallar
1. **Başlangıç:** 21 Aralık 2026. Tanıtım videosu ilk gün öğlen, bölümler o günden itibaren günde bir.
2. **Saatler (İstanbul):**

   | | YouTube | Instagram | TikTok |
   |---|---|---|---|
   | Hafta içi | 18:00 | 19:30 | 21:00 |
   | Hafta sonu | 12:00 | 13:30 | 11:00 |
   | Tanıtım | 11:00 | 12:00 | 12:30 |
3. **Buffer sınırı:** kanal başına aynı anda en fazla 10 planlı paylaşım. `siradaki` boş yer kadarını verir.
4. **En erken planlama:** şu andan 45 dk sonrasından önceki saatler planlanmaz.
5. **Metinler:** YouTube başlığı ≤100 karakter, "Çocuklar için: HAYIR" (yorumlar açık), kategori Eğlence.
6. **Spoiler yok:** başlık ve açıklamalar kazananı söylemez.
7. **YouTube günde 1 paylaşım:** Buffer yeni kanallarda YouTube'a günde tek paylaşıma izin veriyor; tanıtım bu yüzden yalnızca Instagram ve TikTok'ta (`platformlar`). YouTube'da kanal fragmanı olarak elle eklenebilir.

### Günlük akış (zamanlanmış görev)
Bkz. [GOREV.md](GOREV.md). Her gün: `siradaki` → videoyu Buffer'a yükle → paylaşımı oluştur → `isaretle` → commit.

## Video motoru (`motor/`)
three.js + headless Chrome; her gün bir JS dosyası (`motor/days/`), oyunlar `motor/games/` altında.

```bash
cd motor && npm install          # three, playwright
./uret.sh 1 3 ../videolar/h1g3-halat-cekme.mp4   # hafta 1, gün 3
WEEK=2 DAY=5 node render.mjs stills 10 20 30     # kontrol kareleri → motor/out/
```

| Dosya | İçerik |
|---|---|
| `motor/core.js` | Arena, karakterler (küp / top / üçgen), ifadeler, skor paneli, giriş, podyum, kapanış kartı |
| `motor/games/` | XOX, Dört Taş, Halat Çekme, Taş-Kağıt-Makas, Penaltı, Bowling |
| `motor/days/` | Bölümler: `day1–7` (1. hafta), `w2d1–7` (2. hafta), `trailer` |
| `motor/main.js` | Haftaya göre karakter kadrosu (`LEAGUE`) |
| `motor/sound.py` | Kodla üretilen müzik ve efektler (telifsiz) |
| `motor/brand.*` | Logo, profil resmi, YouTube kapağı üretimi |
| `videolar/` | Yayına hazır videolar |
| `episodes/log.md` | Yayın günlüğü |
