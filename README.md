# Iron Healty — Aplikasi Diet & Kesehatan Pintar (Tema Iron Man)

Aplikasi diet sehat berbasis **PWA (Progressive Web App)** dengan tema warna **Iron Man (Crimson Red, Stark Gold & Arc Reactor Cyan)** yang dirancang khusus untuk layar **handphone (mobile-first)** dan dapat ditambahkan langsung ke layar utama HP.

## Fitur Utama

1. **Beranda (Dashboard Harian)**
   - Ringkasan kalori masuk vs target (ring progresif) + kalori terbakar dari olahraga
   - Progress makro: Protein, Karbohidrat, Lemak, Serat
   - Pencatat minum air putih cepat (`+250ml` / `-250ml`)
   - Kartu ringkasan Analisis AI harian & alarm/olahraga berikutnya

2. **Jadwal & Catatan Makanan**
   - Dikelompokkan per waktu makan: Sarapan, Makan Siang, Makan Malam, Camilan
   - Database makanan Indonesia (Nasi Goreng, Ayam Bakar, Soto Ayam, Gado-gado, Tempe, Sayur Asem, Kopi Susu, dll.) dengan slider porsi
   - Input makanan manual kustom & navigasi tanggal harian

3. **Scan Makanan Berbasis Kamera**
   - Mengakses kamera belakang HP secara langsung (`getUserMedia`) + fallback upload foto/galeri
   - **Mode Lokal/Demo**: langsung bisa dicoba tanpa API key menggunakan simulasi makanan Indonesia
   - **Mode AI Vision Nyata (Opsional)**: masukkan Gemini API Key di **Profil** untuk menganalisis foto makanan asli secara otomatis (nama, kalori, makro, kelebihan, kekurangan, dan saran)

4. **Olahraga, Alarm & Cek Kesehatan**
   - Jadwal olahraga harian dengan preset & kalkulasi kalori terbakar (langsung menambah kuota beranda saat ditandai selesai)
   - Alarm & pengingat (Olahraga, Cek Kesehatan, Minum Air, Makan, Tidur) lengkap dengan pemilihan hari, nada dering (Web Audio API), notifikasi browser, dan banner alarm aktif
   - Log Cek Kesehatan (Berat Badan + grafik tren, Tensi Darah, Gula Darah, Jam Tidur)

5. **Asisten Gizi AI**
   - Laporan otomatis: **Skor Keseimbangan Gizi (0–100)**, **Yang Berlebihan** (kalori, gula, natrium, lemak, karbo), **Yang Masih Kurang** (protein, serat, air), dan rekomendasi menu pelengkap
   - Chat interaktif **"Tanya AI"** (berjalan offline dengan mesin logika gizi lokal, dan otomatis memakai Gemini AI jika API key diisi)

6. **Profil & Target Otomatis**
   - Hitung otomatis **BMR, TDEE, BMI**, dan target kalori/makro menggunakan rumus Mifflin-St Jeor
   - Penyimpanan data lokal di browser (`localStorage`)

## Cara Menjalankan

```bash
npm install
npm run dev
```

Untuk membuka dari handphone di jaringan Wi-Fi yang sama:
1. Jalankan `npm run dev` (sudah menggunakan `--host`).
2. Buka alamat `Network` (mis. `http://192.168.x.x:5173`) di Chrome/Safari HP.
3. Untuk kamera live di HP, browser membutuhkan `https://` atau `localhost` (saat deploy ke Vercel/Netlify/Cloudflare Pages, HTTPS otomatis aktif). Di HTTP biasa, tombol **Foto / Galeri** tetap bisa membuka kamera HP secara native.

## Build Produksi

```bash
npm run build
```
