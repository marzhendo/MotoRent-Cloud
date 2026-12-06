# MotoRent Design System (`DESIGN.md`)

**Brand Positioning:** Platform sewa motor dan mobil di Purwokerto untuk warga lokal, wisatawan liburan, dan mahasiswa.  
**Visual References:** Sintesis **Airbnb** (kanvas putih hangat, whitespace lapang, *Floating Segmented Pill Search Bar*, kartu berfokus foto tanpa border tebal) dan **Uber** (kontras tinggi hitam-putih, kontrol kategori pill, keterbacaan instan), dikawinkan dengan aksen khas MotoRent **Signal Orange** (`#EA580C`).

---

## 1. Color Roles

*Jangan menambah gradien neon, glow orb, atau warna ke-4 di luar daftar berikut.*

| Role | Hex | Penggunaan |
| :--- | :--- | :--- |
| **Canvas** | `#FFFFFF` | Latar utama halaman publik & modal |
| **Surface Soft** | `#F7F7F7` | Kartu foto studio, seksi rute Banyumas, input kontrol |
| **Surface Subtle** | `#EFEFEF` | Hover chip pill dan divider sekunder (referensi Uber) |
| **Asphalt Ink** | `#141413` | Teks utama, tombol aksi sekunder/pill aktif, contrast band |
| **Body Stone** | `#57534E` | Subjudul, spesifikasi ringkas, label sekunder (WCAG AA) |
| **Hairline Border** | `#E7E5E4` | Garis pemisah tipis (`1px`) dan border halus |
| **Brand Voltage (Accent)** | `#EA580C` | CTA utama (`Masuk`, `Daftar`, tombol cari bulat), indikator aktif |
| **Accent Hover** | `#C2410C` | State `:hover` tombol CTA |
| **Status Tersedia** | `#15803D` on `#F0FDF4` | Badge ketersediaan unit & layanan API operasional |
| **Status Disewa** | `#B45309` on `#FFFBEB` | Unit sedang disewa / transaksi berjalan |
| **Status Perawatan / Error** | `#B91C1C` on `#FEF2F2` | Perawatan unit, blacklist, dan pesan error validasi |

---

## 2. Typography & Scale

- **UI & Display Font:** `'Plus Jakarta Sans', system-ui, sans-serif` (Google Fonts, weight `400`, `500`, `600`, `700`, `800`).
- **Mono Font (Hanya ID & Plat):** `'IBM Plex Mono', monospace` untuk plat nomor (`R 1234 AB`), kode transaksi (`RENT-001`), dan `instance_id`.
- **Typographic Restraint (dari Airbnb DESIGN.md):** Hindari penggunaan weight `900` berlebihan di semua elemen; gunakan `font-bold` (`700`) / `font-extrabold` (`800`) hanya pada H1 (`tight` tracking `-0.025em`) dan angka harga, sementara sub-heading cukup `600` (`semibold`). Selalu aktifkan `tabular-nums` pada angka tarif `Rp` dan metrik dashboard.

---

## 3. Shape, Search & Cards

1. **Floating Segmented Pill Search Bar (Airbnb Pattern):**
   - Wadah berbentuk kapsul (`rounded-full`) dengan segmen internal jelas (`Kategori: Semua / Motor / Mobil`, `Cari Unit atau Plat`, `Status`, plus tombol cari bulat `#EA580C`).
2. **Photo-First Fleet Cards (Airbnb + Uber Pattern):**
   - Foto studio kendaraan (`16:10`, `.webp`/`.png`/`.svg`) di dalam stage `#F7F7F7` (`rounded-2xl`) dengan *neutral outline* `1px oklch(0 0 0 / 0.08)` dan tanpa border kartu tebal.
   - Informasi di bawah foto dibatasi maksimal 3 baris padat:
     1. Kategori + Plat nomor (kiri) & Status ketersediaan (kanan)
     2. Nama Model (`semibold`/`bold`) + spek 1 baris (*2 Kursi · Matic · 2 Helm*)
     3. Tarif harian (`Rp120.000 / hari`) + tombol aksi pill (`rounded-full`)
3. **Mobile-Native Touch Floor:**
   - Minimum hit area `44px`, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `16px` input font di layar sentuh, serta `100dvh` untuk portal & drawer.

---

## 4. Copywriting Voice (Purwokerto: Warga Lokal, Wisatawan & Mahasiswa)

- **Aturan Emas:** Bahasa Indonesia sehari-hari yang ringkas, langsung ke manfaat, tanpa jargon cloud di halaman publik, tanpa kata klise AI (*terpercaya*, *tanpa birokrasi berbelit*, *prioritas mutlak*), dan tanpa karakter *em dash* (`—`).
- **Titik Konteks Lokal yang Ditonjolkan Secara Singkat:**
  - *Wisatawan:* Stasiun Purwokerto, Baturraden, Limpakuwus.
  - *Mahasiswa:* Area kampus UNSOED, Telkom Purwokerto, UMP, pengantaran ke kos.
  - *Warga PWT:* Tarif harian jelas, lepas kunci, gratis 2 helm SNI dan jas hujan.

---

## 5. Do's & Don'ts

- **Do:** Pertahankan satu aksen utama (`#EA580C`), gunakan foto asli kendaraan & destinasi Banyumas, serta sediakan akses halaman `/tim` (*Profil Tim*) di Navbar & Footer untuk kebutuhan Tugas 12 tanpa mencampurkannya ke alur sewa.
- **Don't:** Jangan menampilkan tombol pintasan demo login, jangan memakai gradien biru-ungu, jangan menumpuk badge teks di atas headline hero, dan jangan menggunakan teks akademik di halaman operasional.
