# Dokumentasi Keamanan (Security Docs) — PlantCare AI

Folder ini memuat dokumentasi arsitektur keamanan, model ancaman (*threat modeling*), mitigasi kerentanan, dan pedoman kepatuhan privasi untuk sistem **PlantCare AI (Cloud Computing Kelompok 4)**.

---

## Daftar Dokumentasi

| Dokumen | Deskripsi | Standar Rujukan |
|---|---|---|
| [Panduan Keamanan Sistem Autentikasi](./PANDUAN_KEAMANAN_AUTENTIKASI.md) | Panduan lengkap arsitektur keamanan login manual & Google OAuth, STRIDE Threat Modeling, Hashing Argon2id, Manajemen Token JWT + RTR, Rate Limiting, CORS & Security Headers, Sanitasi Log, dan Kepatuhan Privasi. | OWASP ASVS v4.0, NIST SP 800-63B, UU PDP No. 27/2022 |

---

## Prinsip Keamanan Utama Sistem

1. **Zero-Trust Token Architecture**:
   - Access token hanya disimpan di *in-memory* state aplikasi (terlindung dari pencurian XSS).
   - Refresh token diamankan dengan cookie `HttpOnly`, `Secure`, dan `SameSite=Lax`.
2. **Kriptografi Standar Emas**:
   - Kata sandi di-hash dengan algoritma memori-intensif **Argon2id**.
   - Dilengkapi mitigasi *timing attacks* dan *user enumeration*.
3. **Validasi OAuth di Sisi Server**:
   - ID Token Google selalu diverifikasi tanda tangan kriptografisnya secara langsung di server backend menggunakan Google JWKS (bukan mempercayai klaim sepihak dari browser).
4. **Defense in Depth**:
   - Rate limiting bertingkat (per-IP dan per-akun).
   - Refresh Token Rotation (RTR) dengan *automatic compromise detection* (pencabutan seluruh sesi bila terjadi *token reuse*).
   - Hardening HTTP security headers (CSP, HSTS, X-Frame-Options, dsb.).
