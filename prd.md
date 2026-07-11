Berikut adalah dokumen PRD yang telah diperbarui dengan menghapus akses/peran sistem untuk pengguna Orang Tua. Sistem sekarang murni difokuskan untuk digunakan secara internal oleh Admin dan Pengajar.

---

# **PRODUCT REQUIREMENT DOCUMENT (PRD)**

## **Sistem Manajemen TPA/TPQ Digital (SIM-TPA)**

---

## **1. Pendahuluan & Latar Belakang**

Pengelolaan administrasi pada TPA/TPQ tradisional sering kali menghadapi kendala efisiensi, mulai dari pencatatan kehadiran yang manual, pelacakan progress hafalan/bacaan santri yang tercecer, hingga transparansi iuran bulanan (syahriah).

Sistem Manajemen TPA/TPQ (SIM-TPA) dirancang sebagai solusi internal berbasis cloud yang ringan, memanfaatkan **Google Apps Script (GAS)** sebagai penyedia antarmuka (Web App) dan mesin logika, serta **Supabase (PostgreSQL)** sebagai database relasional untuk memastikan keamanan, kecepatan, dan integritas data operasional TPA.

### **1.1 Tujuan Proyek**

* Mengotomatisasi administrasi TPA/TPQ mulai dari pendaftaran hingga kelulusan.
* Menyediakan pencatatan presensi dan perkembangan bacaan (Iqro/Al-Quran) secara real-time.
* Mempermudah manajemen keuangan (iuran bulanan/syahriah) bagi pengurus.
* Menyederhanakan pelaporan rekapitulasi data secara digital tanpa bergantung pada buku catatan fisik.

---

## **2. Peran Pengguna (User Personas)**

Sistem ini bersifat internal (hanya diakses oleh staf TPA) dan memiliki 2 level pengguna utama dengan hak akses yang berbeda:

1. **Admin / Kepala TPA**
* Hak akses penuh ke seluruh sistem.
* Mengelola data santri, pengajar, dan kelas.
* Mengelola konfigurasi sistem dan laporan keuangan global.


2. **Pengajar / Ustadz-Ustadzah**
* Hak akses untuk menginput presensi kelas yang diampu.
* Hak akses untuk menginput nilai harian, progress bacaan (Iqro/Al-Quran), dan hafalan surah/doa.



---

## **3. Ruang Lingkup Fitur (Functional Requirements)**

### **M1: Modul Autentikasi & Manajemen Pengguna**

* **FR-1.1:** Sistem harus menyediakan halaman login yang aman untuk Admin dan Pengajar.
* **FR-1.2:** Autentikasi dikelola menggunakan token JWT atau mekanisme integrasi Apps Script Web App Session.
* **FR-1.3:** Pengguna yang belum login tidak dapat mengakses endpoint internal maupun halaman dashboard.

### **M2: Modul Manajemen Data Santri & Pengajar**

* **FR-2.1:** Admin dapat menambahkan, mengubah, menonaktifkan, dan menghapus data pengajar.
* **FR-2.2:** Admin dapat mengelola data santri (Nama, Tanggal Lahir, Nama Orang Tua, No. WhatsApp Orang Tua, Tanggal Masuk, Status Aktif/Alumni).
* **FR-2.3:** Sistem dapat mengelompokkan santri ke dalam Kelas/Jilid tertentu (misal: Kelas Iqro 1, Kelas Al-Quran Dasar, dll).

### **M3: Modul Presensi & Kehadiran**

* **FR-3.1:** Pengajar dapat melakukan input presensi santri per tanggal aktif sesuai kelas masing-masing.
* **FR-3.2:** Opsi status kehadiran meliputi: *Hadir, Sakit, Izin, Alfa*.
* **FR-3.3:** Sistem secara otomatis merekam timestamp (waktu) saat presensi diinput.
* **FR-3.4:** Sistem dapat menampilkan rekap persentase kehadiran santri per bulan.

### **M4: Modul Catatan Akademik & Buku Penghubung Digital**

* **FR-4.1:** Pengajar dapat menginput progress bacaan harian santri (Tingkat: Iqro/Al-Quran, Surah/Halaman, Ayat, Catatan/Keterangan Nilai).
* **FR-4.2:** Pengajar dapat menginput capaian hafalan (Surah pendek, Doa harian, Bacaan Shalat).
* **FR-4.3:** Sistem menyediakan grafik atau rekam jejak linier yang menunjukkan kecepatan perkembangan belajar santri.

### **M5: Modul Keuangan & Syahriah (Iuran Bulanan)**

* **FR-5.1:** Sistem dapat meng-generate tagihan iuran bulanan (syahriah) secara otomatis untuk setiap santri aktif pada awal bulan.
* **FR-5.2:** Admin dapat mencatat pembayaran iuran yang diserahkan.
* **FR-5.3:** Sistem menyediakan status pembayaran yang jelas (*Lunas, Belum Bayar, Tunggakan*).

### **M6: Modul Notifikasi Otomatis (WhatsApp Integration - *Sistem ke Orang Tua*)**

*(Catatan: Orang tua tidak memiliki akses login, namun sistem dapat mengirimkan notifikasi satu arah kepada mereka)*

* **FR-6.1:** Sistem dapat dikonfigurasi untuk mengirimkan pesan WhatsApp otomatis ke nomor kontak yang terdaftar ketika santri dinyatakan tidak hadir tanpa keterangan (*Alfa*).
* **FR-6.2:** Sistem dapat memfasilitasi Admin untuk mengirimkan laporan perkembangan bulanan (Ringkasan presensi & capaian mengaji) langsung ke WhatsApp kontak santri.
* **FR-6.3:** Sistem dapat mengirimkan pengingat tagihan iuran bulanan yang belum terbayar.

---

## **4. Arsitektur Data & Skema Database (Supabase)**

*(Skema database tidak berubah karena data Orang Tua sebelumnya juga menempel pada tabel `santri` tanpa perlu tabel login tersendiri)*

```sql
-- 1. Tabel Pengajar / Users
CREATE TABLE pengajar (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  role VARCHAR(20) DEFAULT 'ustadz', -- admin, ustadz
  is_active BOOLEAN DEFAULT TRUE
);

-- 2. Tabel Kelas
CREATE TABLE kelas (
  id SERIAL PRIMARY KEY,
  nama_kelas VARCHAR(50) NOT NULL, -- Contoh: Kelas Jilid 1, Kelas Al-Quran A
  deskripsi TEXT
);

-- 3. Tabel Santri
CREATE TABLE santri (
  id SERIAL PRIMARY KEY,
  nama_lengkap VARCHAR(100) NOT NULL,
  nama_ortu VARCHAR(100) NOT NULL,
  no_whatsapp VARCHAR(20) NOT NULL, -- Format internasional (contoh: 62812345678)
  kelas_id INT REFERENCES kelas(id) ON DELETE SET NULL,
  status_santri VARCHAR(20) DEFAULT 'Aktif', -- Aktif, Cuti, Alumni
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 4. Tabel Presensi
CREATE TABLE presensi (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  pengajar_id INT REFERENCES pengajar(id),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(10) CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alfa')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 5. Tabel Progress Akademik (Buku Kendali)
CREATE TABLE progress_akademik (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  pengajar_id INT REFERENCES pengajar(id),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  kategori_bacaan VARCHAR(20), -- Iqro, Al-Quran, Hafalan Surah, Hafalan Doa
  detail_capaian VARCHAR(100), -- Contoh: "Jilid 3 Halaman 12" atau "Surah An-Naba Ayat 1-10"
  nilai VARCHAR(5), -- Nilai opsional: A, B, C, Lancar, Kurang Lancar
  catatan TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 6. Tabel Syahriah / Keuangan
CREATE TABLE syahriah (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  periode_bulan_tahun VARCHAR(7) NOT NULL, -- Format: YYYY-MM (Contoh: 2026-07)
  jumlah_tagihan NUMERIC(10,2) NOT NULL,
  status_bayar VARCHAR(15) DEFAULT 'Belum Bayar', -- Belum Bayar, Lunas
  tanggal_bayar TIMESTAMP WITH TIME ZONE,
  keterangan TEXT
);

```

---

## **5. Persyaratan Non-Fungsional (Non-Functional Requirements)**

### **5.1 Performa & Integrasi (Google Apps Script)**

* **Responsivitas:** Waktu eksekusi fungsi `UrlFetchApp` dari Apps Script ke REST API Supabase harus di bawah 2 detik untuk operasi CRUD standar.
* **Kuota Eksekusi:** Struktur kode harus efisien dan menghindari *looping* pemanggilan API individual untuk mencegah batasan harian kuota Google Apps Script (misalnya penggunaan operasi *bulk insert/update*).

### **5.2 Keamanan Data**

* **Row Level Security (RLS):** Supabase wajib mengaktifkan kebijakan RLS agar data tidak bisa dimanipulasi secara langsung dari sisi klien tanpa API Key (`anon`) dan otorisasi yang valid.
* **Enkripsi:** Seluruh komunikasi data antara Google Apps Script dan Supabase wajib berjalan di atas protokol HTTPS.

### **5.3 Antarmuka & UX (User Experience)**

* **Prinsip Desain:** Bersih, modern, dan minimalis.
* **Palet Warna:** Menggunakan warna dominan **Putih (*White*)** untuk memberikan kesan bersih dan luas, dikombinasikan dengan aksen warna **Teal (Hijau Kebiruan)** untuk memberikan kesan Islami yang modern, segar, dan profesional.
* **Aksesibilitas:** Antarmuka harus sepenuhnya responsif (nyaman diakses via smartphone/tablet oleh ustadz saat mengajar di kelas).

---

## **6. Rencana Tahapan Rilis (Milestones & Roadmap)**

* **Fase 1: Fondasi & Database (Minggu 1)**
* Setup project Supabase, pembuatan tabel, dan konfigurasi RLS.
* Pembuatan arsitektur *routing* dasar pada Google Apps Script.


* **Fase 2: Modul Inti & UI Administrasi (Minggu 2)**
* Pengembangan antarmuka manajemen data santri, pengajar, dan kelas.
* Pembuatan form login untuk pengajar dan admin.


* **Fase 3: Modul Harian / Kelas (Minggu 3)**
* Pengembangan fitur presensi real-time berbasis mobile-web untuk pengajar.
* Pengembangan fitur pencatatan progress mengaji (Buku Kendali Digital).


* **Fase 4: Keuangan & Otomatisasi WA (Minggu 4)**
* Integrasi modul syahriah dan otomatisasi notifikasi WhatsApp satu arah (sistem ke nomor terdaftar).
* Uji coba menyeluruh (*System Integration Testing* & *User Acceptance Testing*).