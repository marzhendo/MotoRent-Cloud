# 23: Vercel Serverless Adapter & Heroku Container Deployment Config

**What to build:** Siapkan konfigurasi deployment **Dual-Ready** agar aplikasi bisa di-deploy gratis full-stack di **Vercel PaaS** (Frontend static + Python FastAPI Serverless `/api/*` dengan `/tmp/store.json` saat berjalan serverless, serta rewrite SPA untuk rute `/tim`) dan opsional di-deploy ke **Heroku Container** (`heroku.yml`) untuk backend Docker persisten.

**Blocked by:** None (can start immediately)

**Status:** completed

- [x] Serverless FastAPI adapter di `/api/index.py` dan konfigurasi `vercel.json` (SPA fallback + `/api/*` routing) tersedia di root proyek
- [x] `JsonStore` mendeteksi environment serverless read-only (`VERCEL`) dan otomatis menggunakan `/tmp/store.json` dengan seed data awal agar `/api/vehicles`, `/api/auth`, dan `/api/rentals` berjalan lancar di Vercel
- [x] `heroku.yml` tersedia di root proyek untuk men-deploy container Docker backend ke Heroku
- [x] Panduan deployment (`DEPLOYMENT.md`) diperbarui untuk mencantumkan langkah deploy Vercel & Heroku (termasuk cara screenshot tab Deployment Vercel untuk Tugas 12)
- [x] Unit test backend lolos untuk inisialisasi fallback `/tmp` atau environment serverless
