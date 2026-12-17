/**
 * services/layanan.service.js
 * Shared Service Layer (Prinsip DRY) untuk manajemen data katalog layanan Shift Garage.
 *
 * Fungsi di sini dipakai bersama oleh 4 komponen berbeda:
 * 1. Halaman web & Portal Admin (controllers/homeController.js)
 * 2. REST API CRUD (controllers/apiController.js)
 * 3. Konteks AI Assistant (services/gemini.service.js)
 * 4. Bot Telegram command /layanan (bot/handlers/layanan.handler.js)
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13 (services/product.service.js)
 * Mahasiswa: Muhammad Ghatan Hardanni - 20240140182
 */

const LayananModel = require('../models/layananModel');
const { formatRupiah } = require('../utils/formatter');

async function getAllLayanan() {
  return LayananModel.getAll();
}

async function getLayananById(id) {
  return LayananModel.getById(id);
}

/**
 * Format daftar layanan menjadi teks rapi siap kirim untuk Bot Telegram (/layanan)
 */
function formatLayananListText(daftar) {
  if (!daftar || daftar.length === 0) {
    return 'Belum ada data layanan yang tersedia di database Shift Garage.';
  }

  const rows = daftar.map((item, idx) => {
    const status = item.tersedia ? 'Tersedia' : 'Penuh';
    return `${idx + 1}. [${item.id}] ${item.nama}\n   Tarif: ${formatRupiah(item.hargaMulaiDari)} | Estimasi: ${item.estimasiMenit} mnt | ${status}`;
  });

  return [
    `KATALOG LAYANAN SHIFT GARAGE (${daftar.length} Layanan)`,
    '',
    ...rows,
  ].join('\n');
}

module.exports = {
  getAllLayanan,
  getLayananById,
  formatLayananListText,
};
