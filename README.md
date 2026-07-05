# PolySub

**Çoklu altyazı, çoklu dil.** Herhangi bir sitedeki videoya, sınırsız sayıda ve tamamen özelleştirilebilir altyazıyı aynı anda bindir.

**Multi-language, multi-layer subtitles.** Overlay unlimited, fully customizable subtitles on any video, on any site.

🇹🇷 [Türkçe](#türkçe) · 🇬🇧 [English](#english)

---

## Ekran görüntüleri / Screenshots

<!-- SS 1: Popup açık, video seçilmiş, altyazılar üstünde -->
<img width="643" height="546" alt="image" src="https://github.com/user-attachments/assets/16d46679-4443-4165-9a6e-515f0e40c98e" />


<!-- SS 2: Görünüm paneli — font, renk, konum ayarları görünüyor -->
<img width="486" height="529" alt="2" src="https://github.com/user-attachments/assets/3c3a5330-369f-42b6-9583-befe2b371cdf" />



<!-- SS 3: Ekran üzerinde düzenleme modu ya da farklı bir kullanım örneği -->
<img width="807" height="562" alt="3" src="https://github.com/user-attachments/assets/bcb5eeca-2ba1-4c2e-bcf4-f9522c1824c2" />


---

## Türkçe

> ### Vizyon
> Dil öğrenmenin en verimli yolu, öğrenmenin **içerikte gömülü** olmasıdır. PolySub önce çoklu altyazıyla başlıyor: bir video izlerken ana dilini, hedef dilini ve bir üçüncü referans dilini aynı ekranda görebiliyorsun.
>
> Sonrası daha büyük: izlediğin altyazıdan tek tıkla kelime ve cümle biriktirebileceğin bir defter, siteyi gezerken denk geldiğin sözcükleri toplayan bir avcı, ve bu defterin tekrar tekrar önüne düşerek pekişmesini sağlayan bir küçük öğretmen. PolySub'un yol haritası, altyazı bindirmekten başlayıp **kişisel bir dil öğrenme aracına** evrilmek üzerine kurulu.

### Şu an neler yapıyor?

#### 🎬 Çekirdek özellikler
- **Sınırsız altyazı katmanı** — 2, 3, hatta 5 dili aynı ekranda katmanlı göster
- **Her katman bağımsız** — konum (X/Y), boyut, font, renk, arka plan opaklığı, kontur, hizalama, ağırlık
- **Senkron ayarı** — ±ms değeriyle kaydırma ve tek tıkla "şimdiye eşitle"
- **Ekran üzerinde düzenle modu** — altyazıyı doğrudan videonun üstünde sürükle ve boyutlandır
- **Fullscreen desteği** — tam ekranda da altyazılar yerinde kalır
- **Site + video başına kalıcılık** — bir kez ayarladığın şeyler `chrome.storage.local`'da yerelde saklanır

#### 🌐 Uyumluluk
- Video olan **her site**: YouTube, Vimeo, film/dizi siteleri, yerel `.html` dosyaları
- Shadow DOM içindeki video oynatıcıları da bulur
- Standart Fullscreen API'yi kullanan tüm oynatıcılar
- SRT ve VTT dosyaları
- **Türkçe altyazı sitelerinin** windows-1254 kodlamasını otomatik algılar (UTF-8 fallback)

#### 🎨 Arayüz
- Türkçe ve İngilizce
- Koyu ve açık tema
- Kompakt, temiz popup arayüzü

#### 🔒 Gizlilik
- **Sıfır veri toplama** — hiçbir şey sunucuya gitmez
- Altyazı dosyaların tarayıcıda parse edilir, cihazından çıkmaz
- Analytics yok, telemetri yok, hesap yok

### Kurulum

1. [Releases](../../releases) sayfasından son sürümün `polysub-x.y.z.zip` dosyasını indir
2. Zip'i bir klasöre çıkar
3. **Chrome / Edge / Opera / Brave** için:
   - `chrome://extensions` (Edge'de `edge://extensions`) adresini aç
   - Sağ üstten **Geliştirici modu**'nu aç
   - **"Paketlenmemiş öğe yükle"** → çıkardığın klasörü seç
4. **Firefox** için:
   - `about:debugging#/runtime/this-firefox` adresini aç
   - **"Geçici Eklenti Yükle"** → klasördeki `manifest.json`'ı seç

### Kullanım

1. Video olan bir sayfaya git (YouTube, dizi sitesi, ne olursa)
2. Sağ üstten PolySub ikonuna tıkla — popup açılır
3. Sayfada bulunan videoları görürsün. İstediğinde **"Bu videoya bağlan"**
4. **"Altyazı dosyası ekle"** → bir veya birden fazla `.srt` / `.vtt` dosyası seç
5. Her katmanın **Görünüm** butonundan font, renk, konum, boyut, arka planı ayarla
6. Senkron kaymışsa **Senkron (ms)** alanına değer gir ya da doğru bir cümle görünürken **"Şimdiye eşitle"**
7. Görselden ayarlamak istersen üstteki **"Ekran üzerinde düzenle"** anahtarını aç, altyazıyı doğrudan videonun üzerinden sürükleyip yeniden boyutlandır

### Yol haritası

#### 🚀 v0.2 — Kullanım kolaylığı
- [ ] Klavye kısayolları: `[` / `]` ile aktif katmanın offset'ini ±100 ms kaydırma
- [ ] Aktif katman hızlı seçici (Alt + rakam)
- [ ] Kalıcı video kimliği (SRC hash) — sayfa yenilenince ayarlar otomatik geri gelsin
- [ ] Iframe içindeki videolar için frame enumeration
- [ ] Popup dışında sürükle-bırak dosya yükleme (dosyayı doğrudan videoya bırak)

#### 📄 v0.3 — Parser genişletme
- [ ] ASS/SSA parser (anime/fansub dünyası için)
- [ ] MicroDVD SUB parser (eski Türkçe siteler)
- [ ] Otomatik format tespiti (uzantı yerine içeriğe bak)
- [ ] Otomatik kodlama tespiti (Türkçe/Doğu Avrupa dilleri için genişletilmiş fallback)

#### 🧠 v0.4 — Dil öğrenimine geçiş
Bu sürümden itibaren PolySub bir çift altyazı aracı olmaktan çıkıp **dil öğrenme aracına** dönüşmeye başlıyor.

- [ ] **Cümle kaydetme** — bir altyazı satırına tıklayınca kişisel deftere eklensin
  - O anda ekranda olan **diğer dildeki karşılığı** otomatik eşleştirilsin (kaynak + hedef)
  - Video adı ve zaman damgası da not edilsin (nereden yakaladın diye geri dönebilesin)
- [ ] **Kelime kaydetme** — cümlede belirli bir kelimeye çift tıkla, sadece o kelime + bağlam
- [ ] **Deftere ne kadar dokundun sayacı** — aynı kelimeyi tekrar yakalarsan "3 kere gördün" desin
- [ ] **Export** — CSV, Anki `.apkg`, JSON (ister flashcard programına aktar, ister kendi başına çalış)
- [ ] **Otomatik pause modu** — cümle bittiğinde 500 ms duraklat, öğrenirken tempoyu sen belirle

#### 🌍 v0.5 — Sadece video değil, tüm web
Dil öğrenimi videoyla sınırlı değil. PolySub site gezerken de yanında olacak.

- [ ] **Her sayfada kelime kaydet** — herhangi bir web sitesinde bir kelimeyi vurguladığında popup: "deftere ekle"
- [ ] **Tıklamayla sözlük** — kelimeye çift tıkla, aynı yerde küçük bir sözlük balonu (önce offline mini sözlükler, sonra opsiyonel online kaynaklar)
- [ ] **Metin okumak da video izlemek gibi olsun** — kaydettiğin kelime hem sitede, hem izlediğin filmde, hem defterde birleşsin
- [ ] Birleşik defter — nereden geldiği (video/site) ve bağlam da saklansın

#### 🔁 v0.6 — Pekiştirme
Kaydetmek yetmez, öğrenmek için tekrar lazım.

- [ ] **Yerleşik tekrar modu** — Anki'ye ihtiyaç duymadan, spaced repetition
- [ ] Kaydettiğin kelimeler bir sonraki izlediğin videoda **subtitle içinde vurgulansın**
- [ ] "Bu kelimeyi biliyor musun?" mini quiz'ler

#### 🔗 v0.7 — Kaynak entegrasyonu
- [ ] OpenSubtitles arama ve indirme (kullanıcının kendi API key'iyle, opsiyonel)
- [ ] Yerel altyazı hafızası — bir kere kullandığın altyazıyı sonraki oturumlarda hatırla

### Gizlilik

Hiçbir veri sunucuya gönderilmez. Altyazı dosyaları tarayıcı içinde parse edilir; ayarların yalnızca `chrome.storage.local` altında **kendi cihazında** tutulur. Ayrıntı için: [PRIVACY.md](PRIVACY.md).

### Teknik detay

- Manifest V3
- Vanilla JavaScript, build adımı yok
- Cross-browser (Chrome / Firefox / Edge / Opera / Brave) — küçük bir polyfill katmanıyla tek codebase
- Bağımlılık yok
- Alt yapı: `<video>` elementi + `currentTime` + binary search ile cue lookup + `requestAnimationFrame` ile 60fps sync (ama DOM güncellemesi sadece aktif cue değişince)

### Katkı

Bu proje **Tevfik** tarafından tasarlandı ve geliştirildi. Fikir, geri bildirim, hata bildirimi için issue açabilirsin.

Eğer bir dil öğreniyorsan ve "şu özellik olsa öğrenmem cidden hızlanırdı" dediğin bir şey varsa, mutlaka yaz — yol haritası kullanıcı ihtiyacına göre şekilleniyor.

### Lisans

MIT

---

## English

> ### Vision
> The most efficient way to learn a language is when learning is **embedded in the content**. PolySub starts with multi-subtitle overlay: while watching a video, you can see your native language, your target language, and a third reference language on the same screen.
>
> What comes next is bigger: a notebook you can add words and sentences to with a single click from what you're watching, a hunter that collects words you encounter while browsing the web, and a small tutor that keeps bringing that notebook back in front of you so it sticks. PolySub's roadmap is built around evolving from a subtitle overlay into **a personal language-learning tool**.

### What it does today

#### 🎬 Core features
- **Unlimited subtitle tracks** — layer 2, 3, even 5 languages on the same screen
- **Independent per track** — position (X/Y), size, font, color, background opacity, outline, alignment, weight
- **Sync adjustment** — ±ms offset and one-click "snap to now"
- **On-screen edit mode** — drag and resize the subtitle directly over the video
- **Fullscreen support** — subtitles stay in place in fullscreen too
- **Per-site + per-video persistence** — your settings live locally in `chrome.storage.local`

#### 🌐 Compatibility
- Works on **any site with a video**: YouTube, Vimeo, film/series sites, local `.html` files
- Also finds video players inside Shadow DOM
- Any player using the standard Fullscreen API
- SRT and VTT files
- **Turkish subtitle sites**: automatic windows-1254 encoding fallback (UTF-8 first)

#### 🎨 Interface
- Turkish and English
- Dark and light theme
- Compact, clean popup UI

#### 🔒 Privacy
- **Zero data collection** — nothing is sent to any server
- Subtitle files are parsed in the browser and never leave your device
- No analytics, no telemetry, no accounts

### Installation

1. Download the latest `polysub-x.y.z.zip` from the [Releases](../../releases) page
2. Extract the zip to a folder
3. For **Chrome / Edge / Opera / Brave**:
   - Open `chrome://extensions` (or `edge://extensions` on Edge)
   - Enable **Developer mode** (top-right)
   - Click **"Load unpacked"** → select the extracted folder
4. For **Firefox**:
   - Open `about:debugging#/runtime/this-firefox`
   - Click **"Load Temporary Add-on"** → select the `manifest.json` inside the folder

### Usage

1. Go to any page with a video (YouTube, a series site, whatever)
2. Click the PolySub icon in the top-right — the popup opens
3. You'll see the videos found on the page. Click **"Attach to this video"**
4. **"Add subtitle file"** → pick one or more `.srt` / `.vtt` files
5. For each layer, tap **Style** to adjust font, color, position, size, background
6. If sync is off, enter a value in **Offset (ms)**, or hit **"Snap to now"** while a correct line is showing
7. To adjust visually, flip the **"On-screen edit mode"** toggle at the top and drag/resize the subtitle right on the video

### Roadmap

#### 🚀 v0.2 — Ease of use
- [ ] Keyboard shortcuts: `[` / `]` to shift active-layer offset by ±100 ms
- [ ] Active-layer quick switch (Alt + number)
- [ ] Persistent video ID (SRC hash) — settings come back automatically on page reload
- [ ] Frame enumeration for videos inside iframes
- [ ] Drag-and-drop file loading outside the popup (drop a file directly on the video)

#### 📄 v0.3 — Parser coverage
- [ ] ASS/SSA parser (for the anime/fansub world)
- [ ] MicroDVD SUB parser (older Turkish sites)
- [ ] Automatic format detection (look at content, not extension)
- [ ] Automatic encoding detection (extended fallbacks for Turkish/Eastern European)

#### 🧠 v0.4 — Turning into a language-learning tool
Starting with this version, PolySub stops being just a dual-subtitle tool and starts becoming **a language-learning tool**.

- [ ] **Save sentences** — click a subtitle line to add it to a personal notebook
  - The corresponding line **in the other language** currently on screen is auto-paired (source + target)
  - The video title and timestamp are noted too (so you can jump back to where you caught it)
- [ ] **Save words** — double-click a specific word in a line, save just that word + context
- [ ] **"Times you've seen it" counter** — if the same word comes up again, it says "seen 3 times"
- [ ] **Export** — CSV, Anki `.apkg`, JSON (send it to your flashcard app, or use it standalone)
- [ ] **Auto-pause mode** — pause 500 ms at the end of each line so you set the learning pace

#### 🌍 v0.5 — Not just video, the whole web
Language learning isn't only about video. PolySub will be with you while you browse too.

- [ ] **Save words on any page** — highlight a word on any website, popup says "add to notebook"
- [ ] **Click-to-dictionary** — double-click a word for a small definition bubble (offline mini-dictionaries first, optional online sources later)
- [ ] **Reading text should feel like watching a video** — the words you save merge across the site you were browsing, the film you were watching, and your notebook
- [ ] Unified notebook — origin (video/site) and context are saved alongside the entry

#### 🔁 v0.6 — Reinforcement
Saving isn't enough; repetition is what makes it stick.

- [ ] **Built-in review mode** — spaced repetition without needing Anki
- [ ] Words you've saved get **highlighted inside the subtitles** of the next video you watch
- [ ] Mini quizzes: "do you know this word?"

#### 🔗 v0.7 — Source integration
- [ ] OpenSubtitles search and download (with your own API key, optional)
- [ ] Local subtitle memory — remember an SRT once used, offer it again next session

### Privacy

No data is sent to any server. Subtitle files are parsed in the browser; your settings live only in `chrome.storage.local`, **on your own device**. Details: [PRIVACY.md](PRIVACY.md).

### Under the hood

- Manifest V3
- Vanilla JavaScript, no build step
- Cross-browser (Chrome / Firefox / Edge / Opera / Brave) — single codebase via a small polyfill layer
- No dependencies
- Engine: `<video>` element + `currentTime` + binary-search cue lookup + `requestAnimationFrame` for 60fps sync, but DOM updates only when the active cue changes

### Contributing

Designed and built by **Tevfik**. Open an issue for ideas, feedback, or bug reports.

If you're learning a language and you have a "this feature would seriously speed me up" thought, please share — the roadmap is shaped by user needs.

### License

MIT
