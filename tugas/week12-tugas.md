# Pengujian Keamanan Aplikasi (Week 12)

## 1. Validasi Input Server-Side

### Input Kosong (Spasi) Ditolak Server
![Validasi Input Kosong](./screenshots/week12/1a-validasi-kosong.png)

### Input Angka Sangat Besar & Kolom Kosong
![Input Validasi Angka Besar](./screenshots/week12/1b-validasi-input.png)

### Respons Server terhadap Input Angka Sangat Besar
![Hasil Validasi Angka Besar](./screenshots/week12/1c-validasi-hasil.png)

---

## 2. Sanitasi Input (Input Sanitization)

### Input Sebelum Sanitasi
![Sanitasi Sebelum](./screenshots/week12/2a-sanitasi-sebelum.png)

### Hasil Sesudah Sanitasi
![Sanitasi Sesudah](./screenshots/week12/2b-sanitasi-sesudah.png)

---

## 3. HTML Escaping

### Hasil Pengujian `<%= %>` pada Payload `<b>apa gitu</b>` dan `<img src=x onerror=alert(1)>`
![HTML Escaping](./screenshots/week12/3-html-escaping.png)

---

## 4. SQL Injection

### Pengujian Payload `' OR '1'='1` pada Fitur Lacak Plat
![SQL Injection Lacak Plat](./screenshots/week12/4a-sqli-lacak-plat.png)

### Pengujian Payload `' OR '1'='1` pada Endpoint Query Database (`/api/produk/:id`)
![SQL Injection API Produk](./screenshots/week12/4b-sqli-api-produk.png)

---

## 5. XSS (Cross-Site Scripting)

### Pengujian Payload `<script>alert('XSS dari ' + document.cookie)</script>` pada Fitur Chat AI
![XSS Chat AI](./screenshots/week12/5-xss-chat-ai.png)
