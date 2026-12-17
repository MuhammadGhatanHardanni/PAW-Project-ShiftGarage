/**
 * services/booking.service.js
 * Shared Service Layer (Prinsip DRY) untuk alur proses bisnis Booking & Antrean Pit.
 *
 * Logika "simpan ke database -> kirim notifikasi otomatis ke Telegram Admin" cukup
 * ditulis SATU KALI di service layer ini, sehingga dapat digunakan ulang dari halaman web,
 * REST API, maupun interaksi bot tanpa duplikasi kode.
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13 (services/order.service.js)
 * Mahasiswa: Muhammad Ghatan Hardanni - 20240140182
 */

const BookingModel = require('../models/bookingModel');
const AntreanModel = require('../models/antreanModel');
const layananService = require('./layanan.service');
const telegramService = require('./telegram.service');

/**
 * Membuat pesanan booking baru lalu otomatis mengirim notifikasi ke Telegram Admin
 */
async function createBooking(bookingPayload) {
  const newBooking = await BookingModel.create(bookingPayload);

  // Notifikasi hanya dikirim SETELAH booking berhasil disimpan; kegagalan Telegram tidak membatalkan booking
  await telegramService.notifyNewBooking(newBooking);

  return newBooking;
}

/**
 * Menerima pesanan booking masuk, memindahkannya ke Antrean Pit, dan mengirim notifikasi Telegram
 */
async function acceptBookingToPit(bookingId) {
  const booking = await BookingModel.getById(bookingId);
  if (!booking) return null;

  await BookingModel.updateStatus(bookingId, 'diterima_antrean');

  let estimasiBiaya = 75000;
  if (booking.layanan_id) {
    const layanan = await layananService.getLayananById(booking.layanan_id);
    if (layanan) {
      estimasiBiaya = layanan.hargaMulaiDari || layanan.harga_mulai_dari || 75000;
    }
  }

  const newAntrean = await AntreanModel.create({
    nama_pelanggan: booking.nama_pelanggan,
    no_whatsapp: booking.no_whatsapp,
    tipe_motor: booking.tipe_motor,
    no_polisi: booking.no_polisi,
    layanan_nama: booking.layanan_nama,
    biaya: estimasiBiaya,
    pit_nomor: 'Pit 1',
    mekanik: 'Pak Vinsen',
    status: 'menunggu',
    catatan_servis: booking.keluhan || 'Pesanan online',
  });

  await telegramService.notifyBookingAccepted(newAntrean);
  return { booking, antrean: newAntrean };
}

/**
 * Menambah antrean walk-in manual dan mengirim notifikasi Telegram
 */
async function createWalkinAntrean(antreanPayload) {
  const newWalkin = await AntreanModel.create(antreanPayload);
  await telegramService.notifyWalkinAdded(newWalkin);
  return newWalkin;
}

/**
 * Memperbarui status antrean pit (dipakai bersama oleh Portal Admin Web & Bot Command /selesai)
 */
async function updateAntreanStatus(antreanId, newStatus) {
  const updated = await AntreanModel.updateStatus(antreanId, newStatus);
  if (updated) {
    await telegramService.notifyAntreanStatusUpdated(updated);
  }
  return updated;
}

async function getPendingBookings() {
  const all = await BookingModel.getAll();
  return (all || []).filter((b) => b.status === 'menunggu_konfirmasi');
}

async function getAllAntrean() {
  return AntreanModel.getAll();
}

async function getOperationalSummary() {
  const [layanan, bookings, antrean] = await Promise.all([
    layananService.getAllLayanan(),
    BookingModel.getAll(),
    AntreanModel.getAll(),
  ]);

  const pesananMenunggu = (bookings || []).filter((b) => b.status === 'menunggu_konfirmasi').length;
  const pitMenunggu = (antrean || []).filter((a) => a.status === 'menunggu').length;
  const pitDikerjakan = (antrean || []).filter((a) => a.status === 'dikerjakan').length;
  const pitSelesai = (antrean || []).filter((a) => a.status === 'selesai');
  const omzetSelesai = pitSelesai.reduce((sum, item) => sum + (Number(item.biaya) || 0), 0);

  return {
    totalLayanan: (layanan || []).length,
    pesananMenunggu,
    pitMenunggu,
    pitDikerjakan,
    pitSelesaiCount: pitSelesai.length,
    omzetSelesai,
  };
}

module.exports = {
  createBooking,
  acceptBookingToPit,
  createWalkinAntrean,
  updateAntreanStatus,
  getPendingBookings,
  getAllAntrean,
  getOperationalSummary,
};
