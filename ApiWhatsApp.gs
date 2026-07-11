/**
 * ============================================================
 * SIM-TPA: API WhatsApp — Notification Operations
 * ============================================================
 * 
 * Modul ini menyediakan integrasi dengan WhatsApp Gateway
 * untuk mengirim notifikasi satu arah ke orang tua santri.
 * 
 * Konfigurasi gateway WA diambil dari tabel 'konfigurasi':
 * - wa_gateway_url: URL endpoint API gateway (contoh: https://api.fonnte.com/send)
 * - wa_gateway_token: Token autentikasi
 * 
 * Jika belum dikonfigurasi, fungsi akan return pesan info
 * tanpa error (graceful degradation).
 */

/**
 * Kirim pesan WhatsApp via Gateway API
 * @param {string} noWhatsApp - Nomor tujuan (format: 62xxx)
 * @param {string} pesan - Isi pesan
 * @returns {Object} Result
 */
function kirimPesanWA(noWhatsApp, pesan) {
  var waUrl = getKonfigurasi('wa_gateway_url');
  var waToken = getKonfigurasi('wa_gateway_token');
  
  if (!waUrl || !waToken) {
    Logger.log('WhatsApp Gateway belum dikonfigurasi.');
    return { success: false, error: 'WhatsApp Gateway belum dikonfigurasi. Silakan atur di menu Pengaturan.', notConfigured: true };
  }
  
  try {
    var options = {
      method: 'post',
      headers: {
        'Authorization': waToken
      },
      payload: {
        'target': noWhatsApp,
        'message': pesan
      },
      muteHttpExceptions: true
    };
    
    var response = UrlFetchApp.fetch(waUrl, options);
    var statusCode = response.getResponseCode();
    
    if (statusCode >= 200 && statusCode < 300) {
      return { success: true, message: 'Pesan berhasil dikirim.' };
    } else {
      Logger.log('WA Gateway Error [' + statusCode + ']: ' + response.getContentText());
      return { success: false, error: 'Gagal mengirim pesan WA.' };
    }
  } catch (e) {
    Logger.log('WA Send Error: ' + e.toString());
    return { success: false, error: 'Error saat mengirim pesan: ' + e.toString() };
  }
}

/**
 * Kirim notifikasi ketika santri tidak hadir tanpa keterangan (Alfa)
 * @param {number} santriId - ID santri
 * @param {string} tanggal - Tanggal alfa
 * @returns {Object} Result
 */
function kirimNotifikasiAlfa(santriId, tanggal) {
  var santri = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'nama_lengkap,nama_ortu,no_whatsapp',
    'id': 'eq.' + santriId
  }, true);
  
  if (!santri.success || !santri.data) {
    return { success: false, error: 'Data santri tidak ditemukan.' };
  }
  
  var namaTpa = getKonfigurasi('nama_tpa') || 'TPA';
  
  var pesan = 'Assalamu\'alaikum Wr. Wb.\n\n' +
    'Bapak/Ibu ' + santri.data.nama_ortu + ' yang dihormati,\n\n' +
    'Kami informasikan bahwa ananda *' + santri.data.nama_lengkap + '* ' +
    'tidak hadir tanpa keterangan (Alfa) pada tanggal *' + formatTanggal(tanggal) + '* ' +
    'di ' + namaTpa + '.\n\n' +
    'Mohon konfirmasi kehadiran ananda. Terima kasih atas perhatiannya.\n\n' +
    'Wassalamu\'alaikum Wr. Wb.\n' +
    '_' + namaTpa + '_';
  
  return kirimPesanWA(santri.data.no_whatsapp, pesan);
}

/**
 * Kirim laporan perkembangan bulanan santri
 * @param {number} santriId - ID santri
 * @param {string} bulan - Periode bulan (YYYY-MM)
 * @returns {Object} Result
 */
function kirimLaporanBulanan(santriId, bulan) {
  bulan = bulan || getCurrentPeriode();
  
  var santri = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'nama_lengkap,nama_ortu,no_whatsapp',
    'id': 'eq.' + santriId
  }, true);
  
  if (!santri.success || !santri.data) {
    return { success: false, error: 'Data santri tidak ditemukan.' };
  }
  
  // Ambil rekap presensi
  var rekapPresensi = getRekapPresensi(santriId, bulan);
  
  // Ambil progress akademik bulan ini
  var progress = supabaseRequest('/rest/v1/progress_akademik', 'GET', null, {
    'select': 'kategori_bacaan,detail_capaian,nilai',
    'santri_id': 'eq.' + santriId,
    'tanggal': 'gte.' + bulan + '-01',
    'tanggal': 'lte.' + bulan + '-31',
    'order': 'tanggal.desc',
    'limit': '5'
  });
  
  var namaTpa = getKonfigurasi('nama_tpa') || 'TPA';
  var bulanNames = ['','Januari','Februari','Maret','April','Mei','Juni',
                    'Juli','Agustus','September','Oktober','November','Desember'];
  var parts = bulan.split('-');
  var namaBulan = bulanNames[parseInt(parts[1])] + ' ' + parts[0];
  
  var pesan = 'Assalamu\'alaikum Wr. Wb.\n\n' +
    'Bapak/Ibu ' + santri.data.nama_ortu + ',\n\n' +
    'Berikut laporan perkembangan ananda *' + santri.data.nama_lengkap + '* ' +
    'bulan *' + namaBulan + '* di ' + namaTpa + ':\n\n';
  
  // Presensi
  if (rekapPresensi.success && rekapPresensi.data) {
    var r = rekapPresensi.data;
    pesan += '📋 *PRESENSI*\n' +
      '• Hadir: ' + r.rekap.Hadir + ' hari\n' +
      '• Sakit: ' + r.rekap.Sakit + ' hari\n' +
      '• Izin: ' + r.rekap.Izin + ' hari\n' +
      '• Alfa: ' + r.rekap.Alfa + ' hari\n' +
      '• Persentase Kehadiran: *' + r.persentase + '%*\n\n';
  }
  
  // Progress
  if (progress.success && progress.data && progress.data.length > 0) {
    pesan += '📖 *PERKEMBANGAN MENGAJI*\n';
    progress.data.forEach(function(p) {
      pesan += '• ' + p.kategori_bacaan + ': ' + p.detail_capaian;
      if (p.nilai) pesan += ' (' + p.nilai + ')';
      pesan += '\n';
    });
    pesan += '\n';
  }
  
  pesan += 'Jazakumullahu khairan atas perhatian dan dukungannya.\n\n' +
    'Wassalamu\'alaikum Wr. Wb.\n' +
    '_' + namaTpa + '_';
  
  return kirimPesanWA(santri.data.no_whatsapp, pesan);
}

/**
 * Kirim pengingat tagihan iuran bulanan yang belum bayar
 * @param {number} santriId - ID santri
 * @param {string} periode - Periode tagihan (YYYY-MM)
 * @returns {Object} Result
 */
function kirimPengingatIuran(santriId, periode) {
  periode = periode || getCurrentPeriode();
  
  var santri = supabaseRequest('/rest/v1/santri', 'GET', null, {
    'select': 'nama_lengkap,nama_ortu,no_whatsapp',
    'id': 'eq.' + santriId
  }, true);
  
  if (!santri.success || !santri.data) {
    return { success: false, error: 'Data santri tidak ditemukan.' };
  }
  
  // Ambil detail tagihan
  var tagihan = supabaseRequest('/rest/v1/syahriah', 'GET', null, {
    'select': 'jumlah_tagihan,status_bayar',
    'santri_id': 'eq.' + santriId,
    'periode_bulan_tahun': 'eq.' + periode
  }, true);
  
  if (!tagihan.success || !tagihan.data) {
    return { success: false, error: 'Data tagihan tidak ditemukan.' };
  }
  
  if (tagihan.data.status_bayar === 'Lunas') {
    return { success: false, error: 'Tagihan sudah lunas.' };
  }
  
  var namaTpa = getKonfigurasi('nama_tpa') || 'TPA';
  var nominal = parseFloat(tagihan.data.jumlah_tagihan);
  var formattedNominal = 'Rp ' + nominal.toLocaleString('id-ID');
  
  var bulanNames = ['','Januari','Februari','Maret','April','Mei','Juni',
                    'Juli','Agustus','September','Oktober','November','Desember'];
  var parts = periode.split('-');
  var namaBulan = bulanNames[parseInt(parts[1])] + ' ' + parts[0];
  
  var pesan = 'Assalamu\'alaikum Wr. Wb.\n\n' +
    'Bapak/Ibu ' + santri.data.nama_ortu + ',\n\n' +
    'Kami mengingatkan bahwa iuran bulanan (syahriah) ananda *' + santri.data.nama_lengkap + '* ' +
    'untuk periode *' + namaBulan + '* sebesar *' + formattedNominal + '* ' +
    'belum terbayar.\n\n' +
    'Mohon untuk segera melakukan pembayaran. Terima kasih atas perhatiannya.\n\n' +
    'Wassalamu\'alaikum Wr. Wb.\n' +
    '_' + namaTpa + '_';
  
  return kirimPesanWA(santri.data.no_whatsapp, pesan);
}
