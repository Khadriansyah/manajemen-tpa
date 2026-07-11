/**
 * ============================================================
 * SIM-TPA: API Akademik — Academic Progress Operations
 * ============================================================
 */

/**
 * Tambah progress akademik santri
 * @param {Object} data - Data progress
 * @returns {Object} Result
 */
function addProgressAkademik(data) {
  if (!data.santri_id || !data.kategori_bacaan) {
    return { success: false, error: 'Santri dan kategori bacaan wajib diisi.' };
  }
  
  var payload = {
    santri_id: data.santri_id,
    pengajar_id: data.pengajar_id || null,
    tanggal: data.tanggal || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'),
    kategori_bacaan: data.kategori_bacaan,
    detail_capaian: (data.detail_capaian || '').trim(),
    nilai: data.nilai || null,
    catatan: (data.catatan || '').trim()
  };
  
  return supabaseRequest('/rest/v1/progress_akademik', 'POST', payload);
}

/**
 * Ambil progress akademik santri
 * @param {number} santriId - ID santri
 * @param {number} limit - Jumlah record (default: 20)
 * @returns {Object} Daftar progress
 */
function getProgressBySantri(santriId, limit) {
  limit = limit || 20;
  
  return supabaseRequest('/rest/v1/progress_akademik', 'GET', null, {
    'select': 'id,tanggal,kategori_bacaan,detail_capaian,nilai,catatan,pengajar:pengajar_id(nama_lengkap)',
    'santri_id': 'eq.' + santriId,
    'order': 'tanggal.desc,created_at.desc',
    'limit': limit.toString()
  });
}

/**
 * Rekap akademik santri — untuk grafik perkembangan
 * @param {number} santriId - ID santri
 * @returns {Object} Rekap per kategori
 */
function getRekapAkademik(santriId) {
  var result = supabaseRequest('/rest/v1/progress_akademik', 'GET', null, {
    'select': 'tanggal,kategori_bacaan,detail_capaian,nilai',
    'santri_id': 'eq.' + santriId,
    'order': 'tanggal.asc'
  });
  
  if (!result.success) return result;
  
  // Group by kategori
  var byKategori = {};
  var totalPerBulan = {};
  
  if (result.data) {
    result.data.forEach(function(p) {
      // Per kategori
      if (!byKategori[p.kategori_bacaan]) {
        byKategori[p.kategori_bacaan] = [];
      }
      byKategori[p.kategori_bacaan].push(p);
      
      // Per bulan (untuk chart)
      var bulan = p.tanggal.substring(0, 7);
      if (!totalPerBulan[bulan]) totalPerBulan[bulan] = 0;
      totalPerBulan[bulan]++;
    });
  }
  
  // Hitung statistik nilai
  var nilaiStats = { A: 0, B: 0, C: 0, Lancar: 0, 'Kurang Lancar': 0, 'Perlu Bimbingan': 0 };
  if (result.data) {
    result.data.forEach(function(p) {
      if (p.nilai && nilaiStats[p.nilai] !== undefined) {
        nilaiStats[p.nilai]++;
      }
    });
  }
  
  return {
    success: true,
    data: {
      totalRecord: result.data ? result.data.length : 0,
      byKategori: byKategori,
      totalPerBulan: totalPerBulan,
      nilaiStats: nilaiStats,
      lastProgress: result.data && result.data.length > 0 ? result.data[result.data.length - 1] : null
    }
  };
}

/**
 * Hapus record progress akademik
 * @param {number} id - ID record
 * @returns {Object} Result
 */
function deleteProgressAkademik(id) {
  return supabaseRequest('/rest/v1/progress_akademik', 'DELETE', null, { 'id': 'eq.' + id });
}
