/**
 * bot/handlers/operasional.handler.js
 * Handler perintah administratif khusus Admin Shift Garage:
 * - /pesanan   : daftar booking masuk (menunggu konfirmasi)
 * - /antrean   : status antrean motor di Pit
 * - /ringkasan : ringkasan operasional & omzet servis selesai
 * - /selesai   : menandai kode Pit selesai (reuse bookingService.updateAntreanStatus)
 *
 * Seluruh perintah di sini dibatasi hanya untuk TELEGRAM_CHAT_ID admin.
 */

const bookingService = require('../../services/booking.service');
const AntreanModel = require('../../models/antreanModel');
const { formatRupiah } = require('../../utils/formatter');

async function handlePesanan() {
  const pending = await bookingService.getPendingBookings();
  if (pending.length === 0) {
    return 'Tidak ada pesanan booking baru yang menunggu konfirmasi saat ini.';
  }

  const rows = pending.map(
    (b, idx) =>
      `${idx + 1}. [${b.id}] ${b.nama_pelanggan} — ${b.tipe_motor} (${b.no_polisi})\n   Layanan: ${b.layanan_nama} | Jadwal: ${b.tanggal_booking} ${b.jam_booking}`
  );

  return [
    `PESANAN BOOKING MENUNGGU KONFIRMASI (${pending.length})`,
    '',
    ...rows,
  ].join('\n');
}

async function handleAntrean() {
  const antrean = await bookingService.getAllAntrean();
  if (!antrean || antrean.length === 0) {
    return 'Antrean Pit bengkel saat ini kosong.';
  }

  const rows = antrean.map(
    (a, idx) =>
      `${idx + 1}. [${a.id}] ${a.tipe_motor} (${a.no_polisi}) — ${a.nama_pelanggan}\n   Status: ${String(a.status).toUpperCase()} | ${a.pit_nomor || 'Pit 1'} | ${formatRupiah(a.biaya || 0)}`
  );

  return [
    `STATUS ANTREAN PIT SHIFT GARAGE (${antrean.length} Unit)`,
    '',
    ...rows,
  ].join('\n');
}

async function handleRingkasan() {
  const stats = await bookingService.getOperationalSummary();

  return [
    'RINGKASAN OPERASIONAL SHIFT GARAGE',
    '',
    `Total Katalog Layanan : ${stats.totalLayanan} paket`,
    `Booking Masuk Baru    : ${stats.pesananMenunggu} pesanan`,
    `Antrean Menunggu Pit  : ${stats.pitMenunggu} unit`,
    `Sedang Dikerjakan     : ${stats.pitDikerjakan} unit`,
    `Selesai Servis        : ${stats.pitSelesaiCount} unit`,
    `Omzet Servis Selesai  : ${formatRupiah(stats.omzetSelesai)}`,
  ].join('\n');
}

async function handleSelesai(argId) {
  const targetId = String(argId || '').trim().toUpperCase();
  if (!targetId) {
    return 'Format salah. Gunakan: /selesai <KODE_PIT> (contoh: /selesai PIT-01)';
  }

  const existing = await AntreanModel.getById(targetId);
  if (!existing) {
    return `Antrean dengan kode "${targetId}" tidak ditemukan di database.`;
  }

  await AntreanModel.updateStatus(targetId, 'selesai');
  return [
    'STATUS ANTREAN BERHASIL DIPERBARUI',
    '',
    `Kode Pit  : ${existing.id}`,
    `Motor     : ${existing.tipe_motor} (${existing.no_polisi})`,
    `Pelanggan : ${existing.nama_pelanggan}`,
    'Status    : SELESAI SERVIS (siap diambil)',
  ].join('\n');
}

module.exports = {
  handlePesanan,
  handleAntrean,
  handleRingkasan,
  handleSelesai,
};
