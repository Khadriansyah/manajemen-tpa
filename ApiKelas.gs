/**
 * ============================================================
 * SIM-TPA: API Kelas — CRUD Operations
 * ============================================================
 */

/**
 * Ambil daftar kelas dengan jumlah santri
 * @returns {Object} Daftar kelas
 */
function getKelasList() {
  var result = supabaseRequest('/rest/v1/kelas', 'GET', null, {
    'select': 'id,nama_kelas,deskripsi,pengajar_id,pengajar:pengajar_id(id,nama_lengkap),created_at',
    'order': 'nama_kelas.asc'
  });
  
  if (result.success && result.data) {
    // Hitung jumlah santri per kelas
    var santriCounts = supabaseRequest('/rest/v1/santri', 'GET', null, {
      'select': 'kelas_id',
      'status_santri': 'eq.Aktif'
    });
    
    var countMap = {};
    if (santriCounts.success && santriCounts.data) {
      santriCounts.data.forEach(function(s) {
        if (s.kelas_id) {
          countMap[s.kelas_id] = (countMap[s.kelas_id] || 0) + 1;
        }
      });
    }
    
    result.data = result.data.map(function(k) {
      k.jumlah_santri = countMap[k.id] || 0;
      return k;
    });
  }
  
  return result;
}

/**
 * Tambah kelas baru
 * @param {Object} data - Data kelas
 * @returns {Object} Kelas yang ditambahkan
 */
function addKelas(data) {
  if (!data.nama_kelas) {
    return { success: false, error: 'Nama kelas wajib diisi.' };
  }
  
  var payload = {
    nama_kelas: data.nama_kelas.trim(),
    deskripsi: (data.deskripsi || '').trim(),
    pengajar_id: data.pengajar_id || null
  };
  
  return supabaseRequest('/rest/v1/kelas', 'POST', payload);
}

/**
 * Update data kelas
 * @param {number} id - ID kelas
 * @param {Object} data - Data yang diupdate
 * @returns {Object} Result
 */
function updateKelas(id, data) {
  var payload = {};
  if (data.nama_kelas) payload.nama_kelas = data.nama_kelas.trim();
  if (data.deskripsi !== undefined) payload.deskripsi = (data.deskripsi || '').trim();
  if (data.pengajar_id !== undefined) payload.pengajar_id = data.pengajar_id || null;
  
  return supabaseRequest('/rest/v1/kelas', 'PATCH', payload, { 'id': 'eq.' + id });
}

/**
 * Hapus kelas
 * @param {number} id - ID kelas
 * @returns {Object} Result
 */
function deleteKelas(id) {
  // Cek apakah masih ada santri di kelas ini
  var santri = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id',
    'kelas_id': 'eq.' + id,
    'status_santri': 'eq.Aktif'
  });
  
  if (santri.success && santri.data && santri.data.length > 0) {
    return { success: false, error: 'Tidak dapat menghapus kelas yang masih memiliki santri aktif. Pindahkan santri terlebih dahulu.' };
  }
  
  return supabaseRequest('/rest/v1/kelas', 'DELETE', null, { 'id': 'eq.' + id });
}
