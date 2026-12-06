# Riset Desain UI/UX, Copywriting, & Verifikasi Status Sistem MotoRent

Dokumen ini merangkum hasil riset referensi website rental & desain (`awesome-design-md`), penyederhanaan copywriting untuk target audiens Purwokerto, strategi deployment **Vercel + Heroku Docker**, serta penjelasan lengkap fungsi & pengujian fitur **Status Sistem**.

---

## 1. Sintesis Riset Website & `awesome-design-md`

### A. Referensi Katalog `awesome-design-md` yang Dipilih
1. **Airbnb (`references/airbnb/DESIGN.md`):**
   - **Karakteristik:** Kanvas putih bersih (`#FFFFFF`), permukaan lembut (`#F7F7F7`), spasi antar-seksi lapang (`64px`), bobot judul yang tidak berlebihan (`500`–`700`), satu warna aksen dominan untuk tombol & kapsul pencarian, **Floating Pill Search Bar** (`rounded-full`) tersegmentasi, serta kartu produk berbasis foto yang minim garis kotak kaku.
   - **Penerapan di MotoRent:** Mengadopsi *Floating Segmented Pill Search Bar* dan *Photo-First Fleet Card* agar katalog motor/mobil lebih lega dan terasa seperti platform travel/hospitality komersial, dengan tetap mempertahankan aksen **Signal Orange** (`#EA580C`).
2. **Uber (`references/uber/DESIGN.md`):**
   - **Karakteristik:** Kontras hitam-putih tegas (`#000000` / `#FFFFFF`), permukaan input `#EFEFEF`, tombol kategori berbentuk pill (`rounded-full`), dan pemindaian informasi perjalanan dalam hitungan detik.
   - **Penerapan di MotoRent:** Tombol pill tegas pada aksi utama kartu armada dan strip ringkas titik jemput lokal.

### B. Referensi Rental Kendaraan Indonesia (*Traveloka Cars*, *Movic Astra*, & Rental Lokal Jogja/Bandung)
Untuk audiens **warga lokal Purwokerto, wisatawan liburan (Baturraden/Limpakuwus), dan mahasiswa (UNSOED/Telkom/UMP)**:
- **Kejelasan Titik Jemput:** Menyebutkan *Stasiun Purwokerto*, *hotel kota*, dan *area kos/kampus* langsung menjawab kecemasan wisatawan yang baru turun kereta dan mahasiswa perantau.
- **Kelengkapan Fasilitas Nyata:** Untuk motor, menyertakan info *Sudah 2 Helm SNI & Jas Hujan*; untuk mobil, status *Lepas Kunci*.
- **Opsi Visual Dinamis di Admin:** Admin perlu dapat mengunggah foto unit kendaraan baru (`.webp` / `.svg`) langsung dari modal CRUD agar tidak muncul ikon placeholder generik saat menambah motor atau mobil baru (seperti pada kasus penambahan *Yamaha YZF-R7*).

---

## 2. Penyederhanaan Copywriting (Warga PWT, Wisatawan, & Mahasiswa)

| Bagian | Copywriting Sebelumnya | Copywriting Baru (Lebih Simpel & Lokal) |
| :--- | :--- | :--- |
| **Hero H1** | Sewa motor dan mobil di Purwokerto. Ambil di garasi atau antar ke stasiun. | **Sewa motor & mobil di Purwokerto.** |
| **Hero Subjudul** | Pilih unit sesuai kebutuhan perjalanan Anda. Tarif harian jelas sejak awal, sudah termasuk 2 helm SNI dan jas hujan untuk semua motor. | **Antar ke Stasiun Purwokerto, hotel, atau kos kampus. Tarif harian jelas, motor sudah termasuk 2 helm SNI dan jas hujan.** |
| **Strip Konteks** | *(belum ada)* | **Wisata Baturraden** · **Area Kampus Telkom & UNSOED** · **Bisa Lepas Kunci** |
| **CTA Utama** | Lihat Armada Tersedia / Rekomendasi Rute | **Cari Armada** / **Rute Wisata** |
| **Section Rute** | Pilih kendaraan sesuai rute perjalanan di Banyumas *(+ paragraf 2 baris)* | **Mau jalan ke mana di Purwokerto?** *(subjudul 1 baris singkat)* |
| **Section Layanan** | Tarif jelas di awal, unit siap pakai sejak kilometer pertama. *(+ narasi panjang)* | **Kenapa sewa di MotoRent** *(4 poin padat maksimal 1 kalimat per poin)* |
| **FAQ** | Kalimat panjang 2-3 baris | Jawaban langsung to-the-point (maksimal 1-2 kalimat) |

---

## 3. Penjelasan Fitur **Status Sistem** & Cara Test Keberhasilannya

Pada halaman Admin (`Menu Sidebar -> Status Sistem`, komponen `CloudDiagnostics.tsx`), fitur ini berfungsi sebagai **Operational API Health & Node Distribution Monitor** (serupa *Stripe Status* / *Cloudflare Status*), bukan sekadar teks pajangan.

### A. Fungsi Utama Fitur `Status Sistem`
1. **Memantau Kesehatan 4 Layanan Inti secara Live:**
   - Setiap kali halaman dibuka atau tombol **Uji Koneksi** ditekan, frontend mengukur waktu respons nyata (`performance.now()` dalam satuan `ms`) ke 4 endpoint utama:
     - `API Gateway & Kesehatan Server` (`/api/info`)
     - `Layanan Katalog Armada` (`/api/vehicles`) — sekaligus mengecek jumlah unit terdaftar
     - `Layanan Direktori Pelanggan` (`/api/customers`) — mengecek jumlah profil penyewa
     - `Layanan Transaksi Sewa` (`/api/rentals`) — mengecek total & transaksi berjalan
2. **Mengukur Kinerja & Uptime Backend:**
   - Menampilkan **Rata-Rata Latensi API (ms)** dari 4 endpoint tersebut dan **Uptime Server Aktif** serta versi API (`MotoRent-Cloud API v1.0.0`).
3. **Menguji Distribusi Request Antar Node Server (`Uji Distribusi (5x)`):**
   - Tombol **Uji Distribusi (5x)** mengirim 5 request HTTP berurutan ke `/api/info` dan mencatat setiap hasilnya (`Waktu`, `Node Server` dari `instance_id`, `HTTP 200 OK`, dan `Latensi ms`) ke tabel **Riwayat Uji Koneksi & Node** (10 catatan terakhir).
   - Pada arsitektur *Single Node* (misal uvicorn lokal atau 1 container Heroku/Vercel), tabel akan menampilkan 1 node yang sama (misal `DESKTOP-MOUI7DH`).
   - Pada arsitektur *Multi-Node Docker* (port `8080` di belakang Nginx Load Balancer), 5 request tersebut otomatis merotasi `ec2-ap-southeast-3a-node1` dan `ec2-ap-southeast-3b-node2`, sehingga admin dapat memverifikasi secara objektif bahwa load balancer aktif dan responsif.

### B. Cara Menguji Keberhasilan Fitur `Status Sistem`
1. **Test 1 — Verifikasi Kesehatan Layanan Normal (Lokal / Vercel / Heroku):**
   - Login sebagai **Admin** -> buka **Status Sistem**.
   - **Lulus jika:** Muncul indikator hijau *"Semua Layanan Operasional"*, 4 baris di *Kesehatan Layanan Inti* berstatus **Operasional** dengan angka latensi nyata (`> 0 ms`), dan kartu *Uptime* serta *Rata-Rata Latensi API* terisi angka.
2. **Test 2 — Uji Distribusi 5x Request:**
   - Klik tombol oranye **Uji Distribusi (5x)**.
   - **Lulus jika:** Tabel *Riwayat Uji Koneksi & Node* langsung bertambah 5 baris baru berstatus **200 OK** dengan waktu dan latensi aktual. *(Jika dijalankan di `http://localhost:8080` via `docker compose up`, kolom Node Server bergantian antara `node1` dan `node2` dan kartu atas menampilkan `2 node terdeteksi sesi ini`.)*
3. **Test 3 — Uji Deteksi Gangguan (*Negative Test*):**
   - Hentikan sementara server backend lokal (atau putus koneksi jaringan di DevTools -> *Offline*) -> klik **Uji Koneksi**.
   - **Lulus jika:** Halaman tidak crash, muncul banner error merah *"Sebagian layanan tidak merespons"*, badge layanan berubah dari hijau menjadi merah **Gangguan**, dan log mencatat status **ERROR**.
