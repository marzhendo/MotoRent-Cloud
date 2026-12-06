# Dokumen Test Case & Verifikasi Pengujian Aplikasi
## MotoRent Cloud — CAK3EAB3 Komputasi Awan dan Terdistribusi
### Institut Teknologi Telkom Purwokerto (Telkom University Purwokerto)

---

## 1. Ringkasan Cakupan Pengujian

Dokumen ini memuat seluruh skenario pengujian (*test case*) untuk memastikan setiap fitur fungsional, aturan bisnis, keamanan akses (*RBAC*), antarmuka pengguna (*UI/UX*), dan arsitektur komputasi awan terdistribusi pada **MotoRent Cloud** berjalan sesuai spesifikasi.

| Kategori Pengujian | Jumlah Test Case | Metode Eksekusi | Status Terakhir |
| :--- | :---: | :--- | :---: |
| **Backend API & In-Memory Store** | 35 | Otomatis (`pytest` + `httpx.AsyncClient` / `TestClient`) | **35 / 35 PASS** (`1.08s`) |
| **Frontend UI/UX & Alur E2E** | 17 | Otomatis (Playwright MS Edge) & Verifikasi Visual | **17 / 17 PASS** (`0 console error`) |
| **Infrastruktur Cloud & Multi-AZ** | 4 | Docker Compose + Nginx Reverse Proxy + Header Check | **4 / 4 PASS** |
| **Total Cakupan** | **56 Test Case** | **Full-Stack Verification** | **100% LULUS** |

---

## 2. Backend & API Test Cases (Automated Pytest — 30 Kasus)

### A. In-Memory JSON Store & Persistensi (`backend/tests/test_store.py`)

| ID | Nama Test Case | Prekondisi / Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-STR-01** | Inisialisasi otomatis data awal (*seed data*) | File `store.json` belum ada di direktori target | `JsonStore` otomatis membuat file JSON berisi 5 unit kendaraan, 3 pelanggan, 0 transaksi sewa, dan akun seed | PASS |
| **TC-STR-02** | Siklus CRUD & persistensi ke disk | Insert `CUST-999` -> Get -> Update status `Blacklisted` -> Reload instance `JsonStore` baru -> Delete | Data tersimpan konsisten setelah reload dari file JSON dan terhapus bersih saat `delete` | PASS |

### B. Telemetri API & Header Multi-Node (`backend/tests/test_api_telemetry.py`)

| ID | Nama Test Case | Endpoint & Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-TEL-01** | Endpoint informasi sistem & telemetri | `GET /api/info` | HTTP `200 OK`; mengembalikan `status: "ok"`, `instance_id`, `service: "MotoRent-Cloud API"`, dan `uptime_seconds` numerik | PASS |
| **TC-TEL-02** | Injeksi header `X-Instance-Id` | `GET /api/info` (berlaku pada semua response) | Header HTTP `x-instance-id` selalu ada dan tidak kosong untuk melacak node pemroses | PASS |
| **TC-TEL-03** | Endpoint root API | `GET /` | HTTP `200 OK`; pesan sambutan memuat identitas `MotoRent` | PASS |

### C. Autentikasi, Registrasi & RBAC (`backend/tests/test_auth.py`)

| ID | Nama Test Case | Endpoint & Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-AUTH-01** | Login akun Admin seed | `POST /api/auth/login` (`admin@motorent.cloud` / `admin123`) | HTTP `200 OK`; mengembalikan JWT `access_token`, `token_type: "bearer"`, `user.role: "admin"` | PASS |
| **TC-AUTH-02** | Login akun Pelanggan seed | `POST /api/auth/login` (`andi@motorent.cloud` / `password123`) | HTTP `200 OK`; `user.role: "customer"`, terhubung ke `customer_id: "CUST-001"` | PASS |
| **TC-AUTH-03** | Penolakan kredensial tidak valid | `POST /api/auth/login` dengan password salah & email tidak terdaftar | HTTP `401 Unauthorized` pada kedua kasus | PASS |
| **TC-AUTH-04** | Registrasi pelanggan baru & profil terhubung atomik | `POST /api/auth/register` (`budi.santoso@gmail.com`, SIM `SIM-A-998877`); lalu ulangi email sama | Registrasi pertama HTTP `201 Created`, otomatis membuat `CUST-xxx` berstatus `Active` di store. Registrasi duplikat ditolak HTTP `400 Bad Request` | PASS |
| **TC-AUTH-05** | Resolusi profil sesi Bearer Token | `GET /api/auth/me` dengan token valid, tanpa token, dan token palsu | Token valid -> HTTP `200 OK` dengan profil user; tanpa token / token tidak valid -> HTTP `401 Unauthorized` | PASS |

### D. Manajemen Pelanggan / Customer CRUD (`backend/tests/test_customers.py`)

| ID | Nama Test Case | Endpoint & Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-CUST-01** | Tambah pelanggan baru | `POST /api/customers` (nama, telepon, SIM `SIM-A-998877`, status `Active`) | HTTP `201 Created`; ID berformat `CUST-xxx` terbuat otomatis | PASS |
| **TC-CUST-02** | Validasi nomor SIM kosong | `POST /api/customers` dengan `license_number: "   "` | Ditolak dengan HTTP `422` / `400` | PASS |
| **TC-CUST-03** | Ambil daftar pelanggan & filter status | `GET /api/customers`, `?status=Active`, `?status=Blacklisted` | HTTP `200 OK`; hasil terfilter sesuai status (`CUST-003` muncul di `Blacklisted`) | PASS |
| **TC-CUST-04** | Ambil detail pelanggan by ID & 404 | `GET /api/customers/CUST-001` dan `GET /api/customers/CUST-9999` | ID valid -> HTTP `200 OK` (`Andi Pratama`); ID tidak ada -> HTTP `404 Not Found` | PASS |
| **TC-CUST-05** | Perbarui nomor telepon & status blacklist | `PUT /api/customers/CUST-002` (`phone` baru, `status: "Blacklisted"`) | HTTP `200 OK`; data terbarui permanen di store | PASS |
| **TC-CUST-06** | Proteksi hapus pelanggan yang masih menyewa | `DELETE /api/customers/{id}` saat ada transaksi `Ongoing`, lalu setelah transaksi dihapus | Saat ada sewa aktif -> ditolak HTTP `400` (`ongoing rental`); setelah bersih -> HTTP `200 OK` | PASS |

### E. Manajemen Armada / Vehicle CRUD (`backend/tests/test_vehicles.py`)

| ID | Nama Test Case | Endpoint & Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-VEH-01** | Tambah unit armada baru | `POST /api/vehicles` (`Honda PCX 160`, `Motor`, `R 7788 XY`, `130000`) | HTTP `201 Created`; ID berformat `VEH-xxx`, status `Available` | PASS |
| **TC-VEH-02** | Validasi tarif harian negatif | `POST /api/vehicles` dengan `daily_rate: -50000` | Ditolak HTTP `422 Unprocessable Entity` | PASS |
| **TC-VEH-03** | Daftar armada & filter kategori/status | `GET /api/vehicles`, `?category=Mobil`, `?category=Motor`, `?status=Available` | HTTP `200 OK`; seluruh item sesuai parameter filter | PASS |
| **TC-VEH-04** | Ambil detail unit by ID & 404 | `GET /api/vehicles/VEH-001` dan `GET /api/vehicles/VEH-9999` | ID valid -> HTTP `200 OK` (`Yamaha NMAX 155`); ID tidak ada -> HTTP `404 Not Found` | PASS |
| **TC-VEH-05** | Perbarui tarif & status perawatan | `PUT /api/vehicles/VEH-001` (`daily_rate: 125000`, `status: "Maintenance"`) | HTTP `200 OK`; tarif dan status berhasil berubah | PASS |
| **TC-VEH-06** | Proteksi hapus unit yang sedang disewa | `DELETE /api/vehicles/{id}` saat status `Rented` & ada rental `Ongoing` | Ditolak HTTP `400` (`rented`); baru bisa dihapus setelah status kembali `Available` | PASS |
| **TC-VEH-07** | Atribut spesifikasi lengkap & foto unit | `GET /api/vehicles/VEH-001` & `POST /api/vehicles` dengan `seats`, `transmission`, `image_url` | Mengembalikan atribut `seats`, `transmission`, dan `image_url` (termasuk foto `/vehicles/yamaha-nmax.png`) | PASS |

### F. Mesin Transaksi Sewa & Siklus Hidup (`backend/tests/test_rentals.py`)

| ID | Nama Test Case | Endpoint & Input | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-RENT-01** | Pembuatan transaksi sewa & perubahan status atomik | `POST /api/rentals` (`CUST-001`, `VEH-003`, `duration_days: 3`) | HTTP `201 Created`; `total_cost = 3 * daily_rate`, `rental_status: "Ongoing"`, dan status `VEH-003` otomatis berubah menjadi `Rented` | PASS |
| **TC-RENT-02** | Penolakan pelanggan berstatus Blacklist | `POST /api/rentals` dengan `CUST-003` (Blacklisted) | Ditolak HTTP `400 Bad Request` dengan pesan `blacklisted` | PASS |
| **TC-RENT-03** | Penolakan unit tidak tersedia (*Maintenance*) | `POST /api/rentals` pada `VEH-004` berstatus `Maintenance` | Ditolak HTTP `400 Bad Request` (`not available`) | PASS |
| **TC-RENT-04** | Pencegahan *Double-Booking* (Race/Duplicate Guard) | Dua request `POST /api/rentals` berturut-turut untuk `VEH-005` | Request pertama `201 Created`; request kedua ditolak HTTP `400 Bad Request` | PASS |
| **TC-RENT-05** | Filter daftar transaksi sewa | `GET /api/rentals`, `?status=Ongoing`, `?customer_id=CUST-002` | HTTP `200 OK`; seluruh data sesuai filter status dan pelanggan | PASS |
| **TC-RENT-06** | Pengembalian kendaraan & proteksi double-return | `POST /api/rentals/{id}/return` dua kali | Pertama -> HTTP `200 OK`, `rental_status: "Completed"`, `returned_at` terisi, unit kembali `Available`. Kedua -> ditolak HTTP `400` | PASS |
| **TC-RENT-07** | Pembatalan transaksi sewa | `POST /api/rentals/{id}/cancel` pada transaksi `Ongoing` | HTTP `200 OK`, `rental_status: "Canceled"`, dan unit otomatis kembali `Available` | PASS |

---

## 3. Frontend UI/UX & End-to-End Flow Test Cases (14 Kasus)

| ID | Fitur / Alur | Langkah Pengujian | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-UI-01** | Pemuatan Landing Page & Asset Gambar | Buka `http://localhost:8080/` (atau `:5174/`) | Seluruh 11 gambar (logo SVG, hero, 5 foto asli armada, 3 foto destinasi Purwokerto) termuat sempurna (`naturalWidth > 0`), judul tab `MotoRent Purwokerto \| Sewa Motor dan Mobil` | PASS |
| **TC-UI-02** | Sticky Search Bar & Filter Kategori | Klik tab `Motor`, `Mobil`, `Semua`, ketik pencarian `Avanza`, pilih status `Tersedia` | Bar menempel saat scroll; daftar kartu armada terfilter sesuai kategori, kata kunci, dan status | PASS |
| **TC-UI-03** | Panduan Rute Wisata Purwokerto | Klik tombol `Pilih Unit untuk Rute Ini` pada kartu Baturraden / Pusat Kota / Limpakuwus | Otomatis memicu alur sewa untuk unit rekomendasi (`NMAX`, `BeAT`, `Avanza`) | PASS |
| **TC-UI-04** | Guest Booking Modal & Penutupan Keyboard | Sebagai tamu, klik `Pesan Unit Ini` -> tekan tombol `Escape` | Modal ajakan login/daftar muncul dengan latar gelap, dan tertutup bersih saat tombol `Escape` ditekan | PASS |
| **TC-UI-05** | Booking State Preservation pasca Login | Sebagai tamu, klik `Pesan Unit Ini` pada unit tertentu -> klik `Masuk ke Akun` -> login sebagai Pelanggan | Setelah login sukses, modal konfirmasi sewa otomatis terbuka untuk unit yang tadi dipilih | PASS |
| **TC-UI-06** | 1-Click Demo Login (Admin & Pelanggan) | Di halaman Login, klik `Demo Admin` atau `Demo Pelanggan` | Langsung masuk ke portal sesuai peran tanpa perlu mengetik kredensial manual | PASS |
| **TC-UI-07** | Registrasi Pelanggan Mandiri | Buka halaman Daftar -> isi Nama, Email, Password, No HP, Nomor SIM -> klik `Daftar Sekarang` | Akun & profil pelanggan `Active` terbuat; langsung masuk ke Portal Penyewa | PASS |
| **TC-UI-08** | Modal Booking & Kalkulasi Tarif Real-Time | Buka modal booking -> klik preset durasi `1 hr`, `3 hr`, `7 hr`, `14 hr` -> klik `Konfirmasi Sewa` | Total biaya (`Tarif Harian x Hari`) berubah otomatis tanpa loncatan layout (`tabular-nums`); transaksi tersimpan & status unit berubah `Disewa` | PASS |
| **TC-UI-09** | Portal Pelanggan ("Sewa Saya") | Login Pelanggan -> buka menu `Sewa Saya` -> klik `Kembalikan Kendaraan` / `Cetak` | Kartu sewa aktif berpindah ke riwayat `Selesai`, unit kembali tersedia, dialog cetak bukti terbuka | PASS |
| **TC-UI-10** | Collapsible Pro Sidebar (Admin & Pelanggan) | Klik tombol ciutkan (`<`) dan perluas (`>`) pada sidebar kiri; klik `Halaman Publik` | Sidebar menyusut ke mode ikon saja dan melebar kembali mulus; mode pratinjau publik menampilkan banner kembali ke portal | PASS |
| **TC-UI-11** | Admin Master Armada CRUD & Maintenance | Login Admin -> `Master Armada` -> Tambah Unit, Edit Tarif, Toggle Maintenance, Hapus Unit | Perubahan langsung tercermin di tabel admin (dengan thumbnail foto) maupun katalog publik | PASS |
| **TC-UI-12** | Admin Manajemen Pelanggan & Histori | Login Admin -> `Data Pelanggan` -> Toggle `Blacklist/Active` -> klik ikon Histori | Status kelayakan pelanggan berubah; modal histori menampilkan daftar transaksi & total pengeluaran pelanggan | PASS |
| **TC-UI-13** | Admin Panel Diagnostik Cloud | Login Admin -> buka `Diagnostik Cloud` -> klik `Ping Node` | Menampilkan `instance_id` aktif, versi layanan, `uptime_seconds`, dan diagram topologi Multi-AZ | PASS |
| **TC-UI-14** | Responsivitas Mobile & Zero Console Error | Uji viewport Desktop (`1280x850`) dan Mobile (`390x844`) | `0` horizontal overflow di kedua ukuran layar, target sentuh tombol minimal `44px`, dan `0` JavaScript console error | PASS |

---

## 4. Pengujian Infrastruktur Cloud & Multi-AZ (4 Kasus)

| ID | Skenario Infrastruktur | Cara Verifikasi | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-CLD-01** | Orkestrasi Multi-Container Docker | Jalankan `docker compose up -d` lalu `docker ps` | 3 container aktif dan sehat: `motorent-backend-node1` (`8001`), `motorent-backend-node2` (`8002`), dan `motorent-load-balancer` (`8080`) | PASS |
| **TC-CLD-02** | Load Balancing Round-Robin Nginx | Lakukan beberapa request berulang ke `http://localhost:8080/api/info` | Header `X-Instance-Id` dan field `instance_id` bergantian antara `ec2-ap-southeast-3a-node1` dan `ec2-ap-southeast-3b-node2` | PASS |
| **TC-CLD-03** | Sinkronisasi Data Shared Volume | Buat transaksi melalui port `8080`, lalu periksa kedua node backend | Data tersinkronisasi melalui volume `./backend/data:/app/data` tanpa kehilangan data saat container di-restart | PASS |
| **TC-CLD-04** | Kepatuhan Arsitektur Nir-Database SQL | Inspeksi `docker-compose.yml` dan `backend/requirements.txt` | Tidak ada service PostgreSQL, MySQL, MongoDB, maupun SQLite; 100% menggunakan FastAPI in-memory JSON dengan `threading.RLock` | PASS |

---

## 5. Perintah Menjalankan Pengujian Ulang

```powershell
# 1. Jalankan seluruh 30 automated backend tests (Pytest)
.\backend\.venv\Scripts\pytest.exe -c backend/pytest.ini backend/tests/ -v

# 2. Verifikasi TypeScript & Production Build Frontend
npm --prefix frontend run build

# 3. Jalankan E2E Click-Through & Delivery Gate (Playwright)
node .scratch/capture_flow.cjs
```

---

## 6. Panduan Manual Testing (Step-by-Step di Browser)

Gunakan panduan ini untuk menguji sendiri seluruh fitur secara manual di browser (misalnya `http://localhost:8080` via Docker atau `http://localhost:5173` / `:5174` via Vite), sekaligus sebagai skenario demonstrasi ke dosen.

### Persiapan Awal
1. Pastikan server berjalan (`docker compose up -d` untuk port `8080`, atau backend `uvicorn` + `npm run dev`).
2. Buka browser dan tekan `F12` (DevTools -> tab **Console** & **Network**) untuk memastikan tidak ada error merah selama pengujian.
3. Kredensial Demo Siap Pakai:
   * **Admin:** `admin@motorent.cloud` / `admin123` (atau klik tombol **Demo Admin**)
   * **Pelanggan (Aktif):** `andi@motorent.cloud` / `password123` (atau klik tombol **Demo Pelanggan**)
   * **Pelanggan Blacklist (untuk uji tolak sewa oleh Admin):** `CUST-003` (*Dimas Saputra*)

---

### Skenario 1: Pengunjung Tamu (Landing Page & Booking State Preservation)
1. Buka halaman utama (`/`).
   * **Cek:** Logo geometris MotoRent tampil tajam, 5 foto asli armada & 3 foto destinasi Purwokerto (Baturraden, Alun-Alun Purwokerto, Gunung Slamet) muncul sempurna.
2. Scroll ke bawah hingga bar filter menyentuh bagian atas layar.
   * **Cek:** Bar filter menempel (*sticky*). Klik tab **Motor** (hanya 3 motor muncul), klik **Mobil** (hanya 2 mobil muncul), ketik `Avanza` di kotak cari (hanya Toyota Avanza muncul), lalu kembali ke **Semua**.
3. Klik tombol **Pesan Unit Ini** pada **Yamaha NMAX 155**.
   * **Cek:** Muncul modal *"Masuk untuk melanjutkan pemesanan"*. Tekan tombol `Escape` di keyboard -> modal harus langsung tertutup.
4. Klik lagi **Pesan Unit Ini** pada **Yamaha NMAX 155** -> klik **Masuk ke Akun** -> klik **Demo Pelanggan**.
   * **Cek:** Setelah login berhasil, aplikasi otomatis membawa Anda kembali dan langsung membuka **Modal Konfirmasi Pemesanan** untuk **Yamaha NMAX 155** dengan profil **Andi Pratama (Terverifikasi)** terkunci otomatis.

---

### Skenario 2: Transaksi Sewa & Portal Pelanggan ("Sewa Saya")
1. Pada modal booking Yamaha NMAX 155, klik preset durasi **3 hr**.
   * **Cek:** Total biaya otomatis terhitung **Rp360.000** (`Rp120.000 x 3`).
2. Klik **Konfirmasi Sewa**.
   * **Cek:** Muncul notifikasi sukses, dan badge status Yamaha NMAX 155 langsung berubah dari **Tersedia** (hijau) menjadi **Disewa** (kuning) serta tombolnya menjadi nonaktif (**Tidak Tersedia**).
3. Klik **Kembali ke Portal** -> buka menu **Sewa Saya** di sidebar kiri.
   * **Cek:** Sidebar menampilkan badge **1 Aktif**. Di halaman *Sewa Saya*, muncul kartu transaksi aktif Yamaha NMAX 155 lengkap dengan kode `RENT-xxx`, plat nomor, dan total biaya.
4. Klik tombol **Kembalikan Kendaraan** lalu konfirmasi dialog.
   * **Cek:** Transaksi berpindah ke bagian **Histori Transaksi Sebelumnya** berstatus **Selesai**, badge aktif di sidebar hilang, dan saat kembali ke **Katalog Sewa**, Yamaha NMAX 155 kembali berstatus **Tersedia**.
5. Klik tombol **Cetak** pada transaksi selesai -> dialog cetak struk browser terbuka.
6. Klik **Keluar Akun** di bagian bawah sidebar kiri.

---

### Skenario 3: Registrasi Pelanggan Baru (Validasi SIM & Duplikat)
1. Dari beranda, klik **Daftar**.
2. Isi form:
   * Nama: `Rina Kusuma`
   * Email: `rina@test.com`
   * Kata Sandi: `rahasia123`
   * No HP: `081234500001`
   * Nomor SIM: `SIM-C-889900`
3. Klik **Daftar Sekarang**.
   * **Cek:** Langsung masuk ke Portal Penyewa atas nama `Rina Kusuma` tanpa perlu login ulang.
4. Logout, lalu coba daftar lagi menggunakan email yang sama (`rina@test.com`).
   * **Cek:** Muncul pesan error merah bahwa email sudah terdaftar (tidak boleh berhasil membuat akun ganda).

---

### Skenario 4: Back-Office Admin (Sidebar, CRUD Armada, Blacklist & Diagnostik)
1. Klik **Masuk** -> klik **Demo Admin**.
   * **Cek:** Masuk ke **Ringkasan Bisnis** dengan sidebar kiri gelap. Coba klik tombol panah kecil (`<`) di kanan atas sidebar -> sidebar menyusut jadi ikon saja; klik lagi (`>`) -> sidebar melebar kembali.
2. Buka menu **Master Armada**:
   * Klik **Tambah Unit** -> buat `Honda PCX 160`, kategori `Motor`, plat `R 7788 XY`, tarif `135000` -> simpan. **Cek:** Unit baru muncul di tabel.
   * Klik ikon **Kunci Inggris (Maintenance)** pada unit tersebut -> status berubah jadi **Maintenance**.
   * Klik ikon **Hapus (Tong Sampah)** -> unit terhapus dari tabel.
3. Buka menu **Data Pelanggan**:
   * Pastikan **Rina Kusuma** dari Skenario 3 otomatis tercatat di tabel pelanggan dengan status **Active**.
   * Pastikan **Dimas Saputra (`CUST-003`)** berstatus **Blacklisted**.
   * Klik ikon **Histori** pada **Andi Pratama (`CUST-001`)** -> muncul modal riwayat transaksi & total pengeluarannya.
4. Uji Proteksi Blacklist:
   * Masuk ke **Master Armada** -> mode **Katalog Publik** -> klik **Sewa Sekarang** pada unit tersedia -> coba pilih `Dimas Saputra [Diblokir]` di dropdown penyewa.
   * **Cek:** Opsi `Dimas Saputra` dinonaktifkan (*disabled*) sehingga tidak bisa dibooking.
5. Buka menu **Status Sistem**:
   * Lihat bagian **Kesehatan Layanan Inti** dan klik **Uji Koneksi**.
   * **Cek:** Semua 4 layanan inti berstatus **Operasional** dengan latensi aktual (`ms`).
   * Klik **Uji Distribusi (5x)** -> tabel **Riwayat Uji Koneksi & Node** bertambah 5 baris `200 OK`. Jika dijalankan via Docker port `8080`, kolom `Node Server` bergantian antara node1 dan node2.

---

### Skenario 6: Upload Gambar Kendaraan (`.webp` / `.svg`) & Profil Tim (`/tim`)
1. **Upload Gambar `.webp` / `.svg` di Master Armada:**
   * Login sebagai Admin (`admin@motorent.cloud`) -> buka **Master Armada** -> klik **Tambah Unit**.
   * Isi Model `Yamaha YZF-R7`, Kategori `Motor`, Plat `R 5673 AB`, Tarif `250000`, Kursi `2`, Transmisi `Manual`.
   * Pada bagian **Foto / Ikon Unit (.webp atau .svg)**, unggah berkas `.webp` atau `.svg` valid (`<= 300 KB`).
   * **Cek:** Thumbnail pratinjau langsung tampil di modal; klik **Simpan Unit** -> gambar tampil di tabel **Master Armada** dan langsung terlihat di kartu **Landing Page** publik maupun **Katalog Sewa**.
   * Uji validasi negatif: coba unggah file selain `.webp`/`.svg` (misal `.txt`) atau SVG berisi `<script>` -> file ditolak / tag berbahaya dibersihkan sebelum disimpan.
2. **Halaman Khusus Profil Tim (`/tim`):**
   * Dari Landing Page, klik **Profil Tim** pada Navbar atau Footer.
   * **Cek:** URL berpindah ke `/tim`, menampilkan keempat anggota **Kelompok Baja Hitam (IF-12-02)** dengan NIM dan peran lengkap, serta halaman tetap tampil normal saat di-refresh (`F5`).

---

### Skenario 7: Verifikasi Lengkap Fitur **Status Sistem**
1. **Pengujian Layanan Normal (Lokal / Vercel / Heroku):**
   * Masuk sebagai Admin -> buka menu **Status Sistem**.
   * **Ekspektasi:** Status banner hijau *"Semua Layanan Operasional"*, 4 endpoint (`/api/info`, `/api/vehicles`, `/api/customers`, `/api/rentals`) menampilkan status **Operasional** dan angka latensi (`ms`), serta *Uptime* server tampil nyata.
2. **Pengujian Distribusi Request (`Uji Distribusi (5x)`):**
   * Klik tombol **Uji Distribusi (5x)**.
   * **Ekspektasi:** Tabel **Riwayat Uji Koneksi & Node** langsung menambahkan 5 baris hasil request berstatus **200 OK** beserta timestamp dan latensi tiap permintaan.
3. **Pengujian Deteksi Gangguan (*Negative Test*):**
   * Matikan backend sementara (atau aktifkan mode *Offline* di tab Network DevTools) -> klik **Uji Koneksi**.
   * **Ekspektasi:** Aplikasi tetap stabil (tidak blank/crash), indikator berubah menjadi merah *"Sebagian layanan tidak merespons"*, badge endpoint berubah ke **Gangguan**, dan riwayat mencatat **ERROR**.

---

### Skenario 5: Uji Responsivitas Mobile
1. Di halaman beranda (`/`), tekan `F12` lalu aktifkan **Toggle Device Toolbar (`Ctrl+Shift+M`)** dan pilih ukuran **iPhone 12/14 (`390 x 844`)**.
2. Scroll dari atas ke footer.
   * **Cek:** Tidak ada elemen yang terpotong ke kanan (tidak ada *horizontal scroll*), kartu armada menumpuk 1 kolom rapi, dan seluruh tombol nyaman ditekan.

