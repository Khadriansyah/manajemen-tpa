/**
 * ============================================================
 * SIM-TPA: API Santri — CRUD Operations
 * ============================================================
 */

/**
 * Ambil daftar santri dengan filter opsional
 * @param {Object} params - Filter: kelasId, status, search
 * @returns {Object} Daftar santri
 */
function getSantriList(params) {
  params = params || {};
  var query = {
    'select': 'id,nama_lengkap,tempat_lahir,tanggal_lahir,nama_ortu,no_whatsapp,alamat,kelas_id,status_santri,tanggal_masuk,created_at,kelas:kelas_id(id,nama_kelas)',
    'order': 'nama_lengkap.asc'
  };
  
  if (params.kelasId) {
    query['kelas_id'] = 'eq.' + params.kelasId;
  }
  
  if (params.status) {
    query['status_santri'] = 'eq.' + params.status;
  } else {
    // Default: hanya tampilkan santri aktif
    query['status_santri'] = 'eq.Aktif';
  }
  
  if (params.search) {
    query['nama_lengkap'] = 'ilike.*' + params.search + '*';
  }
  
  return supabaseRequest('/rest/v1/santri', 'GET', null, query);
}

/**
 * Ambil detail santri berdasarkan ID
 * @param {number} id - ID santri
 * @returns {Object} Detail santri
 */
function getSantriDetail(id) {
  return supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'id,nama_lengkap,tempat_lahir,tanggal_lahir,nama_ortu,no_whatsapp,alamat,kelas_id,status_santri,tanggal_masuk,created_at,kelas:kelas_id(id,nama_kelas)',
    'id': 'eq.' + id
  }, true);
}

/**
 * Tambah santri baru
 * @param {Object} data - Data santri
 * @returns {Object} Santri yang ditambahkan
 */
function addSantri(data) {
  if (!data.nama_lengkap || !data.nama_ortu || !data.no_whatsapp) {
    return { success: false, error: 'Nama lengkap, nama orang tua, dan no. WhatsApp wajib diisi.' };
  }
  
  var payload = {
    nama_lengkap: data.nama_lengkap.trim(),
    tempat_lahir: (data.tempat_lahir || '').trim(),
    tanggal_lahir: data.tanggal_lahir || null,
    nama_ortu: data.nama_ortu.trim(),
    no_whatsapp: data.no_whatsapp.trim(),
    alamat: (data.alamat || '').trim(),
    kelas_id: data.kelas_id || null,
    status_santri: data.status_santri || 'Aktif',
    tanggal_masuk: data.tanggal_masuk || new Date().toISOString().split('T')[0]
  };
  
  return supabaseRequest('/rest/v1/santri', 'POST', payload);
}

/**
 * Update data santri
 * @param {number} id - ID santri
 * @param {Object} data - Data yang diupdate
 * @returns {Object} Result
 */
function updateSantri(id, data) {
  var payload = {};
  var fields = ['nama_lengkap','tempat_lahir','tanggal_lahir','nama_ortu','no_whatsapp','alamat','kelas_id','status_santri'];
  
  fields.forEach(function(field) {
    if (data[field] !== undefined) {
      payload[field] = typeof data[field] === 'string' ? data[field].trim() : data[field];
    }
  });
  
  payload.updated_at = new Date().toISOString();
  
  return supabaseRequest('/rest/v1/santri', 'PATCH', payload, { 'id': 'eq.' + id });
}

/**
 * Hapus santri (soft delete — ubah status ke Alumni)
 * @param {number} id - ID santri
 * @returns {Object} Result
 */
function deleteSantri(id) {
  return supabaseRequest('/rest/v1/santri', 'PATCH', 
    { status_santri: 'Alumni', updated_at: new Date().toISOString() },
    { 'id': 'eq.' + id }
  );
}
