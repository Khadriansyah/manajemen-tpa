/**
 * ============================================================
 * SIM-TPA: API Pengajar — CRUD Operations
 * ============================================================
 */

/**
 * Ambil daftar pengajar
 * @param {Object} params - Filter opsional
 * @returns {Object} Daftar pengajar
 */
function getPengajarList(params) {
  params = params || {};
  var query = {
    'select': 'id,username,nama_lengkap,role,is_active,created_at',
    'order': 'nama_lengkap.asc'
  };
  
  if (params.activeOnly) {
    query['is_active'] = 'eq.true';
  }
  
  return supabaseRequest('/rest/v1/pengajar', 'GET', null, query);
}

/**
 * Tambah pengajar baru
 * @param {Object} data - Data pengajar
 * @returns {Object} Pengajar yang ditambahkan
 */
function addPengajar(data) {
  if (!data.username || !data.password || !data.nama_lengkap) {
    return { success: false, error: 'Username, password, dan nama lengkap wajib diisi.' };
  }
  
  if (data.password.length < 6) {
    return { success: false, error: 'Password minimal 6 karakter.' };
  }
  
  // Cek username sudah dipakai
  var existing = supabaseRequest('/rest/v1/pengajar', 'GET', null, {
    'select': 'id',
    'username': 'eq.' + data.username.trim()
  });
  
  if (existing.success && existing.data && existing.data.length > 0) {
    return { success: false, error: 'Username sudah digunakan.' };
  }
  
  var payload = {
    username: data.username.trim().toLowerCase(),
    password_hash: hashPassword(data.password),
    nama_lengkap: data.nama_lengkap.trim(),
    role: data.role || 'ustadz',
    is_active: true
  };
  
  return supabaseRequest('/rest/v1/pengajar', 'POST', payload);
}

/**
 * Update data pengajar
 * @param {number} id - ID pengajar
 * @param {Object} data - Data yang diupdate
 * @returns {Object} Result
 */
function updatePengajar(id, data) {
  var payload = {};
  
  if (data.nama_lengkap) payload.nama_lengkap = data.nama_lengkap.trim();
  if (data.role) payload.role = data.role;
  if (data.password && data.password.length >= 6) {
    payload.password_hash = hashPassword(data.password);
  }
  
  payload.updated_at = new Date().toISOString();
  
  return supabaseRequest('/rest/v1/pengajar', 'PATCH', payload, { 'id': 'eq.' + id });
}

/**
 * Toggle status aktif pengajar
 * @param {number} id - ID pengajar
 * @param {boolean} isActive - Status baru
 * @returns {Object} Result
 */
function togglePengajarActive(id, isActive) {
  return supabaseRequest('/rest/v1/pengajar', 'PATCH', 
    { is_active: isActive, updated_at: new Date().toISOString() },
    { 'id': 'eq.' + id }
  );
}
