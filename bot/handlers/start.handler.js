/**
 * bot/handlers/start.handler.js
 * Handler untuk perintah /start dan /help pada Shift Garage Bot.
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13 (bot/handlers/start.handler.js)
 */

async function handleStart({ isAdmin }) {
  const lines = [
    'Halo! Selamat datang di Bot Resmi Shift Garage.',
    '',
    'Daftar perintah yang tersedia:',
    '/start - Menampilkan informasi dan daftar perintah bot',
    '/layanan - Melihat daftar paket layanan servis & tarif resmi',
  ];

  if (isAdmin) {
    lines.push(
      '',
      'Perintah Khusus Admin (Pak Vinsen):',
      '/pesanan - Melihat daftar pesanan booking masuk',
      '/antrean - Melihat daftar antrean motor di Pit saat ini',
      '/ringkasan - Melihat ringkasan operasional & omzet bengkel',
      '/selesai <KODE_PIT> - Menandai antrean selesai (contoh: /selesai PIT-01)'
    );
  } else {
    lines.push(
      '',
      'Catatan: Perintah administratif (/pesanan, /antrean, /ringkasan, /selesai) dibatasi hanya untuk admin Shift Garage.'
    );
  }

  return lines.join('\n');
}

module.exports = { handleStart };
