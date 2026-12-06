# MotoRent Cloud

Aplikasi web penyewaan motor dan mobil untuk wilayah Purwokerto, dengan pemisahan frontend, load balancer, dan beberapa instance backend yang berbagi penyimpanan data lokal tanpa database eksternal.

## Arsitektur Sistem Saat Ini

MotoRent Cloud memakai arsitektur hybrid PaaS dan simulasi container multi-node:

```text
[Browser Pengguna]
   ├── Halaman Web (/ , /tim , Portal) ──> Vercel (Vite + React SPA)
   └── Permintaan API (/api/*)          ──> Heroku Container (Nginx Load Balancer)
                                               ├── Round-Robin #1: heroku-az1-node1 (:8001)
                                               └── Round-Robin #2: heroku-az2-node2 (:8002)
                                                        │
                                                        ▼
                                            Penyimpanan JSON Bersama (store.json)
```

- **Frontend (Vercel):** Menyajikan antarmuka publik, halaman profil tim (`/tim`), autentikasi, portal penyewa, dan panel admin ([vercel.json](vercel.json)). Saat berjalan di domain produksi non-localhost, [frontend/src/api.ts](frontend/src/api.ts) mengarahkan permintaan `/api/*` ke layanan backend Heroku (atau mengikuti `VITE_API_BASE_URL` jika diisi).
- **Backend & Load Balancer (Heroku Container):** Satu container menjalankan Nginx reverse proxy di depan dua worker FastAPI (`heroku-az1-node1` dan `heroku-az2-node2`) menggunakan algoritma **Round-Robin** ([Dockerfile.heroku](Dockerfile.heroku), [nginx/heroku.nginx.conf.template](nginx/heroku.nginx.conf.template), [scripts/start-heroku.sh](scripts/start-heroku.sh)).
- **Penyimpanan Data:** Seluruh data armada, pelanggan, pengguna, dan transaksi sewa dikelola di memori Python menggunakan penguncian file lintas proses (*file lock*) dan disimpan ke `backend/data/store.json` tanpa database eksternal.

## Fitur Utama

1. **Halaman Publik & Pencarian Armada (`/`):** Daftar motor dan mobil lengkap dengan filter kategori (`Semua`, `Motor`, `Mobil`), pencarian unit/plat nomor, status ketersediaan, panduan rute Purwokerto, dan halaman profil tim (`/tim`).
2. **Autentikasi & Hak Akses (Admin dan Penyewa):** Registrasi penyewa baru dengan verifikasi nomor SIM dan login berbasis JWT (`admin@motorent.cloud` untuk admin; akun penyewa terpisah untuk pelanggan).
3. **Pemesanan Fleksibel & Portal Penyewa (`Sewa Saya`):** Pemesanan mendukung pemilih tanggal ambil dan tanggal kembali (1 sampai 90 hari), pencegahan double-booking, serta pengembalian atau pembatalan langsung oleh penyewa.
4. **Panel Admin Operasional:**
   - **Master Armada:** Tambah, ubah, atur perawatan, dan hapus unit kendaraan, termasuk unggah foto `.webp` atau ikon `.svg`.
   - **Data Pelanggan & Transaksi:** Kelola status pelanggan (`Active` / `Blacklisted`), riwayat sewa, serta rekap pendapatan (*Total Omset*).
   - **Status Sistem:** Pemeriksaan latensi 4 endpoint inti dan tombol **Uji Distribusi (5x)** untuk melihat pembagian request antar node server secara langsung.

## Teknologi yang Digunakan

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic, PyJWT
- **Load Balancer & Container:** Nginx, Docker, Docker Compose
- **Hosting PaaS:** Vercel (Frontend) & Heroku Container (Nginx + Multi-Node API)
- **Pengujian:** Pytest (35 automated tests) dan Playwright E2E

## Menjalankan Secara Lokal

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173` di browser (permintaan `/api/*` otomatis diteruskan ke `http://127.0.0.1:8000`).

### 3. Pengujian Otomatis

```bash
# Build frontend
npm --prefix frontend run build

# Jalankan 35 automated test backend (memakai direktori sementara agar store.json dev aman)
.\backend\.venv\Scripts\pytest.exe -c backend/pytest.ini backend/tests/
```

### 4. Simulasi Multi-Node Lokal dengan Docker Compose

```bash
npm --prefix frontend run build
docker compose up --build
```

Akses melalui `http://localhost:8080`. Nginx akan membagi request secara bergantian antara `ec2-ap-southeast-3a-node1` dan `ec2-ap-southeast-3b-node2`.

## Struktur Direktori Utama

```text
MotoRent-Cloud/
├── backend/
│   ├── app/
│   │   ├── routers/          # Endpoint auth, vehicles, customers, rentals
│   │   ├── engine.py         # Aturan transaksi sewa & pengembalian
│   │   ├── main.py           # Konfigurasi FastAPI, CORS, dan /api/info
│   │   ├── schemas.py        # Validasi data & sanitasi gambar WebP/SVG
│   │   └── store.py          # Penyimpanan JSON & sinkronisasi antar proses
│   ├── data/store.json       # Snapshot data lokal
│   ├── tests/                # 35 unit & integration test (Pytest)
│   └── Dockerfile            # Image backend untuk Docker Compose
├── frontend/
│   ├── src/
│   │   ├── components/       # LandingPage, TeamProfile, Login, Register, Portal Admin/Penyewa
│   │   ├── utils/            # Helper tanggal & validasi durasi sewa
│   │   ├── api.ts            # Client API & pemilihan URL backend (lokal vs Heroku)
│   │   └── App.tsx           # Routing halaman & workspace utama
│   └── package.json
├── nginx/
│   ├── nginx.conf            # Config Nginx untuk Docker Compose lokal
│   └── heroku.nginx.conf.template  # Config Nginx Round-Robin di Heroku
├── scripts/
│   └── start-heroku.sh       # Menjalankan 2 node FastAPI + Nginx di container Heroku
├── Dockerfile.heroku         # Multi-stage build container untuk Heroku
├── heroku.yml                # Konfigurasi deploy container Heroku
├── vercel.json               # Konfigurasi Vercel Services
├── docker-compose.yml        # Kluster simulasi lokal
├── DEPLOYMENT.md             # Panduan deploy Vercel, Heroku, & Docker
└── README.md
```

## Tim Pengembang (Kelompok Baja Hitam - IF-12-02)

Telkom University Purwokerto - S1 Teknik Informatika:

| No | Nama Lengkap | NIM | Peran |
| :-: | :--- | :--- | :--- |
| 1 | Marzhendo Galang Saputra | 103112400102 | Frontend UI/UX & System Integration |
| 2 | Ryan Muhammad Saputra | 103112400109 | Backend API & Multi-Node Infrastructure |
| 3 | Aedil Riski Ansyah | 103112400101 | Cloud Architecture & Quality Assurance |
| 4 | Ma'ruf Sariffudin | 103112400128 | System Analysis & Documentation |

## Dokumentasi Tambahan

- [DEPLOYMENT.md](DEPLOYMENT.md): Langkah deployment Vercel, Heroku Container, dan simulasi Docker.
- [docs/TEST_CASES.md](docs/TEST_CASES.md): Daftar skenario pengujian backend dan E2E.
- [GLOSSARY.md](GLOSSARY.md): Ringkasan istilah entitas dan infrastruktur.
