# Spec: Tugas 12 Vercel Deployment, Team Profile Page, Brand UI/Copy Upgrade & Admin WebP/SVG Upload

## Problem Statement

MotoRent Cloud perlu menyesuaikan target deployment PaaS ke **Vercel** (sebagai syarat Tugas 12, sekaligus mendukung opsi **Heroku Container** untuk backend Docker), menambahkan tepat **1 halaman khusus profil seluruh anggota kelompok** yang wajib tersedia di aplikasi live, meningkatkan kualitas UI/UX serta menyederhanakan copywriting halaman depan agar relevan bagi warga Purwokerto, wisatawan, dan mahasiswa berdasarkan riset `awesome-design-md` (Airbnb & Uber), serta melengkapi CRUD Armada Admin dengan fitur upload gambar kendaraan berformat `.webp` dan `.svg` agar unit baru (seperti Yamaha YZF-R7) tidak tampil sebagai ikon placeholder kosong.

## Solution

Menjadikan arsitektur aplikasi **Dual-Ready** untuk Vercel PaaS (SPA + FastAPI serverless adapter `/api/index.py`) dan Heroku Container (`heroku.yml`), membangun halaman rute `/tim` (*Profil Tim*) untuk 4 anggota Kelompok Baja Hitam yang terintegrasi ke navigasi publik, memperbarui Landing Page dengan *Floating Segmented Pill Search Bar*, *Photo-First Cards*, dan copywriting Purwokerto yang lebih ringkas, serta menambahkan upload gambar `.webp`/`.svg` aman ke form CRUD Armada Admin.

## User Stories

1. As a lecturer or evaluator opening the deployed Vercel URL, I want the frontend and `/api/*` endpoints to work immediately on a single free Vercel domain so that I can browse the catalog, sign in, and create rentals without configuration errors.
2. As a developer with Heroku credits, I want a container deployment manifest included alongside the API URL configuration so that I can optionally host the persistent Docker backend on Heroku while serving the frontend from Vercel.
3. As a lecturer grading Tugas 12, I want a dedicated team profile page accessible from the top navigation bar and footer showing all 4 members of Kelompok Baja Hitam with their NIMs, study program, and roles so that the assignment requirement is clearly satisfied.
4. As a local resident, tourist at Stasiun Purwokerto, or university student, I want clear, concise copy and quick-scan vehicle cards showing key perks (delivery to station/kos, 2 SNI helmets, daily rate) so that I can pick a bike or car in seconds.
5. As a visitor browsing the fleet, I want a clean Airbnb-inspired floating pill search bar (`Semua`, `Motor`, `Mobil`, search keyword, availability status) so that filtering vehicles feels fast and effortless on both desktop and mobile.
6. As a rental admin adding or editing a vehicle, I want to upload a `.webp` or `.svg` vehicle image (plus optional seat count and transmission) with an instant preview so that newly registered vehicles like Yamaha YZF-R7 display real visuals instead of a placeholder icon.
7. As a rental admin monitoring platform health, I want uploaded `.webp`/`.svg` vehicle images to stay intact and render consistently across Vercel serverless, Heroku containers, and local Docker nodes without broken file paths.
8. As a rental admin testing API reliability, I want clear documentation and repeatable test steps for the System Status (`Status Sistem`) page verifying 4 live endpoint health checks, 5x distribution probes, and offline error handling.

## Implementation Decisions

- **Dual-Ready PaaS Deployment (Vercel + Heroku Option):**
  - Provide a Vercel configuration mapping `/api/*` requests to a FastAPI Python serverless entrypoint using writable `/tmp/store.json` when running on Vercel (`os.getenv("VERCEL")`) and fallback SPA routing (`/(.*) -> /index.html`) so direct navigation or refresh on `/tim` never 404s.
  - Provide a Heroku container manifest building from the existing backend Docker definition while continuing to respect `VITE_API_BASE_URL` on the frontend for decoupled Vercel + Heroku hosting.
- **Dedicated Team Profile Page (`/tim`):**
  - Add client-side route syncing (`window.history.pushState` / `popstate`) so `/tim` renders cleanly without external router bloat and works seamlessly alongside `vercel.json` rewrites.
  - Display the 4 verified members of Kelompok Baja Hitam (IF-12-02, S1 Teknik Informatika Telkom University Purwokerto) using clean typographic monogram avatars (avoiding fabricated photos), NIMs, and project roles, linked from Landing Page header and footer while keeping the core rental domain glossary clean.
- **Airbnb + Uber UI & Copywriting Refinement:**
  - Upgrade the Landing Page filter section into a responsive floating segmented pill search bar while keeping Signal Orange (`#EA580C`), Ink (`#141413`), White (`#FFFFFF`), and Soft Gray (`#F7F7F7`) with relaxed display weights and `tabular-nums`.
  - Refine fleet cards into photo-first, cleaner 3-line scannable cards and condense hero, route guide, service standards, and FAQ copy by ~40% for Purwokerto residents, tourists, and students.
- **Admin Vehicle CRUD WebP/SVG Image Upload:**
  - Extend the Admin Vehicle Create/Edit modal with a `.webp` / `.svg` file picker, live thumbnail preview, remove/reset image button, plus `seats` and `transmission` fields.
  - Validate MIME types/extensions (`image/webp`, `image/svg+xml`) and file size bounds; sanitize `.svg` content (stripping `<script>`, `<foreignObject>`, and inline `on*` event attributes) on both frontend/backend and store the normalized image payload in `vehicle.image_url` so it synchronizes across every deployment mode without filesystem mismatch.

## Testing Decisions

- **Backend & Store Validation:** Test `.webp` / `.svg` payload validation, SVG sanitization (rejecting/stripping dangerous `<script>` tags), Vercel `/tmp` store initialization path, and existing 31 CRUD/RBAC/sync regression tests via `pytest`.
- **Frontend Build & Route Checks:** Verify TypeScript compilation, production Vite bundle, and direct navigation + refresh behavior for `/` and `/tim`.
- **Browser E2E & Delivery Gate (Playwright):** Verify Landing Page floating pill search & condensed copy on `1280px` & `390px`, `/tim` profile page rendering all 4 members & NIMs cleanly with `0` console errors, Admin Vehicle CRUD upload of `.webp` and `.svg` reflected in both Admin table & Landing Page catalog, and `Status Sistem` live probes + offline error test.

## Out of Scope

- Adding any external SQL or NoSQL database (strict in-memory JSON store constraint remains).
- Deploying automatically to the user's personal Vercel or Heroku accounts without their confirmation/credentials.
