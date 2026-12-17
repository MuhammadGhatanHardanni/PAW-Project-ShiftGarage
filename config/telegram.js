/**
 * config/telegram.js
 * Konfigurasi integrasi Telegram Bot API untuk Shift Garage.
 * Membaca TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID dari environment variable (.env).
 *
 * Tugas PAW Week 14 — Implementasi Integrasi Telegram pada Aplikasi Web
 * Mahasiswa: Muhammad Ghatan Hardanni - 20240140182
 */

require('dotenv').config();

function getBotToken() {
  return process.env.TELEGRAM_BOT_TOKEN ? process.env.TELEGRAM_BOT_TOKEN.trim() : '';
}

function getAdminChatId() {
  return process.env.TELEGRAM_CHAT_ID ? String(process.env.TELEGRAM_CHAT_ID).trim() : '';
}

module.exports = {
  get botToken() {
    return getBotToken();
  },
  get chatId() {
    return getAdminChatId();
  },
  /**
   * Memeriksa apakah token bot Telegram telah dikonfigurasi secara valid
   */
  isBotConfigured() {
    const token = getBotToken();
    return Boolean(token && token !== 'your_bot_token');
  },
  /**
   * Memeriksa apakah token bot dan Chat ID admin keduanya telah dikonfigurasi
   */
  isConfigured() {
    const token = getBotToken();
    const chatId = getAdminChatId();
    return Boolean(
      token &&
      token !== 'your_bot_token' &&
      chatId &&
      chatId !== 'your_chat_id'
    );
  },
  /**
   * Memeriksa apakah chatId pengirim termasuk admin yang diizinkan menjalankan perintah administratif
   */
  isAdminChat(incomingChatId) {
    const adminId = getAdminChatId();
    if (!adminId || adminId === 'your_chat_id') return false;
    return String(incomingChatId).trim() === adminId;
  },
};
