/**
 * bot/handlers/layanan.handler.js
 * Handler untuk perintah /layanan pada Shift Garage Bot.
 * Menerapkan prinsip DRY: memanggil services/layanan.service.js yang sama persis
 * dengan yang digunakan oleh halaman web, REST API, dan Gemini AI Assistant.
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13 (bot/handlers/stok.handler.js)
 */

const layananService = require('../../services/layanan.service');

async function handleLayanan() {
  const daftar = await layananService.getAllLayanan();
  return layananService.formatLayananListText(daftar);
}

module.exports = { handleLayanan };
