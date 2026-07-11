/**
 * ============================================================
 * SIM-TPA: Modul Autentikasi & Session Management
 * ============================================================
 */

/**
 * Hash password menggunakan SHA-256
 * @param {string} password - Password plain text
 * @returns {string} Hash hex string
 */
function hashPassword(password) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password);
  var hash = '';
  for (var i = 0; i < rawHash.length; i++) {
    var byte = rawHash[i];
    if (byte < 0) byte += 256;
    var hex = byte.toString(16);
    if (hex.length === 1) hex = '0' + hex;
    hash += hex;
  }
  return hash;
}

/**
 * Generate session token
 * @returns {string} Random token
 */
function generateToken() {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  var token = '';
  for (var i = 0; i < 64; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

/**
 * Login user — verifikasi username dan password
 * @param {string} username
 * @param {string} password
 * @returns {Object} Login result dengan token
 */
function loginUser(username, password) {
  if (!username || !password) {
    return { success: false, error: 'Username dan password harus diisi.' };
  }
  
  var passHash = hashPassword(password);
  
  var result = supabaseRequest('/rest/v1/pengajar', 'GET', null, {
    'select': 'id,username,nama_lengkap,role,is_active',
    'username': 'eq.' + username,
    'password_hash': 'eq.' + passHash
  });
  
  if (!result.success) {
    Logger.log('Login Supabase Error: ' + JSON.stringify(result));
    return { success: false, error: 'Gagal menghubungi server: ' + (result.error || 'Unknown error. Periksa konfigurasi Supabase di Config.gs.') };
  }
  
  if (!result.data || result.data.length === 0) {
    return { success: false, error: 'Username atau password salah.' };
  }
  
  var user = result.data[0];
  
  if (!user.is_active) {
    return { success: false, error: 'Akun Anda telah dinonaktifkan. Hubungi Admin.' };
  }
  
  // Generate session token dan simpan di PropertiesService
  var token = generateToken();
  var sessionData = {
    userId: user.id,
    username: user.username,
    namaLengkap: user.nama_lengkap,
    role: user.role,
    createdAt: new Date().getTime()
  };
  
  var scriptProperties = PropertiesService.getScriptProperties();
  scriptProperties.setProperty('session_' + token, JSON.stringify(sessionData));
  
  return {
    success: true,
    data: {
      token: token,
      user: {
        id: user.id,
        username: user.username,
        namaLengkap: user.nama_lengkap,
        role: user.role
      }
    }
  };
}

/**
 * Verifikasi session token
 * @param {string} token - Session token
 * @returns {Object} User data jika valid
 */
function verifySession(token) {
  if (!token) {
    return { success: false, error: 'Token tidak ditemukan.' };
  }
  
  var scriptProperties = PropertiesService.getScriptProperties();
  var sessionStr = scriptProperties.getProperty('session_' + token);
  
  if (!sessionStr) {
    return { success: false, error: 'Session tidak valid atau sudah berakhir.' };
  }
  
  var session = JSON.parse(sessionStr);
  
  // Cek apakah session sudah expired
  var elapsed = new Date().getTime() - session.createdAt;
  var maxAge = SESSION_DURATION_HOURS * 60 * 60 * 1000;
  
  if (elapsed > maxAge) {
    // Hapus session yang expired
    scriptProperties.deleteProperty('session_' + token);
    return { success: false, error: 'Session telah berakhir. Silakan login kembali.' };
  }
  
  return {
    success: true,
    data: {
      userId: session.userId,
      username: session.username,
      namaLengkap: session.namaLengkap,
      role: session.role
    }
  };
}

/**
 * Logout — hapus session
 * @param {string} token - Session token
 */
function logoutUser(token) {
  if (token) {
    var scriptProperties = PropertiesService.getScriptProperties();
    scriptProperties.deleteProperty('session_' + token);
  }
  return { success: true };
}

/**
 * Ganti password
 * @param {number} userId - ID user
 * @param {string} oldPassword - Password lama
 * @param {string} newPassword - Password baru
 */
function changePassword(userId, oldPassword, newPassword) {
  if (!oldPassword || !newPassword) {
    return { success: false, error: 'Password lama dan baru harus diisi.' };
  }
  
  if (newPassword.length < 6) {
    return { success: false, error: 'Password baru minimal 6 karakter.' };
  }
  
  // Verifikasi password lama
  var oldHash = hashPassword(oldPassword);
  var user = supabaseRequest('/rest/v1/pengajar', 'GET', null, {
    'select': 'id',
    'id': 'eq.' + userId,
    'password_hash': 'eq.' + oldHash
  });
  
  if (!user.success || !user.data || user.data.length === 0) {
    return { success: false, error: 'Password lama tidak sesuai.' };
  }
  
  // Update password
  var newHash = hashPassword(newPassword);
  var result = supabaseRequest('/rest/v1/pengajar', 'PATCH', 
    { password_hash: newHash, updated_at: new Date().toISOString() },
    { 'id': 'eq.' + userId }
  );
  
  return result.success 
    ? { success: true, message: 'Password berhasil diubah.' }
    : { success: false, error: 'Gagal mengubah password.' };
}
