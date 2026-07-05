# PolySub Gizlilik Politikası

_Son güncelleme: 2026-07-05_

## Kısaca

**PolySub hiçbir kişisel veri toplamaz, saklamaz veya üçüncü taraflarla paylaşmaz.** Yüklediğin altyazı dosyaları cihazından hiçbir sunucuya gönderilmez.

## Ayrıntı

### Ne topluyoruz
Hiçbir şey. Kullanıcı hesabı yok, giriş yok, analitik yok, telemetri yok, hata raporu servisi yok.

### Ne saklıyoruz (ve nerede)
Aşağıdaki veriler yalnızca **kendi tarayıcının yerel deposunda** (`chrome.storage.local`) tutulur ve hiçbir zaman cihazından çıkmaz:

- Kullanıcı arayüzü tercihleri (dil, tema)
- Her site ve video için altyazı katman ayarları (konum, boyut, font, renk, senkron değeri)
- Katman etiketleri

Altyazı dosyalarının içeriği (cue metinleri) tarayıcının belleğinde parse edilir ve **kalıcı olarak saklanmaz**. Sekmeyi kapattığında bellekten silinir.

### İzinler neden gerekli
- **`storage`**: yukarıdaki ayarları cihazında tutmak için
- **`activeTab`**: aktif sekmedeki video ile iletişim için
- **`<all_urls>`**: kullanıcının seçtiği herhangi bir sitede çalışabilmek için — sadece kullanıcı popup'ta bir video seçtiğinde overlay eklenir

### Üçüncü taraflar
Hiçbir üçüncü taraf servisi, CDN, analitik veya reklam ağıyla bağlantı kurulmaz.

### Çocuklar
Eklenti çocuklardan veri toplamaz; genel kullanıma açıktır.

### Değişiklikler
Politika değişirse bu dosya güncellenir ve değişiklik tarihi yenilenir.

### İletişim
Gizlilik ile ilgili sorular için GitHub üzerinden issue açabilirsin.
