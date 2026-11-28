# PlantCare AI — Web

Slicing desain `../PlantCare-AI.figcraft` dengan Vue 3, Vite, Tailwind CSS v4, dan Vue Router.
Animasi memakai **motion-v** (Motion untuk Vue), **GSAP** (+ ScrollTrigger), dan **Lenis** (smooth scroll).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil di dist/
```

## Mode tamu

PlantCare AI saat ini digunakan tanpa akun. Dari halaman utama pilih **Mulai sebagai Tamu**, lalu gunakan Deteksi Tanaman. Foto dan hasil analisis tersimpan di IndexedDB browser yang dipakai; riwayat tidak tersinkron ke browser, perangkat, atau VM lain. Jangan menghapus data browser bila ingin mempertahankan riwayat.

Alamat lama `/masuk`, `/daftar`, `/lupa-sandi`, `/profil`, dan `/admin` diarahkan ke dashboard tamu. Dashboard dan pratinjau pada halaman utama masih menampilkan data contoh; hasil analisis nyata ada di `/riwayat`.

## Analisis foto dengan Gemini (lokal)

1. Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY` dengan key dari Google AI Studio. Jangan unggah `.env` ke Git atau menaruh key di variabel `VITE_`.
2. Di terminal pertama jalankan `npm run api` (server di `http://localhost:3001`).
3. Di terminal kedua jalankan `npm run dev`, buka `/deteksi`, pilih JPG/PNG maksimal 5 MB, lalu klik **Analisis foto**.

Backend mencoba `gemini-3-flash-preview`, lalu `gemini-4-hydrogen` bila Flash sedang penuh (HTTP 503). Setelah analisis berhasil, hasil dan foto disimpan di IndexedDB browser lalu dibuka di `/riwayat/:id`. Riwayat bertahan setelah halaman dimuat ulang, tetapi hanya tersedia di browser dan perangkat yang sama. Hasil adalah identifikasi awal tanpa persentase keyakinan buatan. Halaman hasil bernomor seperti `/hasil/24` masih data contoh. Setelah mengubah kode backend, jalankan ulang `npm run api`.

## Halaman

| Route | Layar di desain |
|---|---|
| `/` | Landing page |
| `/masuk`, `/daftar`, `/lupa-sandi` | Alamat lama, dialihkan ke dashboard tamu |
| `/dashboard` | 03 Dashboard (+ 14 Panel Notifikasi lewat ikon lonceng) |
| `/deteksi` | 04 Deteksi, 11 Foto Kurang Jelas (foto < 800 px) |
| `/hasil/terbaru` | Hasil analisis Gemini dari foto yang baru diunggah |
| `/hasil/:id` | 05 Hasil Deteksi, 10 Hasil Sehat (`/hasil/23`) |
| `/riwayat`, `/riwayat/:id` | Riwayat hasil Gemini yang disimpan di browser dan detailnya |
| `/penyakit`, `/penyakit/:slug` | 07 Info Penyakit, 09 Detail Info Penyakit |
| `/profil`, `/admin/*` | Alamat lama, dialihkan ke dashboard tamu |

## Dokumentasi & Spesifikasi
- [Panduan Implementasi Autentikasi (Manual & Google OAuth)](docs/development/PANDUAN_IMPLEMENTASI_AUTENTIKASI.md) — Alur teknis, setup GCP, REST API, router guards, dan integrasi Vue 3.
- [Panduan Keamanan Sistem Autentikasi](docs/security/PANDUAN_KEAMANAN_AUTENTIKASI.md) — STRIDE Threat Modeling, Hashing Argon2id, JWT & Refresh Token Rotation, Rate Limiting, CSP & TLS.

## Struktur

- `src/style.css`: token warna/font dari desain (`@theme`) dan kelas dasar (`card`, `btn-*`, `input`, `pill-*`).
- `src/data.js`: data contoh (deteksi, penyakit, notifikasi). Dashboard dan pratinjau halaman utama menggunakan data contoh.
- `src/motion.js`: `reveal`/`v-reveal` (muncul saat discroll), `countUp` (angka menghitung naik, GSAP), flag `reduce` (prefers-reduced-motion).
- `src/confirm.js`: `await confirmDialog({ title, message })` untuk konfirmasi hapus; dirender oleh `ConfirmDialog` di `App.vue`.
- `src/components/`:
  - Layout: `AppLayout` (sidebar + topbar + notifikasi), `Logo`, `Icon`, `LeafArt`, `LeafThumb`.
  - Popup: `AdminModal` (popup dasar: motion, Lenis sendiri, GSAP untuk tinggi & isi, Esc, fokus), `DetectionModal` (detail deteksi pengguna), `ConfirmDialog`.
  - Konten bersama: `ResultDetails` (info + rekomendasi hasil deteksi), `DiseaseDetails` (isi info penyakit), `DiseaseForm` (form tambah/edit penyakit), `Dropdown`, `CameraCapture` (kamera live di HP).
- `src/pages/`: satu file per halaman aktif; `src/pages/admin/` berisi prototipe lama yang tidak dirutekan dalam mode tamu.

## Sudah dikerjakan

**Pengguna**
- Semua layar dari desain (tabel di atas), responsif untuk HP (dicek di lebar 390 px) dan desktop.
- Animasi: reveal saat scroll, smooth scroll Lenis di seluruh halaman, transisi popup dan dropdown.
- Dashboard & Riwayat: detail deteksi dibuka sebagai popup (`DetectionModal`); "Baca selengkapnya" mengganti isi popup menjadi info penyakit (tidak menumpuk). Di Riwayat, popup punya tombol Unduh & Hapus.
- Info Penyakit: kartu membuka popup detail penyakit; penyakit serupa berpindah di dalam popup dengan tombol kembali. Filter tanaman beranimasi.
- Deteksi di HP: kamera live langsung terbuka (jepret, ganti kamera depan/belakang, upload dari galeri). Bila kamera tidak bisa dipakai (izin ditolak, tanpa https, dll.) otomatis kembali ke unggah biasa dengan pesan penyebabnya.
- Konfirmasi hapus memakai popup sendiri (bukan `confirm()` browser) untuk riwayat dan hasil deteksi.

**Prototipe admin (tidak aktif dalam mode tamu)**
- Ringkasan: kartu statistik (count-up), grafik 7 hari & penyakit terbanyak (GSAP + ScrollTrigger), tabel deteksi terbaru dengan popup detail → hasil lengkap → info penyakit.
- Pengguna: cari, filter aktif/nonaktif, sakelar status, popup edit akun, hapus dengan konfirmasi.
- Data Penyakit: popup tambah, detail, edit (termasuk unggah gambar, validasi, ringkasan halaman hasil) dan hapus dengan konfirmasi. Isi form sama dengan yang tampil di Info Penyakit pengguna.
- Riwayat deteksi yang penyakitnya sudah dihapus admin tidak error; tampil pesan "informasi sudah tidak tersedia".

**Aksesibilitas & kualitas**
- Popup: Esc menutup, fokus pindah ke popup dan kembali ke tombol pembuka, scroll halaman di belakang dihentikan.
- Semua animasi mati bila `prefers-reduced-motion` aktif.
- Halaman tidak bergeser saat popup terbuka (`scrollbar-gutter: stable`).

## Belum dikerjakan

**Backend (cari komentar `shortcut:` di kode)**
- Aplikasi berjalan dalam mode tamu. Tidak ada akun atau panel admin aktif.
- Analisis foto dengan Gemini tersedia bila backend `npm run api` berjalan dan `GEMINI_API_KEY` diatur. Hasil nyata tersimpan di browser dan tampil di `/riwayat/:id`; halaman `/hasil/24` masih contoh tampilan dengan data statis.
- Semua simpan/edit/hapus (riwayat, profil, pengguna, penyakit, gambar penyakit) hanya di memori dan hilang saat halaman di-refresh.
- "Unduh PDF" di detail riwayat memakai print browser; "Unduh" di Riwayat menghasilkan file `.txt` sederhana.

**Fitur yang tampil tapi belum berfungsi**
- Kotak pencarian di topbar ("Cari penyakit atau tanaman…").
- Dropdown "Periode" di Riwayat (pilihan berubah, data belum disaring).
- "Lihat semua notifikasi" di panel notifikasi.
- Paginasi di Riwayat (hanya tampilan).

**Lainnya**
- Kamera live di HP sungguhan butuh https: saat development hanya jalan di `localhost`; di HP perlu deploy ke hosting https (atau pasang `@vitejs/plugin-basic-ssl` sementara).
- Tampilan tablet belum dicek (yang dicek: 390 px dan 1280 px).
- Setelah menghapus dari dalam popup, fokus keyboard jatuh ke `<body>` karena baris pembukanya sudah hilang.
- File prototipe admin masih ada di repo, tetapi route `/admin/*` dialihkan ke dashboard tamu.
- Komponen `AdminModal` juga dipakai di sisi pengguna; namanya bisa diganti (mis. `AppModal`).
- Belum ada test otomatis.

## Rencana tugas VM (belum dikerjakan)

> Status: **rencana**. Script di folder `deploy/` yang disebut di bawah **belum dibuat**.

Tugas: 1 VM template (OS + aplikasi tema) → simpan sebagai template/image → gandakan jadi ≥ 3 VM tanpa instal ulang → VM bisa dibuka dari perangkat lain hanya lewat browser.
Pilihan kelompok: **VirtualBox** di laptop + **VS Code Server (code-server)**. Aplikasi tema: **PlantCare AI** (repo ini), disajikan nginx di dalam VM.

Kondisi laptop: Windows 11, i5-13450HX (16 thread), RAM 23,8 GB, ruang kosong E: 598 GB → cukup untuk 4 VM kecil. VirtualBox belum terpasang. Hyper-V aktif, jadi VirtualBox tetap jalan tetapi sedikit lebih lambat.

### Arsitektur

```
Laptop (VirtualBox)
├─ plantcare-template  Ubuntu Server 24.04 · 2 vCPU · 2 GB RAM · 20 GB  (punya snapshot)
├─ plantcare-user1 ┐
├─ plantcare-user2 ├─ linked clone dari snapshot, MAC baru, Bridged (IP Wi-Fi masing-masing)
└─ plantcare-user3 ┘
Tiap VM:  :80   nginx → aplikasi PlantCare (hasil npm run build)
          :8080 code-server → editor + terminal di browser (login password)
HP/laptop lain (Wi-Fi sama) → http://<IP-VM>:8080  dan  http://<IP-VM>
```

Rencana nginx di atas baru melayani frontend. Deteksi foto nyata juga memerlukan proses Node API (`npm run api`) dan proxy `/api` ke `127.0.0.1:3001` pada tiap VM; tanpa itu halaman deteksi akan gagal menghubungi Gemini. Proses API membutuhkan `GEMINI_API_KEY` di VM. Mode tamu tidak menambah layanan akun atau database.

### Langkah

1. **Template**: pasang VirtualBox 7.x, unduh ISO Ubuntu Server 24.04 LTS, simpan VM di `E:\VMs`. Buat VM `plantcare-template` (2 vCPU, 2048 MB, disk 20 GB dinamis, Network: **Bridged Adapter**). Instal Ubuntu (centang *Install OpenSSH server*). Di VM: ambil repo (`git clone` dari GitHub kelompok atau salin via `scp`), lalu `sudo bash deploy/setup-vm.sh` → memasang nginx, Node.js 22 LTS, code-server, build PlantCare, dan perintah `deploy-plantcare`.
2. **Simpan sebagai template**: `sudo bash deploy/prep-template.sh` (mengosongkan `/etc/machine-id`, menghapus SSH host key agar dibuat ulang, lalu mematikan VM) → ambil **Snapshot** "template-bersih". Opsional bukti image: *File → Export Appliance* → `plantcare-template.ova`.
3. **Gandakan 3×**: klik kanan template → *Clone* → `plantcare-user1/2/3`, **Linked clone**, *Generate new MAC addresses*. Tidak ada instalasi ulang. Di tiap clone: `sudo hostnamectl set-hostname user1` (dst.), ganti password di `~/.config/code-server/config.yaml`, `sudo systemctl restart code-server@plantcare`, catat IP (`ip -4 a`).
4. **Akses browser**: dari HP/laptop lain buka `http://<IP-userN>:8080` (code-server) dan `http://<IP-userN>` (PlantCare).
5. **Skenario (opsional)**: login code-server → buka `plantcare-web` → ubah hal kecil (mis. teks sapaan di `src/pages/DashboardPage.vue`) → simpan → terminal: `deploy-plantcare` → refresh browser, perubahan tampil → reboot VM, perubahan tetap ada.
6. **Presentasi**: diagram arsitektur, bukti template + snapshot/OVA, 3 linked clone, demo dari HP, skenario, kendala & solusi.

### File yang akan dibuat (`deploy/`, tanpa mengubah `src/`)

| File | Isi |
|---|---|
| `deploy/setup-vm.sh` | Instal nginx, git, Node.js 22, build PlantCare ke `/var/www/plantcare`, pasang code-server (`0.0.0.0:8080`, password), perintah `deploy-plantcare` |
| `deploy/prep-template.sh` | Bersihkan identitas mesin sebelum dijadikan template, lalu `poweroff` |
| `deploy/nginx-plantcare.conf` | `try_files $uri $uri/ /index.html;` (wajib untuk Vue Router mode history: tanpa ini refresh `/dashboard` = 404) |
| `deploy/README.md` | Panduan langkah demi langkah, tabel IP/password per VM, skenario demo, kerangka presentasi, troubleshooting |

### Perlu disepakati kelompok

- Siapa memasang VirtualBox dan mengunduh ISO Ubuntu Server 24.04 (± 3 GB).
- Jaringan demo: **hotspot HP** lebih aman daripada Wi-Fi kampus.
- Cara memasukkan kode ke VM: GitHub kelompok (`git clone`) atau `scp`.

### Risiko

- Wi-Fi kampus sering memblokir koneksi antar-perangkat (client isolation) → pakai hotspot HP, atau NAT + port forwarding (mis. `IP-laptop:8081` → user1:8080) dan izinkan port di Windows Firewall.
- code-server hanya untuk jaringan lokal dengan password; jangan dibuka ke internet.
- Kamera live PlantCare butuh https; di VM (http) aplikasi otomatis memakai unggah biasa.
- Script baru bisa dicek sintaksnya dari Windows; uji sebenarnya saat dijalankan di VM Ubuntu.
