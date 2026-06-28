<div align="center">
  <h1>🧠 AIKUIS</h1>
  <p><strong>Platform AI Quiz Generator berbasis SaaS (Software as a Service)</strong></p>
  
  ![Next JS](https://img.shields.io/badge/Next-black?style=for-the-badge&logo=next.js&logoColor=white)
  ![Firebase](https://img.shields.io/badge/firebase-ffca28?style=for-the-badge&logo=firebase&logoColor=black)
  ![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
  ![Midtrans](https://img.shields.io/badge/Midtrans-Payment-blue?style=for-the-badge)
</div>

<br />

AIKUIS adalah solusi lengkap **SaaS AI Quiz Generator**. Aplikasi ini memungkinkan pengguna untuk membuat kuis interaktif secara otomatis menggunakan kekuatan **Google Gemini AI**, baik melalui prompt teks maupun unggahan dokumen (PDF, Word, TXT).

Dibangun dengan antarmuka **Neo-Brutalist** yang modern dan interaktif, AIKUIS bukan sekadar *source code* biasa, melainkan produk bisnis yang sudah siap dipakai dan dimonetisasi.

---

## 🔥 Mengapa Memilih AIKUIS?

- **Siap Jualan (Built-in Monetization)**: Sudah dilengkapi sistem koin harian dan premium. Terintegrasi langsung dengan payment gateway **Midtrans** untuk pembelian koin.
- **Desain Premium**: Menggunakan gaya desain Neo-Brutalist yang unik dengan animasi *Framer Motion* yang sangat interaktif.
- **Kecerdasan AI Tinggi**: Menggunakan teknik *Map-Reduce Prompting* yang membuat AI mampu membaca dokumen panjang dan memecahnya menjadi batch kuis akurat hingga 50 soal sekaligus.
- **Full Stack Solution**: Frontend super cepat (Next.js 16), backend API terintegrasi, dan realtime database (Firebase).

## ✨ Fitur Lengkap

### 🤖 AI Core Features
- **Prompt to Quiz**: Ketik topik apa saja, AI akan membuat kuisnya.
- **Document to Quiz**: Upload PDF/DOCX/TXT (maks 15MB), AI akan mengekstrak materi dan menyusun kuis.
- **Smart Difficulty**: Pilihan tingkat kesulitan yang mempengaruhi gaya pertanyaan AI.

### 💰 Monetization & User System
- **Google & Email Auth**: Login aman via Firebase.
- **Sistem Koin Terpadu**: User baru mendapat 5 koin gratis tiap hari (auto-reset).
- **Top-Up Otomatis**: Integrasi Midtrans Snap. Begitu user bayar, koin langsung masuk secara realtime ke akun mereka.

### 🎮 Quiz Experience
- **Interactive Player**: Mengerjakan soal dengan UI yang mulus, timer, dan skor akhir.
- **Library & Bookmarks**: Semua kuis yang digenerate tersimpan di Cloud.
- **Public Share**: Bagikan link kuis ke murid atau teman.
- **Export PDF**: Unduh soal dan kunci jawaban lengkap dengan pembahasannya.

---

## 🚀 Panduan Instalasi (Step-by-Step)

Untuk menjalankan AIKUIS di komputer Anda, ikuti langkah-langkah detail berikut:

### 1. Persiapan Kebutuhan Dasar
Pastikan komputer Anda sudah terinstal perangkat lunak berikut:
- **Node.js** (Versi 20 atau terbaru)
- **Git**
- Code Editor (seperti VS Code)

### 2. Instalasi Project
Buka terminal/command prompt, arahkan ke folder project ini, lalu jalankan:
```bash
npm install
```

### 3. Setup Konfigurasi (.env)
Duplikat file `.env.example` yang ada di dalam folder, ubah namanya menjadi `.env.local`. File ini sangat krusial, ikuti petunjuk di bawah untuk mengisi isinya.

#### A. Mendapatkan Kunci Google Gemini AI
1. Buka [Google AI Studio](https://aistudio.google.com/).
2. Login dengan akun Google, lalu klik **Get API Key**.
3. Buat API Key baru.
4. Salin kode tersebut ke variabel `GEMINI_API_KEY` di dalam `.env.local`.

#### B. Setup Firebase (Database & Auth)
1. Buka [Firebase Console](https://console.firebase.google.com/) dan buat Project baru.
2. Ke menu **Build > Authentication**: Aktifkan metode login **Email/Password** dan **Google**.
3. Ke menu **Build > Firestore Database**: Buat database (pilih region terdekat misal Singapore), atur rules untuk sementara ke mode "Test Mode" (mengizinkan read/write).
4. Klik ikon Web (`</>`) di halaman depan project untuk mendaftarkan aplikasi.
5. Salin konfigurasi (`apiKey`, `authDomain`, `projectId`, dll) ke variabel `NEXT_PUBLIC_FIREBASE_*` di `.env.local`.

#### C. Setup Firebase Admin (Keamanan Backend)
1. Di Firebase Console, masuk ke ikon Gear (Project Settings) > tab **Service Accounts**.
2. Klik tombol **Generate new private key**. File `.json` akan terunduh.
3. Buka file JSON tersebut dengan text editor (misal: Notepad atau VS Code).
4. Copy SELURUH ISI dari file JSON tersebut.
5. Paste isi JSON tersebut ke dalam variabel `FIREBASE_SERVICE_ACCOUNT_KEY` di `.env.local`. Pastikan nilainya diapit oleh tanda kutip tunggal (`'`). Contoh:
   ```env
   FIREBASE_SERVICE_ACCOUNT_KEY='{
     "type": "service_account",
     "project_id": "...",
     ...
   }'
   ```

#### D. Setup Midtrans (Sistem Pembayaran Koin)
1. Buat akun di [Midtrans](https://midtrans.com/) dan login ke Dashboard.
2. Ke menu **Settings > Access Keys**.
3. Pastikan Anda di lingkungan **Sandbox** (untuk testing) atau **Production** (jika ingin menerima uang asli).
4. Salin Server Key dan Client Key ke dalam `.env.local`:
   - `MIDTRANS_SERVER_KEY`
   - `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`

### 4. Menjalankan Aplikasi!
Setelah semua konfigurasi selesai disimpan, jalankan perintah:
```bash
npm run dev
```
Buka browser Anda dan kunjungi `http://localhost:3000`. Selamat! AIKUIS siap digunakan.

---

## 🛠️ Deployment (Cara Hosting ke Internet)

Cara paling mudah untuk mem-publish web ini ke internet adalah menggunakan **Vercel**:
1. Buat akun di [Vercel](https://vercel.com).
2. Upload source code ini ke akun GitHub Anda.
3. Di Vercel, pilih **Add New Project**, lalu import repository GitHub tersebut.
4. Buka bagian **Environment Variables** di Vercel, salin semua isi dari `.env.local` Anda ke sana.
5. Klik **Deploy** dan tunggu 1-2 menit. Web Anda sudah online!

---

## 📜 Lisensi & Penggunaan

Source code ini dibeli di bawah **Lisensi Commercial / Resell**. Anda diperbolehkan untuk menggunakan, memodifikasi, dan menjual ulang (resell) aplikasi ini ke klien atau pihak ketiga. Silakan baca file `LICENSE` yang disertakan untuk batasan dan ketentuan hukumnya (Kami tidak bertanggung jawab atas kerugian atau error saat Anda memodifikasi atau menjual ulang aplikasi ini).

---
*Dibuat dengan ❤️ untuk merevolusi pendidikan di era AI.*
