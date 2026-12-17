import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const telegramConfig = require('../../../config/telegram');
const telegramService = require('../../../services/telegram.service');
const { handleIncomingMessage } = require('../../../bot/bot');
const LayananModel = require('../../../models/layananModel');
const AntreanModel = require('../../../models/antreanModel');
const BookingModel = require('../../../models/bookingModel');
const { sampleLayananList, sampleAntreanList } = require('../../fixtures/layanan');

describe('services/telegram.service.js', () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN;
  const originalChatId = process.env.TELEGRAM_CHAT_ID;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    process.env.TELEGRAM_BOT_TOKEN = '123456:TEST_BOT_TOKEN';
    process.env.TELEGRAM_CHAT_ID = '99887766';
  });

  afterEach(() => {
    if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = originalToken;

    if (originalChatId === undefined) delete process.env.TELEGRAM_CHAT_ID;
    else process.env.TELEGRAM_CHAT_ID = originalChatId;
  });

  describe('Konfigurasi & Formatter DRY', () => {
    it('mendeteksi konfigurasi valid dan memverifikasi Chat ID admin', () => {
      expect(telegramConfig.isConfigured()).toBe(true);
      expect(telegramConfig.isAdminChat('99887766')).toBe(true);
      expect(telegramConfig.isAdminChat('11111111')).toBe(false);
    });

    it('memformat pesan notifikasi booking baru dengan lengkap', () => {
      const text = telegramService.formatBookingNotification({
        id: 'BK-10',
        nama_pelanggan: 'Budi Santoso',
        no_whatsapp: '081234567890',
        tipe_motor: 'Honda Vario 160',
        no_polisi: 'AB 1234 CD',
        layanan_nama: 'Servis Rutin',
        tanggal_booking: '2026-12-20',
        jam_booking: '10:00 WIB',
        keluhan: 'Ganti oli mesin',
      });

      expect(text).toContain('PESANAN BOOKING BARU');
      expect(text).toContain('BK-10');
      expect(text).toContain('Budi Santoso');
      expect(text).toContain('Honda Vario 160 (AB 1234 CD)');
      expect(text).toContain('Servis Rutin');
    });
  });

  describe('Pengiriman Notifikasi & Ketahanan Kegagalan (Error Resilience)', () => {
    it('berhasil mengirim notifikasi booking baru ke Telegram Admin', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 42 } }),
      });

      const res = await telegramService.notifyNewBooking({
        id: 'BK-11',
        nama_pelanggan: 'Dimas',
        no_whatsapp: '081234567890',
        tipe_motor: 'Yamaha NMAX',
        no_polisi: 'AB 5555 ZZ',
        layanan_nama: 'Tune-Up Injeksi',
        tanggal_booking: '2026-12-20',
        jam_booking: '11:00 WIB',
        keluhan: 'Tarikan berat',
      });

      expect(res.sent).toBe(true);
      expect(res.messageId).toBe(42);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy.mock.calls[0][0]).toContain('/sendMessage');
    });

    it('tidak melempar error (crash) jika API Telegram gagal / offline', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Network timeout'));

      const res = await telegramService.notifyNewBooking({
        id: 'BK-12',
        nama_pelanggan: 'Rina',
        no_whatsapp: '081234567890',
        tipe_motor: 'Honda Beat',
        no_polisi: 'AB 8888 AA',
        layanan_nama: 'Servis Rem',
        tanggal_booking: '2026-12-20',
        jam_booking: '09:00 WIB',
      });

      expect(res.sent).toBe(false);
      expect(res.reason).toContain('Network timeout');
    });

    it('melewati pengiriman dengan aman jika TELEGRAM_BOT_TOKEN tidak disetel', async () => {
      delete process.env.TELEGRAM_BOT_TOKEN;
      const res = await telegramService.notifyAdmin('Tes pesan');
      expect(res.sent).toBe(false);
    });
  });

  describe('Bot Commands & Pembatasan Akses Admin', () => {
    it('merespons command /start dengan daftar perintah admin untuk Chat ID admin', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 1 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 99887766 },
        text: '/start',
      });

      expect(result.handled).toBe(true);
      expect(result.replyText).toContain('/layanan');
      expect(result.replyText).toContain('/antrean');
      expect(result.replyText).toContain('/pesanan');
    });

    it('merespons command /layanan dengan data katalog asli dari LayananModel', async () => {
      vi.spyOn(LayananModel, 'getAll').mockResolvedValue(sampleLayananList);
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 2 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 99887766 },
        text: '/layanan',
      });

      expect(result.handled).toBe(true);
      expect(result.replyText).toContain('KATALOG LAYANAN SHIFT GARAGE');
      expect(result.replyText).toContain('Servis Rutin');
      expect(result.replyText).toContain('Rp 80.000');
    });

    it('merespons command /antrean untuk admin dengan data dari AntreanModel', async () => {
      vi.spyOn(AntreanModel, 'getAll').mockResolvedValue(sampleAntreanList);
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 3 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 99887766 },
        text: '/antrean',
      });

      expect(result.authorized).toBe(true);
      expect(result.replyText).toContain('STATUS ANTREAN PIT SHIFT GARAGE');
      expect(result.replyText).toContain('PIT-01');
    });

    it('menolak akses command administratif (/antrean & /pesanan) untuk pengguna bukan admin', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 4 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 12345678 }, // bukan TELEGRAM_CHAT_ID admin
        text: '/antrean',
      });

      expect(result.handled).toBe(true);
      expect(result.authorized).toBe(false);
      expect(result.replyText).toContain('Akses ditolak');
    });

    it('menjalankan command /selesai PIT-01 untuk memperbarui status antrean oleh admin', async () => {
      vi.spyOn(AntreanModel, 'getById').mockResolvedValue(sampleAntreanList[0]);
      const updateSpy = vi.spyOn(AntreanModel, 'updateStatus').mockResolvedValue({
        ...sampleAntreanList[0],
        status: 'selesai',
      });
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 5 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 99887766 },
        text: '/selesai PIT-01',
      });

      expect(result.authorized).toBe(true);
      expect(updateSpy).toHaveBeenCalledWith('PIT-01', 'selesai');
      expect(result.replyText).toContain('SELESAI SERVIS');
    });

    it('merespons command /ringkasan dengan statistik gabungan seluruh model', async () => {
      vi.spyOn(LayananModel, 'getAll').mockResolvedValue(sampleLayananList);
      vi.spyOn(BookingModel, 'getAll').mockResolvedValue([{ id: 'BK-01', status: 'menunggu_konfirmasi' }]);
      vi.spyOn(AntreanModel, 'getAll').mockResolvedValue(sampleAntreanList);
      vi.spyOn(global, 'fetch').mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, result: { message_id: 6 } }),
      });

      const result = await handleIncomingMessage({
        chat: { id: 99887766 },
        text: '/ringkasan',
      });

      expect(result.authorized).toBe(true);
      expect(result.replyText).toContain('RINGKASAN OPERASIONAL SHIFT GARAGE');
      expect(result.replyText).toContain('Total Katalog Layanan : 3 paket');
      expect(result.replyText).toContain('Booking Masuk Baru    : 1 pesanan');
    });
  });
});
