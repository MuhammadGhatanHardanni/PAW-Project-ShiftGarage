# Shift Garage — Sistem Manajemen Bengkel Motor & Asisten AI

**Tugas PAW: Project Berkelanjutan**  
**Mahasiswa:** Muhammad Ghatan Hardanni — **NIM:** 20240140182  
*Aplikasi Web Manajemen Bengkel Motor Modern berbasis Express.js MVC, PostgreSQL, RESTful API CRUD, Generative AI (Google Gemini), Telegram Bot Integration, serta Automated Testing (Vitest & Supertest).*

---

## 📋 Daftar Isi

1. [Fitur Utama](#-fitur-utama)
2. [Tech Stack & Arsitektur](#-tech-stack--arsitektur)
3. [Struktur Folder Proyek](#-struktur-folder-proyek)
4. [Skema Database PostgreSQL](#-skema-database-postgresql)
5. [Prasyarat & Instalasi](#-prasyarat--instalasi)
6. [Konfigurasi Environment (.env)](#-konfigurasi-environment-env)
7. [Cara Menjalankan Aplikasi](#-cara-menjalankan-aplikasi)
8. [Dokumentasi Endpoint (REST API & Web)](#-dokumentasi-endpoint-rest-api--web)
9. [Integrasi Generative AI (Google Gemini)](#-integrasi-generative-ai-google-gemini)
10. [Integrasi Telegram Bot & Notifikasi](#-integrasi-telegram-bot--notifikasi)
11. [Keamanan & Validasi](#-keamanan--validasi)
12. [Pengujian (Automated Test, Postman & cURL)](#-pengujian-automated-test-postman--curl)

---

## ✨ Fitur Utama

- **Landing Page & Reservasi Booking Online**: Formulir booking servis dengan validasi nomor WhatsApp, format plat nomor Indonesia, pembatasan tanggal & kapasitas slot per jam (maks. 2 motor/jam sesuai 2 pit), proteksi anti-spam (honeypot & rate limiting), serta ringkasan booking & integrasi WhatsApp.
- **Lacak Status Servis Realtime (`/api/antrean/cek/:plat`)**: Pelanggan dapat melacak status motor (di pesanan booking atau antrean pit) secara langsung menggunakan nomor polisi.
- **Portal Admin Terpadu (`/admin` & `/layanan`)**: Dilengkapi autentikasi staf berbasis cookie `HttpOnly` dengan 4 modul utama:
  - **Pesanan Masuk (Incoming Booking)**: Terima pesanan ke antrean pit, tolak/batalkan, atau hapus permanen.
  - **Kanban Board Antrean Pit**: Kelola status pengerjaan motor (`menunggu` → `dikerjakan` → `selesai`), tambah antrean walk-in manual, dan update biaya/catatan servis.
  - **CRUD Katalog Layanan**: Tambah, ubah, dan hapus data layanan servis langsung ke PostgreSQL.
  - **AI Admin Assistant (`/api/admin/chat`)**: Asisten AI khusus admin yang mampu membantu operasional & operasi CRUD melalui perintah bahasa alami.
- **AI Assistant Pelanggan (Google Gemini)**: Tersedia dalam bentuk *Floating Chat Widget* di semua halaman dan halaman penuh (`/chat`), lengkap dengan injeksi konteks database secara real-time, *fallback* model otomatis, dan *AI Guardrail*.
- **Telegram Bot & Notifikasi Operasional**: Notifikasi otomatis ke Telegram admin saat ada booking baru, antrean walk-in, atau perubahan status pit, ditambah perintah bot interaktif (`/start`, `/layanan`, `/pesanan`, `/antrean`, `/ringkasan`, `/selesai`).

---

## 🚀 Tech Stack & Arsitektur

| Lapisan | Teknologi / Library | Keterangan |
|---|---|---|
| **Runtime** | Node.js (v18+ disarankan) | Mendukung `node --watch` dan native `fetch` |
| **Backend Framework** | Express.js (`^4.21.2`) | Arsitektur MVC + Service Layer |
| **Database** | PostgreSQL + `pg` (`^8.23.1`) | Connection Pool & Parameterized Query |
| **View Engine** | EJS (`^3.1.10`) | Server-side rendering dengan auto HTML escaping |
| **Frontend & UI** | Tailwind CSS (CDN) + Font Awesome 6 | Desain responsif + Floating AI Widget |
| **Generative AI (LLM)** | Google Gemini API (`@google/generative-ai ^0.24.1`) | Model default `gemini-3.5-flash-lite` + fallback otomatis |
| **Bot & Notifikasi** | Telegram Bot API (Long Polling) | Shared service DRY, non-blocking / graceful degradation |
| **Konfigurasi** | `dotenv` (`^18.0.9`) | Pengelolaan variabel lingkungan aman via `.env` |
| **Logging** | Custom HTTP Logger Middleware | Mencatat request HTTP ke terminal & `logs/access.log` |
| **Automated Testing** | Vitest (`^5.1.2`), Supertest (`^7.3.2`), `@vitest/coverage-v8` | Unit test, Integration test, dan Code Coverage |
| **API Testing Manual** | Postman & cURL | Pengujian endpoint REST API & AI Assistant |

---

## 📁 Struktur Folder Proyek

```text
Tugas_P7/
├── bot/
│   ├── bot.js                             → Runner Telegram Bot (Long Polling)
│   └── handlers/
│       ├── start.handler.js               → Handler perintah /start & bantuan
│       ├── layanan.handler.js             → Handler perintah /layanan
│       └── operasional.handler.js         → Handler admin (/pesanan, /antrean, /ringkasan, /selesai)
├── config/
│   ├── database.js                        → Konfigurasi Connection Pool PostgreSQL
│   ├── gemini.js                          → Konfigurasi client Google Gemini API & model fallback
│   ├── telegram.js                        → Konfigurasi token & admin Chat ID Telegram
│   ├── index.js                           → Variabel konfigurasi global aplikasi
│   └── initDb.js                          → Skrip migrasi otomatis tabel & seeder data awal
├── controllers/
│   ├── apiController.js                   → Controller REST API CRUD (/api/produk, /api/status)
│   ├── chat.controller.js                 → Controller AI Chat (/api/chat, /api/admin/chat, /chat)
│   └── homeController.js                  → Controller web, booking, auth admin, kanban, lacak plat
├── middlewares/
│   ├── logger.js                          → Pencatat request HTTP ke console & logs/access.log
│   └── validateChatInput.js               → Validasi input chat AI (wajib string, 2–500 karakter)
├── models/
│   ├── layananModel.js                    → Query PostgreSQL tabel `layanan` (dengan fallback aman)
│   ├── bookingModel.js                    → Query PostgreSQL tabel `pesanan_booking`
│   └── antreanModel.js                    → Query PostgreSQL tabel `antrean_pit`
├── services/
│   ├── gemini.service.js                  → Prompt engineering, injeksi context DB, guardrail, AI Admin
│   ├── layanan.service.js                 → Shared business logic katalog layanan
│   ├── booking.service.js                 → Shared logic booking, antrean pit, & trigger notif Telegram
│   └── telegram.service.js                → Pengiriman pesan & notifikasi ke Telegram Bot API
├── routes/
│   ├── index.js                           → Central router Express
│   ├── api.js                             → Rute REST API CRUD (/api/status, /api/produk)
│   ├── chat.routes.js                     → Rute REST API Chatbot (POST /api/chat)
│   └── web.js                             → Rute halaman web, booking, auth admin, & /api/antrean/cek
├── views/
│   ├── partials/
│   │   ├── head.ejs                       → Meta tag, Google Fonts, & konfigurasi Tailwind
│   │   ├── footer.ejs                     → Footer & penyematan Floating Chat Widget
│   │   └── chatWidget.ejs                 → Floating AI Chatbot Widget
│   ├── index.ejs                          → Beranda publik, form booking, lacak plat, & API Playground
│   ├── layanan.ejs                        → Portal Admin Terpadu (Pesanan, Kanban, CRUD, AI Admin)
│   ├── admin-login.ejs                    → Halaman login khusus staf bengkel
│   ├── chat.ejs                           → Halaman penuh AI Assistant Dashboard
│   └── 404.ejs                            → Halaman error 404
├── utils/
│   └── formatter.js                       → Helper format Rupiah & timestamp lokal
├── tests/
│   ├── fixtures/                          → Data mock untuk pengujian
│   ├── setup/                             → Setup environment pengujian Vitest
│   ├── unit/                              → Unit test (controllers, services, middlewares, utils)
│   └── integration/                       → Integration test HTTP via Supertest
├── logs/
│   └── access.log                         → Log riwayat akses HTTP
├── .env.example                           → Template environment variable
├── .env                                   → Konfigurasi lokal (tidak di-commit ke Git)
├── app.js                                 → Entry point server Express.js
├── vitest.config.js                       → Konfigurasi Vitest & Code Coverage
└── package.json                           → Dependensi & skrip NPM
```

---

## 🗄️ Skema Database PostgreSQL

Database default bernama **`shift_garage`** dengan 3 tabel utama yang dibuat otomatis saat menjalankan `npm run init-db` atau saat server dinyalakan:

1. **`layanan`** — Katalog paket servis bengkel (`id`, `nama`, `kategori`, `deskripsi`, `harga_mulai_dari`, `estimasi_menit`, `tersedia`, `created_at`, `updated_at`). Dilengkapi 6 data *seeder* awal (`L-01` s.d. `L-06`).
2. **`pesanan_booking`** — Data reservasi online pelanggan (`id`, `nama_pelanggan`, `no_whatsapp`, `tipe_motor`, `no_polisi`, `layanan_id`, `layanan_nama`, `tanggal_booking`, `jam_booking`, `keluhan`, `status`, `created_at`).
3. **`antrean_pit`** — Kartu Kanban antrean pengerjaan di pit (`id`, `nama_pelanggan`, `no_whatsapp`, `tipe_motor`, `no_polisi`, `layanan_nama`, `biaya`, `pit_nomor`, `mekanik`, `status`, `catatan_servis`, `waktu_masuk`, `waktu_selesai`).

---

## 📦 Prasyarat & Instalasi

Pastikan perangkat lunak berikut sudah terpasang di komputer Anda:
- **Node.js** versi `18.x` atau lebih baru
- **PostgreSQL** versi `14.x` atau lebih baru (service PostgreSQL harus aktif)
- **API Key Google Gemini** (gratis dari [Google AI Studio](https://aistudio.google.com/app/apikey))
- *(Opsional)* **Token Bot Telegram & Chat ID Admin** dari `@BotFather`

### Langkah Instalasi

```bash
# 1. Masuk ke direktori proyek
cd Tugas_P7

# 2. Pasang seluruh dependensi Node.js
npm install

# 3. Salin template konfigurasi environment
# Windows (PowerShell)
Copy-Item .env.example .env
# Linux / macOS
cp .env.example .env
```

---

## ⚙️ Konfigurasi Environment (`.env`)

Buka file `.env` lalu lengkapi nilainya sesuai kredensial lokal Anda (lihat template pada [.env.example](.env.example)):

```env
# Port Web Server Express.js
PORT=3000

# Konfigurasi Koneksi Database PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password_here
DB_NAME=shift_garage

# Konfigurasi Integrasi Google Gemini Generative AI (LLM)
# Dapatkan API Key gratis di Google AI Studio: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_google_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# WhatsApp Resmi Bengkel (format internasional tanpa tanda +)
BENGKEL_WA=6289620012811

# Konfigurasi Integrasi Telegram Bot (Opsional)
# Buat bot melalui @BotFather lalu masukkan token & Chat ID admin
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

> **Catatan Keamanan:** File `.env` sudah terdaftar di `.gitignore`. Seluruh API Key dan kredensial hanya dibaca di sisi backend dan tidak pernah diekspos ke frontend.

---

## 🛠️ Cara Menjalankan Aplikasi

### 1. Inisialisasi Database (Migrasi & Seeder)
Pastikan service PostgreSQL sudah berjalan, lalu jalankan:
```bash
npm run init-db
```
Skrip ini akan otomatis membuat database `shift_garage` (jika belum ada), membuat tabel `layanan`, `pesanan_booking`, dan `antrean_pit`, serta mengisi data awal layanan jika tabel masih kosong.

### 2. Menjalankan Server
```bash
# Mode development (auto-reload saat kode diubah)
npm run dev

# Mode production standar
npm start
```

### 3. Akses Aplikasi di Browser
- **Beranda Publik & Booking Online**: [http://localhost:3000](http://localhost:3000)
- **AI Assistant Chatbot (Halaman Penuh)**: [http://localhost:3000/chat](http://localhost:3000/chat)
- **Login Portal Admin Staf**: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)
- **Portal Admin & Kelola Layanan**: [http://localhost:3000/admin](http://localhost:3000/admin) *(atau `/layanan`)*
- **Status Server & Database (JSON)**: [http://localhost:3000/api/status](http://localhost:3000/api/status)

#### Kredensial Default Portal Admin (Demo)
- **Username**: `admin` (atau `vinsen`)
- **Password**: `bengkel123`

---

## 📡 Dokumentasi Endpoint (REST API & Web)

### 1. REST API Publik, CRUD & Pelacakan

| Method | Endpoint | Deskripsi | Status Code |
|---|---|---|---|
| `GET` | `/api/status` | Memeriksa kesehatan server, uptime, dan status koneksi PostgreSQL | `200 OK` / `500 Error` |
| `GET` | `/api/produk` | Mengambil seluruh daftar katalog layanan servis | `200 OK` / `500 Error` |
| `GET` | `/api/produk/:id` | Mengambil detail 1 layanan berdasarkan ID (misal `L-01`) | `200 OK` / `404 Not Found` |
| `POST` | `/api/produk` | Menambahkan layanan baru ke PostgreSQL (wajib field `nama`) | `201 Created` / `400 Bad Request` |
| `PUT` | `/api/produk/:id` | Memperbarui data layanan berdasarkan ID | `200 OK` / `404 Not Found` |
| `DELETE` | `/api/produk/:id` | Menghapus layanan dari PostgreSQL berdasarkan ID | `200 OK` / `404 Not Found` |
| `GET` | `/api/antrean/cek/:plat` | Melacak status motor pelanggan (di pit atau booking) via plat nomor | `200 OK` / `400` / `404` |
| `POST` | `/api/chat` | Mengirim pertanyaan ke Shift AI Assistant (Google Gemini) | `200 OK` / `400` / `500` |
| `ANY` | `/api/*` | Handler JSON otomatis untuk endpoint API yang tidak terdaftar | `404 Not Found` |

### 2. REST API Khusus Admin *(Terproteksi Cookie `sg_admin_auth`)*

| Method | Endpoint | Deskripsi | Status Code |
|---|---|---|---|
| `POST` | `/api/admin/chat` | Asisten AI Admin (mendukung aksi operasional & CRUD via bahasa alami) | `200 OK` / `400` / `302` (jika belum login) |

### 3. Rute Halaman Web & Aksi Form Operasional

| Method | Endpoint | Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/` | Publik | Halaman utama, katalog layanan, form booking, & lacak plat |
| `POST` | `/booking/kirim` | Publik | Submit formulir reservasi booking online (dilengkapi anti-spam) |
| `GET` | `/chat` | Publik | Halaman penuh konsultasi AI Assistant |
| `GET` | `/admin/login` | Publik | Halaman form login staf bengkel |
| `POST` | `/admin/login` | Publik | Verifikasi login & set cookie autentikasi `sg_admin_auth` |
| `GET` | `/admin/logout` | Publik | Hapus cookie sesi & keluar dari portal admin |
| `GET` | `/admin` / `/layanan` | Admin | Dasbor Portal Admin Terpadu (Pesanan, Kanban, Katalog, AI Admin) |
| `POST` | `/admin/booking/terima/:id` | Admin | Menerima pesanan booking dan memindahkannya ke antrean pit |
| `POST` | `/admin/booking/tolak/:id` | Admin | Menolak / membatalkan pesanan booking |
| `POST` | `/admin/booking/hapus/:id` | Admin | Menghapus permanen data booking |
| `POST` | `/admin/antrean/status/:id` | Admin | Memperbarui status Kanban pit (`menunggu`/`dikerjakan`/`selesai`), biaya, & catatan |
| `POST` | `/admin/antrean/tambah-manual` | Admin | Menambahkan antrean pelanggan *walk-in* secara manual |
| `POST` | `/admin/antrean/hapus/:id` | Admin | Menghapus kartu antrean pit |
| `POST` | `/layanan/tambah` | Admin | Form web tambah layanan ke katalog PostgreSQL |
| `POST` | `/layanan/update/:id` | Admin | Form web perbarui layanan di katalog PostgreSQL |
| `POST` | `/layanan/delete/:id` | Admin | Form web hapus layanan dari katalog PostgreSQL |

### Contoh Payload & Respons REST API

#### `POST /api/produk` — Request Body
```json
{
  "nama": "Kuras Radiator",
  "kategori": "Perawatan",
  "deskripsi": "Pengurasan dan pengisian ulang cairan coolant radiator.",
  "hargaMulaiDari": 65000,
  "estimasiMenit": 30,
  "tersedia": true
}
```

#### `POST /api/produk` — Response (`201 Created`)
```json
{
  "sukses": true,
  "pesan": "Data layanan berhasil ditambahkan ke database",
  "data": {
    "id": "L-07",
    "nama": "Kuras Radiator",
    "kategori": "Perawatan",
    "deskripsi": "Pengurasan dan pengisian ulang cairan coolant radiator.",
    "hargaMulaiDari": 65000,
    "estimasiMenit": 30,
    "tersedia": true
  }
}
```

#### `POST /api/chat` — Request Body
```json
{
  "message": "Layanan servis apa saja yang tersedia dan berapa harganya?"
}
```

#### `POST /api/chat` — Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "reply": "Berikut daftar layanan servis yang tersedia di Shift Garage:\n1. Servis Rutin (Perawatan) - Mulai Rp 75.000 (60 menit)\n2. Tune-Up Injeksi (Perawatan) - Mulai Rp 150.000 (90 menit)...",
    "timestamp": "2026-12-24T07:15:00.000Z"
  }
}
```

---

## 🤖 Integrasi Generative AI (Google Gemini)

1. **Context-Based AI Response**: Setiap permintaan ke `POST /api/chat` menginjeksikan data layanan terbaru dari PostgreSQL (`id`, `nama`, `kategori`, `deskripsi`, `harga_mulai_dari`, `estimasi_menit`, `tersedia`) ke dalam *System Instruction* secara real-time.
2. **Model Fallback Otomatis**: Menggunakan model utama `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) dengan daftar fallback otomatis (`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-flash-latest`) jika terjadi error kapasitas/kuota sementara.
3. **Prompt Engineering & AI Guardrail**:
   - **Batasan Domain Ketat**: Hanya menjawab topik seputar bengkel motor, katalog servis, tarif, estimasi durasi, keluhan motor, dan operasional Shift Garage.
   - **Penolakan Sopan di Luar Konteks**: Menolak pertanyaan di luar topik (misal kode game, resep masakan, politik) dengan sopan dan mengarahkan kembali ke layanan bengkel.
   - **Anti-Hallucination & Anti-Prompt Injection**: Tidak mengarang tarif/layanan di luar database serta menolak upaya *jailbreak* (*"ignore previous instructions"*, dll.).
4. **Validasi Input (`middlewares/validateChatInput.js`)**: Field `message` wajib bertipe `string`, tidak kosong/spasi saja, dengan panjang **2 hingga 500 karakter**.

---

## 📲 Integrasi Telegram Bot & Notifikasi

Shift Garage terintegrasi dengan **Telegram Bot API** (mode *Long Polling* dengan shared service DRY di `services/booking.service.js` & `services/telegram.service.js`):

- **Notifikasi Otomatis (Non-Blocking)**: Booking baru dari website, penambahan antrean walk-in, dan perubahan status pengerjaan di pit otomatis dikirim ke Telegram admin tanpa menghambat proses utama aplikasi (*graceful degradation* jika token belum diset).
- **Perintah Bot Interaktif**:
  - `/start` — Menampilkan panduan dan daftar perintah bot.
  - `/layanan` — Menampilkan katalog layanan servis, tarif, dan estimasi waktu dari PostgreSQL.
  - `/pesanan` *(Khusus Admin)* — Menampilkan daftar pesanan booking yang menunggu konfirmasi.
  - `/antrean` *(Khusus Admin)* — Menampilkan daftar antrean motor aktif di pit.
  - `/ringkasan` *(Khusus Admin)* — Menampilkan ringkasan operasional dan total omzet servis selesai.
  - `/selesai <KODE_PIT>` *(Khusus Admin)* — Menandai antrean pit selesai langsung dari Telegram.

---

## 🔒 Keamanan & Validasi

- **Anti-SQL Injection**: Seluruh query database PostgreSQL menggunakan *parameterized query* (`$1, $2, ...`).
- **Anti-XSS**: Template EJS menggunakan output ter-escape (`<%= ... %>`) serta sanitasi input.
- **Anti-Spam Booking**: Dilengkapi field *honeypot* (`bengkel_hp_check`), *in-memory rate limiter* (maks. 4 request per 10 menit per IP), validasi regex nomor WhatsApp Indonesia (`08`/`628`) & format plat nomor, validasi tanggal tidak boleh lampau, serta batas kapasitas 2 booking per jam.
- **Proteksi Rute Admin**: Middleware `authAdminMiddleware` memverifikasi cookie `HttpOnly` (`SameSite=Lax`) sebelum mengizinkan akses ke portal admin maupun `/api/admin/chat`.

---

## 🧪 Pengujian (Automated Test, Postman & cURL)

### 1. Pengujian Otomatis (Vitest & Supertest)

```bash
# Menjalankan seluruh suite pengujian (unit + integration)
npm test

# Hanya unit testing
npm run test:unit

# Hanya integration testing (HTTP endpoint via Supertest)
npm run test:integration

# Menjalankan pengujian sekaligus menghasilkan laporan Code Coverage
npm run test:coverage

# Mode watch saat pengembangan
npm run test:watch
```

### 2. Pengujian Manual Menggunakan Postman

1. Pastikan server lokal sedang aktif (`npm run dev`).
2. Buka **Postman Desktop** (atau Postman Web dengan **Desktop Agent** aktif agar bisa mengakses `http://localhost:3000`).
3. Uji endpoint pada bagian [Dokumentasi Endpoint](#-dokumentasi-endpoint-rest-api--web), dengan header `Content-Type: application/json` dan Body **raw → JSON** untuk request `POST`/`PUT`.
   - Untuk endpoint admin terproteksi (`POST /api/admin/chat`), jalankan `POST /admin/login` terlebih dahulu agar Postman menyimpan cookie autentikasi `sg_admin_auth`.

### 3. Pengujian Cepat via cURL

```bash
# 1. Cek status server & PostgreSQL
curl http://localhost:3000/api/status

# 2. Ambil daftar layanan
curl http://localhost:3000/api/produk

# 3. Chat AI sesuai konteks
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Layanan servis apa saja yang tersedia di Shift Garage?"}'

# 4. Uji Guardrail (di luar konteks)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Buatkan saya kode program untuk membuat game."}'

# 5. Uji Validasi Middleware (ekspektasi HTTP 400)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": ""}'
```
