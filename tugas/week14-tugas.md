# Laporan Implementasi Integrasi Telegram pada Aplikasi Web (Pertemuan 14)

**Mata Kuliah**: Pengembangan Aplikasi Web (PAW)  
**Mahasiswa**: Muhammad Ghatan Hardanni  
**NIM**: 20240140182  
**Aplikasi**: Shift Garage — Sistem Manajemen Bengkel Motor Terpadu (Express.js MVC + EJS + PostgreSQL + Google Gemini AI + Telegram Bot API)  
**Repository**: https://github.com/MuhammadGhatanHardanni/PAW-Project-ShiftGarage  

---

## 1. Pembuatan Telegram Bot

Bot Telegram resmi untuk **Shift Garage** (`Shift Garage Bot` / `@ShiftGarageAdminBot`) dibuat melalui **@BotFather** dengan perintah `/newbot`. Setelah bot aktif, dikirim pesan `/start` ke bot untuk mendapatkan `TELEGRAM_CHAT_ID` admin melalui endpoint `getUpdates`. *(Token bot pada screenshot di bawah telah disensor demi keamanan).*

![Screenshot 1 - Pembuatan Bot di BotFather](./screenshots/week14/1-botfather.png)

---

## 2. Konfigurasi Environment & Arsitektur Kode (DRY)

Kredensial bot disimpan pada file `.env` lokal (diabaikan oleh `.gitignore`) dan tidak pernah dicantumkan di source code maupun diunggah ke GitHub. Template variabel lingkungan dicatat pada `.env.example`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### Struktur File Integrasi Telegram (Sesuai Referensi `PAW-ANTARA-WEEK13` & Prinsip DRY)
- `config/telegram.js` — Membaca `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` dari `.env`, serta menyediakan helper `isBotConfigured()`, `isConfigured()`, dan `isAdminChat(chatId)`.
- `services/` *(Shared Business Logic Layer — Inti Prinsip DRY)*:
  - `services/layanan.service.js` — Fungsi `getAllLayanan()`, `getLayananById()`, dan `formatLayananListText()` dipakai bersama oleh 4 komponen: halaman web (`homeController`), REST API (`apiController`), konteks AI (`gemini.service`), dan Bot Telegram (`/layanan`).
  - `services/booking.service.js` — Fungsi `createBooking()`, `acceptBookingToPit()`, `createWalkinAntrean()`, dan `updateAntreanStatus()` menyatukan alur simpan database + pengiriman notifikasi Telegram otomatis dalam satu tempat (DRY).
  - `services/telegram.service.js` — Helper pengiriman pesan & formatter notifikasi terpusat (`callTelegramApi`, `sendMessage`, `notifyAdmin`) dengan *error handling* non-blocking.
- `bot/` *(Pemisahan Tanggung Jawab Bot & Handler)*:
  - `bot/bot.js` — Entrypoint `startBot()` / `stopBot()`, router command, proteksi akses admin, serta mekanisme **Long Polling** tunggal (`pollingActive`) agar hanya ada satu proses polling aktif per bot token.
  - `bot/handlers/start.handler.js` — Handler perintah `/start` dan `/help`.
  - `bot/handlers/layanan.handler.js` — Handler perintah `/layanan` (menggunakan ulang `layananService`).
  - `bot/handlers/operasional.handler.js` — Handler khusus admin: `/pesanan`, `/antrean`, `/ringkasan`, dan `/selesai <KODE_PIT>` (menggunakan ulang `bookingService`).
- `app.js` — Menjalankan server Express dan `startBot()` secara bersamaan dalam satu proses, dengan penghentian rapi (`stopBot()`) pada `SIGINT`/`SIGTERM`.

---

## 3. Notifikasi Otomatis Proses Bisnis Web ke Telegram Admin

Saat pelanggan mengirimkan formulir reservasi servis di halaman utama Shift Garage (`POST /booking/kirim`) dan data berhasil disimpan oleh `BookingModel.create()`, backend secara otomatis mengirimkan notifikasi detail booking baru ke Telegram admin (contoh pengujian nyata: Booking `BK-08` atas nama **Hardanni**, motor **Honda Vario 125 `AB 6300 IL`**, layanan **Servis Rutin**, jadwal `2026-12-18 • 15:00 WIB`, keluhan **Ganti Oli**).

![Screenshot 2 - Notifikasi Otomatis Pesanan Booking Baru di Telegram Admin](./screenshots/week14/2-notifikasi-booking.jpg)

---

## 4. Implementasi Bot Command & Pembatasan Akses Admin

Bot menerima perintah melalui mekanisme **Long Polling** (`GET /getUpdates?timeout=25`) tanpa memerlukan webhook HTTPS publik.

| Command | Hak Akses | Fungsi & Sumber Data |
| :--- | :---: | :--- |
| `/start` / `/help` | Umum & Admin | Menampilkan pesan sambutan dan daftar perintah sesuai hak akses. |
| `/layanan` | Umum & Admin | Menampilkan daftar 6 paket layanan, tarif, estimasi waktu, dan status langsung dari PostgreSQL (`LayananModel.getAll()`). |
| `/antrean` | **Admin Only** | Menampilkan status antrean motor di Pit dari `AntreanModel.getAll()`. |
| `/pesanan` | **Admin Only** | Menampilkan daftar pesanan booking yang menunggu konfirmasi dari `BookingModel.getAll()`. |
| `/ringkasan` | **Admin Only** | Menampilkan ringkasan operasional bengkel & total omzet servis selesai. |
| `/selesai <KODE_PIT>` | **Admin Only** | Memperbarui status antrean pit menjadi `selesai` di database (`AntreanModel.updateStatus()`). |

Perintah administratif (`/pesanan`, `/antrean`, `/ringkasan`, `/selesai`) dibatasi hanya untuk `TELEGRAM_CHAT_ID` admin yang terdaftar di `.env`; pengguna lain otomatis ditolak.

### Hasil Pengujian Bot Command di Telegram

#### A. Command `/start`
![Screenshot 3A - Command /start](./screenshots/week14/3a-command-start.jpg)

#### B. Command `/layanan` (Data Katalog PostgreSQL)
![Screenshot 3B - Command /layanan](./screenshots/week14/3b-command-layanan.jpg)

#### C. Command `/antrean` (Admin Only)
![Screenshot 3C - Command /antrean](./screenshots/week14/3c-command-antrean.jpg)

#### D. Command `/pesanan` (Admin Only)
![Screenshot 3D - Command /pesanan](./screenshots/week14/3d-command-pesanan.jpg)

#### E. Command `/ringkasan` (Admin Only)
![Screenshot 3E - Command /ringkasan](./screenshots/week14/3e-command-ringkasan.jpg)

---

## 5. Hasil Pengujian Integrasi & Analisis

| No | Skenario Pengujian | Hasil yang Diperoleh | Status |
| :-: | :--- | :--- | :-: |
| 1 | Submit reservasi booking dari halaman web (`POST /booking/kirim`) | Booking `BK-08` berhasil tersimpan & notifikasi langsung diterima di Telegram admin dalam format rapi | ✅ Berhasil |
| 2 | Kirim command `/start` dan `/layanan` di Telegram | Bot membalas daftar perintah & 6 layanan resmi dari PostgreSQL (`L-01` s.d. `L-07`) | ✅ Berhasil |
| 3 | Kirim command administratif `/antrean`, `/pesanan`, `/ringkasan` oleh admin | Bot menampilkan data antrean pit (`PIT-04`, `PIT-05`), pesanan masuk, serta total omzet (`Rp 155.000`) secara akurat | ✅ Berhasil |
| 4 | Uji akses command administratif oleh Chat ID bukan admin (Vitest) | Bot menolak akses dengan pesan penolakan sopan (`authorized: false`) | ✅ Berhasil |
| 5 | Uji ketahanan saat notifikasi Telegram gagal / jaringan putus (Vitest & Supertest) | Error ditangkap aman di `telegram.service.js`, aplikasi web tidak *crash*, dan `POST /booking/kirim` tetap berhasil (`302 booking_success=1`) | ✅ Berhasil |

**Verifikasi Automated Testing (`npm test`)**: Seluruh **11 file pengujian (80 test cases)** — termasuk 11 unit test di `tests/unit/services/telegram.service.test.js` dan 1 integration test ketahanan kegagalan notifikasi di `tests/integration/booking.test.js` — lulus **100%**.
