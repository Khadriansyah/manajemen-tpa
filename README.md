# SIM-TPA — Sistem Manajemen TPA/TPQ Digital

Aplikasi web untuk manajemen administrasi TPA/TPQ, dibangun dengan **Google Apps Script** (Web App) dan **Supabase** (PostgreSQL).

## 🏗️ Arsitektur

```
Browser → Google Apps Script (Web App) → Supabase REST API (PostgreSQL)
                                       → WhatsApp Gateway API (opsional)
```

## 📁 Struktur File

| File | Tipe | Deskripsi |
|------|------|-----------|
| `Code.gs` | Backend | Entry point, routing, dashboard API |
| `Config.gs` | Backend | Konfigurasi Supabase & helper |
| `Auth.gs` | Backend | Autentikasi & session management |
| `ApiSantri.gs` | Backend | CRUD data santri |
| `ApiPengajar.gs` | Backend | CRUD data pengajar |
| `ApiKelas.gs` | Backend | CRUD data kelas |
| `ApiPresensi.gs` | Backend | Input & rekap presensi |
| `ApiAkademik.gs` | Backend | Progress akademik / buku kendali |
| `ApiSyahriah.gs` | Backend | Keuangan & iuran bulanan |
| `ApiWhatsApp.gs` | Backend | Notifikasi WhatsApp |
| `Index.html` | Frontend | Halaman utama SPA |
| `Stylesheet.html` | Frontend | Design system CSS |
| `JavaScript.html` | Frontend | Core JS, router, utilities |
| `ComponentNav.html` | Frontend | Sidebar navigasi |
| `ComponentModal.html` | Frontend | Modal & toast components |
| `PageDashboard.html` | Frontend | Halaman dashboard |
| `PageSantri.html` | Frontend | Halaman data santri |
| `PagePengajar.html` | Frontend | Halaman data pengajar |
| `PageKelas.html` | Frontend | Halaman data kelas |
| `PagePresensi.html` | Frontend | Halaman input presensi |
| `PageAkademik.html` | Frontend | Halaman progress akademik |
| `PageSyahriah.html` | Frontend | Halaman keuangan |
| `PageLaporan.html` | Frontend | Halaman laporan |
| `supabase_schema.sql` | Database | Schema, RLS, seed data |

---

## 🚀 Panduan Setup & Deployment

### Langkah 1: Setup Supabase

1. Buka [supabase.com](https://supabase.com) dan buat project baru
2. Buka **SQL Editor** di dashboard Supabase
3. Copy-paste isi file `supabase_schema.sql` dan jalankan (Run)
4. Catat **Project URL** dan **API Keys** dari menu **Settings → API**:
   - `Project URL` (contoh: `https://abcdefg.supabase.co`)
   - `anon` key
   - `service_role` key (⚠️ **rahasia**, jangan share)

### Langkah 2: Setup Google Apps Script

1. Buka [script.google.com](https://script.google.com) dan buat project baru
2. Rename project menjadi "SIM-TPA"
3. **Buat file-file berikut** di Apps Script Editor:
   - Untuk setiap file `.gs`: Klik **+** → **Script** → paste isi file
   - Untuk setiap file `.html`: Klik **+** → **HTML** → paste isi file
4. **Penting**: Nama file di Apps Script harus **sama persis** (tanpa ekstensi):
   - `Code.gs` → buat script `Code`
   - `Index.html` → buat HTML `Index`
   - dst.

### Langkah 3: Konfigurasi Credentials

1. Buka file `Config` (Config.gs) di Apps Script
2. Ganti placeholder dengan credentials Supabase Anda:

```javascript
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
const SUPABASE_SERVICE_KEY = 'YOUR_SERVICE_ROLE_KEY';
```

### Langkah 4: Deploy Web App

1. Di Apps Script, klik **Deploy** → **New deployment**
2. Pilih tipe: **Web app**
3. Konfigurasi:
   - **Description**: SIM-TPA v1.0
   - **Execute as**: Me
   - **Who has access**: Anyone (atau Anyone within your organization)
4. Klik **Deploy** dan copy URL web app

### Langkah 5: Login

- Buka URL web app yang sudah di-deploy
- Login dengan akun default:
  - **Username**: `admin`
  - **Password**: `admin123`
- ⚠️ **Segera ganti password** setelah login pertama

---

## 👤 Peran Pengguna

| Peran | Hak Akses |
|-------|-----------|
| **Admin** | Akses penuh: kelola semua data, pengajar, keuangan, laporan |
| **Pengajar (Ustadz/ah)** | Input presensi, progress akademik, lihat data santri di kelasnya |

---

## 📱 Fitur Utama

- **Dashboard** — Ringkasan statistik TPA
- **Data Santri** — CRUD data santri, filter, search
- **Data Pengajar** — Kelola akun pengajar (admin only)
- **Data Kelas** — Kelola kelas/jilid
- **Presensi** — Input presensi per kelas (mobile-friendly)
- **Progress Akademik** — Buku kendali digital (Iqro/Al-Quran/Hafalan)
- **Keuangan** — Auto-generate tagihan, catat pembayaran
- **Laporan** — Rekap presensi & keuangan per bulan
- **Notifikasi WA** — Kirim notif ke orang tua (perlu setup gateway)

---

## 📞 Konfigurasi WhatsApp Gateway (Opsional)

Untuk mengaktifkan notifikasi WhatsApp otomatis:

1. Daftar akun di gateway WA (misal: [Fonnte](https://fonnte.com))
2. Di aplikasi SIM-TPA, masukkan konfigurasi melalui tabel `konfigurasi` di Supabase:
   - `wa_gateway_url`: URL API endpoint (contoh: `https://api.fonnte.com/send`)
   - `wa_gateway_token`: Token API dari provider

---

## 🎨 Desain

- **Palet**: Putih + Teal (kesan Islami modern)
- **Font**: Inter (Google Fonts)
- **Responsif**: Mobile-first, nyaman di smartphone/tablet
- **Glassmorphism** pada login card
- **Micro-animations** pada interaksi UI

---

## 📄 Lisensi

Proyek ini untuk penggunaan internal TPA/TPQ. Dikembangkan dengan ❤️ untuk kemajuan pendidikan Al-Quran.
