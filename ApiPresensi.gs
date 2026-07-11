/**
 * ============================================================
 * SIM-TPA: API Presensi — Attendance Operations
 * ============================================================
 */

/**
 * Input presensi massal untuk satu kelas
 * @param {Array} data - Array of {santri_id, status}
 * @param {number} pengajarId - ID pengajar yang menginput
 * @returns {Object} Result
 */
function inputPresensi(data, pengajarId) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return { success: false, error: 'Data presensi tidak boleh kosong.' };
  }
  
  var today = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  
  // Hapus presensi hari ini untuk santri yang sama (upsert behavior)
  var santriIds = data.map(function(d) { return d.santri_id; });
  
  // Delete existing attendance for today for these students
  supabaseRequest('/rest/v1/presensi', 'DELETE', null, {
    'tanggal': 'eq.' + today,
    'santri_id': 'in.(' + santriIds.join(',') + ')'
  });
  
  // Prepare bulk insert
  var records = data.map(function(d) {
    return {
      santri_id: d.santri_id,
      pengajar_id: pengajarId,
      tanggal: today,
      status: d.status
    };
  });
  
  var result = supabaseRequest('/rest/v1/presensi', 'POST', records);
  
  if (result.success) {
    // Kirim notifikasi WA untuk santri yang alfa (async — tidak blocking)
    try {
      data.forEach(function(d) {
        if (d.status === 'Alfa') {
          kirimNotifikasiAlfa(d.santri_id, today);
        }
      });
    } catch (e) {
      Logger.log('WA Notification Error: ' + e.toString());
    }
  }
  
  return result;
}

/**
 * Ambil data presensi berdasarkan kelas dan tanggal
 * @param {number} kelasId - ID kelas
 * @param {string} tanggal - Tanggal (YYYY-MM-DD)
 * @returns {Object} Data presensi
 */
function getPresensiByDate(kelasId, tanggal) {
  tanggal = tanggal || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  
  // Ambil semua santri di kelas
  var santriList = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id,nama_lengkap',
    'kelas_id': 'eq.' + kelasId,
    'status_santri': 'eq.Aktif',
    'order': 'nama_lengkap.asc'
  });
  
  if (!santriList.success) return santriList;
  
  // Ambil presensi yang sudah ada
  var santriIds = santriList.data.map(function(s) { return s.id; });
  var presensi = { success: true, data: [] };
  
  if (santriIds.length > 0) {
    presensi = supabaseRequest('/rest/v1/presensi', 'GET', null, {
      'select': 'santri_id,status',
      'tanggal': 'eq.' + tanggal,
      'santri_id': 'in.(' + santriIds.join(',') + ')'
    });
  }
  
  // Merge data
  var presensiMap = {};
  if (presensi.success && presensi.data) {
    presensi.data.forEach(function(p) {
      presensiMap[p.santri_id] = p.status;
    });
  }
  
  var result = santriList.data.map(function(s) {
    return {
      santri_id: s.id,
      nama_lengkap: s.nama_lengkap,
      status: presensiMap[s.id] || null
    };
  });
  
  return { 
    success: true, 
    data: result,
    sudahDiisi: Object.keys(presensiMap).length > 0
  };
}

/**
 * Rekap presensi santri per bulan
 * @param {number} santriId - ID santri
 * @param {string} bulan - Periode bulan (YYYY-MM)
 * @returns {Object} Rekap presensi
 */
function getRekapPresensi(santriId, bulan) {
  bulan = bulan || getCurrentPeriode();
  
  var result = supabaseRequest('/rest/v1/presensi', 'GET', null, {
    'select': 'tanggal,status',
    'santri_id': 'eq.' + santriId,
    'tanggal': 'gte.' + bulan + '-01',
    'tanggal': 'lte.' + bulan + '-31',
    'order': 'tanggal.asc'
  });
  
  if (!result.success) return result;
  
  var rekap = { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
  var detail = [];
  
  if (result.data) {
    result.data.forEach(function(p) {
      rekap[p.status] = (rekap[p.status] || 0) + 1;
      detail.push(p);
    });
  }
  
  var total = rekap.Hadir + rekap.Sakit + rekap.Izin + rekap.Alfa;
  var persentase = total > 0 ? Math.round((rekap.Hadir / total) * 100) : 0;
  
  return {
    success: true,
    data: {
      rekap: rekap,
      persentase: persentase,
      total: total,
      detail: detail,
      bulan: bulan
    }
  };
}

/**
 * Rekap presensi seluruh santri di satu kelas per bulan
 * @param {number} kelasId - ID kelas
 * @param {string} bulan - Periode bulan (YYYY-MM)
 * @returns {Object} Rekap presensi kelas
 */
function getRekapPresensiKelas(kelasId, bulan) {
  bulan = bulan || getCurrentPeriode();
  
  // Ambil santri di kelas
  var santriList = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id,nama_lengkap',
    'kelas_id': 'eq.' + kelasId,
    'status_santri': 'eq.Aktif',
    'order': 'nama_lengkap.asc'
  });
  
  if (!santriList.success || !santriList.data || santriList.data.length === 0) {
    return { success: true, data: [] };
  }
  
  var santriIds = santriList.data.map(function(s) { return s.id; });
  
  // Ambil presensi bulan ini
  var presensi = supabaseRequest('/rest/v1/presensi', 'GET', null, {
    'select': 'santri_id,status',
    'santri_id': 'in.(' + santriIds.join(',') + ')',
    'tanggal': 'gte.' + bulan + '-01',
    'tanggal': 'lte.' + bulan + '-31'
  });
  
  // Compile rekap per santri
  var rekapMap = {};
  if (presensi.success && presensi.data) {
    presensi.data.forEach(function(p) {
      if (!rekapMap[p.santri_id]) {
        rekapMap[p.santri_id] = { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
      }
      rekapMap[p.santri_id][p.status]++;
    });
  }
  
  var result = santriList.data.map(function(s) {
    var r = rekapMap[s.id] || { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
    var total = r.Hadir + r.Sakit + r.Izin + r.Alfa;
    return {
      santri_id: s.id,
      nama_lengkap: s.nama_lengkap,
      rekap: r,
      total: total,
      persentase: total > 0 ? Math.round((r.Hadir / total) * 100) : 0
    };
  });
  
  return { success: true, data: result, bulan: bulan };
}
