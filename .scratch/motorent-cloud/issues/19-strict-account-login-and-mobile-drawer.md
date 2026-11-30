# 19: Strict Account Login Flow & Mobile Portal Drawer

**What to build:** Hapus total tombol toggle 1-Click Demo Login (Admin & Pelanggan) sehingga masuk ke portal benar-benar melalui form login akun, tambahkan layar loading saat validasi sesi token, reset tab saat logout, dan tambahkan *mobile slide-over drawer* (`100dvh`) untuk navigasi portal di layar ponsel.

**Blocked by:** 18: Hero Operating Hours Alignment & Mobile-Native Platform Polish

**Status:** completed

- [x] Blok "Akun Demo Pengujian" dihapus dari halaman Login dan `quickDemoLogin` dihapus dari `AuthContext`
- [x] Login manual dengan email + kata sandi berjalan mulus untuk Admin dan Pelanggan, dengan feedback error jelas saat kredensial salah
- [x] Refresh halaman tidak berkedip ke Landing Page saat token sedang diverifikasi
- [x] Sidebar portal berubah menjadi *mobile slide-over drawer* yang bisa dibuka/tutup dengan tombol menu & tombol `Escape` di layar `< md`
