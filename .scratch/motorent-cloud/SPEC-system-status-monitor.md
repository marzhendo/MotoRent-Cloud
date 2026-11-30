# Spec: Commercial System Status & Live API Health Monitor (Admin)

## Problem Statement

Halaman `Diagnostik Kluster Cloud` pada panel Admin saat ini berisi teks akademik yang tidak pantas ada di aplikasi web komersial ("Kepatuhan Aturan Praktikum", "Simulasi AWS Multi-AZ Deployment", "tanpa database SQL eksternal") serta diagram statis yang terasa seperti *AI slop*.

## Solution

Mengubah halaman tersebut menjadi **Status Sistem** bergaya *production status page* (terinspirasi Stripe/Cloudflare Status) yang benar-benar memantau kesehatan layanan secara langsung: mengukur latensi real-time tiap endpoint API (`/api/info`, `/api/vehicles`, `/api/customers`, `/api/rentals`), menampilkan jumlah data aktif, serta menyediakan **Log Uji Koneksi & Distribusi Node** (1x dan 5x ping beruntun) yang menampilkan rotasi `instance_id` dan latensi dalam milidetik secara nyata tanpa jargon praktikum.

## User Stories

1. As an admin, I want to see real-time operational status and response latency for every core API service so that I can verify the platform is healthy.
2. As an admin, I want to run a live connection check (single or 5x sequential probe) and view the timestamped node response log so that I can verify load distribution across backend instances objectively.
3. As an admin, I want the page to use clean commercial Indonesian copy without academic/coursework disclaimers so that the portal looks production-ready.

## Implementation Decisions

- **Rename & Positioning:** Ganti label menu dan judul halaman dari "Diagnostik Kluster Cloud" menjadi "Status Sistem".
- **Live Endpoint Probes:** Ukur latensi HTTP nyata (`performance.now()`) terhadap `/api/info`, `/api/vehicles`, `/api/customers`, dan `/api/rentals` untuk mengisi daftar kesehatan 4 layanan inti dan ringkasan volume data.
- **Interactive Ping Log:** Sediakan tombol "Uji Koneksi" (1x) dan "Uji Distribusi (5x)" yang mencatat hingga 10 riwayat ping terakhir (`Waktu`, `Node Server`, `HTTP`, `Latensi ms`) dalam tabel tabular bersih.
- **Visual Craft:** Gunakan palet Signal Orange & Asphalt (`#FFFFFF`, `#F7F7F5`, `#141413`, `#EA580C`), `tabular-nums` pada seluruh angka latensi & uptime, serta daftar layanan berbatas hairline.

## Testing Decisions

- Pastikan `tsc -b && vite build` dan seluruh 31 `pytest` lolos.
- Verifikasi visual lewat Playwright bahwa tidak ada lagi teks "Praktikum" atau "Simulasi", tombol "Uji Distribusi (5x)" mengisi tabel log dengan 5 baris nyata, dan 0 console error.
