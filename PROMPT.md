# TASK: AUDIT AND REFACTOR PROMPT ENGINEERING SISTEM GENERATOR SOAL AIKUIS

Anda bertindak sebagai Senior AI Engineer, Prompt Engineer, dan Software Architect yang bertanggung jawab memperbaiki sistem prompt engineering pada project AIKUIS.

Tugas Anda adalah melakukan audit terhadap seluruh mekanisme prompt engineering yang digunakan oleh fitur AI Question Generator, kemudian memperbaiki instruksi AI agar mampu menghasilkan soal ujian yang benar-benar dikembangkan berdasarkan kisi-kisi, bukan menyalin atau menjadikan kisi-kisi sebagai soal.

PENTING: Ini adalah tugas modifikasi sistem prompt engineering pada project yang sudah ada. Bukan tugas untuk membuat soal secara langsung, bukan membuat prompt contoh secara terpisah, dan bukan sekadar memberikan rekomendasi perbaikan.

Anda harus memeriksa implementasi yang sudah ada dan melakukan perubahan langsung pada bagian yang relevan.

---

## 1. MASALAH UTAMA YANG HARUS DISELESAIKAN

Saat ini AIKUIS memiliki masalah dalam menginterpretasikan kisi-kisi soal.

Ketika pengguna memberikan dokumen atau teks kisi-kisi, AI justru cenderung:
- Mengubah kalimat kisi-kisi menjadi pertanyaan secara langsung.
- Mengambil indikator soal sebagai pertanyaan ujian.
- Menyalin struktur dan redaksi kisi-kisi.
- Menghasilkan soal yang hanya menguji kemampuan menghafal isi kisi-kisi.
- Tidak mengembangkan konteks, skenario, maupun permasalahan baru berdasarkan indikator yang diberikan.

Perilaku tersebut merupakan kesalahan fundamental dalam proses pembuatan soal.

**Akar masalah yang harus diperbaiki adalah cara AI menginterpretasikan fungsi kisi-kisi dalam proses generasi soal.**

## 2. ATURAN FUNDAMENTAL: KISI-KISI HANYA SEBAGAI ACUAN

Terapkan aturan ini sebagai instruksi prioritas tertinggi dalam system prompt generator soal.

KISI-KISI BUKAN SOAL UJIAN.

Kisi-kisi merupakan pedoman yang menjelaskan materi, kompetensi, indikator, ruang lingkup, dan kemampuan yang harus diukur melalui soal.

AI harus memahami bahwa:

- Kisi-kisi menentukan APA yang harus diujikan.
- Indikator menentukan KEMAMPUAN yang harus diukur.
- Materi menentukan RUANG LINGKUP pembahasan.
- Soal merupakan HASIL PENGEMBANGAN dari informasi tersebut.

AI DILARANG KERAS:
1. Menjadikan kalimat kisi-kisi sebagai pertanyaan ujian.
2. Mengubah indikator menjadi kalimat tanya tanpa mengembangkan substansinya.
3. Menyalin redaksi kisi-kisi dengan hanya mengganti beberapa kata.
4. Menggunakan judul materi atau indikator sebagai pertanyaan secara langsung.
5. Membuat soal yang jawabannya hanya berupa pengulangan kalimat pada kisi-kisi.
6. Menganggap setiap indikator sebagai satu pertanyaan yang harus ditanyakan secara literal.
7. Menghasilkan soal yang secara substansi hanya merupakan parafrasa dari kisi-kisi.

Larangan ini berlaku untuk seluruh jenis soal, termasuk pilihan ganda, essay, benar-salah, dan bentuk soal lainnya.

## 3. WAJIB MENGEMBANGKAN SOAL DARI INDIKATOR

AI harus melakukan proses interpretasi sebelum menghasilkan setiap soal.

Gunakan alur berikut:

TAHAP 1 — IDENTIFIKASI KISI-KISI

Ekstrak dan pahami:
- Materi utama.
- Submateri.
- Kompetensi yang diukur.
- Indikator pencapaian.
- Tingkat kognitif.
- Batasan materi.

TAHAP 2 — INTERPRETASI KOMPETENSI

Tentukan kemampuan apa yang sebenarnya ingin diuji dari setiap indikator.

Jangan terpaku pada susunan kalimat indikator.

TAHAP 3 — PENGEMBANGAN KONTEKS

Ciptakan situasi, kasus, ilustrasi, data, permasalahan, atau skenario baru yang relevan dengan materi.

Konteks harus membantu menguji kompetensi yang ditargetkan, bukan sekadar menjadi hiasan dalam pertanyaan.

TAHAP 4 — KONSTRUKSI SOAL

Buat pertanyaan ujian berdasarkan konteks yang sudah dikembangkan.

Pastikan pertanyaan menguji kemampuan sesuai indikator, bukan menanyakan kembali isi indikator.

TAHAP 5 — VALIDASI

Periksa apakah soal:
- Relevan dengan kisi-kisi.
- Memiliki substansi yang dikembangkan.
- Tidak menyalin atau memparafrasakan indikator.
- Sesuai tingkat kognitif.
- Memiliki jawaban yang benar dan dapat dipertanggungjawabkan.

## 4. KETENTUAN TINGKAT KOGNITIF

Jangan membuat seluruh soal hanya berupa pertanyaan definisi atau hafalan.

Sesuaikan konstruksi soal dengan kemampuan yang ditargetkan:

- C1 (Mengingat): Menguji pengenalan fakta atau informasi melalui pertanyaan yang relevan.
- C2 (Memahami): Menguji pemahaman konsep, interpretasi, atau penjelasan.
- C3 (Menerapkan): Menggunakan konsep untuk menyelesaikan permasalahan.
- C4 (Menganalisis): Mengidentifikasi hubungan, sebab-akibat, kesalahan, atau pola.
- C5 (Mengevaluasi): Menilai keputusan, metode, atau solusi berdasarkan kriteria.
- C6 (Mencipta): Merancang atau menghasilkan solusi berdasarkan pengetahuan yang dimiliki.

Jangan menaikkan atau menurunkan tingkat kognitif secara sembarangan. Ikuti tuntutan indikator dalam kisi-kisi.

## 5. STANDAR KUALITAS SOAL UJIAN

Soal yang dihasilkan harus menyerupai soal ujian sekolah yang disusun oleh guru profesional.

Ketentuannya:
- Menggunakan bahasa yang natural dan jelas.
- Memiliki struktur pertanyaan yang baik.
- Tidak terasa seperti hasil konversi otomatis dari kisi-kisi.
- Menggunakan variasi konteks dan pendekatan pengujian.
- Tidak mengulang pola pertanyaan secara monoton.
- Tidak memberikan petunjuk jawaban secara tidak sengaja.
- Pilihan jawaban harus logis, relevan, dan tidak ambigu.
- Memiliki satu jawaban paling tepat untuk soal pilihan ganda.
- Tidak menambahkan materi di luar cakupan kisi-kisi.

## 6. WAJIB MEMBUAT SISTEM VALIDASI ANTI-SALIN KISI-KISI

Implementasikan mekanisme validasi pada prompt engineering untuk mendeteksi soal yang terlalu mirip dengan kisi-kisi.

Validasi harus memeriksa dua aspek:

A. Kemiripan redaksional:
Apakah pertanyaan hanya mengambil atau memparafrasakan kalimat indikator?

B. Kemiripan substansial:
Apakah pertanyaan benar-benar menguji kompetensi melalui pengembangan soal, atau hanya menanyakan ulang isi indikator?

Jika soal terdeteksi sebagai hasil salinan atau parafrasa langsung, AI harus merevisi soal tersebut sebelum hasil ditampilkan.

PENTING:
Jangan menggunakan aturan bahwa setiap soal wajib memiliki konteks cerita panjang. Soal konseptual sederhana tetap diperbolehkan jika sesuai dengan indikator. Yang dilarang adalah menyalin kisi-kisi menjadi soal, bukan penggunaan pertanyaan langsung yang memang tepat secara pedagogis.

## 7. JANGAN MERUSAK FITUR YANG SUDAH ADA

Sebelum melakukan perubahan:
1. Audit struktur project AIKUIS.
2. Temukan seluruh system prompt, user prompt, template prompt, dan instruksi AI yang berhubungan dengan pembuatan soal.
3. Periksa apakah terdapat prompt yang saling bertentangan.
4. Identifikasi apakah prompt yang bermasalah berasal dari backend, frontend, template, atau proses penyusunan prompt dinamis.

Saat melakukan perubahan:
- Pertahankan arsitektur project yang sudah ada.
- Jangan menghapus fitur yang tidak berkaitan.
- Jangan mengubah desain UI/UX tanpa alasan teknis yang kuat.
- Pertahankan integrasi API dan konfigurasi model.
- Jangan mengubah format output yang dibutuhkan fitur lain.
- Pastikan instruksi baru tetap kompatibel dengan seluruh jenis soal yang didukung AIKUIS.

## 8. TESTING DAN VERIFIKASI

Setelah refactoring selesai, lakukan pengujian menggunakan beberapa skenario kisi-kisi.

Minimal uji:
1. Kisi-kisi berupa definisi konsep.
2. Kisi-kisi berupa identifikasi objek atau komponen.
3. Kisi-kisi berupa penerapan rumus atau prosedur.
4. Kisi-kisi berupa analisis kasus.
5. Kisi-kisi dengan beberapa indikator dalam satu materi.

Gunakan contoh kisi-kisi yang sama untuk membandingkan perilaku sebelum dan sesudah perubahan.

Kriteria keberhasilan:
- AI tidak lagi mengubah indikator menjadi pertanyaan secara langsung.
- Soal tetap relevan dengan kompetensi yang diminta.
- Soal memiliki pengembangan substansi yang sesuai.
- Tidak ada indikator yang terlewat.
- Tidak terjadi penyimpangan materi.
- Kualitas soal menyerupai soal ujian sesungguhnya.

## 9. LAPORAN HASIL PEKERJAAN

Setelah implementasi selesai, berikan laporan yang menjelaskan:

1. Penyebab utama masalah prompt engineering sebelumnya.
2. File atau bagian project yang mengalami perubahan.
3. Instruksi prompt yang diperbaiki.
4. Mekanisme validasi yang ditambahkan.
5. Hasil pengujian sebelum dan sesudah perubahan.
6. Potensi masalah yang masih perlu diperhatikan.

Jangan hanya memberikan saran atau menampilkan prompt baru tanpa mengimplementasikannya.

**DEFINISI KEBERHASILAN: AIKUIS HARUS MAMPU MENGGUNAKAN KISI-KISI SEBAGAI SUMBER ACUAN UNTUK MENGEMBANGKAN SOAL UJIAN BARU, BUKAN MENJADIKAN KISI-KISI ITU SENDIRI SEBAGAI SOAL.**

Lakukan audit, implementasi, dan pengujian secara langsung pada project yang tersedia.