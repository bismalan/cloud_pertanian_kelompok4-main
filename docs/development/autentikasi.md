# Panduan Implementasi Autentikasi: Manual (Email & Password) & Google OAuth 2.0

> **PlantCare AI — Cloud Computing Kelompok 4**  
> Status: Panduan Teknis & Implementasi Arsitektur Autentikasi  
> Lingkup: Frontend (Vue 3 + Vite), Cloud Backend API, Database, dan Integrasi Google Cloud Platform

---

## Daftar Isi
1. [Ringkasan Arsitektur](#1-ringkasan-arsitektur)
2. [Alur Autentikasi (Sequence Diagrams)](#2-alur-autentikasi-sequence-diagrams)
   - [2.1 Alur Registrasi & Login Manual](#21-alur-registrasi--login-manual)
   - [2.2 Alur Authorized Google OAuth 2.0 / OIDC](#22-alur-authorized-google-oauth-20--oidc)
   - [2.3 Alur Refresh Token Rotation (RTR)](#23-alur-refresh-token-rotation-rtr)
3. [Setup Google Cloud Console](#3-setup-google-cloud-console)
4. [Desain Basis Data & Skema](#4-desain-basis-data--skema)
5. [Spesifikasi Kontrak API (Backend)](#5-spesifikasi-kontrak-api-backend)
6. [Implementasi Backend (Cloud API)](#6-implementasi-backend-cloud-api)
   - [6.1 Setup Proyek & Dependensi](#61-setup-proyek--dependensi)
   - [6.2 Controller & Service Autentikasi](#62-controller--service-autentikasi)
   - [6.3 Middleware Verifikasi JWT & Role Guard](#63-middleware-verifikasi-jwt--role-guard)
7. [Implementasi Frontend (Vue 3 + Vite)](#7-implementasi-frontend-vue-3--vite)
   - [7.1 Konfigurasi Client & Google Identity Services](#71-konfigurasi-client--google-identity-services)
   - [7.2 State Management: Auth Store (`useAuthStore`)](#72-state-management-auth-store-useauthstore)
   - [7.3 HTTP Client Interceptor (Axios / Fetch)](#73-http-client-interceptor-axios--fetch)
   - [7.4 Integrasi pada `LoginPage.vue`](#74-integrasi-pada-loginpagevue)
   - [7.5 Integrasi pada `RegisterPage.vue`](#75-integrasi-pada-registerpagevue)
   - [7.6 Perlindungan Rute di `src/router.js`](#76-perlindungan-rute-di-srcrouterjs)
8. [Variabel Lingkungan (Environment Variables)](#8-variabel-lingkungan-environment-variables)
9. [Checklist Pengujian & Validasi](#9-checklist-pengujian--validasi)

---

## 1. Ringkasan Arsitektur

PlantCare AI menggunakan arsitektur autentikasi modern berbasis **JWT (JSON Web Token)** dengan mekanisme **Dual Token (Access Token + Refresh Token)**:

1. **Access Token**:
   - Berumur pendek (*short-lived*, misal **15 menit**).
   - Digunakan sebagai *Bearer Token* di header `Authorization: Bearer <token>` pada setiap permintaan ke Cloud API.
   - Disimpan di *in-memory* state aplikasi Vue 3 (Pinia store) agar terlindung dari eksfiltrasi melalui serangan XSS (*Cross-Site Scripting*).
2. **Refresh Token**:
   - Berumur panjang (*long-lived*, misal **7 hari**).
   - Disimpan di dalam cookie `HttpOnly`, `Secure`, dan `SameSite=Lax/Strict`.
   - Hanya dikirimkan ke endpoint `/api/auth/refresh` dan `/api/auth/logout`.
   - Menggunakan mekanisme **Refresh Token Rotation (RTR)**: token lama otomatis dibatalkan (*revoked*) setiap kali token baru diterbitkan.

```
+-----------------------------------------------------------------------------------------+
|                                    KLASIFIKASI AKUN                                    |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|   1. Akun Manual (Local)          : Email terdaftar + Hash Password (Argon2id/bcrypt)   |
|   2. Akun Google (Federated/OIDC) : Google Subject ID (sub) + Email Terverifikasi       |
|   3. Linked Account               : Satu pengguna dapat menghubungkan metode Google ke |
|                                     email lokal yang telah diverifikasi                 |
|                                                                                         |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Alur Autentikasi (Sequence Diagrams)

### 2.1 Alur Registrasi & Login Manual

```mermaid
sequenceDiagram
    autonumber
    actor Pengguna as Pengguna
    participant Vue as Frontend (Vue 3)
    participant API as Backend (Cloud API)
    participant DB as Database (PostgreSQL/MySQL)

    Note over Pengguna,DB: Alur 1: Registrasi Akun Baru
    Pengguna->>Vue: Input Nama, Email, Password, Konfirmasi
    Vue->>Vue: Validasi format email & kecocokan password
    Vue->>API: POST /api/auth/register { name, email, password }
    API->>DB: Cek apakah email sudah terdaftar
    alt Email sudah ada
        DB-->>API: Data user ditemukan
        API-->>Vue: 409 Conflict ("Email sudah terdaftar")
        Vue-->>Pengguna: Tampilkan alert error di form
    else Email belum ada
        API->>API: Hash password menggunakan Argon2id / bcrypt
        API->>DB: INSERT INTO users (name, email, password_hash, role='user')
        DB-->>API: User ID dibuat
        API-->>Vue: 201 Created ("Registrasi berhasil, silakan masuk")
        Vue-->>Pengguna: Redirect ke halaman /masuk
    end

    Note over Pengguna,DB: Alur 2: Login Manual
    Pengguna->>Vue: Input Email & Password, Submit
    Vue->>API: POST /api/auth/login { email, password, remember }
    API->>DB: Cari user berdasarkan email
    alt User tidak ditemukan atau password salah
        API->>API: Timing-safe dummy compare (mencegah timing attack)
        API-->>Vue: 401 Unauthorized ("Email atau kata sandi salah")
        Vue-->>Pengguna: Tampilkan pesan kesalahan
    else Kredensial Valid
        API->>API: Terbitkan Access Token (15 min) & Refresh Token (7 hari)
        API->>DB: Simpan hash Refresh Token ke tabel refresh_tokens
        API-->>Vue: 200 OK + Set-Cookie: refresh_token (HttpOnly, Secure) + Body: { accessToken, user }
        Vue->>Vue: Simpan accessToken & profil user di Memory (Pinia)
        Vue-->>Pengguna: Redirect ke /dashboard
    end
```

---

### 2.2 Alur Authorized Google OAuth 2.0 / OIDC

Untuk aplikasi web Single Page Application (SPA), pendekatan yang paling aman dan praktis adalah **Google Identity Services (GIS)** menggunakan **ID Token (JWT)** atau **Authorization Code Flow with PKCE**. Berikut adalah alur Google One Tap / Sign In Button menggunakan verifikasi ID Token di sisi server:

```mermaid
sequenceDiagram
    autonumber
    actor Pengguna as Pengguna
    participant Vue as Frontend (Vue 3)
    participant Google as Google OAuth Server
    participant API as Backend (Cloud API)
    participant DB as Database

    Pengguna->>Vue: Klik tombol "Lanjutkan dengan Google"
    Vue->>Google: Membuka prompt Google Sign-In (Client ID)
    Pengguna->>Google: Memilih akun Google & memberikan izin (Consent)
    Google-->>Vue: Mengembalikan Google Credential (ID Token JWT)
    
    Vue->>API: POST /api/auth/google { credential: "<id_token>" }
    API->>Google: Verifikasi signature ID Token dengan Google Public Keys (JWKS)
    Google-->>API: Token valid (Payload: sub, email, email_verified, name, picture)
    
    alt email_verified == false
        API-->>Vue: 400 Bad Request ("Akun Google belum terverifikasi")
    else Akun Terverifikasi
        API->>DB: Cari user berdasarkan google_id atau email
        alt User belum pernah terdaftar
            API->>DB: INSERT INTO users (name, email, google_id, auth_provider='google', avatar_url, is_verified=true)
        else User sudah ada (Daftar Manual sebelumnya)
            API->>DB: UPDATE users SET google_id=..., avatar_url=... WHERE email=...
        end
        API->>API: Terbitkan Access Token aplikasi & Refresh Token
        API->>DB: Simpan Refresh Token ke tabel refresh_tokens
        API-->>Vue: 200 OK + Set-Cookie: refresh_token + Body: { accessToken, user }
        Vue->>Vue: Simpan state login di Pinia store
        Vue-->>Pengguna: Redirect ke /dashboard
    end
```

---

### 2.3 Alur Refresh Token Rotation (RTR)

```mermaid
sequenceDiagram
    autonumber
    participant Vue as Frontend (Vue 3)
    participant API as Backend (Cloud API)
    participant DB as Database

    Note over Vue,DB: Saat Access Token kedaluwarsa (401 Unauthorized)
    Vue->>API: POST /api/auth/refresh (Cookie: refresh_token=RT_A)
    API->>DB: Cari status RT_A di tabel refresh_tokens
    alt Token RT_A sudah pernah digunakan (Replay / Theft Detected!)
        API->>DB: REVOKE seluruh refresh token milik user tersebut!
        API-->>Vue: 403 Forbidden ("Sesi tidak valid, silakan login ulang")
        Vue->>Vue: Reset state user & redirect ke /masuk
    else Token RT_A Valid & Aktif
        API->>DB: Update RT_A: status revoked = true
        API->>API: Terbitkan Access Token baru & Refresh Token baru (RT_B)
        API->>DB: Simpan hash RT_B ke tabel refresh_tokens
        API-->>Vue: 200 OK + Set-Cookie: refresh_token=RT_B + Body: { accessToken }
        Vue->>Vue: Perbarui Access Token di memory & ulangi request tertunda
    end
```

---

## 3. Setup Google Cloud Console

Untuk menggunakan tombol "Lanjutkan dengan Google", Anda perlu mendaftarkan OAuth 2.0 Client ID di Google Cloud Platform (GCP):

### Langkah 1: Buat Proyek di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat proyek baru dengan nama: `plantcare-ai-kelompok4` (atau sesuai penamaan kelompok).
3. Pastikan proyek yang aktif adalah proyek tersebut.

### Langkah 2: Konfigurasi Layar Persetujuan OAuth (OAuth Consent Screen)
1. Masuk ke menu **APIs & Services** > **OAuth consent screen**.
2. Pilih jenis pengguna: **External** lalu klik **Create**.
3. Isi informasi aplikasi:
   - **App name**: `PlantCare AI`
   - **User support email**: Email kontak pengembang/kelompok.
   - **App logo**: (Opsional) Logo PlantCare AI.
   - **Developer contact information**: Email perwakilan kelompok.
4. Pada bagian **Scopes**, tambahkan scope dasar:
   - `.../auth/userinfo.email` (Melihat alamat email utama).
   - `.../auth/userinfo.profile` (Melihat info profil pribadi seperti nama dan foto).
   - `openid` (Autentikasi OpenID Connect).
5. Pada bagian **Test users**, tambahkan email anggota kelompok yang akan melakukan pengujian selama status aplikasi masih *Testing*.
6. Simpan konfigurasi (*Save and Continue*).

### Langkah 3: Membuat Kredensial OAuth 2.0 Client ID
1. Masuk ke menu **APIs & Services** > **Credentials**.
2. Klik **+ CREATE CREDENTIALS** > pilih **OAuth client ID**.
3. Pada dropdown **Application type**, pilih **Web application**.
4. Isi **Name**: `PlantCare AI Web Client`.
5. Pada bagian **Authorized JavaScript origins**, tambahkan:
   - `http://localhost:5173` (Environment lokal Vite)
   - `http://localhost:3000` (Jika ada port lokal alternatif)
   - `https://app.plantcare.yourdomain.com` (Domain server produksi / VM)
6. Pada bagian **Authorized redirect URIs** (jika memakai redirect mode):
   - `http://localhost:5173`
   - `http://localhost:5173/auth/google/callback`
7. Klik **CREATE**. Salin:
   - **Client ID** (contoh: `1234567890-abcdefg.apps.googleusercontent.com`)
   - **Client Secret** (simpan di `.env` backend, **JANGAN** pernah di-commit ke Git atau diekspos di frontend).

---

## 4. Desain Basis Data & Skema

Berikut adalah skema relasional (PostgreSQL / MySQL) untuk mendukung sistem autentikasi hybrid, role-based access control, dan token rotation:

```sql
-- 1. TABEL PENGGUNA (users)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NULL,           -- NULL jika user mendaftar hanya via Google OAuth
    auth_provider VARCHAR(20) DEFAULT 'local',  -- 'local' | 'google'
    google_id VARCHAR(100) UNIQUE NULL,         -- Google 'sub' claim
    avatar_url TEXT NULL,
    role VARCHAR(20) DEFAULT 'user',           -- 'user' | 'admin'
    is_active BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT FALSE,         -- True jika email sudah terverifikasi
    phone VARCHAR(30) NULL,
    location VARCHAR(100) NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_google_id ON users(google_id);

-- 2. TABEL REFRESH TOKENS (refresh_tokens)
-- Mendukung Refresh Token Rotation (RTR) dan pencabutan sesi (session revocation)
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,           -- Simpan hash SHA-256 dari refresh token
    family_id UUID NOT NULL,                    -- ID keluarga token untuk mendeteksi token reuse
    is_revoked BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    user_agent TEXT NULL,
    ip_address VARCHAR(45) NULL
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens(family_id);

-- 3. TABEL RESET PASSWORD (password_resets)
CREATE TABLE password_resets (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Spesifikasi Kontrak API (Backend)

| Method | Endpoint | Deskripsi | Akses |
|---|---|---|---|
| `POST` | `/api/auth/register` | Mendaftarkan pengguna manual baru | Publik |
| `POST` | `/api/auth/login` | Masuk menggunakan email & kata sandi | Publik |
| `POST` | `/api/auth/google` | Masuk/daftar menggunakan Google ID Token | Publik |
| `POST` | `/api/auth/refresh` | Memperbarui Access Token dengan Refresh Token | Publik (Cookie) |
| `POST` | `/api/auth/logout` | Mencabut refresh token & menghapus cookie | Publik / Auth |
| `GET` | `/api/auth/me` | Mengambil profil pengguna yang sedang login | Autentikasi |

### Contoh Request & Response

#### 1. Registrasi (`POST /api/auth/register`)
**Request Body:**
```json
{
  "name": "Budi Santoso",
  "email": "budi.santoso@email.com",
  "password": "PasswordSuperAman123!"
}
```
**Response (201 Created):**
```json
{
  "success": true,
  "message": "Akun berhasil dibuat. Silakan masuk.",
  "data": {
    "id": 12,
    "name": "Budi Santoso",
    "email": "budi.santoso@email.com",
    "role": "user"
  }
}
```

#### 2. Login Manual (`POST /api/auth/login`)
**Request Body:**
```json
{
  "email": "budi.santoso@email.com",
  "password": "PasswordSuperAman123!",
  "remember": true
}
```
**Response (200 OK):**
```json
// Headers: Set-Cookie: refresh_token=xyz...; HttpOnly; Secure; SameSite=Lax; Max-Age=604800; Path=/api/auth
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 12,
    "name": "Budi Santoso",
    "email": "budi.santoso@email.com",
    "role": "user",
    "avatarUrl": null
  }
}
```

#### 3. Login Google (`POST /api/auth/google`)
**Request Body:**
```json
{
  "credential": "eyJhbGciOiJSUzI1NiIsImtpZCI6Ij..."
}
```
**Response (200 OK):**
```json
// Headers: Set-Cookie: refresh_token=abc...; HttpOnly; Secure; SameSite=Lax; Max-Age=604800; Path=/api/auth
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 15,
    "name": "Budi Santoso",
    "email": "budi.santoso@gmail.com",
    "role": "user",
    "avatarUrl": "https://lh3.googleusercontent.com/a/..."
  }
}
```

---

## 6. Implementasi Backend (Cloud API)

Contoh implementasi standar menggunakan **Node.js (Express)** yang dapat dijalankan di Cloud Server / VM (VirtualBox / Ubuntu Server).

### 6.1 Setup Proyek & Dependensi
```bash
npm install express cors cookie-parser dotenv jsonwebtoken argon2 google-auth-library pg uuid
```

### 6.2 Controller & Service Autentikasi

Buat file `src/controllers/auth.controller.js`:

```javascript
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import argon2 from 'argon2';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/db.js'; // Koneksi Database Pool

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Helper pembuatan token
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
};

const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString('hex');
};

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// 1. REGISTRASI MANUAL
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: 'Input tidak valid. Password minimal 8 karakter.' });
    }

    // Cek apakah email sudah terdaftar
    const userExist = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (userExist.rows.length > 0) {
      return res.status(409).json({ message: 'Email sudah digunakan oleh akun lain.' });
    }

    // Hash password menggunakan Argon2id
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

    const newUser = await db.query(
      `INSERT INTO users (name, email, password_hash, auth_provider, role, is_verified) 
       VALUES ($1, $2, $3, 'local', 'user', false) 
       RETURNING id, name, email, role`,
      [name.trim(), email.toLowerCase(), passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: 'Pendaftaran berhasil. Silakan masuk.',
      user: newUser.rows[0],
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// 2. LOGIN MANUAL
export const login = async (req, res) => {
  try {
    const { email, password, remember } = req.body;

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = result.rows[0];

    // Dummy hash comparison untuk mencegah timing attack jika email tidak ada
    const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$dGVzdHNhbHQ$...';
    const targetHash = user?.password_hash || dummyHash;
    const isValid = await argon2.verify(targetHash, password);

    if (!user || !user.password_hash || !isValid) {
      return res.status(401).json({ message: 'Email atau kata sandi tidak cocok.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ message: 'Akun Anda telah dinonaktifkan oleh administrator.' });
    }

    // Buat token
    const accessToken = generateAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const familyId = uuidv4();
    const expiresDays = remember ? 30 : 7;
    const expiresAt = new Date(Date.now() + expiresDays * 24 * 60 * 60 * 1000);

    // Simpan refresh token di DB
    await db.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip_address) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, tokenHash, familyId, expiresAt, req.headers['user-agent'], req.ip]
    );

    // Set cookie HttpOnly
    res.cookie('refresh_token', rawRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: expiresDays * 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatar_url,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// 3. LOGIN / REGISTRASI VIA GOOGLE OAUTH
export const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Google Credential (ID Token) diperlukan.' });
    }

    // Verifikasi ID Token langsung ke Google
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture, email_verified } = payload;

    if (!email_verified) {
      return res.status(400).json({ message: 'Email Google belum diverifikasi.' });
    }

    // Cari user berdasarkan email
    let userQuery = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    let user = userQuery.rows[0];

    if (!user) {
      // User baru: buat akun
      const createRes = await db.query(
        `INSERT INTO users (name, email, google_id, auth_provider, avatar_url, role, is_verified) 
         VALUES ($1, $2, $3, 'google', $4, 'user', true) 
         RETURNING *`,
        [name, email.toLowerCase(), googleId, picture]
      );
      user = createRes.rows[0];
    } else {
      // Link akun jika belum terhubung
      if (!user.google_id) {
        await db.query(
          'UPDATE users SET google_id = $1, avatar_url = COALESCE(avatar_url, $2), is_verified = true WHERE id = $3',
          [googleId, picture, user.id]
        );
      }
    }

    // Terbitkan token
    const accessToken = generateAccessToken(user);
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const familyId = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip_address) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, tokenHash, familyId, expiresAt, req.headers['user-agent'], req.ip]
    );

    res.cookie('refresh_token', rawRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatar_url,
      },
    });
  } catch (err) {
    console.error('Google Auth Error:', err);
    return res.status(401).json({ message: 'Verifikasi Google Token gagal.' });
  }
};

// 4. REFRESH TOKEN (ROTATION)
export const refreshToken = async (req, res) => {
  const incomingToken = req.cookies.refresh_token;
  if (!incomingToken) return res.status(401).json({ message: 'Refresh token tidak ditemukan.' });

  const tokenHash = hashToken(incomingToken);

  try {
    const tokenRecord = await db.query(
      'SELECT * FROM refresh_tokens WHERE token_hash = $1',
      [tokenHash]
    );

    if (tokenRecord.rows.length === 0) {
      return res.status(403).json({ message: 'Token tidak valid.' });
    }

    const currentToken = tokenRecord.rows[0];

    // Deteksi Token Reuse (Kemungkinan pencurian token!)
    if (currentToken.is_revoked || new Date(currentToken.expires_at) < new Date()) {
      // Cabut semua token di keluarga ini untuk keamanan
      await db.query('UPDATE refresh_tokens SET is_revoked = true WHERE family_id = $1', [currentToken.family_id]);
      res.clearCookie('refresh_token', { path: '/api/auth' });
      return res.status(403).json({ message: 'Sesi kedaluwarsa atau token reuse terdeteksi. Silakan login kembali.' });
    }

    // Cabut token yang baru saja dipakai
    await db.query('UPDATE refresh_tokens SET is_revoked = true WHERE id = $1', [currentToken.id]);

    // Ambil data user
    const userRes = await db.query('SELECT * FROM users WHERE id = $1', [currentToken.user_id]);
    const user = userRes.rows[0];

    // Buat pasangan token baru
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip_address) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, newTokenHash, currentToken.family_id, expiresAt, req.headers['user-agent'], req.ip]
    );

    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({ success: true, accessToken: newAccessToken });
  } catch (err) {
    console.error('Refresh Token Error:', err);
    return res.status(500).json({ message: 'Gagal memperbarui token.' });
  }
};

// 5. LOGOUT
export const logout = async (req, res) => {
  const token = req.cookies.refresh_token;
  if (token) {
    const tokenHash = hashToken(token);
    await db.query('UPDATE refresh_tokens SET is_revoked = true WHERE token_hash = $1', [tokenHash]);
  }
  res.clearCookie('refresh_token', { path: '/api/auth' });
  return res.json({ success: true, message: 'Berhasil keluar.' });
};
```

### 6.3 Middleware Verifikasi JWT & Role Guard

Buat file `src/middlewares/auth.middleware.js`:

```javascript
import jwt from 'jsonwebtoken';

export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Akses ditolak. Token tidak disediakan.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded; // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token kedaluwarsa atau tidak valid.', code: 'TOKEN_EXPIRED' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Akses terbatas untuk administrator.' });
  }
  next();
};
```

---

## 7. Implementasi Frontend (Vue 3 + Vite)

### 7.1 Konfigurasi Client & Google Identity Services

Untuk memuat Google Identity Services SDK di Vue 3:

Tambahkan script Google di `index.html`:
```html
<!-- index.html -->
<head>
  <!-- ... tag lainnya ... -->
  <script src="https://accounts.google.com/gsi/client" async defer></script>
</head>
```

### 7.2 State Management: Auth Store (`useAuthStore`)

Buat file `src/stores/auth.js` (atau menggunakan composable reactive jika belum memakai Pinia):

```javascript
import { reactive, computed } from 'vue';
import apiClient from '../services/api';

const state = reactive({
  user: null,
  accessToken: null,
  isInitialized: false,
});

export const useAuthStore = () => {
  const isAuthenticated = computed(() => !!state.accessToken && !!state.user);
  const isAdmin = computed(() => state.user?.role === 'admin');

  const setAuth = (user, token) => {
    state.user = user;
    state.accessToken = token;
  };

  const clearAuth = () => {
    state.user = null;
    state.accessToken = null;
  };

  const loginManual = async (email, password, remember) => {
    const res = await apiClient.post('/auth/login', { email, password, remember });
    setAuth(res.data.user, res.data.accessToken);
    return res.data;
  };

  const loginGoogle = async (credential) => {
    const res = await apiClient.post('/auth/google', { credential });
    setAuth(res.data.user, res.data.accessToken);
    return res.data;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearAuth();
      window.location.href = '/masuk';
    }
  };

  const checkInitialAuth = async () => {
    if (state.isInitialized) return;
    try {
      // Panggil refresh endpoint untuk memulihkan sesi dari HttpOnly cookie
      const res = await apiClient.post('/auth/refresh');
      state.accessToken = res.data.accessToken;
      const meRes = await apiClient.get('/auth/me');
      state.user = meRes.data.user;
    } catch {
      clearAuth();
    } finally {
      state.isInitialized = true;
    }
  };

  return {
    state,
    isAuthenticated,
    isAdmin,
    loginManual,
    loginGoogle,
    logout,
    setAuth,
    clearAuth,
    checkInitialAuth,
  };
};
```

### 7.3 HTTP Client Interceptor (Axios / Fetch)

Buat file `src/services/api.js`:

```javascript
import axios from 'axios';
import { useAuthStore } from '../stores/auth';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true, // WAJIB agar browser mengirimkan cookie HttpOnly ke backend
});

// Request Interceptor: Pasang Bearer Token
apiClient.interceptors.request.use((config) => {
  const { state } = useAuthStore();
  if (state.accessToken) {
    config.headers.Authorization = `Bearer ${state.accessToken}`;
  }
  return config;
});

// Response Interceptor: Otomatis tangani 401 dan lakukan refresh token
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const auth = useAuthStore();

    if (error.response?.status === 401 && !originalRequest._retry && originalRequest.url !== '/auth/refresh') {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${import.meta.env.VITE_API_BASE_URL || '/api'}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newAccessToken = res.data.accessToken;
        auth.state.accessToken = newAccessToken;

        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        auth.clearAuth();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
```

---

### 7.4 Integrasi pada `LoginPage.vue`

Gantikan kode mock shortcut pada [LoginPage.vue](file:///d:/MUZAMMI-FAHMI/SEMESTER-7/CLOUD-COMPUTING/cloud_pertanian_kelompok4/src/pages/LoginPage.vue) dengan integrasi riil:

```html
<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const remember = ref(true)
const show = ref(false)
const loading = ref(false)
const errorMessage = ref('')

// Login Manual
const submit = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    await auth.loginManual(email.value, password.value, remember.value)
    router.push(auth.isAdmin.value ? '/admin' : '/dashboard')
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Gagal masuk. Periksa kembali email dan kata sandi.'
  } finally {
    loading.value = false
  }
}

// Inisialisasi Google Sign-In SDK
onMounted(() => {
  /* global google */
  if (typeof google !== 'undefined') {
    google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: handleGoogleCredentialResponse,
    })
    google.accounts.id.renderButton(
      document.getElementById('googleLoginButton'),
      { theme: 'outline', size: 'large', width: '100%', text: 'continue_with' }
    )
  }
})

const handleGoogleCredentialResponse = async (response) => {
  loading.value = true
  errorMessage.value = ''
  try {
    await auth.loginGoogle(response.credential)
    router.push(auth.isAdmin.value ? '/admin' : '/dashboard')
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Login dengan Google gagal.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout
    pitch="Diagnosis awal tanaman, langsung dari foto daun."
    sub="Masuk untuk mengunggah foto, melihat hasil analisis AI, dan menyimpan riwayat pemeriksaan tanamanmu."
    title="Masuk ke akun"
    lead="Selamat datang kembali. Masukkan email dan kata sandi."
  >
    <!-- Alert Error -->
    <div v-if="errorMessage" class="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-sm text-danger">
      {{ errorMessage }}
    </div>

    <form class="flex flex-col gap-[18px]" @submit.prevent="submit">
      <label class="flex flex-col gap-2 text-sm font-medium">
        Email
        <input v-model="email" type="email" required autocomplete="email" class="input" placeholder="nama@email.com" />
      </label>
      <label class="flex flex-col gap-2 text-sm font-medium">
        Kata sandi
        <span class="relative">
          <input v-model="password" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="input pr-24" placeholder="••••••••" />
          <button type="button" class="absolute top-1/2 right-4 -translate-y-1/2 text-[13px] font-semibold text-leaf" @click="show = !show">
            {{ show ? 'Sembunyikan' : 'Tampilkan' }}
          </button>
        </span>
      </label>
      <div class="flex items-center justify-between text-sm">
        <label class="flex cursor-pointer items-center gap-2">
          <input v-model="remember" type="checkbox" class="size-[18px] accent-dark" />
          Ingat saya
        </label>
        <RouterLink to="/lupa-sandi" class="font-semibold text-leaf">Lupa kata sandi?</RouterLink>
      </div>
      <button :disabled="loading" class="btn-dark !h-[52px] w-full !text-base">
        <span v-if="loading">Memproses...</span>
        <span v-else>Masuk</span>
      </button>

      <div class="flex items-center gap-3 text-[13px] text-faint"><span class="h-px flex-1 bg-line" />atau<span class="h-px flex-1 bg-line" /></div>
      
      <!-- Tombol Google Identity Services yang dirender oleh Google SDK -->
      <div id="googleLoginButton" class="w-full min-h-[52px]"></div>

      <p class="text-center text-sm text-muted">Belum punya akun? <RouterLink to="/daftar" class="font-semibold text-leaf">Daftar</RouterLink></p>
    </form>
  </AuthLayout>
</template>
```

---

### 7.5 Integrasi pada `RegisterPage.vue`

Perbarui [RegisterPage.vue](file:///d:/MUZAMMI-FAHMI/SEMESTER-7/CLOUD-COMPUTING/cloud_pertanian_kelompok4/src/pages/RegisterPage.vue) untuk memanggil API registrasi:

```html
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'
import apiClient from '../services/api'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const form = ref({ name: '', email: '', password: '', confirm: '', agree: false })
const show = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const mismatch = computed(() => form.value.confirm && form.value.confirm !== form.value.password)

const submit = async () => {
  if (mismatch.value || !form.value.agree) return
  loading.value = true
  errorMessage.value = ''
  
  try {
    await apiClient.post('/auth/register', {
      name: form.value.name,
      email: form.value.email,
      password: form.value.password,
    })
    successMessage.value = 'Akun berhasil dibuat! Mengalihkan ke halaman masuk...'
    setTimeout(() => router.push('/masuk'), 1800)
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Pendaftaran gagal. Silakan coba kembali.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  /* global google */
  if (typeof google !== 'undefined') {
    google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: async (response) => {
        try {
          await auth.loginGoogle(response.credential)
          router.push('/dashboard')
        } catch (err) {
          errorMessage.value = err.response?.data?.message || 'Registrasi Google gagal.'
        }
      },
    })
    google.accounts.id.renderButton(
      document.getElementById('googleRegisterButton'),
      { theme: 'outline', size: 'large', width: '100%', text: 'signup_with' }
    )
  }
})
</script>
```

---

### 7.6 Perlindungan Rute di `src/router.js`

Gantikan *shortcut* di [router.js](file:///d:/MUZAMMI-FAHMI/SEMESTER-7/CLOUD-COMPUTING/cloud_pertanian_kelompok4/src/router.js) dengan Navigation Guard berbasis status autentikasi dan role:

```javascript
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from './stores/auth'

const routes = [
  { path: '/', component: () => import('./pages/LandingPage.vue') },
  { path: '/masuk', component: () => import('./pages/LoginPage.vue'), meta: { guestOnly: true } },
  { path: '/daftar', component: () => import('./pages/RegisterPage.vue'), meta: { guestOnly: true } },
  { path: '/lupa-sandi', component: () => import('./pages/ForgotPage.vue'), meta: { guestOnly: true } },
  
  // Rute Khusus Pengguna Terautentikasi
  { path: '/dashboard', component: () => import('./pages/DashboardPage.vue'), meta: { requiresAuth: true } },
  { path: '/deteksi', component: () => import('./pages/DetectPage.vue'), meta: { requiresAuth: true } },
  { path: '/hasil/:id', component: () => import('./pages/ResultPage.vue'), meta: { requiresAuth: true } },
  { path: '/riwayat', component: () => import('./pages/HistoryPage.vue'), meta: { requiresAuth: true } },
  { path: '/riwayat/:id', component: () => import('./pages/ResultPage.vue'), meta: { requiresAuth: true, fromHistory: true } },
  { path: '/penyakit', component: () => import('./pages/DiseasesPage.vue') },
  { path: '/penyakit/:slug', component: () => import('./pages/DiseaseDetailPage.vue') },
  { path: '/profil', component: () => import('./pages/ProfilePage.vue'), meta: { requiresAuth: true } },
  
  // Rute Khusus Admin
  { path: '/admin', component: () => import('./pages/admin/AdminDashboardPage.vue'), meta: { requiresAuth: true, role: 'admin' } },
  { path: '/admin/pengguna', component: () => import('./pages/admin/AdminUsersPage.vue'), meta: { requiresAuth: true, role: 'admin' } },
  { path: '/admin/penyakit', component: () => import('./pages/admin/AdminDiseasesPage.vue'), meta: { requiresAuth: true, role: 'admin' } },
  
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (to) => (to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }),
})

// Navigation Guard
router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore()

  // Inisialisasi token saat aplikasi pertama kali dimuat (jika ada refresh cookie)
  if (!auth.state.isInitialized) {
    await auth.checkInitialAuth()
  }

  // Jika halaman butuh login dan pengguna belum login
  if (to.meta.requiresAuth && !auth.isAuthenticated.value) {
    return next({ path: '/masuk', query: { redirect: to.fullPath } })
  }

  // Jika rute hanya untuk guest (seperti /masuk, /daftar) dan user sudah login
  if (to.meta.guestOnly && auth.isAuthenticated.value) {
    return next(auth.isAdmin.value ? '/admin' : '/dashboard')
  }

  // Jika rute membutuhkan role tertentu (misal admin)
  if (to.meta.role && auth.state.user?.role !== to.meta.role) {
    return next('/dashboard') // Lempar ke dashboard jika bukan admin
  }

  next()
})

export default router
```

---

## 8. Variabel Lingkungan (Environment Variables)

### Frontend (`.env`)
```ini
# Base URL Backend API
VITE_API_BASE_URL=http://localhost:5000/api

# Google OAuth Client ID dari Google Cloud Console
VITE_GOOGLE_CLIENT_ID=1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
```

### Backend (`.env`)
```ini
PORT=5000
NODE_ENV=development

# Database Connection (PostgreSQL)
DATABASE_URL=postgresql://postgres:password123@localhost:5432/plantcare_db

# JWT Secrets (Gunakan minimal 32 karakter acak!)
JWT_ACCESS_SECRET=kunci_rahasia_access_token_super_aman_32_karakter_min
JWT_REFRESH_SECRET=kunci_rahasia_refresh_token_super_aman_32_karakter_min

# Google OAuth Credentials
GOOGLE_CLIENT_ID=1234567890-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx

# Frontend URL (CORS Whitelist)
CLIENT_URL=http://localhost:5173
```

---

## 9. Checklist Pengujian & Validasi

- [ ] **Registrasi Baru**:
  - Validasi gagal jika panjang password < 8 karakter.
  - Validasi gagal jika konfirmasi password tidak sama.
  - Error 409 muncul jika email yang sama didaftarkan ulang.
  - Password tersimpan dalam bentuk hash Argon2id (bukan plain-text).
- [ ] **Login Manual**:
  - Gagal jika password salah (pesan error umum tidak membocorkan keberadaan email).
  - Berhasil jika password cocok, menerima `accessToken` di body dan cookie `refresh_token` berlabel `HttpOnly`.
  - Akses rute `/dashboard` terbuka setelah login.
- [ ] **Google OAuth**:
  - Tombol Google One Tap / Button berhasil memunculkan modal login Google.
  - Backend memvalidasi signature ID Token Google.
  - Pengguna baru otomatis terdaftar dengan role `user` dan `email_verified=true`.
  - Foto profil dan nama dari akun Google tersimpan dengan benar.
- [ ] **Refresh Token Rotation**:
  - Access Token kedaluwarsa setelah 15 menit, request API tetap berjalan mulus karena auto-refresh via interceptor.
  - Token lama langsung berstatus `revoked`.
- [ ] **Role-Based Access Control**:
  - User biasa yang mencoba mengakses `/admin` dialihkan ke `/dashboard`.
  - Admin dapat mengakses panel kelola pengguna dan data penyakit.
- [ ] **Logout**:
  - Cookie `refresh_token` dihapus dari browser.
  - Sesi di database ditandai sebagai `revoked`.
