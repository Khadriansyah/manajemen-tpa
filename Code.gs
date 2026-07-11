/**
 * ============================================================
 * SIM-TPA: Main Entry Point & Routing
 * ============================================================
 */

/**
 * Entry point untuk Web App — serve halaman utama
 */
function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('SIM-TPA — Sistem Manajemen TPA/TPQ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Include helper — inject file HTML ke template
 * @param {string} filename - Nama file HTML tanpa ekstensi
 * @returns {string} Konten file
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * API Router — dipanggil dari frontend via google.script.run
 * @param {string} action - Nama action API
 * @param {Object} params - Parameter request
 * @returns {Object} Response
 */
function apiRouter(action, params) {
  try {
    switch (action) {
      // === AUTH ===
      case 'login':
        return loginUser(params.username, params.password);
      case 'verifySession':
        return verifySession(params.token);
      case 'changePassword':
        return changePassword(params.userId, params.oldPassword, params.newPassword);

      // === SANTRI ===
      case 'getSantriList':
        return getSantriList(params);
      case 'getSantriDetail':
        return getSantriDetail(params.id);
      case 'addSantri':
        return addSantri(params);
      case 'updateSantri':
        return updateSantri(params.id, params);
      case 'deleteSantri':
        return deleteSantri(params.id);

      // === PENGAJAR ===
      case 'getPengajarList':
        return getPengajarList(params);
      case 'addPengajar':
        return addPengajar(params);
      case 'updatePengajar':
        return updatePengajar(params.id, params);
      case 'togglePengajarActive':
        return togglePengajarActive(params.id, params.is_active);

      // === KELAS ===
      case 'getKelasList':
        return getKelasList();
      case 'addKelas':
        return addKelas(params);
      case 'updateKelas':
        return updateKelas(params.id, params);
      case 'deleteKelas':
        return deleteKelas(params.id);

      // === PRESENSI ===
      case 'inputPresensi':
        return inputPresensi(params.data, params.pengajarId);
      case 'getPresensiByDate':
        return getPresensiByDate(params.kelasId, params.tanggal);
      case 'getRekapPresensi':
        return getRekapPresensi(params.santriId, params.bulan);
      case 'getRekapPresensiKelas':
        return getRekapPresensiKelas(params.kelasId, params.bulan);

      // === AKADEMIK ===
      case 'addProgressAkademik':
        return addProgressAkademik(params);
      case 'getProgressBySantri':
        return getProgressBySantri(params.santriId, params.limit);
      case 'getRekapAkademik':
        return getRekapAkademik(params.santriId);

      // === SYAHRIAH ===
      case 'generateTagihanBulanan':
        return generateTagihanBulanan(params.periode);
      case 'catatPembayaran':
        return catatPembayaran(params.id, params.userId);
      case 'batalPembayaran':
        return batalPembayaran(params.id);
      case 'getTagihanByPeriode':
        return getTagihanByPeriode(params.periode);
      case 'getRekapKeuangan':
        return getRekapKeuangan(params.periode);
      case 'getTunggakanSantri':
        return getTunggakanSantri(params.santriId);

      // === WHATSAPP ===
      case 'kirimNotifikasiAlfa':
        return kirimNotifikasiAlfa(params.santriId, params.tanggal);
      case 'kirimLaporanBulanan':
        return kirimLaporanBulanan(params.santriId, params.bulan);
      case 'kirimPengingatIuran':
        return kirimPengingatIuran(params.santriId, params.periode);

      // === DASHBOARD ===
      case 'getDashboardStats':
        return getDashboardStats();
      case 'getAktivitasTerbaru':
        return getAktivitasTerbaru();

      // === KONFIGURASI ===
      case 'getKonfigurasi':
        return { success: true, data: getKonfigurasi(params.kunci) };
      case 'setKonfigurasi':
        return setKonfigurasi(params.kunci, params.nilai);
      case 'getAllKonfigurasi':
        return getAllKonfigurasi();

      default:
        return { success: false, error: 'Action tidak dikenal: ' + action };
    }
  } catch (e) {
    Logger.log('API Error [' + action + ']: ' + e.toString());
    return { success: false, error: 'Terjadi kesalahan: ' + e.toString() };
  }
}

/**
 * Dashboard Stats
 */
function getDashboardStats() {
  var totalSantri = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id',
    'status_santri': 'eq.Aktif'
  });
  
  var totalPengajar = supabaseRequest('/rest/v1/pengajar', 'GET', null, {
    'select': 'id',
    'is_active': 'eq.true',
    'role': 'eq.ustadz'
  });
  
  var totalKelas = supabaseRequest('/rest/v1/kelas', 'GET', null, {
    'select': 'id'
  });
  
  var today = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  var presensiHariIni = supabaseRequest('/rest/v1/presensi', 'GET', null, {
    'select': 'id,status',
    'tanggal': 'eq.' + today
  });
  
  var currentPeriode = getCurrentPeriode();
  var tunggakan = supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'id',
    'status_bayar': 'eq.Belum Bayar',
    'periode_bulan_tahun': 'eq.' + currentPeriode
  });
  
  var hadirCount = 0;
  var totalPresensi = 0;
  if (presensiHariIni.success && presensiHariIni.data) {
    totalPresensi = presensiHariIni.data.length;
    presensiHariIni.data.forEach(function(p) {
      if (p.status === 'Hadir') hadirCount++;
    });
  }
  
  return {
    success: true,
    data: {
      totalSantri: totalSantri.success ? totalSantri.data.length : 0,
      totalPengajar: totalPengajar.success ? totalPengajar.data.length : 0,
      totalKelas: totalKelas.success ? totalKelas.data.length : 0,
      presensiHariIni: {
        hadir: hadirCount,
        total: totalPresensi
      },
      tunggakanAktif: tunggakan.success ? tunggakan.data.length : 0,
      currentPeriode: currentPeriode
    }
  };
}

/**
 * Aktivitas Terbaru
 */
function getAktivitasTerbaru() {
  var presensiTerbaru = supabaseRequest('/rest/v1/presensi', 'GET', null, {
    'select': 'id,tanggal,status,santri:santri_id(nama_lengkap),pengajar:pengajar_id(nama_lengkap)',
    'order': 'created_at.desc',
    'limit': '5'
  });
  
  var pembayaranTerbaru = supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'id,periode_bulan_tahun,jumlah_tagihan,status_bayar,tanggal_bayar,santri:santri_id(nama_lengkap)',
    'order': 'created_at.desc',
    'status_bayar': 'eq.Lunas',
    'limit': '5'
  });
  
  return {
    success: true,
    data: {
      presensi: presensiTerbaru.success ? presensiTerbaru.data : [],
      pembayaran: pembayaranTerbaru.success ? pembayaranTerbaru.data : []
    }
  };
}

/**
 * Get All Konfigurasi
 */
function getAllKonfigurasi() {
  var result = supabaseRequest('/rest/v1/konfigurasi', 'GET', null, {
    'select': '*',
    'order': 'id.asc'
  });
  return result;
}
