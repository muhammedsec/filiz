# Filiz 🌱

**İlk bitkinle başla, yeşili evine taşı.**

Filiz, yeni başlayanlar için kolay bakımlı ev bitkileri sunan bir marka ve Supabase destekli tek sayfalık web deneyimi. Tasarım Google Stitch ile üretildi; katalog, yorumlar ve formlar canlı bir Supabase (PostgreSQL) veritabanına bağlı.

<p>
  <img src="public/logo.png" alt="Filiz logo" width="220">
</p>

![Filiz Stitch tasarımı](design/stitch/filiz_i_lk_bitkinle_ba_la/screen.png)

## Canlı site

- **Site:** https://muhammedsec.github.io/filiz/
- **Kaynak kod:** https://github.com/muhammedsec/filiz

## Özellikler

- **Stitch tasarımı:** Krem, orman yeşili ve kiremit tonlarında editoryal botanik arayüz; Fraunces + Manrope tipografisi; tamamen responsive.
- **Canlı katalog:** 6 bitki Supabase `plants` tablosundan gelir; etiketlere göre anlık filtreleme (Kolay, Orta, Evcil dostu, Az ışık).
- **Bitki detayı:** Işık, sulama, evcil dostu bilgisi ve bakım ipucu ile modal; tek tıkla sahiplenme formuna aktarım.
- **3 soruluk eşleştirme testi:** Işık, sulama alışkanlığı ve evcil dost durumuna göre veritabanındaki bitkiler arasından öneri.
- **Sahiplenme formu:** `adoption_requests` tablosuna kayıt; talepler herkese açık okunamaz (gizlilik).
- **Yorumlar:** `reviews` tablosundan gelir; ziyaretçiler yıldız puanıyla yeni yorum ekleyebilir.
- **Canlı istatistikler:** Bitki sayısı, ortalama puan ve sahiplenme sayısı `filiz_stats()` RPC'sinden gelir.
- **Erişilebilirlik:** Anlamlı HTML, klavye odakları, `aria` etiketleri, native `<dialog>` ve azaltılmış hareket desteği.
- **Güvenlik:** Supabase Row Level Security; anon anahtar yalnızca izin verilen işlemleri yapabilir.

## Teknoloji

| Katman | Teknoloji |
| --- | --- |
| Arayüz | HTML, Tailwind CSS 3, vanilla JavaScript (ES Modules) |
| Build | Vite 8 |
| Veritabanı | Supabase (PostgreSQL + PostgREST + RLS + RPC) |
| Tasarım | Google Stitch export (`design/stitch/`) |
| Yayın | GitHub Pages (`gh-pages` dalı) |

## Marka

- **Renkler:** Warm Cream `#FAF7F0`, Deep Forest Green `#1F3D2B`, Terracotta `#D96C47`, Soft Sage `#DCE5D5`
- **Tipografi:** Fraunces (başlıklar), Manrope (gövde)
- **Logo:** `public/logo.png` (yatay PNG — sitede `<img>` olarak kullanılır), `public/logo.svg` (vektör), `public/logo-mark.png` / `public/logo-mark.svg` (işaret), `public/favicon.svg`
- **Tasarım sistemi:** [`design/stitch/filiz_design_system.md`](design/stitch/filiz_design_system.md)

## Veritabanı

Migration: [`supabase/migrations/20261229140924_init_filiz_schema.sql`](supabase/migrations/20261229140924_init_filiz_schema.sql)

| Tablo | Amaç | Anon erişimi |
| --- | --- | --- |
| `plants` | Bitki kataloğu | `select` |
| `reviews` | Kullanıcı yorumları | `select`, `insert` |
| `adoption_requests` | Sahiplenme talepleri | yalnızca `insert` (okuma kapalı) |

- `filiz_stats()` fonksiyonu toplam sayıları döndürür; sahiplenme taleplerindeki kişisel bilgileri dışarı vermez.
- Tüm tablolarda RLS açıktır. `reviews` ve `adoption_requests` üzerinde uzunluk/puan/e-posta kontrolleri vardır.

## Proje yapısı

```text
filiz/
├─ index.html                 # Tek sayfa: hero, katalog, test, form, yorumlar
├─ src/
│  ├─ main.js                 # Supabase veri akışı, modallar, formlar
│  ├─ supabase.js             # Browser-safe Supabase istemcisi
│  └─ styles.css              # Tailwind + özel stiller
├─ public/
│  ├─ images/                 # WebP bitki görselleri
│  ├─ logo.svg, logo-mark.svg, favicon.svg
│  └─ og-image.jpg
├─ supabase/
│  ├─ config.jsonc
│  └─ migrations/             # Şema + RLS + seed
├─ design/stitch/             # Google Stitch tasarım export'u (referans)
└─ .env.example               # Ortam değişkeni örneği (gerçek değerler yok)
```

## Yerel geliştirme

Gereksinimler: Node.js 20+ (bu proje Node 22 ile geliştirildi).

```bash
npm install
cp .env.example .env.local   # değerleri kendi Supabase projenle doldur
npm run dev                  # http://localhost:5173
npm run build                # dist/ üretir
npm run preview              # dist/ önizlemesi
```

`.env.local` git tarafından yok sayılır. Tarayıcıya giden değerler yalnızca `VITE_SUPABASE_URL` ve `VITE_SUPABASE_PUBLISHABLE_KEY` (publishable/anon) olmalıdır; `service_role` veya veritabanı şifresi asla frontend'e konmaz.

## Supabase CLI

```bash
npx supabase login
npx supabase link --project-ref nkwrhojdipelernevnvm
npx supabase db push --dry-run --remote=nkwrhojdipelernevnvm
npx supabase db push --remote=nkwrhojdipelernevnvm
```

## GitHub Pages'e yayınlama

```bash
npm run deploy
```

Bu komut `dist/` klasörünü `gh-pages` dalına gönderir. GitHub deposunda **Settings → Pages → Build and deployment → Deploy from a branch → `gh-pages` / `(root)`** seçili olmalıdır. `public/.nojekyll` sayesinde Jekyll işleme atlanır.

## Notlar

- Görseller Stitch export'undaki PNG'lerden WebP'ye optimize edildi (hero ~71 KB, kartlar 42–75 KB).
- `design/stitch/` altındaki dosyalar orijinal Stitch çıktısıdır; üretimde kullanılan kaynak `index.html`, `src/` ve `public/` klasörleridir.
- Supabase publishable anahtarı gizli değildir; güvenlik RLS politikalarıyla sağlanır.
