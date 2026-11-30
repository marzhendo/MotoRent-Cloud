# Spec: Strict Account Auth Flow, RBAC Hardening, Hero Alignment & Mobile-Native UI Polish

## Problem Statement

Pengunjung dan tim menemukan beberapa masalah UX dan alur keamanan di antarmuka MotoRent Cloud:
1. Pada Landing Page, angka jam operasional `07.00-22.00` patah menjadi 2 baris (`07.00-` dan `22.00`) sehingga tidak sejajar dengan metrik `5/5` dan `Rp 80.000`.
2. Halaman Login masih menyediakan tombol pintasan *1-Click Demo Login* (Admin & Pelanggan), sehingga akses portal terasa seperti mockup demo dan tidak memaksa alur login akun yang sesungguhnya.
3. Halaman `VehicleCatalog` masih menampilkan toggle `Katalog Publik | Manajemen Admin` yang bisa diakses oleh Pelanggan biasa, menimbulkan kebocoran RBAC di sisi UI.
4. Komponen portal (`VehicleCatalog`, `RentalManagement`, `CustomerManagement`) masih menggunakan palet biru/ungu lama, ikon `<Sparkles />`, `alert()` browser mentah, dan duplikasi kartu metrik di halaman `Ringkasan Bisnis` Admin.
5. Saat sesi token diperiksa pada refresh, tampilan sempat berkedip ke Landing Page, dan portal pada layar ponsel (`390px`) membutuhkan *mobile slide-over drawer* serta perbaikan *mobile-native* (`100dvh`, `16px` mobile inputs, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`).

## Solution

Memperketat seluruh alur autentikasi dan RBAC frontend, menyelaraskan tata letak hero & seluruh komponen portal ke identitas **Signal Orange & Asphalt**, serta menambahkan sentuhan *mobile-native* agar terasa seperti aplikasi profesional di desktop maupun ponsel.

## User Stories

1. As a guest visitor, I want the hero stats (`5/5`, `Rp 80.000`, `07.00-22.00`) to align cleanly on a single line so that the hero looks balanced and readable.
2. As a user, I want to log in strictly using my registered email and password without shortcut demo-toggle buttons so that the authentication flow reflects a real production rental platform.
3. As a customer, I want my portal catalog to show only rental booking controls (never admin fleet CRUD toggles) so that the interface is clean and respects role boundaries.
4. As an admin, I want the business overview dashboard to display a concise recent-transactions table without duplicating metric cards and banners so that operational data is easy to scan.
5. As a mobile user, I want the portal navigation to open as a full-height slide-over drawer (`100dvh`) with non-zooming inputs (`16px`) and zero tap highlight flashes so that MotoRent feels native on my phone.

## Implementation Decisions

- **Hero Metrics Alignment:** Perlebar kontainer strip fakta di Hero (`max-w-xl`), gunakan `whitespace-nowrap` dan skala tipografi responsif (`text-xl sm:text-2xl`) agar `5/5`, `Rp 80.000`, dan `07.00–22.00` selalu sejajar 1 baris.
- **Strict Login Flow:** Hapus blok 1-Click Demo Login dari `Login` dan hapus fungsi `quickDemoLogin` dari `AuthContext`. Pengunjung masuk dengan mengetik kredensial akun atau mendaftar akun baru.
- **RBAC Enforcement on Fleet View:** Hapus toggle `viewMode` (`Katalog Publik | Manajemen Admin`) dari `VehicleCatalog`. Tampilan tabel manajemen armada (Tambah, Edit, Maintenance, Hapus) hanya dirender bila `isAdmin === true`; pelanggan hanya melihat kartu katalog sewa dengan toast sukses inline (tanpa `window.alert`).
- **Portal Visual Unification:** Selaraskan `VehicleCatalog`, `RentalManagement` (tambah prop `compact` untuk preview di Admin Ringkasan Bisnis), dan `CustomerManagement` ke palet **Signal Orange & Asphalt** (`#141413`, `#EA580C`, `#F7F7F5`, `#E7E5E4`), `tabular-nums`, dan keyboard `Escape` untuk semua modal.
- **Auth Hydration & Mobile Drawer:** Tampilkan loading screen bersih saat `AuthContext` memvalidasi token, reset `activeTab` saat logout, dan tambahkan mobile drawer sidebar (`100dvh`) di layar kecil.
- **Mobile-Native Platform Layer:** Tambahkan `viewport-fit=cover`, `<meta name="theme-color">`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none`, `touch-action: manipulation`, dan `font-size: 16px` pada `@media (pointer: coarse)`.

## Testing Decisions

- **Backend Regression:** Jalankan seluruh 31 automated tests (`pytest`) termasuk multi-node sync dan `HEAD /api/info` dari commit `9427afb`.
- **Frontend Build:** Pastikan `tsc -b && vite build` lolos dengan 0 error.
- **E2E & Visual Verification:** Uji lewat Playwright pada Desktop (`1280x850`) dan Mobile (`390x844`): verifikasi `07.00-22.00` tidak patah baris, tidak ada tombol Demo Login di halaman Login, login manual dengan email & password berhasil untuk Admin dan Pelanggan, Pelanggan tidak melihat tombol `Manajemen Admin` / `Tambah Unit`, dan 0 console error / 0 horizontal overflow.

## Out of Scope

- Perubahan arsitektur backend multi-node / Docker yang baru saja diselesaikan pada commit `9427afb`.
- Penambahan database eksternal (tetap 100% in-memory JSON store sesuai aturan mata kuliah).
