# Günlük yayın görevi (Claude + Buffer bağlayıcısı)

Her gün bir kez çalışır. Buffer'da kanal başına en fazla 10 planlı paylaşım olabildiği için
kural motoru boşalan yer kadarını doldurur; böylece takvim hep 10 gün ileriye planlı kalır.

1. **Hazırlık:** repoyu çek, `pip install pyyaml`.
2. **Yayınlananları işaretle:** `yayin/durum.json` içinde zamanı geçmiş `planlandi` paylaşımlar için Buffer'da
   `list_posts` (status: sent / error) ile durumu kontrol et →
   `python3 yayin.py isaretle <id> <platform> <post_id> --durum yayinlandi` (ya da `hata`).
3. **Sıradakiler:** Buffer'daki planlı paylaşımları `list_posts` (status: scheduled, first: 100) ile al, `buffer.json`'a yaz →
   `python3 yayin.py siradaki --buffer buffer.json > isler.json`. Boşsa 6. adıma geç.
   (Buffer kanal başına 10 planlı paylaşım sınırı ve YouTube'a günde 1 paylaşım sınırı uygular.)
4. **Video (bölüm başına bir kez):** `asset` alanı boşsa
   - `stat -c%s videolar/…mp4` ile tam boyutu al → `upload_asset` → `file: {name: <dosya adı>, size: <bayt>}` → dönen URL'ye
     `curl --fail-with-body -X PUT --data-binary "@videolar/…mp4" "<url>"`
   - `list_assets` ile `ready` olana kadar bekle → `python3 yayin.py isaretle <id> - --asset <ASSET_ID>`
   - Aynı asset üç platformda da kullanılır.
5. **Paylaşım:** her iş için `create_post`
   - `channelId`, `schedulingType: automatic`, `mode: customScheduled`, `dueAt` = işteki saat
   - `assets: [{video: {id: ASSET_ID, metadata: {thumbnailOffset: 3000}}}]`
   - YouTube: `text` = açıklama, `metadata.youtube = {type: short, title: <başlık>, categoryId: "24", madeForKids: false, privacy: public}`
   - Instagram: `text` = metin, `metadata.instagram = {type: reel, shouldShareToFeed: true}`
   - TikTok: `text` = metin
   - Başarılıysa: `python3 yayin.py isaretle <id> <platform> <POST_ID>`
6. **Kayıt:** `python3 yayin.py durum` → `yayin/durum.json` ve `episodes/log.md` commit + push.
7. **Uyarı:** `bolumler.yaml` içinde planlanacak bölüm 3 günden az kaldıysa kullanıcıya yeni haftanın
   üretilmesi gerektiğini bildir (yeni rakip, yeni `motor/days/w3d*.js`).

Kurallar `config.json` ve `README.md` içinde; saatler İstanbul saatidir.
