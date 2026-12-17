/**
 * services/telegram.service.js
 * Service terpusat (DRY) khusus untuk pengiriman pesan & notifikasi Telegram Bot API.
 * Command handling & Long Polling dipisahkan secara modular di bot/bot.js dan bot/handlers/.
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13
 * Mahasiswa: Muhammad Ghatan Hardanni - 20240140182
 */

const telegramConfig = require('../config/telegram');
const { formatRupiah } = require('../utils/formatter');

const TELEGRAM_API_BASE = 'https://api.telegram.org';

/**
 * Helper DRY untuk memanggil endpoint Telegram Bot API
 */
async function callTelegramApi(method, payload = null, signal = null) {
  if (!telegramConfig.isBotConfigured()) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN belum dikonfigurasi' };
  }

  const url = `${TELEGRAM_API_BASE}/bot${telegramConfig.botToken}/${method}`;
  const fetchOptions = {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    signal:
      signal ||
      (typeof AbortSignal !== 'undefined' && AbortSignal.timeout
        ? AbortSignal.timeout(8000)
        : undefined),
  };

  const response = await fetch(url, fetchOptions);
  const data = await response
    .json()
    .catch(() => ({ ok: false, description: `HTTP ${response.status}` }));
  return data;
}

/**
 * Helper DRY utama untuk mengirim pesan ke chatId Telegram mana pun.
 * Tidak pernah melempar uncaught error agar proses bisnis web tetap berjalan walau Telegram gagal.
 */
async function sendMessage(chatId, text, extraOptions = {}) {
  try {
    if (!telegramConfig.isBotConfigured()) {
      return { sent: false, reason: 'bot_not_configured' };
    }
    if (!chatId) {
      return { sent: false, reason: 'missing_chat_id' };
    }

    const result = await callTelegramApi('sendMessage', {
      chat_id: String(chatId),
      text: String(text),
      ...extraOptions,
    });

    if (!result || !result.ok) {
      console.warn(
        '[Telegram Service] Gagal mengirim pesan:',
        result ? result.description : 'Unknown error'
      );
      return { sent: false, reason: result ? result.description : 'api_error' };
    }

    return { sent: true, messageId: result.result?.message_id };
  } catch (err) {
    console.warn(
      '[Telegram Service] Exception saat mengirim pesan (aplikasi tetap berjalan):',
      err.message
    );
    return { sent: false, reason: err.message };
  }
}

/**
 * Helper DRY untuk mengirim notifikasi langsung ke Telegram Admin (TELEGRAM_CHAT_ID)
 */
async function notifyAdmin(text) {
  if (!telegramConfig.isConfigured()) {
    return { sent: false, reason: 'telegram_not_configured' };
  }
  return sendMessage(telegramConfig.chatId, text);
}

// ─── DRY Message Formatters ───────────────────────────────────────────────────

function formatBookingNotification(booking) {
  return [
    'PESANAN BOOKING BARU — SHIFT GARAGE',
    '',
    `Nomor Booking : ${booking.id}`,
    `Nama Pelanggan: ${booking.nama_pelanggan}`,
    `No. WhatsApp  : ${booking.no_whatsapp}`,
    `Motor & Plat  : ${booking.tipe_motor} (${booking.no_polisi})`,
    `Layanan       : ${booking.layanan_nama}`,
    `Jadwal        : ${booking.tanggal_booking} • ${booking.jam_booking}`,
    `Keluhan       : ${booking.keluhan || '-'}`,
    '',
    'Status: Menunggu Konfirmasi Admin',
  ].join('\n');
}

function formatAntreanNotification(entry, judulHeader = 'UPDATE ANTREAN PIT — SHIFT GARAGE') {
  const statusLabelMap = {
    menunggu: 'Menunggu di Pit',
    dikerjakan: 'Sedang Dikerjakan',
    selesai: 'Selesai Servis',
  };
  const statusLabel = statusLabelMap[entry.status] || entry.status;

  return [
    judulHeader,
    '',
    `Kode Pit      : ${entry.id}`,
    `Nama Pelanggan: ${entry.nama_pelanggan}`,
    `Motor & Plat  : ${entry.tipe_motor} (${entry.no_polisi})`,
    `Layanan       : ${entry.layanan_nama}`,
    `Estimasi Biaya: ${formatRupiah(entry.biaya || 0)}`,
    `Lokasi Pit    : ${entry.pit_nomor || 'Pit 1'}`,
    '',
    `Status: ${statusLabel}`,
  ].join('\n');
}

// ─── Notifikasi Proses Bisnis Web ─────────────────────────────────────────────

async function notifyNewBooking(booking) {
  if (!booking) return { sent: false, reason: 'empty_booking' };
  return notifyAdmin(formatBookingNotification(booking));
}

async function notifyBookingAccepted(antreanEntry) {
  if (!antreanEntry) return { sent: false, reason: 'empty_antrean' };
  return notifyAdmin(formatAntreanNotification(antreanEntry, 'BOOKING DITERIMA KE ANTREAN PIT'));
}

async function notifyWalkinAdded(antreanEntry) {
  if (!antreanEntry) return { sent: false, reason: 'empty_antrean' };
  return notifyAdmin(formatAntreanNotification(antreanEntry, 'ANTREAN WALK-IN BARU'));
}

async function notifyAntreanStatusUpdated(antreanEntry) {
  if (!antreanEntry) return { sent: false, reason: 'empty_antrean' };
  return notifyAdmin(formatAntreanNotification(antreanEntry, 'STATUS ANTREAN PIT DIPERBARUI'));
}

module.exports = {
  callTelegramApi,
  sendMessage,
  notifyAdmin,
  notifyNewBooking,
  notifyBookingAccepted,
  notifyWalkinAdded,
  notifyAntreanStatusUpdated,
  formatBookingNotification,
  formatAntreanNotification,
};
