# Dokumentasi Pengembangan (Development Docs) — PlantCare AI

Dokumentasi di folder ini berisi panduan teknis implementasi fitur, integrasi sistem, dan arsitektur kode untuk proyek **PlantCare AI (Cloud Computing Kelompok 4)**.

---

## Daftar Dokumentasi

| Dokumen | Deskripsi | Status |
|---|---|---|
| [Panduan Implementasi Autentikasi](./PANDUAN_IMPLEMENTASI_AUTENTIKASI.md) | Panduan lengkap integrasi Login Manual (Email & Password), Registrasi, Google OAuth 2.0 / OIDC, Refresh Token Rotation, Desain Database, dan Router Guards. | Lengkap |

---

## Ringkasan Alur Kerja Pengembangan Autentikasi

1. **Setup Google Cloud Platform**:
   - Dapatkan `VITE_GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`.
2. **Database Migrations**:
   - Jalankan script DDL untuk tabel `users` dan `refresh_tokens`.
3. **Backend API Endpoints**:
   - Implementasikan endpoint `/api/auth/register`, `/api/auth/login`, `/api/auth/google`, `/api/auth/refresh`, `/api/auth/logout`.
4. **Frontend Integration**:
   - Hubungkan `LoginPage.vue` dan `RegisterPage.vue` ke Pinia / Auth Store dan API Client.
   - Aktifkan Navigation Guard di `src/router.js` untuk melindungi rute privat (`/dashboard`, `/deteksi`, `/riwayat`, `/profil`) dan rute admin (`/admin/*`).
