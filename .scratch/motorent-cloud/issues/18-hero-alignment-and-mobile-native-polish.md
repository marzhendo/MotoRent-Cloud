# 18: Hero Operating Hours Alignment & Mobile-Native Platform Polish

**What to build:** Sejajarkan jam operasional `07.00-22.00` agar selalu 1 baris di Hero Landing Page, dan terapkan lapisan *mobile-native* CSS/meta (`viewport-fit=cover`, `theme-color`, anti tap-highlight, anti iOS input-zoom `16px`, `overscroll-behavior`, `touch-action`).

**Blocked by:** None (can start immediately)

**Status:** completed

- [x] Strip metrik Hero (`5/5`, `Rp 80.000`, `07.00-22.00`) sejajar 1 baris tanpa patah di desktop maupun mobile
- [x] `index.html` memuat `viewport-fit=cover` dan `<meta name="theme-color" content="#FFFFFF">`
- [x] `index.css` menerapkan `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none`, `touch-action: manipulation`, `user-select: none` pada tombol, dan `font-size: 16px` untuk input pada `@media (pointer: coarse)`
