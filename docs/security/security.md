# Panduan Keamanan Sistem Autentikasi (Security Architecture & Hardening Guide)

> **PlantCare AI — Cloud Computing Kelompok 4**  
> Standar Keamanan: OWASP ASVS Level 2, NIST SP 800-63B, UU PDP No. 27 Tahun 2022  
> Lingkup: Autentikasi Manual (Email & Password), Google OAuth 2.0 / OIDC, Sesi JWT, & Infrastruktur Cloud

---

## Daftar Isi
1. [Model Ancaman Autentikasi (STRIDE Threat Modeling)](#1-model-ancaman-autentikasi-stride-threat-modeling)
2. [Keamanan Kredensial & Manajemen Kata Sandi](#2-keamanan-kredensial--manajemen-kata-sandi)
   - [2.1 Pemilihan Algoritma Hashing (Argon2id vs Lainnya)](#21-pemilihan-algoritma-hashing-argon2id-vs-lainnya)
   - [2.2 Salting & Pepper Cryptography](#22-salting--pepper-cryptography)
   - [2.3 Kebijakan Kata Sandi Modern (NIST SP 800-63B)](#23-kebijakan-kata-sandi-modern-nist-sp-800-63b)
   - [2.4 Mitigasi Timing Attack & User Enumeration](#24-mitigasi-timing-attack--user-enumeration)
3. [Keamanan Manajemen Sesi & Token (JWT Architecture)](#3-keamanan-manajemen-sesi--token-jwt-architecture)
   - [3.1 Mengapa LocalStorage Berbahaya](#31-mengapa-localstorage-berbahaya)
   - [3.2 Arsitektur Dual-Token (Access Token + HttpOnly Refresh Cookie)](#32-arsitektur-dual-token-access-token--httponly-refresh-cookie)
   - [3.3 Refresh Token Rotation (RTR) & Deteksi Pencurian Token](#33-refresh-token-rotation-rtr--deteksi-pencurian-token)
   - [3.4 Integritas & Kriptografi JWT (Signing Hardening)](#34-integritas--kriptografi-jwt-signing-hardening)
4. [Proteksi dari Brute-Force & Credential Stuffing](#4-proteksi-dari-brute-force--credential-stuffing)
   - [4.1 Multi-Tier Rate Limiting (IP & Akun)](#41-multi-tier-rate-limiting-ip--akun)
   - [4.2 Progressive Delay & Temporary Account Lockout](#42-progressive-delay--temporary-account-lockout)
   - [4.3 CAPTCHA Adaptif Berbasis Risiko](#43-captcha-adaptif-berbasis-risiko)
5. [Keamanan Khusus Google OAuth 2.0 / OIDC](#5-keamanan-khusus-google-oauth-20--oidc)
   - [5.1 Validasi Ketat ID Token di Sisi Server](#51-validasi-ketat-id-token-di-sisi-server)
   - [5.2 Mitigasi Serangan Pre-Account Takeover](#52-mitigasi-serangan-pre-account-takeover)
   - [5.3 Perlindungan CSRF & Validasi State/Nonce](#53-perlindungan-csrf--validasi-statenonce)
6. [Keamanan Lapisan Jaringan & Cloud Infrastructure](#6-keamanan-lapisan-jaringan--cloud-infrastructure)
   - [6.1 Enkripsi in-Transit: TLS 1.3 & HSTS](#61-enkripsi-in-transit-tls-13--hsts)
   - [6.2 HTTP Security Headers Hardening](#62-http-security-headers-hardening)
   - [6.3 CORS Hardening](#63-cors-hardening)
   - [6.4 Konfigurasi Aman Web Server / Reverse Proxy (Nginx)](#64-konfigurasi-aman-web-server--reverse-proxy-nginx)
7. [Audit Logging, Deteksi Anomali, & Kepatuhan Privasi](#7-audit-logging-deteksi-anomali--kepatuhan-privasi)
   - [7.1 Audit Trail & Sanitasi Log (Pencegahan Kebocoran PII)](#71-audit-trail--sanitasi-log-pencegahan-kebocoran-pii)
   - [7.2 Deteksi Anomali Geolocation & Perangkat Baru](#72-deteksi-anomali-geolocation--perangkat-baru)
   - [7.3 Kepatuhan UU Perlindungan Data Pribadi (UU PDP No. 27/2022)](#73-kepatuhan-uu-perlindungan-data-pribadi-uu-pdp-no-272022)
8. [Matriks Checklist Kesiapan Produksi (Security Audit)](#8-matriks-checklist-kesiapan-produksi-security-audit)

---

## 1. Model Ancaman Autentikasi (STRIDE Threat Modeling)

Sistem autentikasi PlantCare AI dianalisis menggunakan metodologi **STRIDE** untuk mengidentifikasi potensi vektor serangan:

```mermaid
flowchart TD
    subgraph Vektor Ancaman
        A[Spoofing Identity] -->|Credential Stuffing / Brute Force| T1[Penebakan Password Massal]
        A -->|Pre-Account Takeover| T2[Pembajakan Akun OAuth]
        B[Tampering with Data] -->|JWT Manipulation| T3[Pemalsuan Algoritma 'none']
        B -->|Parameter Tampering| T4[Manipulasi Role 'admin' di Client]
        C[Repudiation] -->|No Audit Logs| T5[Aktivitas Ilegal Tanpa Jejak]
        D[Information Disclosure] -->|Timing Attack / User Enum| T6[Menebak Daftar Email Valid]
        D -->|XSS Exfiltration| T7[Pencurian Token dari LocalStorage]
        E[Denial of Service] -->|Argon2 Flooding| T8[Exhaustion CPU Server Backend]
        F[Elevation of Privilege] -->|IDOR & Missing Auth Guard| T9[Akses Ilegal ke Panel /admin]
    end

    subgraph Mitigasi Keamanan
        T1 --> M1[Rate Limiting + Progressive Delay]
        T2 --> M2[Verifikasi Email Wajib Sebelum Link Akun]
        T3 --> M3[Verifikasi Signature Asimetris / Kunci Simetris Kuat]
        T4 --> M4[Otorisasi Role Selalu Divalidasi di Backend]
        T5 --> M5[Immutable Structured Audit Logging]
        T6 --> M6[Constant-Time Compare & Pesan Error Seragam]
        T7 --> M7[Dual-Token: In-Memory + HttpOnly Cookie]
        T8 --> M8[Per-IP Rate Limit & Memory Ceiling]
        T9 --> M9[Middleware Backend 'requireAdmin' + Router Guard]
    end
```

---

## 2. Keamanan Kredensial & Manajemen Kata Sandi

### 2.1 Pemilihan Algoritma Hashing (Argon2id vs Lainnya)

Kata sandi **TIDAK PERNAH** disimpan dalam bentuk plain-text atau algoritma cepat/usang seperti MD5, SHA-1, SHA-256, atau SHA-512.

| Algoritma | Ketahanan GPU/ASIC | Memory-Hard | Status Standar | Rekomendasi PlantCare AI |
|---|---|---|---|---|
| **MD5 / SHA-1** | Sangat Rentan (Miliaran tebakan/detik) | Tidak | **Deprecated / Insecure** | DILARANG |
| **SHA-256 / SHA-512** | Rentan terhadap GPU Mining | Tidak | Tidak Cocok untuk Password | DILARANG |
| **PBKDF2** | Rentan terhadap ASIC | Tidak | Diterima (Legacy) | Opsi Cadangan |
| **bcrypt** | Cukup Baik (Eksponensial Cost) | Terbatas (4 KB) | Standar Industri Lama | Dapat Diterima |
| **Argon2id** | **Sangat Unggul** (Pemenang PHC) | **Ya** (Tinggi & Fleksibel) | **Rekomendasi Utama OWASP/NIST** | **STANDAR UTAMA** |

#### Parameter Konfigurasi Argon2id yang Direkomendasikan
Untuk server VM di lingkungan Cloud Computing (misal 2 vCPU, 2 GB RAM):
- **Type**: `argon2id` (Kombinasi ketahanan *side-channel cache attack* dari Argon2i dan *time-memory trade-off* dari Argon2d).
- **Memory Cost (`m`)**: `65536` KB (64 MB per hash).
- **Time Cost (`t` / iterations)**: `3` iterasi.
- **Parallelism (`p`)**: `4` threads (atau disesuaikan dengan jumlah core CPU).

---

### 2.2 Salting & Pepper Cryptography

Setiap hash kata sandi wajib mengikutsertakan dua elemen tambahan:
1. **Cryptographic Salt**:
   - Dibuat otomatis per-pengguna menggunakan generator CSPRNG (`crypto.randomBytes(16)`).
   - Panjang minimal 16 bytes.
   - Mencegah serangan *Rainbow Table* dan mendeteksi jika dua pengguna memiliki password yang sama.
2. **Server-Side Secret Pepper**:
   - Kunci rahasia global yang disimpan di *Key Vault* / *Environment Variable* server backend (bukan di dalam basis data).
   - Rumus hash: `Argon2id(password + PEPPER_SECRET, salt)`.
   - **Manfaat**: Jika basis data bocor (*database breach*), penyerang tetap tidak dapat melakukan *offline cracking* tanpa kunci `PEPPER_SECRET` yang ada di environment server.

---

### 2.3 Kebijakan Kata Sandi Modern (NIST SP 800-63B)

Berdasarkan pedoman resmi NIST SP 800-63B (*Digital Identity Guidelines*), sistem PlantCare AI menerapkan standar berikut:

1. **Panjang Minimal**: Minimal 8 karakter (disarankan 10–12 karakter).
2. **Panjang Maksimal**: Izinkan setidaknya hingga 64–128 karakter (untuk mendukung *passphrase*).
3. **Karakter Spesial & Spasi**: Mendukung semua karakter UTF-8, termasuk spasi dan emoji.
4. **Hentikan Aturan Kuno**:
   - JANGAN mewajibkan pergantian kata sandi berkala (misal tiap 90 hari), karena hanya memicu variasi kata sandi yang lemah (`Sandi2026!`, `Sandi2027!`).
   - JANGAN menggunakan pertanyaan keamanan (*security questions* seperti "Nama ibu kandung") karena informasinya mudah ditemukan melalui OSINT/social engineering.
5. **Pengecekan Kebocoran (Breached Password Check)**:
   - Bandingkan kata sandi baru terhadap daftar kata sandi bocor menggunakan **HaveIBeenPwned Pwned Passwords API** dengan skema **$k$-Anonymity** (hanya mengirimkan 5 karakter pertama dari SHA-1 hash password sehingga password asli tidak pernah bocor ke pihak ketiga).

---

### 2.4 Mitigasi Timing Attack & User Enumeration

Penyerang dapat mengetahui apakah suatu email terdaftar di sistem dengan mengukur waktu respons server (*timing differences*) atau membaca pesan error yang berbeda:

#### 1. Pesan Error Seragam
- Hindari: *"Email tidak ditemukan"* atau *"Kata sandi untuk email tersebut salah"*.
- **Wajib Gunakan**: *"Email atau kata sandi tidak cocok."* baik saat email tidak ada maupun saat password salah.

#### 2. Constant-Time Dummy Comparison
Proses verifikasi hash Argon2 memakan waktu ~50–100 ms. Jika email tidak ditemukan dan server langsung merespons dalam 2 ms, penyerang dapat mengetahui bahwa email tersebut tidak terdaftar!

**Solusi:** Jalankan *dummy hash verification* saat user tidak ditemukan:
```javascript
// Contoh proteksi Timing Attack di Backend
const user = await findUserByEmail(email);

// Dummy hash tetap diproses agar waktu komputasi identik
const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$dGVzdHNhbHQxMjM0NTY3OA$q+x...';
const hashToVerify = user ? user.password_hash : dummyHash;

const isValid = await argon2.verify(hashToVerify, password);

if (!user || !isValid) {
  return res.status(401).json({ message: 'Email atau kata sandi tidak cocok.' });
}
```

---

## 3. Keamanan Manajemen Sesi & Token (JWT Architecture)

### 3.1 Mengapa LocalStorage Berbahaya

Banyak aplikasi SPA pemula menyimpan JWT di `localStorage` atau `sessionStorage`. **Ini adalah kerentanan keamanan kritis**:
- Segala bentuk skrip JavaScript yang berjalan di halaman web dapat membaca isi `localStorage` via `window.localStorage.getItem(...)`.
- Jika web memiliki celah XSS sekecil apa pun (baik dari kode sendiri maupun dari *third-party npm dependencies* yang terkompromi), penyerang dapat langsung mencuri token tersebut dan membajak sesi pengguna secara permanen.

---

### 3.2 Arsitektur Dual-Token (Access Token + HttpOnly Refresh Cookie)

PlantCare AI menerapkan arsitektur token berlapis yang direkomendasikan OWASP:

| Karakteristik | Access Token | Refresh Token |
|---|---|---|
| **Masa Berlaku (TTL)** | Singkat: **10 – 15 Menit** | Panjang: **7 – 30 Hari** |
| **Lokasi Penyimpanan** | **In-Memory** (Pinia / Vue State) | Cookie **`HttpOnly`** di Browser |
| **Ketahanan XSS** | Aman (Hilang saat tab ditutup, tidak bisa diakses dari file lokal) | **Kebal XSS** (Browser melarang JavaScript mengakses isi cookie) |
| **Ketahanan CSRF** | Kebal (Dikirim via header `Authorization: Bearer`) | Dilindungi atribut `SameSite=Lax/Strict` + Path terbatas |
| **Tujuan** | Otorisasi setiap request ke endpoint data API | Hanya untuk meminta Access Token baru di `/api/auth/refresh` |

#### Spesifikasi Cookie Refresh Token yang Aman:
```http
Set-Cookie: refresh_token=c8f8b...; 
            Path=/api/auth; 
            HttpOnly; 
            Secure; 
            SameSite=Lax; 
            Max-Age=604800
```
- `HttpOnly`: Mencegah script JavaScript membaca cookie (`document.cookie`).
- `Secure`: Memastikan cookie HANYA ditransmisikan melalui protokol terenkripsi HTTPS.
- `SameSite=Lax`: Mencegah cookie dikirimkan pada permintaan lintas situs (CSRF mitigation).
- `Path=/api/auth`: Membatasi cookie hanya dikirim ke endpoint autentikasi, bukan ke seluruh endpoint API lain (mengurangi *exposure surface*).

---

### 3.3 Refresh Token Rotation (RTR) & Deteksi Pencurian Token

Untuk mencegah penyalahgunaan jika Refresh Token dicuri, sistem wajib menerapkan **Refresh Token Rotation (RTR)**:

1. Setiap kali Refresh Token $RT_1$ digunakan, token tersebut langsung ditandai sebagai `revoked` (hangus), dan server menerbitkan Refresh Token baru $RT_2$.
2. Semua token yang terhubung dalam satu rantai sesi dikelompokkan ke dalam satu **Token Family** (`family_id`).
3. **Deteksi Pencurian (*Reuse Detection*)**:
   - Jika penyerang berhasil mencuri $RT_1$ dan menggunakannya *setelah* pengguna sah sudah menggunakan $RT_1$ (sehingga $RT_1$ berstatus revoked), server mendeteksi anomali!
   - **Tindakan Otomatis Server**: Server langsung **mencabut seluruh token** di dalam keluarga `family_id` tersebut. Sesi pengguna dan penyerang langsung diputus seketika. Pengguna sah akan diminta login ulang.

```
       [Login Awal]
            |
        (RT_1 Aktif)
            |
       [Refresh ke-1]
       /             \
 (RT_1 Hangus)   (RT_2 Aktif)
                       |
               [Pencuri Memakai RT_1]
                       |
        [!! DETEKSI REUSE TERPICU !!]
                       |
        [REVOKE SELURUH FAMILY TOKENS!]
```

---

### 3.4 Integritas & Kriptografi JWT (Signing Hardening)

1. **Larang Algoritma `none`**:
   - Beberapa parser JWT yang tidak aman mengizinkan token dengan header `{"alg": "none"}` tanpa verifikasi signature.
   - Server wajib secara eksplisit mendefinisikan algoritma yang diizinkan (misal `algorithms: ['HS256']` atau `['RS256']`).
2. **Kekuatan Kunci Rahasia (*Secret Key Entropy*)**:
   - Kunci `JWT_ACCESS_SECRET` harus memiliki entropi minimal 256-bit (32 karakter acak yang dihasilkan via kriptografi).
   - Dilarang keras memakai kunci default seperti `"secret123"` atau `"plantcare-jwt-key"`.
3. **Payload Sanitization**:
   - JANGAN menyimpan informasi sensitif di payload JWT (seperti password hash, nomor telepon, atau data pribadi), karena payload JWT base64 dapat didekodekan oleh siapa pun yang melihatnya.

---

## 4. Proteksi dari Brute-Force & Credential Stuffing

### 4.1 Multi-Tier Rate Limiting (IP & Akun)

Penyerang dapat menggunakan ribuan IP (botnet) untuk menebak password satu akun, atau menggunakan satu IP untuk menyerang ribuan akun berbeda (*credential stuffing*). Oleh karena itu, rate limiting harus diterapkan dalam dua tingkat:

```
                                    REQUEST MASUK
                                          |
                      +-------------------+-------------------+
                      |                                       |
             [Tier 1: IP Rate Limit]             [Tier 2: Account Rate Limit]
             Maksimal 10 req/menit per IP        Maksimal 5 gagal / 15 menit per Email
                      |                                       |
                      +-------------------+-------------------+
                                          |
                                    [LOLOS CHECK]
                                          |
                                  Eksekusi Login
```

#### Contoh Implementasi Rate Limiter di Express (menggunakan `express-rate-limit`):
```javascript
import rateLimit from 'express-rate-limit';

// Limit per IP
export const authIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20, // Maksimal 20 percobaan per IP dalam 15 menit
  message: { message: 'Terlalu banyak percobaan dari IP ini. Silakan coba 15 menit lagi.' },
  standardHeaders: true,
  legacyHeaders: false,
});
```

---

### 4.2 Progressive Delay & Temporary Account Lockout

1. **Progressive Delay (Exponential Backoff)**:
   - Percobaan ke-1 s.d. ke-3: Waktu respons normal (~100 ms).
   - Percobaan ke-4: Beri jeda 2 detik sebelum merespons.
   - Percobaan ke-5: Beri jeda 4 detik.
   - Mencegah bot melakukan jutaan serangan otomatis dengan membuat proses brute-force menjadi sangat lambat (*cost-ineffective*).
2. **Temporary Account Lockout**:
   - Jika akun gagal login 5 kali berturut-turut dalam rentang 15 menit, kunci akun secara sementara selama 15 menit.
   - Kirimkan email notifikasi ke pemilik akun: *"Ada 5 percobaan login gagal yang terdeteksi pada akun Anda. Demi keamanan, akun dikunci sementara selama 15 menit."*

---

### 4.3 CAPTCHA Adaptif Berbasis Risiko

Alih-alih menyulitkan semua pengguna normal dengan CAPTCHA sejak awal, terapkan **Adaptive CAPTCHA**:
- Pada kondisi normal: Form login bersih tanpa CAPTCHA.
- Jika pengguna telah salah memasukkan password 3 kali berturut-turut, atau jika IP berasal dari data center/VPN mencurigakan, tampilkan **Cloudflare Turnstile** atau **Google reCAPTCHA v3**.

---

## 5. Keamanan Khusus Google OAuth 2.0 / OIDC

### 5.1 Validasi Ketat ID Token di Sisi Server

Ketika pengguna menekan "Lanjutkan dengan Google", frontend menerima **ID Token (JWT)** dari Google SDK.

> [!CAUTION]
> **BAHAYA FATAL:** Jangan pernah menerima hanya email mentah (`{ email: "user@gmail.com" }`) dari frontend! Penyerang dapat membuat HTTP request palsu dengan email administrator (`{ email: "admin@plantcare.com" }`) dan langsung login sebagai admin tanpa kata sandi!

#### Protokol Validasi Server Wajib:
1. **Verifikasi Tanda Tangan Kriptografis**:
   - Backend memverifikasi tanda tangan ID Token menggunakan kunci publik resmi Google dari endpoint JWKS (`https://www.googleapis.com/oauth2/v3/certs`).
2. **Audience (`aud`)**:
   - Nilai claim `aud` dalam ID Token **HARUS SAMA PERSIS** dengan `process.env.GOOGLE_CLIENT_ID` aplikasi Anda. Hal ini mencegah token yang diterbitkan untuk aplikasi lain dipakai untuk login ke PlantCare AI (*token substitution attack*).
3. **Issuer (`iss`)**:
   - Harus bernilai `https://accounts.google.com` atau `accounts.google.com`.
4. **Expiration (`exp`)**:
   - Token tidak boleh kedaluwarsa (`exp > current_timestamp`).
5. **Verifikasi Email (`email_verified`)**:
   - Claim `email_verified` **HARUS bernilai `true`**. Jika `false`, tolak login karena email tersebut belum tentu benar-benar dimiliki oleh pemegang akun Google tersebut.

---

### 5.2 Mitigasi Serangan Pre-Account Takeover

Skenario eksploitasi pada sistem yang menggabungkan registrasi manual dan Google OAuth:
1. **Skenario Serangan**:
   - Penyerang mengetahui korban memiliki email `target@gmail.com`.
   - Sebelum korban membuat akun di PlantCare AI, penyerang mendaftar secara manual di halaman `/daftar` menggunakan email `target@gmail.com` dengan password yang diketahui penyerang (`PasswordHacker123`).
   - Beberapa hari kemudian, korban mengunjungi PlantCare AI dan memilih klik tombol **"Lanjutkan dengan Google"**.
   - Jika sistem secara naif langsung menautkan Google ID korban ke akun manual yang sudah ada tanpa verifikasi, penyerang masih tetap bisa login ke akun korban menggunakan password manual yang ia daftarkan sebelumnya!
2. **Mitigasi Pencegahan**:
   - **Aturan 1**: Akun yang dibuat secara manual tidak boleh ditautkan otomatis ke Google OAuth kecuali email akun manual tersebut telah diverifikasi kepemilikannya oleh pengguna melalui link konfirmasi email (`is_verified == true`).
   - **Aturan 2**: Saat akun Google pertama kali ditautkan ke akun manual, reset atau hapus password lama dan kirim email pemberitahuan keamanan: *"Akun Anda baru saja ditautkan dengan Google Sign-In"*.

---

### 5.3 Perlindungan CSRF & Validasi State/Nonce

Jika implementasi OAuth menggunakan metode *Authorization Code Flow* (redirect browser), backend dan frontend wajib menyertakan:
- Parameter `state`: Token acak kriptografis (CSRF token) yang disimpan di sesi browser sebelum mengalihkan ke Google, dan divalidasi kembali saat Google mengarahkan kembali ke aplikasi.
- Parameter `nonce`: Nilai string acak untuk mencegah serangan *replay attack* pada ID Token.

---

## 6. Keamanan Lapisan Jaringan & Cloud Infrastructure

### 6.1 Enkripsi in-Transit: TLS 1.3 & HSTS

Semua komunikasi antara browser, frontend Vue 3, backend API, dan Google wajib melalui protokol HTTPS:
- Nonaktifkan protokol usang (SSL v3, TLS 1.0, TLS 1.1). Gunakan hanya **TLS 1.2 dan TLS 1.3**.
- Aktifkan header **HTTP Strict Transport Security (HSTS)** untuk memaksa browser selalu menggunakan HTTPS:
  ```http
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  ```

---

### 6.2 HTTP Security Headers Hardening

Terapkan security headers di reverse proxy (Nginx) atau menggunakan middleware `helmet` di Express:

```javascript
import helmet from 'helmet';

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
        frameSrc: ["'self'", "https://accounts.google.com/gsi/"],
        connectSrc: ["'self'", "https://accounts.google.com/gsi/"],
        imgSrc: ["'self'", "data:", "https://lh3.googleusercontent.com"],
      },
    },
    crossOriginEmbedderPolicy: false,
    frameguard: { action: 'deny' }, // Anti-Clickjacking
  })
);
```

| Header | Nilai yang Direkomendasikan | Fungsi Keamanan |
|---|---|---|
| `Content-Security-Policy` | Disesuaikan (lihat script-src di atas) | Mencegah injeksi skrip berbahaya (XSS) dan pemuatan resource asing |
| `X-Frame-Options` | `DENY` | Mencegah form login dibungkus dalam `<iframe>` (Anti-Clickjacking) |
| `X-Content-Type-Options` | `nosniff` | Mencegah MIME type sniffing attack |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Mencegah kebocoran token atau URL parameter saat berpindah halaman |
| `Permissions-Policy` | `camera=(self), geolocation=(), microphone=()` | Membatasi akses API hardware browser yang tidak dibutuhkan |

---

### 6.3 CORS Hardening

Konfigurasi Cross-Origin Resource Sharing (CORS) harus sangat ketat:
```javascript
import cors from 'cors';

const allowedOrigins = [
  'http://localhost:5173', // Development
  'https://plantcare.yourdomain.com', // Production VM
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (seperti mobile app atau curl lokal jika diperlukan)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Diblokir oleh kebijakan CORS'));
      }
    },
    credentials: true, // Wajib bernilai true untuk mengizinkan cookie HttpOnly
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
```

> [!WARNING]
> Jangan pernah menggunakan `origin: '*'` bersamaan dengan `credentials: true`. Browser modern akan memblokir konfigurasi ini demi keamanan.

---

### 6.4 Konfigurasi Aman Web Server / Reverse Proxy (Nginx)

Konfigurasi Nginx di VM (Cloud Server) untuk melayani frontend Vue 3 dan meneruskan `/api` ke backend:

```nginx
server {
    listen 443 ssl http2;
    server_name plantcare.yourdomain.com;

    # Sertifikat SSL (Let's Encrypt / Certbot)
    ssl_certificate /etc/letsencrypt/live/plantcare.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/plantcare.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Batasi ukuran body upload (mencegah DoS)
    client_max_body_size 10M;

    # Frontend Static Files (dist/)
    location / {
        root /var/www/plantcare-web/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Reverse Proxy ke Backend Cloud API (Node.js port 5000)
    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 7. Audit Logging, Deteksi Anomali, & Kepatuhan Privasi

### 7.1 Audit Trail & Sanitasi Log (Pencegahan Kebocoran PII)

Sistem wajib mencatat seluruh peristiwa keamanan (*security-relevant events*) ke dalam log audit terstruktur:
- `AUTH_LOGIN_SUCCESS`: ID pengguna, metode (`local` / `google`), IP, User-Agent, Waktu.
- `AUTH_LOGIN_FAILED`: Email sasaran, IP, alasan (wrong password / user not found), Waktu.
- `AUTH_PASSWORD_CHANGE`: ID pengguna, IP, Waktu.
- `AUTH_TOKEN_REUSE_DETECTED`: ID pengguna, token family, IP penyerang, Waktu (Tingkat: **CRITICAL**).

#### Aturan Sanitasi Log (Zero-Leakage Policy):
> [!CAUTION]
> DILARANG KERAS mencatat data berikut di log file server (`console.log` / file log):
> 1. Password pengguna dalam bentuk apa pun (baik plain-text maupun hash).
> 2. Nilai raw `refresh_token` atau `accessToken`.
> 3. Header `Authorization`.
> 4. Google Client Secret.

---

### 7.2 Deteksi Anomali Geolocation & Perangkat Baru

Saat pengguna berhasil login:
1. Periksa `User-Agent` dan estimasi lokasi IP (menggunakan GeoIP database lokal seperti MaxMind GeoLite2).
2. Jika terdeteksi login dari browser/negara/kota yang belum pernah tercatat sebelumnya:
   - Catat status anomali di database.
   - Kirim email peringatan instan ke pengguna:
     *"Kami mendeteksi aktivitas masuk baru ke akun PlantCare AI Anda dari [Perangkat] di [Lokasi]. Jika ini bukan Anda, segera ubah kata sandi Anda."*

---

### 7.3 Kepatuhan UU Perlindungan Data Pribadi (UU PDP No. 27/2022)

Sebagai aplikasi berbasis cloud yang mengolah data pengguna di Indonesia, sistem mematuhi prinsip perlindungan data pribadi:
1. **Persetujuan Eksplisit (*Explicit Consent*)**:
   - Checkbox persetujuan syarat & ketentuan serta kebijakan privasi di form registrasi (`/daftar`) wajib dicentang secara sadar oleh pengguna sebelum akun dibuat.
2. **Prinsip Minimasi Data**:
   - Hanya mengumpulkan data yang relevan dan dibutuhkan untuk fungsionalitas aplikasi (Nama, Email, Foto Profil opsional).
3. **Hak untuk Dihapus (*Right to Erasure / Account Deletion*)**:
   - Pengguna memiliki hak menghapus akun dan seluruh riwayat deteksi tanamannya melalui menu Profil (`/profil`) atau melalui permohonan admin.

---

## 8. Matriks Checklist Kesiapan Produksi (Security Audit)

Gunakan tabel verifikasi ini sebelum merilis sistem ke server produksi / evaluasi tugas:

| No | Kategori | Item Pemeriksaan Keamanan | Status |
|:--:|---|---|:--:|
| 1 | **Password** | Password di-hash menggunakan Argon2id dengan salt & pepper | [ ] |
| 2 | **Password** | Validasi minimal 8 karakter diterapkan di frontend dan backend | [ ] |
| 3 | **Password** | Mitigasi timing attack aktif (constant time comparison) | [ ] |
| 4 | **Token** | Access token berumur pendek (10–15 menit) dan disimpan di memory | [ ] |
| 5 | **Token** | Refresh token disimpan di cookie `HttpOnly`, `Secure`, `SameSite=Lax` | [ ] |
| 6 | **Token** | Refresh Token Rotation (RTR) dan deteksi token reuse berfungsi | [ ] |
| 7 | **Google OAuth** | Backend memverifikasi tanda tangan Google ID Token (bukan hanya percaya email dari client) | [ ] |
| 8 | **Google OAuth** | Validasi `aud` (Client ID) dan `email_verified == true` aktif di backend | [ ] |
| 9 | **Brute-Force** | Rate limiting aktif pada endpoint `/api/auth/login` dan `/register` | [ ] |
| 10 | **Jaringan** | Semua endpoint dilayani melalui protokol HTTPS / TLS 1.3 | [ ] |
| 11 | **Headers** | Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options`, CSP) terpasang | [ ] |
| 12 | **CORS** | CORS dibatasi hanya ke domain frontend resmi (`credentials: true`) | [ ] |
| 13 | **Logging** | Tidak ada password atau JWT mentah yang tercatat di log file server | [ ] |
| 14 | **Otorisasi** | Endpoint `/admin/*` diverifikasi oleh middleware `requireAdmin` di server | [ ] |
