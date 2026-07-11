/**
 * ============================================================
 * SIM-TPA: Konfigurasi & Helper Functions
 * ============================================================
 * File ini berisi konfigurasi Supabase dan fungsi helper
 * untuk berkomunikasi dengan Supabase REST API.
 */

// ============================================================
// KONFIGURASI SUPABASE — GANTI DENGAN CREDENTIALS ANDA
// ============================================================
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
const SUPABASE_SERVICE_KEY = 'YOUR_SERVICE_ROLE_KEY';

// ============================================================
// KONFIGURASI APLIKASI
// ============================================================
const APP_NAME = 'SIM-TPA';
const APP_VERSION = '1.0.0';
const SESSION_DURATION_HOURS = 8; // Durasi session login (jam)

/**
 * Helper: Kirim request ke Supabase REST API
 * @param {string} endpoint - Endpoint tabel (contoh: '/rest/v1/santri')
 * @param {string} method - HTTP method (GET, POST, PATCH, DELETE)
 * @param {Object} payload - Body request (untuk POST/PATCH)
 * @param {Object} queryParams - Query parameters tambahan
 * @param {boolean} useSingle - Jika true, return single object (header Accept)
 * @returns {Object} Response dari Supabase
 */
function supabaseRequest(endpoint, method, payload, queryParams, useSingle) {
  method = method || 'GET';
  
  // Validasi credentials
  if (!SUPABASE_URL || SUPABASE_URL.indexOf('YOUR_PROJECT_ID') !== -1) {
    return { success: false, error: 'SUPABASE_URL belum dikonfigurasi. Buka file Config.gs dan isi dengan URL project Supabase Anda.', status: 0 };
  }
  if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.indexOf('YOUR_') !== -1) {
    return { success: false, error: 'SUPABASE_ANON_KEY belum dikonfigurasi. Buka file Config.gs dan isi dengan Anon Key dari Supabase.', status: 0 };
  }
  
  var url = SUPABASE_URL + endpoint;
  
  // Append query parameters
  if (queryParams) {
    var params = [];
    for (var key in queryParams) {
      params.push(encodeURIComponent(key) + '=' + encodeURIComponent(queryParams[key]));
    }
    if (params.length > 0) {
      url += (url.indexOf('?') === -1 ? '?' : '&') + params.join('&');
    }
  }
  
  var options = {
    method: method.toLowerCase(),
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'Prefer': method === 'POST' ? 'return=representation' : 'return=representation'
    },
    muteHttpExceptions: true
  };
  
  if (useSingle) {
    options.headers['Accept'] = 'application/vnd.pgrst.object+json';
  }
  
  if (payload && (method === 'POST' || method === 'PATCH')) {
    options.payload = JSON.stringify(payload);
  }
  
  try {
    var response = UrlFetchApp.fetch(url, options);
    var statusCode = response.getResponseCode();
    var responseText = response.getContentText();
    
    if (statusCode >= 200 && statusCode < 300) {
      if (responseText) {
        return { success: true, data: JSON.parse(responseText), status: statusCode };
      }
      return { success: true, data: null, status: statusCode };
    } else {
      Logger.log('Supabase Error [' + statusCode + ']: ' + responseText);
      return { success: false, error: responseText, status: statusCode };
    }
  } catch (e) {
    Logger.log('Request Error: ' + e.toString());
    var errorMsg = e.toString();
    if (errorMsg.indexOf('DNS') !== -1 || errorMsg.indexOf('resolve') !== -1 || errorMsg.indexOf('connect') !== -1) {
      errorMsg = 'Tidak dapat terhubung ke Supabase. Pastikan SUPABASE_URL di Config.gs sudah benar (contoh: https://abcdefg.supabase.co). Error: ' + errorMsg;
    }
    return { success: false, error: errorMsg, status: 500 };
  }
}

/**
 * Helper: Ambil nilai konfigurasi dari tabel konfigurasi
 * @param {string} kunci - Key konfigurasi
 * @returns {string} Nilai konfigurasi
 */
function getKonfigurasi(kunci) {
  var result = supabaseRequest('/rest/v1/konfigurasi', 'GET', null, {
    'kunci': 'eq.' + kunci,
    'select': 'nilai'
  }, true);
  
  if (result.success && result.data) {
    return result.data.nilai;
  }
  return null;
}

/**
 * Helper: Update nilai konfigurasi
 * @param {string} kunci - Key konfigurasi
 * @param {string} nilai - Nilai baru
 */
function setKonfigurasi(kunci, nilai) {
  return supabaseRequest('/rest/v1/konfigurasi', 'PATCH', 
    { nilai: nilai },
    { 'kunci': 'eq.' + kunci }
  );
}

/**
 * Helper: Format tanggal ke string Indonesia
 * @param {string} dateStr - Date string
 * @returns {string} Formatted date
 */
function formatTanggal(dateStr) {
  var bulanNames = ['Januari','Februari','Maret','April','Mei','Juni',
                    'Juli','Agustus','September','Oktober','November','Desember'];
  var d = new Date(dateStr);
  return d.getDate() + ' ' + bulanNames[d.getMonth()] + ' ' + d.getFullYear();
}

/**
 * Helper: Generate periode bulan-tahun saat ini (YYYY-MM)
 * @returns {string} Current period
 */
function getCurrentPeriode() {
  var now = new Date();
  var month = (now.getMonth() + 1).toString().padStart(2, '0');
  return now.getFullYear() + '-' + month;
}
