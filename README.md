# MotoRent Cloud

Aplikasi web penyewaan motor dan mobil untuk wilayah Purwokerto dengan arsitektur terpisah antara tampilan web, pembagi beban (*load balancer*), dan beberapa layanan backend yang berbagi penyimpanan data lokal tanpa database eksternal.

## Arsitektur Sistem

```text
[Browser Pengguna]
   ├── Halaman Web (/ , /tim , Portal) ──> Vercel (Frontend React + Vite)
   └── Permintaan Data (/api/*)        ──> Heroku Container (Nginx)
                                              ├── heroku-az1-node1 (:8001)
                                              └── heroku-az2-node2 (:8002)
                                                       │
                                                       ▼
                                           File Data Bersama (store.json)
```

- **Frontend (Vercel):** Menyajikan katalog publik, profil tim (`/tim`), halaman masuk/daftar, serta portal penyewa dan admin ([vercel.json](vercel.json)). Pada domain produksi, [frontend/src/api.ts](frontend/src/api.ts) mengarahkan permintaan `/api/*` ke backend Heroku.
- **Backend & Load Balancer (Heroku):** Satu container menjalankan Nginx di depan dua layanan FastAPI (`heroku-az1-node1` dan `heroku-az2-node2`) secara bergantian ([Dockerfile.heroku](Dockerfile.heroku), [scripts/start-heroku.sh](scripts/start-heroku.sh)).
- **Penyimpanan Data:** Data kendaraan, pelanggan, akun, dan transaksi dikelola di memori Python dengan penguncian berkas (*file lock*) dan disinkronkan ke `backend/data/store.json`.

## Fitur Utama

- **Katalog & Pencarian (`/`):** Daftar motor dan mobil lengkap dengan filter kategori, pencarian nama/plat nomor, status ketersediaan, serta halaman profil tim (`/tim`).
- **Akun & Pemesanan:** Pendaftaran penyewa (dengan nomor SIM), login berbasis token, pemilihan tanggal ambil dan kembali (`1–90` hari), serta menu **Sewa Saya** untuk memantau dan mengembalikan unit.
- **Panel Admin:** Kelola unit kendaraan (tambah, ubah, hapus, unggah gambar `.webp`/`.svg`), kelola data pelanggan, lihat **Total Omset**, serta pantau kesehatan layanan dan pembagian node pada menu **Status Sistem**.

## Teknologi

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic, PyJWT
- **Infrastruktur & Pengujian:** Nginx, Docker Compose, Vercel, Heroku Container, Pytest (35 test), Playwright

## Menjalankan Lokal

```bash
# 1. Backend (http://127.0.0.1:8000)
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 2. Frontend (http://localhost:5173) - jalankan di terminal terpisah
cd frontend
npm install
npm run dev
```

Pengujian dan simulasi multi-node lokal:

```bash
# Build frontend & jalankan backend test
npm --prefix frontend run build
.\backend\.venv\Scripts\pytest.exe -c backend/pytest.ini backend/tests/

# Simulasi Nginx + 2 node backend lokal (http://localhost:8080)
docker compose up --build
```

## Struktur Utama

- `backend/` — API FastAPI, aturan transaksi sewa, penyimpanan JSON, dan 35 test.
- `frontend/` — Antarmuka web React + TypeScript.
- `nginx/` & `scripts/` — Konfigurasi Nginx dan skrip startup multi-node Heroku.
- `vercel.json`, `heroku.yml`, `Dockerfile.heroku`, `docker-compose.yml` — Konfigurasi deployment cloud dan lokal.

## Tim Pengembang (Kelompok Baja Hitam - IF-12-02)

S1 Teknik Informatika - Telkom University Purwokerto:

| No | Nama Lengkap | NIM | Peran |
| :-: | :--- | :--- | :--- |
| 1 | Marzhendo Galang Saputra | 103112400102 | Frontend UI/UX & System Integration |
| 2 | Ryan Muhammad Saputra | 103112400109 | Backend API & Multi-Node Infrastructure |
| 3 | Aedil Riski Ansyah | 103112400101 | Cloud Architecture & Quality Assurance |
| 4 | Ma'ruf Sariffudin | 103112400128 | System Analysis & Documentation |

## Referensi Tambahan

- [DEPLOYMENT.md](DEPLOYMENT.md) — Panduan deploy Vercel, Heroku Container, dan Docker Compose.
- [docs/TEST_CASES.md](docs/TEST_CASES.md) — Skenario pengujian backend dan E2E.
- [GLOSSARY.md](GLOSSARY.md) — Daftar istilah sistem.
