# 26: Admin Vehicle CRUD WebP/SVG Image Upload & Verification Docs

**What to build:** Tambahkan opsi upload gambar kendaraan berformat `.webp` dan `.svg` (lengkap dengan pratinjau langsung, validasi tipe/ukuran, sanitasi konten `.svg`, serta input kapasitas kursi & transmisi) di modal Tambah/Edit Unit Master Armada Admin, lalu perbarui `docs/TEST_CASES.md` termasuk pengujian fitur Upload Gambar dan Status Sistem.

**Blocked by:** 23: Vercel Serverless Adapter & Heroku Container Deployment Config

**Status:** completed

- [x] Modal Tambah & Edit Armada di Admin menyediakan unggahan file gambar `.webp` / `.svg` dengan pratinjau thumbnail dan tombol hapus/ganti gambar, serta input `seats` dan `transmission`
- [x] Frontend & backend memvalidasi format `.webp` / `.svg`, membatasi ukuran berkas aman, dan membersihkan skrip berbahaya dari file `.svg` sebelum disimpan ke `store`
- [x] Gambar `.webp` dan `.svg` yang diunggah admin langsung tampil di tabel Master Armada maupun di kartu Landing Page & Katalog Sewa (terverifikasi lewat Playwright E2E)
- [x] `docs/TEST_CASES.md` diperbarui mencakup test case upload `.webp`/`.svg` serta skenario lengkap pengujian fitur `Status Sistem` (termasuk uji 5x distribusi & deteksi offline)
