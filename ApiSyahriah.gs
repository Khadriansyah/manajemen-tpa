/**
 * ============================================================
 * SIM-TPA: API Syahriah — Financial/Billing Operations
 * ============================================================
 */

/**
 * Generate tagihan bulanan untuk semua santri aktif
 * @param {string} periode - Periode bulan (YYYY-MM)
 * @returns {Object} Result
 */
function generateTagihanBulanan(periode) {
  periode = periode || getCurrentPeriode();
  
  // Ambil nominal dari konfigurasi
  var nominal = parseFloat(getKonfigurasi('nominal_syahriah') || '50000');
  
  // Ambil semua santri aktif
  var santriList = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id',
    'status_santri': 'eq.Aktif'
  });
  
  if (!santriList.success || !santriList.data || santriList.data.length === 0) {
    return { success: false, error: 'Tidak ada santri aktif ditemukan.' };
  }
  
  // Cek tagihan yang sudah ada untuk periode ini
  var existing = supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'santri_id',
    'periode_bulan_tahun': 'eq.' + periode
  });
  
  var existingIds = {};
  if (existing.success && existing.data) {
    existing.data.forEach(function(e) {
      existingIds[e.santri_id] = true;
    });
  }
  
  // Hanya generate untuk santri yang belum ada tagihan
  var newRecords = [];
  santriList.data.forEach(function(s) {
    if (!existingIds[s.id]) {
      newRecords.push({
        santri_id: s.id,
        periode_bulan_tahun: periode,
        jumlah_tagihan: nominal,
        status_bayar: 'Belum Bayar'
      });
    }
  });
  
  if (newRecords.length === 0) {
    return { success: true, message: 'Semua tagihan untuk periode ' + periode + ' sudah ada.', generated: 0 };
  }
  
  // Bulk insert
  var result = supabaseRequest('/rest/v1/syahriah', 'POST', newRecords);
  
  if (result.success) {
    return { success: true, message: 'Berhasil generate ' + newRecords.length + ' tagihan untuk periode ' + periode + '.', generated: newRecords.length };
  }
  
  return result;
}

/**
 * Catat pembayaran iuran
 * @param {number} id - ID tagihan
 * @param {number} userId - ID user yang mencatat
 * @returns {Object} Result
 */
function catatPembayaran(id, userId) {
  return supabaseRequest('/rest/v1/syahriah', 'PATCH', {
    status_bayar: 'Lunas',
    tanggal_bayar: new Date().toISOString(),
    dicatat_oleh: userId
  }, { 'id': 'eq.' + id });
}

/**
 * Batalkan pembayaran (ubah kembali ke Belum Bayar)
 * @param {number} id - ID tagihan
 * @returns {Object} Result
 */
function batalPembayaran(id) {
  return supabaseRequest('/rest/v1/syahriah', 'PATCH', {
    status_bayar: 'Belum Bayar',
    tanggal_bayar: null,
    dicatat_oleh: null
  }, { 'id': 'eq.' + id });
}

/**
 * Ambil tagihan per periode
 * @param {string} periode - Periode bulan (YYYY-MM)
 * @returns {Object} Daftar tagihan
 */
function getTagihanByPeriode(periode) {
  periode = periode || getCurrentPeriode();
  
  return supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'id,santri_id,periode_bulan_tahun,jumlah_tagihan,status_bayar,tanggal_bayar,keterangan,santri:santri_id(nama_lengkap,kelas:kelas_id(nama_kelas))',
    'periode_bulan_tahun': 'eq.' + periode,
    'order': 'santri(nama_lengkap).asc'
  });
}

/**
 * Rekap keuangan per periode
 * @param {string} periode - Periode bulan (YYYY-MM)
 * @returns {Object} Rekap keuangan
 */
function getRekapKeuangan(periode) {
  periode = periode || getCurrentPeriode();
  
  var result = supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'jumlah_tagihan,status_bayar',
    'periode_bulan_tahun': 'eq.' + periode
  });
  
  if (!result.success) return result;
  
  var totalTagihan = 0;
  var totalLunas = 0;
  var totalBelumBayar = 0;
  var jumlahLunas = 0;
  var jumlahBelumBayar = 0;
  
  if (result.data) {
    result.data.forEach(function(r) {
      var amount = parseFloat(r.jumlah_tagihan);
      totalTagihan += amount;
      if (r.status_bayar === 'Lunas') {
        totalLunas += amount;
        jumlahLunas++;
      } else {
        totalBelumBayar += amount;
        jumlahBelumBayar++;
      }
    });
  }
  
  return {
    success: true,
    data: {
      periode: periode,
      totalTagihan: totalTagihan,
      totalLunas: totalLunas,
      totalBelumBayar: totalBelumBayar,
      jumlahLunas: jumlahLunas,
      jumlahBelumBayar: jumlahBelumBayar,
      totalSantri: (result.data || []).length,
      persentaseLunas: (result.data || []).length > 0 
        ? Math.round((jumlahLunas / result.data.length) * 100) : 0
    }
  };
}

/**
 * Ambil tunggakan santri (semua periode yang belum bayar)
 * @param {number} santriId - ID santri
 * @returns {Object} Daftar tunggakan
 */
function getTunggakanSantri(santriId) {
  return supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'id,periode_bulan_tahun,jumlah_tagihan,status_bayar',
    'santri_id': 'eq.' + santriId,
    'status_bayar': 'eq.Belum Bayar',
    'order': 'periode_bulan_tahun.asc'
  });
}
