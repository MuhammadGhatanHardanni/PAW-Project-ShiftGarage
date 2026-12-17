/**
 * bot/bot.js
 * Entrypoint Telegram Bot Shift Garage (Long Polling & Command Router).
 * Memisahkan manajemen bot dan handler perintah dari lapisan service/controller.
 *
 * Referensi arsitektur: PAW-ANTARA-WEEK13 (bot/bot.js)
 * Mahasiswa: Muhammad Ghatan Hardanni - 20240140182
 */

const telegramConfig = require('../config/telegram');
const telegramService = require('../services/telegram.service');
const { handleStart } = require('./handlers/start.handler');
const { handleLayanan } = require('./handlers/layanan.handler');
const {
  handlePesanan,
  handleAntrean,
  handleRingkasan,
  handleSelesai,
} = require('./handlers/operasional.handler');

// State singleton Long Polling — memastikan hanya 1 proses polling aktif untuk 1 bot token
let pollingActive = false;
let lastUpdateOffset = 0;
let pollingAbortController = null;

const ADMIN_ONLY_COMMANDS = ['/pesanan', '/antrean', '/ringkasan', '/selesai'];

/**
 * Dispatcher perintah masuk dari Telegram ke masing-masing handler di bot/handlers/
 */
async function handleIncomingMessage(message) {
  if (!message || !message.chat || !message.text) {
    return { handled: false, reason: 'non_text_message' };
  }

  const chatId = String(message.chat.id);
  const rawText = String(message.text).trim();
  const isAdmin = telegramConfig.isAdminChat(chatId);

  const [rawCommand, ...args] = rawText.split(/\s+/);
  const command = rawCommand.split('@')[0].toLowerCase();

  if (ADMIN_ONLY_COMMANDS.includes(command) && !isAdmin) {
    const replyText =
      'Akses ditolak. Perintah administratif ini hanya dapat digunakan oleh admin resmi Shift Garage.';
    await telegramService.sendMessage(chatId, replyText);
    return { handled: true, command, authorized: false, replyText };
  }

  let replyText = '';
  try {
    switch (command) {
      case '/start':
      case '/help':
        replyText = await handleStart({ isAdmin });
        break;
      case '/layanan':
        replyText = await handleLayanan();
        break;
      case '/pesanan':
        replyText = await handlePesanan();
        break;
      case '/antrean':
        replyText = await handleAntrean();
        break;
      case '/ringkasan':
        replyText = await handleRingkasan();
        break;
      case '/selesai':
        replyText = await handleSelesai(args[0]);
        break;
      default:
        if (command.startsWith('/')) {
          replyText = `Perintah "${command}" tidak dikenali. Ketik /start untuk melihat daftar perintah yang tersedia.`;
        } else {
          replyText =
            'Halo! Ketik /start untuk melihat daftar perintah bot Shift Garage (seperti /layanan atau /antrean).';
        }
        break;
    }
  } catch (err) {
    console.error(`[Telegram Bot] Error pada command ${command}:`, err.message);
    replyText = 'Maaf, terjadi kendala saat mengambil data aplikasi. Silakan coba lagi sesaat lagi.';
  }

  await telegramService.sendMessage(chatId, replyText);
  return { handled: true, command, authorized: true, replyText };
}

/**
 * Satu siklus Long Polling ke endpoint getUpdates Telegram Bot API
 */
async function pollOnce() {
  if (!pollingActive || !telegramConfig.isBotConfigured()) return;

  pollingAbortController = new AbortController();
  const timeoutSec = 25;
  const query = `offset=${lastUpdateOffset}&timeout=${timeoutSec}&allowed_updates=["message"]`;

  try {
    const data = await telegramService.callTelegramApi(
      `getUpdates?${query}`,
      null,
      pollingAbortController.signal
    );

    if (!data || !data.ok) {
      if (data && data.error_code === 409) {
        console.warn(
          '[Telegram Polling] Konflik (409): Pastikan hanya ada 1 proses polling aktif untuk token bot ini.'
        );
        await new Promise((r) => setTimeout(r, 5000));
      } else {
        await new Promise((r) => setTimeout(r, 3000));
      }
      return;
    }

    const updates = Array.isArray(data.result) ? data.result : [];
    for (const update of updates) {
      if (typeof update.update_id === 'number' && update.update_id >= lastUpdateOffset) {
        lastUpdateOffset = update.update_id + 1;
      }
      if (update.message) {
        await handleIncomingMessage(update.message);
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError' && pollingActive) {
      console.warn('[Telegram Polling] Gagal mengambil update, mencoba ulang 3 detik lagi:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

/**
 * Memulai Long Polling Bot Telegram (singleton)
 */
function startBot() {
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  if (!telegramConfig.isBotConfigured()) {
    console.log('\x1b[33m[Telegram]\x1b[0m TELEGRAM_BOT_TOKEN belum diatur di .env — Long Polling dilewati.');
    return false;
  }
  if (pollingActive) {
    return false;
  }

  pollingActive = true;
  console.log('\x1b[32m[Telegram]\x1b[0m Long Polling aktif (bot/bot.js) — siap menerima command & mengirim notifikasi.');

  (async () => {
    while (pollingActive) {
      await pollOnce();
    }
  })();

  return true;
}

function stopBot() {
  pollingActive = false;
  if (pollingAbortController) {
    pollingAbortController.abort();
    pollingAbortController = null;
  }
}

function isBotRunning() {
  return pollingActive;
}

module.exports = {
  startBot,
  stopBot,
  isBotRunning,
  handleIncomingMessage,
};
