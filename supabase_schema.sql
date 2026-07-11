-- ============================================================
-- SIM-TPA: Sistem Manajemen TPA/TPQ Digital
-- Database Schema for Supabase (PostgreSQL) - Idempotent
-- ============================================================

-- ============================================================
-- 1. TABEL PENGAJAR / USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS pengajar (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  role VARCHAR(20) DEFAULT 'ustadz' CHECK (role IN ('admin', 'ustadz')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================
-- 2. TABEL KELAS
-- ============================================================
CREATE TABLE IF NOT EXISTS kelas (
  id SERIAL PRIMARY KEY,
  nama_kelas VARCHAR(50) NOT NULL,
  deskripsi TEXT,
  pengajar_id INT REFERENCES pengajar(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================
-- 3. TABEL SANTRI
-- ============================================================
CREATE TABLE IF NOT EXISTS santri (
  id SERIAL PRIMARY KEY,
  nama_lengkap VARCHAR(100) NOT NULL,
  tempat_lahir VARCHAR(50),
  tanggal_lahir DATE,
  nama_ortu VARCHAR(100) NOT NULL,
  no_whatsapp VARCHAR(20) NOT NULL,
  alamat TEXT,
  kelas_id INT REFERENCES kelas(id) ON DELETE SET NULL,
  status_santri VARCHAR(20) DEFAULT 'Aktif' CHECK (status_santri IN ('Aktif', 'Cuti', 'Alumni')),
  tanggal_masuk DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================
-- 4. TABEL PRESENSI
-- ============================================================
CREATE TABLE IF NOT EXISTS presensi (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  pengajar_id INT REFERENCES pengajar(id) ON DELETE SET NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(10) NOT NULL CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alfa')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(santri_id, tanggal)
);

-- ============================================================
-- 5. TABEL PROGRESS AKADEMIK (BUKU KENDALI)
-- ============================================================
CREATE TABLE IF NOT EXISTS progress_akademik (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  pengajar_id INT REFERENCES pengajar(id) ON DELETE SET NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  kategori_bacaan VARCHAR(30) NOT NULL CHECK (kategori_bacaan IN ('Iqro', 'Al-Quran', 'Hafalan Surah', 'Hafalan Doa', 'Bacaan Shalat')),
  detail_capaian VARCHAR(150),
  nilai VARCHAR(20) CHECK (nilai IN ('A', 'B', 'C', 'Lancar', 'Kurang Lancar', 'Perlu Bimbingan')),
  catatan TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================
-- 6. TABEL SYAHRIAH / KEUANGAN
-- ============================================================
CREATE TABLE IF NOT EXISTS syahriah (
  id SERIAL PRIMARY KEY,
  santri_id INT REFERENCES santri(id) ON DELETE CASCADE,
  periode_bulan_tahun VARCHAR(7) NOT NULL,
  jumlah_tagihan NUMERIC(10,2) NOT NULL DEFAULT 50000,
  status_bayar VARCHAR(15) DEFAULT 'Belum Bayar' CHECK (status_bayar IN ('Belum Bayar', 'Lunas')),
  tanggal_bayar TIMESTAMP WITH TIME ZONE,
  dicatat_oleh INT REFERENCES pengajar(id) ON DELETE SET NULL,
  keterangan TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(santri_id, periode_bulan_tahun)
);

-- ============================================================
-- 7. TABEL KONFIGURASI SISTEM
-- ============================================================
CREATE TABLE IF NOT EXISTS konfigurasi (
  id SERIAL PRIMARY KEY,
  kunci VARCHAR(50) UNIQUE NOT NULL,
  nilai TEXT NOT NULL,
  keterangan TEXT
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_santri_kelas ON santri(kelas_id);
CREATE INDEX IF NOT EXISTS idx_santri_status ON santri(status_santri);
CREATE INDEX IF NOT EXISTS idx_presensi_tanggal ON presensi(tanggal);
CREATE INDEX IF NOT EXISTS idx_presensi_santri ON presensi(santri_id);
CREATE INDEX IF NOT EXISTS idx_progress_santri ON progress_akademik(santri_id);
CREATE INDEX IF NOT EXISTS idx_progress_tanggal ON progress_akademik(tanggal);
CREATE INDEX IF NOT EXISTS idx_syahriah_santri ON syahriah(santri_id);
CREATE INDEX IF NOT EXISTS idx_syahriah_periode ON syahriah(periode_bulan_tahun);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE pengajar ENABLE ROW LEVEL SECURITY;
ALTER TABLE kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE santri ENABLE ROW LEVEL SECURITY;
ALTER TABLE presensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_akademik ENABLE ROW LEVEL SECURITY;
ALTER TABLE syahriah ENABLE ROW LEVEL SECURITY;
ALTER TABLE konfigurasi ENABLE ROW LEVEL SECURITY;

-- Policy: Allow all operations via anon key (used by GAS backend)
-- Keamanan dikelola di layer aplikasi GAS (session/login), bukan di RLS.

DROP POLICY IF EXISTS "Anon full access on pengajar" ON pengajar;
DROP POLICY IF EXISTS "Anon full access on kelas" ON kelas;
DROP POLICY IF EXISTS "Anon full access on santri" ON santri;
DROP POLICY IF EXISTS "Anon full access on presensi" ON presensi;
DROP POLICY IF EXISTS "Anon full access on progress_akademik" ON progress_akademik;
DROP POLICY IF EXISTS "Anon full access on syahriah" ON syahriah;
DROP POLICY IF EXISTS "Anon full access on konfigurasi" ON konfigurasi;

CREATE POLICY "Anon full access on pengajar" ON pengajar
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on kelas" ON kelas
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on santri" ON santri
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on presensi" ON presensi
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on progress_akademik" ON progress_akademik
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on syahriah" ON syahriah
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Anon full access on konfigurasi" ON konfigurasi
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default admin user (password: admin123 — hashed with SHA-256)
INSERT INTO pengajar (username, password_hash, nama_lengkap, role)
VALUES ('admin', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'Administrator', 'admin')
ON CONFLICT (username) DO NOTHING;

-- Default pengajar/guru user 1 (password: guru123 — hashed with SHA-256)
INSERT INTO pengajar (username, password_hash, nama_lengkap, role)
VALUES ('guru', '6ddb912da6fbc4b25ab1ac157df4e0821b343884b2e88a38c4b967ed0f44f6f8', 'Ustadz Abdullah', 'ustadz')
ON CONFLICT (username) DO NOTHING;

-- Default pengajar/guru user 2 (password: ustadz123 — hashed with SHA-256)
INSERT INTO pengajar (username, password_hash, nama_lengkap, role)
VALUES ('ustadz', 'b6369dd4432cc132a2f8c5b9f77f24823c34a2e87a2569e2621430c5e638b97d', 'Ustadzah Aisyah', 'ustadz')
ON CONFLICT (username) DO NOTHING;

-- Default system configuration
INSERT INTO konfigurasi (kunci, nilai, keterangan) VALUES
  ('nominal_syahriah', '50000', 'Nominal iuran bulanan default (Rupiah)'),
  ('nama_tpa', 'TPA Al-Hikmah', 'Nama TPA/TPQ'),
  ('alamat_tpa', 'Jl. Contoh No. 123', 'Alamat TPA/TPQ'),
  ('wa_gateway_url', '', 'URL API Gateway WhatsApp (Fonnte/Wablas)'),
  ('wa_gateway_token', '', 'Token autentikasi Gateway WhatsApp')
ON CONFLICT (kunci) DO NOTHING;

-- Sample kelas (hanya dimasukkan jika tabel kelas masih kosong)
INSERT INTO kelas (nama_kelas, deskripsi)
SELECT 'Iqro Jilid 1-2', 'Kelas dasar untuk santri pemula'
WHERE NOT EXISTS (SELECT 1 FROM kelas);

INSERT INTO kelas (nama_kelas, deskripsi)
SELECT 'Iqro Jilid 3-4', 'Kelas menengah Iqro'
WHERE (SELECT COUNT(*) FROM kelas) <= 1;

INSERT INTO kelas (nama_kelas, deskripsi)
SELECT 'Iqro Jilid 5-6', 'Kelas Iqro lanjutan'
WHERE (SELECT COUNT(*) FROM kelas) <= 2;

INSERT INTO kelas (nama_kelas, deskripsi)
SELECT 'Al-Quran Dasar', 'Kelas baca Al-Quran dasar'
WHERE (SELECT COUNT(*) FROM kelas) <= 3;

INSERT INTO kelas (nama_kelas, deskripsi)
SELECT 'Al-Quran Lanjutan', 'Kelas baca Al-Quran lanjutan dan tahfidz'
WHERE (SELECT COUNT(*) FROM kelas) <= 4;
