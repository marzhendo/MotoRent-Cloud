# 20: RBAC Hardening & Signal Orange Portal Unification

**What to build:** Hapus celah toggle `Manajemen Admin` bagi Pelanggan di `VehicleCatalog`, hilangkan duplikasi kartu metrik di Admin `Ringkasan Bisnis`, dan selaraskan `VehicleCatalog`, `RentalManagement`, serta `CustomerManagement` ke palet **Signal Orange & Asphalt** tanpa `<Sparkles />` atau `window.alert()`.

**Blocked by:** 19: Strict Account Login Flow & Mobile Portal Drawer

**Status:** completed

- [x] Pelanggan yang membuka `Katalog Sewa` tidak melihat tombol `Manajemen Admin`, `Tambah Unit`, `Edit`, `Maintenance`, maupun `Hapus`
- [x] Admin `Ringkasan Bisnis` menampilkan preview transaksi ringkas tanpa duplikasi header & 4 kartu metrik
- [x] Seluruh halaman portal (`VehicleCatalog`, `RentalManagement`, `CustomerManagement`) konsisten memakai palet Signal Orange & Asphalt, `tabular-nums`, dan modal yang bisa ditutup dengan `Escape`
