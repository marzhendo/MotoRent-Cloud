# 22: Commercial System Status & Live API Health Monitor

**What to build:** Ganti halaman `Diagnostik Kluster Cloud` yang berisi teks praktikum/AI slop menjadi halaman **Status Sistem** komersial dengan pemantauan latensi endpoint API langsung, ringkasan layanan, dan log uji distribusi node (1x & 5x ping).

**Blocked by:** None (can start immediately)

**Status:** completed

- [x] Hapus seluruh teks akademik ("Kepatuhan Aturan Praktikum", "Simulasi AWS Multi-AZ Deployment", "tanpa database SQL eksternal") dan diagram kotak statis
- [x] Tampilkan status & latensi real-time (ms) untuk 4 layanan inti (`API Gateway`, `Katalog Armada`, `Direktori Pelanggan`, `Transaksi Sewa`)
- [x] Sediakan tombol `Uji Koneksi` (1x) dan `Uji Distribusi (5x)` dengan tabel log riwayat respon (`Waktu`, `Node Server`, `Status`, `Latensi`)
- [x] Perbarui label menu Sidebar & Ringkasan Bisnis menjadi `Status Sistem`
