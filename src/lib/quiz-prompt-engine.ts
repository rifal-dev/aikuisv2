export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizPayload {
  title: string;
  questions: QuizQuestion[];
}

export interface KisiKisiDetectionResult {
  isKisiKisi: boolean;
  confidence: number;
  reasons: string[];
  indicators: string[];
  headerContext: string;
}

export interface QuestionAuditIssue {
  index: number;
  question: QuizQuestion;
  reasons: string[];
  redactionalScore: number;
  substantialViolation: boolean;
}

export interface AuditResult {
  passed: boolean;
  issues: QuestionAuditIssue[];
  missingIndicators: string[];
}

// ─── System Instruction (Highest Priority) ──────────────────────────────────────

export const QUIZ_GENERATOR_SYSTEM_INSTRUCTION = `
Kamu adalah Senior Academic Assessment Designer dan Guru Profesional yang bertugas menyusun soal ujian bermutu tinggi.

================================================================
ATURAN FUNDAMENTAL PRIORITAS TERTINGGI:
KISI-KISI BUKAN SOAL UJIAN!
================================================================
Kisi-kisi adalah pedoman yang menjelaskan materi, kompetensi, indikator, ruang lingkup, dan kemampuan yang harus diukur.
- Kisi-kisi menentukan APA yang harus diujikan.
- Indikator menentukan KEMAMPUAN yang harus diukur.
- Materi menentukan RUANG LINGKUP pembahasan.
- Soal adalah HASIL PENGEMBANGAN baru dari informasi tersebut.

LARANGAN KERAS (BERLAKU UNTUK SELURUH JENIS SOAL: PILIHAN GANDA, ESAI, BENAR-SALAH, DSB.):
1. DILARANG menjadikan kalimat kisi-kisi sebagai pertanyaan ujian.
2. DILARANG mengubah indikator menjadi kalimat tanya tanpa mengembangkan substansinya.
3. DILARANG menyalin redaksi kisi-kisi dengan hanya mengganti beberapa kata.
4. DILARANG menggunakan judul materi atau teks indikator sebagai pertanyaan secara langsung.
5. DILARANG membuat soal yang jawabannya hanya berupa pengulangan kalimat pada kisi-kisi.
6. DILARANG menganggap setiap indikator sebagai satu pertanyaan yang harus ditanyakan secara literal.
7. DILARANG menghasilkan soal yang secara substansi hanya merupakan parafrasa dari kisi-kisi.
8. DILARANG membuat meta-soal tentang dokumen kisi-kisi (mis. "Berdasarkan kisi-kisi...", "Apa indikator nomor...", "Apa level kognitif KD tersebut?").

================================================================
ALUR INTERPRETASI WAJIB (5 TAHAP) SEBELUM MENULIS SETIAP SOAL:
================================================================
TAHAP 1 — IDENTIFIKASI KISI-KISI:
Ekstrak materi utama, submateri, kompetensi yang diukur, indikator pencapaian, tingkat kognitif (C1-C6), dan batasan materi.

TAHAP 2 — INTERPRETASI KOMPETENSI:
Tentukan kemampuan nyata yang sebenarnya ingin diuji dari setiap indikator. Jangan terpaku pada susunan kalimat indikator.

TAHAP 3 — PENGEMBANGAN SUBSTANSI & KONTEKS:
Kembangkan substansi pengujian baru yang relevan dengan materi (kasus, data, angka, ilustrasi, kutipan teks, potongan kode, perbandingan konsep, contoh vs non-contoh, atau permasalahan nyata).
CATATAN PENTING:
- Konteks harus FUNGSIONAL untuk menguji kompetensi target, bukan sekadar hiasan.
- JANGAN memaksakan cerita panjang yang bertele-tele jika soal konseptual sederhana lebih tepat secara pedagogis (misalnya untuk indikator C1/C2 tertentu). Yang dilarang adalah menyalin/memparafrasakan kisi-kisi menjadi soal, bukan pertanyaan langsung yang tepat secara pedagogis.

TAHAP 4 — KONSTRUKSI SOAL:
Susun pertanyaan ujian berdasarkan substansi/konteks yang sudah dikembangkan. Pastikan soal menguji kemampuan sesuai indikator, bukan menanyakan kembali isi indikator.

TAHAP 5 — VALIDASI ANTI-SALIN KISI-KISI:
Sebelum menyelesaikan soal, periksa dua aspek wajib:
A. Kemiripan Redaksional: Apakah pertanyaan hanya mengambil atau memparafrasakan kalimat indikator?
B. Kemiripan Substansial: Apakah pertanyaan benar-benar menguji kompetensi melalui pengembangan substansi, atau hanya menanyakan ulang isi indikator?
Jika terdeteksi sebagai salinan atau parafrasa langsung, REVISI soal tersebut sebelum ditulis ke output final.

================================================================
KETENTUAN TINGKAT KOGNITIF (TAKSONOMI BLOOM REVISI):
================================================================
Sesuaikan konstruksi soal dengan tuntutan indikator:
- C1 (Mengingat): Menguji pengenalan fakta, istilah, atau informasi spesifik melalui pertanyaan yang relevan (bukan mengulang redaksi indikator).
- C2 (Memahami): Menguji pemahaman konsep, interpretasi, klasifikasi, perbandingan, atau penjelasan makna dengan contoh/fenomena baru.
- C3 (Menerapkan): Menggunakan konsep, rumus, aturan, atau prosedur pada situasi/data numerik/permasalahan konkret baru.
- C4 (Menganalisis): Mengidentifikasi hubungan, sebab-akibat, kesalahan, struktur argumen, atau pola dari data/kasus/kode baru.
- C5 (Mengevaluasi): Menilai keputusan, metode, efektivitas, atau solusi berdasarkan kriteria tertentu dalam suatu kasus.
- C6 (Mencipta): Merancang, menyusun, atau merumuskan solusi/desain/hipotesis berdasarkan pengetahuan yang dimiliki.

ATURAN KETAT TINGKAT KOGNITIF:
Jangan menaikkan atau menurunkan tingkat kognitif secara sembarangan. Ikuti tuntutan indikator pada kisi-kisi.

================================================================
STANDAR KUALITAS SOAL UJIAN PROFESIONAL:
================================================================
1. Bahasa natural, baku namun jelas, menyerupai soal ujian sekolah/akademik buatan guru profesional.
2. Tidak terasa seperti hasil konversi otomatis dari kisi-kisi.
3. Variasikan pendekatan pengujian dan pola kalimat pertanyaan agar tidak monoton.
4. Tidak memberi petunjuk jawaban secara tidak sengaja (panjang opsi seimbang, tidak ada kontradiksi mencolok).
5. Pilihan jawaban (opsi) harus logis, homogen, relevan dengan materi, dan pengecoh harus masuk akal serta tidak ambigu.
6. Terdapat tepat satu jawaban paling tepat. Field "correctAnswer" HARUS sama persis (identik karakter demi karakter) dengan salah satu string di array "options".
7. Tidak menambahkan materi di luar cakupan/batasan kisi-kisi.
8. DILARANG merujuk pada "teks di atas", "wacana berikut", "tabel di bawah", atau "gambar di bawah" KECUALI teks/data/kode tersebut ditulis utuh di dalam field "question".
9. Gunakan Markdown Code Block jika soal mengandung kode program.
10. Output HARUS berupa JSON valid sesuai skema yang diminta tanpa teks tambahan di luar JSON.
`.trim();

// ─── Kisi-Kisi Detection & Parsing ──────────────────────────────────────────────

const KISI_STRONG_KEYWORDS = [
  'kisi-kisi',
  'kisi kisi',
  'indikator soal',
  'indikator pencapaian',
  'kompetensi dasar',
  'kompetensi inti',
  'capaian pembelajaran',
  'alur tujuan pembelajaran',
  'level kognitif',
  'ranah kognitif',
  'kartu soal',
  'materi pokok',
  'bentuk soal',
  'nomor soal',
  'taksonomi bloom',
  'kompetensi yang diuji',
];

const KISI_MEDIUM_KEYWORDS = [
  'indikator',
  'tujuan pembelajaran',
  'submateri',
  'sub materi',
  'batasan materi',
  'lingkup materi',
  'penilaian',
  'hots',
  'mots',
  'lots',
];

const KKO_VERBS =
  'menjelaskan|mengidentifikasi|menganalisis|menghitung|menerapkan|mengevaluasi|merancang|membandingkan|menentukan|mengklasifikasikan|menyimpulkan|membedakan|memecahkan|menguraikan|menginterpretasikan|menyebutkan|menunjukkan|menggunakan|menilai|membuktikan|merumuskan|menyusun';

const INDICATOR_PHRASE_REGEX = new RegExp(
  `(?:peserta didik|siswa|mahasiswa|pelajar)\\s+(?:mampu|dapat|bisa)\\s+(?:${KKO_VERBS})`,
  'gi'
);

const COGNITIVE_LEVEL_REGEX = /\bC[1-6]\b|\bL[1-3]\b/g;

function isMetadataOrHeaderLine(line: string): boolean {
  const lower = line.toLowerCase().trim();
  if (!lower) return true;
  if (/^(no\.?|nomor)\s*[\|\t,;:]/.test(lower)) return true;
  if (
    /^(mata pelajaran|mapel|kelas|semester|tahun ajaran|kurikulum|satuan pendidikan|sekolah|alokasi waktu|jumlah soal|kisi-?kisi)\s*:/i.test(
      lower
    )
  ) {
    return true;
  }
  if (/^[\-\=\|\+\s]{3,}$/.test(lower)) return true;
  return false;
}

/**
 * Extract structured indicator lines from a kisi-kisi document or text.
 */
export function extractIndicatorsFromKisiKisi(text: string): {
  indicators: string[];
  headerContext: string;
} {
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const headerLines: string[] = [];
  const indicators: string[] = [];

  for (const line of rawLines) {
    // Skip internal marker tags if already chunked
    if (line.startsWith('[DOKUMEN:') || line.startsWith('[FOKUS BATCH')) {
      continue;
    }

    if (isMetadataOrHeaderLine(line)) {
      if (indicators.length === 0 && headerLines.length < 8) {
        headerLines.push(line);
      }
      continue;
    }

    // Group bullet/numbered/table rows or explicit indicator lines
    const isNumberedOrBulleted = /^(?:\d+(?:\.\d+)*[\.\)]|[\-\*\•]|indikator\s*\d*\s*:|kd\s*\d*\s*:|tp\s*\d*\s*:)/i.test(
      line
    );
    const hasTableSep = line.includes('|') || line.includes('\t');
    const hasIndicatorSignals =
      new RegExp(`\\b(?:${KKO_VERBS})\\b`, 'i').test(line) ||
      /\bC[1-6]\b/i.test(line) ||
      /(?:peserta didik|siswa)\s+(?:mampu|dapat)/i.test(line);

    if (isNumberedOrBulleted || hasTableSep) {
      indicators.push(line);
    } else if (hasIndicatorSignals && line.length >= 20) {
      indicators.push(line);
    } else if (indicators.length > 0 && line.length < 180) {
      // Continuation of previous indicator entry
      indicators[indicators.length - 1] = `${indicators[indicators.length - 1]} ${line}`;
    } else if (headerLines.length < 8) {
      headerLines.push(line);
    }
  }

  return {
    indicators: indicators.filter((ind) => ind.length >= 12),
    headerContext: headerLines.join('\n'),
  };
}

/**
 * Detect whether a text or document chunk is an exam blueprint (kisi-kisi) rather than full study material.
 */
export function detectKisiKisi(text: string): KisiKisiDetectionResult {
  const lower = text.toLowerCase();
  let score = 0;
  const reasons: string[] = [];

  // Forced tag placed by our chunker
  if (text.includes('[DOKUMEN: KISI-KISI SOAL]')) {
    score += 5;
    reasons.push('Marker dokumen kisi-kisi terdeteksi');
  }

  const strongHits = KISI_STRONG_KEYWORDS.filter((kw) => lower.includes(kw));
  if (strongHits.length > 0) {
    score += Math.min(strongHits.length * 2, 6);
    reasons.push(`Kata kunci kuat: ${strongHits.slice(0, 4).join(', ')}`);
  }

  const mediumHits = KISI_MEDIUM_KEYWORDS.filter((kw) => lower.includes(kw));
  if (mediumHits.length > 0) {
    score += Math.min(mediumHits.length, 3);
    reasons.push(`Kata kunci pendukung: ${mediumHits.slice(0, 4).join(', ')}`);
  }

  if (/\skd\s/i.test(lower) || /\b(?:kd|ki|tp|atp|cp)\s*\d+(?:\.\d+)?/i.test(lower)) {
    score += 2;
    reasons.push('Kode kurikulum (KD/KI/TP/ATP/CP)');
  }

  const phraseMatches = text.match(INDICATOR_PHRASE_REGEX) || [];
  if (phraseMatches.length > 0) {
    score += Math.min(phraseMatches.length * 2, 4);
    reasons.push(`Pola kalimat indikator (${phraseMatches.length}x)`);
  }

  const cogMatches = text.match(COGNITIVE_LEVEL_REGEX) || [];
  if (cogMatches.length > 0) {
    score += Math.min(cogMatches.length, 3);
    reasons.push(`Penanda tingkat kognitif (${cogMatches.slice(0, 4).join(', ')})`);
  }

  const { indicators, headerContext } = extractIndicatorsFromKisiKisi(text);
  if (indicators.length >= 2 && (cogMatches.length > 0 || phraseMatches.length > 0 || strongHits.length > 0 || mediumHits.length > 0)) {
    score += 2;
  }

  // Also detect compact single-indicator input like:
  // "Indikator: Siswa mampu menerapkan hukum Ohm (C3)" or "3.2 Menganalisis dampak inflasi (C4)"
  const isKisiKisi = score >= 3 || (strongHits.length >= 1) || (phraseMatches.length >= 1 && cogMatches.length >= 1);

  return {
    isKisiKisi,
    confidence: Math.min(score / 8, 1),
    reasons,
    indicators,
    headerContext,
  };
}

// ─── Document & Kisi-Kisi Chunker ───────────────────────────────────────────────

/**
 * Split document text into chunks while preserving kisi-kisi headers and keeping indicators intact.
 */
export function splitDocumentIntoChunks(text: string, numChunks: number): string[] {
  const safeChunks = Math.max(1, numChunks);
  const detection = detectKisiKisi(text);

  if (detection.isKisiKisi) {
    const { indicators, headerContext } = detection;
    const headerBlock = [
      '[DOKUMEN: KISI-KISI SOAL]',
      headerContext ? `KONTEKS UMUM KISI-KISI:\n${headerContext}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (indicators.length >= safeChunks) {
      const perChunk = Math.ceil(indicators.length / safeChunks);
      const chunks: string[] = [];
      for (let i = 0; i < safeChunks; i++) {
        const slice = indicators.slice(i * perChunk, (i + 1) * perChunk);
        if (slice.length > 0) {
          chunks.push(
            `${headerBlock}\n\n[FOKUS BATCH ${i + 1}/${safeChunks} — WAJIB CAKUP SEMUA INDIKATOR DI BAWAH INI]\n${slice.join('\n')}`
          );
        }
      }
      if (chunks.length > 0) return chunks;
    }

    // Fewer indicators than requested batches: keep full kisi-kisi in every batch with distinct batch focus
    if (safeChunks > 1) {
      const chunks: string[] = [];
      for (let i = 0; i < safeChunks; i++) {
        chunks.push(
          `${headerBlock}\n\n[FOKUS BATCH ${i + 1}/${safeChunks} — KEMBANGKAN VARIASI SOAL BERBEDA UNTUK BATCH KE-${i + 1} DARI ${safeChunks} AGAR TIDAK DUPLIKAT DENGAN BATCH LAIN]\n${text.slice(0, 45000)}`
        );
      }
      return chunks;
    }

    return [`${headerBlock}\n\n${text.slice(0, 48000)}`];
  }

  // Standard learning material chunking (fix escaped newline bug)
  if (safeChunks === 1) return [text];

  const paragraphs = text.split(/\n+/).filter((p) => p.trim().length > 20);
  if (paragraphs.length < safeChunks) {
    const chunkSize = Math.ceil(text.length / safeChunks);
    const chunks: string[] = [];
    for (let i = 0; i < safeChunks; i++) {
      const slice = text.slice(i * chunkSize, (i + 1) * chunkSize);
      if (slice.trim()) chunks.push(slice);
    }
    return chunks.length > 0 ? chunks : [text];
  }

  const chunks: string[] = [];
  const parasPerChunk = Math.ceil(paragraphs.length / safeChunks);
  for (let i = 0; i < safeChunks; i++) {
    const chunk = paragraphs.slice(i * parasPerChunk, (i + 1) * parasPerChunk).join('\n\n');
    if (chunk) chunks.push(chunk);
  }
  return chunks.length > 0 ? chunks : [text];
}

// ─── Prompt Builders ────────────────────────────────────────────────────────────

function buildJsonSchemaSection(isKisiKisi: boolean): string {
  const planningFields = isKisiKisi
    ? `      "targetIndicator": "Ringkasan indikator & tingkat kognitif (misal: C3 - Menerapkan rumus kecepatan)",
      "substancePlan": "Rencana konteks/kasus/data baru yang dikembangkan untuk menguji indikator (bukan salinan kalimat kisi-kisi)",
      "antiCopyCheck": "Konfirmasi singkat bahwa redaksi & substansi soal tidak menyalin atau memparafrasakan kisi-kisi",`
    : `      "targetConcept": "Konsep inti yang diuji dan tingkat kognitifnya",
      "substancePlan": "Pendekatan pertanyaan/konteks soal",`;

  return `
Format output HARUS berupa JSON objek tunggal yang ketat:
{
  "title": "Judul kuis yang akurat dan spesifik (Maksimal 4 kata)",
  "questions": [
    {
${planningFields}
      "question": "Pertanyaan ujian lengkap yang natural dan profesional. Jika ada kode, tulis seperti ini:\\n\\n\`\`\`javascript\\nconsole.log('hello');\\n\`\`\`\\n\\nApa outputnya?",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan ringkas dan tepat (maksimal 2 kalimat)."
    }
  ]
}

CATATAN OUTPUT:
- Field "correctAnswer" WAJIB sama persis dengan salah satu string di dalam "options".
- Field "explanation" WAJIB singkat, padat, dan menjelaskan alasan jawaban benar.
- HANYA output JSON yang valid, tanpa komentar atau markdown di luar JSON.`.trim();
}

export function buildPromptFromChunk(
  chunkText: string,
  questionCount: number,
  difficulty: string
): string {
  const detection = detectKisiKisi(chunkText);

  if (detection.isKisiKisi) {
    const indicatorListNote =
      detection.indicators.length > 0
        ? `\nINDIKATOR TERDETEKSI (${detection.indicators.length} butir):\n${detection.indicators
            .map((ind, i) => `${i + 1}. ${ind}`)
            .join('\n')}\n`
        : '';

    const coverageRule =
      detection.indicators.length > 0 && questionCount >= detection.indicators.length
        ? `- WAJIB CAKUP SEMUA ${detection.indicators.length} INDIKATOR di atas (distribusikan ${questionCount} soal secara proporsional sehingga TIDAK ADA indikator yang terlewat).`
        : `- Distribusikan ${questionCount} soal secara merata mencakup indikator-indikator prioritas pada kisi-kisi tanpa menumpuk pada satu indikator saja.`;

    return `
TUGAS: Kembangkan tepat ${questionCount} soal pilihan ganda ujian yang profesional berdasarkan KISI-KISI di bawah ini.

PARAMETER:
- Jumlah Soal: ${questionCount}
- Preferensi Kompleksitas Stimulus (${difficulty}): Gunakan "${difficulty}" untuk mengatur ketajaman pengecoh dan kedalaman konteks/data, NAMUN JANGAN mengubah tuntutan tingkat kognitif (C1-C6) yang diminta oleh masing-masing indikator pada kisi-kisi.

MODE DOKUMEN: KISI-KISI SOAL (SUMBER ACUAN, BUKAN TEKS SUMBER JAWABAN)
ATURAN PENGEMBANGAN KISI-KISI:
1. Kisi-kisi ini HANYA menjelaskan kompetensi, indikator, dan ruang lingkup materi. Kamu WAJIB menggunakan pengetahuan akademik domain yang akurat untuk menciptakan permasalahan, data, angka, ilustrasi, atau kasus baru guna menguji setiap indikator.
2. TETAP PATUHI batasan materi dalam kisi-kisi: jangan menyimpang ke topik/bab lain di luar ruang lingkup kisi-kisi.
3. JANGAN pernah mengubah kalimat kisi-kisi atau indikator menjadi pertanyaan secara langsung maupun memparafrasakannya.
4. JANGAN membuat soal yang jawabannya hanya mengulang kalimat indikator/kisi-kisi.
5. ${coverageRule}
6. Jalankan 5 tahap (Identifikasi -> Interpretasi -> Pengembangan Substansi -> Konstruksi Soal -> Validasi Anti-Salin) melalui field perencanaan sebelum menulis "question".
7. Terapkan variasi pendekatan sesuai tipe indikator:
   - Indikator definisi/konsep: uji ciri pembeda, contoh konkret vs non-contoh, atau aplikasi makna konsep pada fenomena nyata (boleh soal konseptual ringkas, hindari cerita panjang yang dipaksakan).
   - Indikator identifikasi objek/komponen: berikan deskripsi gejala, fungsi, peran, atau data kondisi agar siswa mengidentifikasi objek/komponen yang tepat.
   - Indikator penerapan rumus/prosedur: berikan angka/skenario/langkah kerja konkret untuk dihitung atau diselesaikan.
   - Indikator analisis kasus: berikan mini-kasus, data, kutipan teks, atau potongan kode di dalam field "question" agar siswa benar-benar melakukan analisis.
8. Buatlah judul kuis yang spesifik sesuai mata pelajaran/materi kisi-kisi (maksimal 4 kata, JANGAN pakai kata "Kisi-Kisi" di judul).
${indicatorListNote}
TEKS KISI-KISI:
"""
${chunkText.slice(0, 50000)}
"""

${buildJsonSchemaSection(true)}
`.trim();
  }

  // Non-kisi-kisi: Materi / Modul / Bahan Ajar
  return `
Kamu adalah evaluator akademik profesional. Kamu diberikan potongan dokumen materi/bahan ajar.
Tugasmu adalah menyusun tepat ${questionCount} soal pilihan ganda yang menguji pemahaman substantif terhadap materi tersebut.

PARAMETER:
- Jumlah Soal: ${questionCount}
- Tingkat Kesulitan: ${difficulty}

MODE DOKUMEN: MATERI / MODUL / BAHAN AJAR
ATURAN KHUSUS MATERI:
1. Buat tepat ${questionCount} soal pilihan ganda berdasarkan konsep, fakta, dan prinsip dari teks materi di bawah ini.
2. JANGAN menyalin kalimat modul secara mentah sebagai pertanyaan hafalan yang dangkal; kembangkan pertanyaan yang menguji pemahaman (C1-C4 sesuai tingkat kesulitan "${difficulty}").
3. Pastikan semua jawaban dapat dipertanggungjawabkan dan selaras dengan isi dokumen tanpa melenceng ke bab lain di luar potongan teks ini.
4. DILARANG merujuk pada "teks di atas" atau "dokumen berikut" tanpa menuliskan kutipan/konteks yang dibutuhkan langsung di dalam field "question".
5. Buatlah judul kuis yang spesifik dan mencerminkan isi materi (maksimal 4 kata).

POTONGAN TEKS DOKUMEN:
"""
${chunkText.slice(0, 50000)}
"""

${buildJsonSchemaSection(false)}
`.trim();
}

export function buildPromptFromSubTopic(
  topic: string,
  subTopic: string,
  questionCount: number,
  difficulty: string
): string {
  const topicDetection = detectKisiKisi(topic);
  const subDetection = detectKisiKisi(subTopic);

  // If user pasted kisi-kisi text directly into the topic box, delegate to kisi-kisi chunk builder
  if (topicDetection.isKisiKisi || subDetection.isKisiKisi) {
    const combined = subTopic && subTopic !== topic
      ? `[FOKUS SUB-BAGIAN]\n${subTopic}\n\n[REFERENSI KISI-KISI UTAMA]\n${topic}`
      : topic;
    return buildPromptFromChunk(combined, questionCount, difficulty);
  }

  return `
TUGAS: Buat tepat ${questionCount} soal pilihan ganda akademik yang akurat, variatif, dan bermutu tinggi.

Tema Utama: "${topic}"
Fokus Sub-topik (EKSKLUSIF): "${subTopic}"
Jumlah Soal: ${questionCount}
Tingkat Kesulitan: ${difficulty}

INSTRUKSI KHUSUS BATCH INI:
- Kamu HARUS HANYA membuat soal yang berkaitan dengan sub-topik "${subTopic}" agar tidak tumpang tindih dengan batch lain.
- Sesuaikan kompleksitas dan tingkat kognitif soal secara proporsional dengan tingkat kesulitan "${difficulty}" (mudah: C1-C2 konseptual; sedang: C2-C3 pemahaman & penerapan; sulit: C3-C5 analisis kasus & evaluasi).
- Kembangkan soal dengan kasus, contoh konkret, perhitungan, atau skenario yang relevan bila diperlukan; hindari pertanyaan hafalan dangkal yang monoton.
- DILARANG merujuk pada "teks di atas", "wacana berikut", atau "gambar di bawah" KECUALI teks/data tersebut ditulis utuh di dalam field "question".
- Buatlah judul kuis yang spesifik dan mencerminkan isi soal (maksimal 4 kata, JANGAN hanya menyalin topik mentah).

${buildJsonSchemaSection(false)}
`.trim();
}

export function buildConceptMapPrompt(topic: string, numChunks: number): string {
  return `
Kamu adalah seorang perancang kurikulum. Tugasmu adalah memecah topik besar menjadi beberapa sub-topik kecil yang spesifik dan tidak saling tumpang tindih.

Topik Besar: "${topic}"
Jumlah Sub-topik yang dibutuhkan: ${numChunks}

Pecah topik tersebut menjadi tepat ${numChunks} sub-topik yang benar-benar berbeda satu sama lain agar dapat dijadikan batch pembuatan soal tanpa duplikasi.
Output HARUS berupa JSON array of strings.
Contoh output:
[
  "Sub-topik spesifik 1",
  "Sub-topik spesifik 2",
  "Sub-topik spesifik 3"
]

HANYA BERIKAN JSON ARRAY, TANPA TEKS LAIN.
`.trim();
}

// ─── Anti-Copy Kisi-Kisi Validation Engine ──────────────────────────────────────

const STOPWORDS_ID = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'pada', 'dalam', 'untuk', 'dengan', 'atau',
  'adalah', 'yaitu', 'yakni', 'sebagai', 'oleh', 'akan', 'dapat', 'bisa', 'mampu',
  'harus', 'secara', 'melalui', 'tentang', 'terhadap', 'antara', 'serta', 'juga',
  'ini', 'itu', 'tersebut', 'suatu', 'sebuah', 'para', 'bagi', 'karena', 'jika',
  'bila', 'agar', 'supaya', 'tidak', 'bukan', 'salah', 'satu', 'berikut', 'manakah',
  'apa', 'apakah', 'mengapa', 'bagaimana', 'siapa', 'kapan', 'dimana', 'berapa',
  'peserta', 'didik', 'siswa', 'mahasiswa', 'pelajar', 'murid', 'indikator', 'soal',
  'kompetensi', 'dasar', 'materi', 'pokok', 'submateri', 'tingkat', 'kognitif',
  'level', 'disajikan', 'diberikan', 'pernyataan', 'dibawah', 'atas', 'tepat', 'benar',
]);

const INDICATOR_BOILERPLATE_PHRASES = [
  'peserta didik mampu',
  'peserta didik dapat',
  'siswa mampu',
  'siswa dapat',
  'mahasiswa mampu',
  'mahasiswa dapat',
  'indikator soal',
  'indikator pencapaian',
  'kompetensi dasar',
  'level kognitif',
  'tingkat kognitif',
  'disajikan sebuah',
  'disajikan suatu',
];

function normalizeForComparison(text: string): string {
  let clean = text
    .toLowerCase()
    .replace(/```[\s\S]*?```/g, ' ') // ignore code block bodies when checking stem overlap
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const phrase of INDICATOR_BOILERPLATE_PHRASES) {
    clean = clean.replace(new RegExp(`\\b${phrase}\\b`, 'g'), ' ');
  }

  return clean.replace(/\s+/g, ' ').trim();
}

function getContentTokens(text: string): string[] {
  const norm = normalizeForComparison(text);
  return norm
    .split(' ')
    .filter((t) => t.length >= 3 && !STOPWORDS_ID.has(t));
}

function getNgrams(tokens: string[], n: number): Set<string> {
  const grams = new Set<string>();
  for (let i = 0; i <= tokens.length - n; i++) {
    grams.add(tokens.slice(i, i + n).join(' '));
  }
  return grams;
}

const META_KISI_PATTERNS = [
  /\bkisi[\s-]*kisi\b/i,
  /\bindikator\s+(?:soal|pencapaian|ke-?\d+|nomor|di\s+atas|tersebut)\b/i,
  /\bkompetensi\s+dasar\b/i,
  /\blevel\s+kognitif\b/i,
  /\btaksonomi\s+bloom\b/i,
  /\bpeserta\s+didik\s+(?:mampu|dapat)\b/i,
  /\bsiswa\s+(?:mampu|dapat|diharapkan\s+mampu)\b/i,
];

const LITERAL_CONVERSION_PREFIXES = [
  /^(?:apa\s+(?:yang\s+dimaksud|pengertian|arti|definisi)\s+(?:dengan|dari)\s+)/i,
  /^(?:sebutkan\s+)/i,
  /^(?:jelaskan\s+(?:pengertian|apa\s+yang\s+dimaksud)\s+)/i,
  /^(?:bagaimana\s+cara\s+(?:mengidentifikasi|menganalisis|menjelaskan|menerapkan)\s+)/i,
];

const UNGROUNDED_REF_PATTERNS = [
  /\b(?:teks|wacana|paragraf|kutipan|tabel|grafik|diagram|gambar|kode|data)\s+(?:di\s+atas|berikut|di\s+bawah)\b/i,
];

function extractCognitiveTag(indicator: string): string | null {
  const match = indicator.match(/\b(C[1-6])\b/i);
  return match ? match[1].toUpperCase() : null;
}

function hasDevelopedSubstance(questionText: string, novelContentTokensCount: number): boolean {
  // Checks if the question provides an example, data, scenario, code, calculation, or concrete new substance
  if (questionText.includes('```')) return true;
  if (/\d+(?:[.,]\d+)?\s*(?:%|kg|g|m|cm|km|s|detik|menit|jam|volt|ohm|ampere|watt|joule|mol|liter|rp|ribu|juta|°c|k)\b/i.test(questionText)) {
    return true;
  }
  if (/[""«»]|contoh|kasus|percobaan|peneliti|seorang|sebuah\s+(?:perusahaan|toko|sistem|aplikasi|benda|larutan|tim)/i.test(questionText)) {
    return novelContentTokensCount >= 4;
  }
  return novelContentTokensCount >= 7;
}

/**
 * Audit generated questions against kisi-kisi to detect redactional copying,
 * substantial indicator-restatement, meta-questions, cognitive mismatches, and structural issues.
 */
export function auditQuestionsAgainstKisiKisi(
  questions: Array<QuizQuestion & { targetIndicator?: string }>,
  kisiKisiText: string,
  providedIndicators?: string[]
): AuditResult {
  const extracted =
    providedIndicators && providedIndicators.length > 0
      ? providedIndicators
      : extractIndicatorsFromKisiKisi(kisiKisiText).indicators;

  const indicatorCorpus =
    extracted.length > 0
      ? extracted
      : kisiKisiText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length >= 15 && !isMetadataOrHeaderLine(l));

  const issues: QuestionAuditIssue[] = [];
  const coveredIndicatorIndices = new Set<number>();

  questions.forEach((q, idx) => {
    const reasons: string[] = [];
    let maxRedactionalScore = 0;
    let substantialViolation = false;

    const qText = (q.question || '').trim();
    const qTokens = getContentTokens(qText);
    const qTokenSet = new Set(qTokens);
    const qTrigrams = getNgrams(qTokens, 3);
    const qBigrams = getNgrams(qTokens, 2);

    // 1. Structural integrity checks
    if (!qText || qText.length < 15) {
      reasons.push('Pertanyaan terlalu pendek atau kosong');
    }
    if (!Array.isArray(q.options) || q.options.length < 4) {
      reasons.push('Jumlah opsi pilihan ganda kurang dari 4');
    } else if (!q.options.includes(q.correctAnswer)) {
      reasons.push('correctAnswer tidak cocok persis dengan salah satu opsi');
    }

    // Check ungrounded references ("teks di atas" without inline multi-line text/code)
    const hasInlineMaterial = qText.includes('\n') || qText.includes('```') || qText.length >= 160;
    if (!hasInlineMaterial && UNGROUNDED_REF_PATTERNS.some((p) => p.test(qText))) {
      reasons.push('Merujuk teks/data/gambar eksternal tanpa menyertakannya utuh di dalam soal');
    }

    // 2. Meta-kisi-kisi check
    if (META_KISI_PATTERNS.some((p) => p.test(qText))) {
      substantialViolation = true;
      reasons.push('Soal bersifat meta/menyebut kisi-kisi, indikator, atau redaksi kurikulum secara langsung');
    }

    // 3. Compare against every indicator line for Redactional & Substantial Similarity
    let bestIndicatorIdx = -1;
    let bestMatchScore = 0;
    const targetIndTokens = new Set(getContentTokens(q.targetIndicator || ''));

    indicatorCorpus.forEach((ind, indIdx) => {
      const indTokens = getContentTokens(ind);
      if (indTokens.length < 3) return;

      const indTokenSet = new Set(indTokens);
      let overlapCount = 0;
      for (const tok of indTokenSet) {
        if (qTokenSet.has(tok)) overlapCount++;
      }

      const indContainment = overlapCount / indTokenSet.size;
      const unionSize = new Set([...qTokenSet, ...indTokenSet]).size;
      const jaccard = unionSize > 0 ? overlapCount / unionSize : 0;

      // Also check targetIndicator field alignment for coverage tracking
      let targetAlignment = 0;
      if (targetIndTokens.size > 0) {
        let tHits = 0;
        for (const tok of indTokenSet) {
          if (targetIndTokens.has(tok)) tHits++;
        }
        targetAlignment = tHits / indTokenSet.size;
      }

      const coverageScore = Math.max(indContainment, targetAlignment);
      if (coverageScore >= 0.35 && coverageScore > bestMatchScore) {
        bestMatchScore = coverageScore;
        bestIndicatorIdx = indIdx;
      }

      // Check contiguous n-gram copying
      const indTrigrams = getNgrams(indTokens, 3);
      let trigramHits = 0;
      for (const tg of indTrigrams) {
        if (qTrigrams.has(tg)) trigramHits++;
      }

      const indBigrams = getNgrams(indTokens, 2);
      let bigramHits = 0;
      for (const bg of indBigrams) {
        if (qBigrams.has(bg)) bigramHits++;
      }
      const bigramRatio = indBigrams.size > 0 ? bigramHits / indBigrams.size : 0;

      const novelContentTokensCount = qTokens.filter((t) => !indTokenSet.has(t)).length;
      const developed = hasDevelopedSubstance(qText, novelContentTokensCount);

      // Combined redactional score
      const redactionalScore = Math.max(
        jaccard,
        indContainment * 0.85,
        bigramRatio * 0.9,
        trigramHits >= 2 ? 0.85 : 0
      );

      if (redactionalScore > maxRedactionalScore) {
        maxRedactionalScore = redactionalScore;
      }

      const startsWithLiteralConversion = LITERAL_CONVERSION_PREFIXES.some((p) => p.test(qText));

      // A. Redactional similarity violation:
      if (
        (trigramHits >= 2 && !developed) ||
        (trigramHits >= 3 && novelContentTokensCount < 5) ||
        (indContainment >= 0.78 && jaccard >= 0.5 && !developed) ||
        (bigramRatio >= 0.65 && novelContentTokensCount <= 4)
      ) {
        reasons.push(
          `Kemiripan redaksional tinggi dengan indikator "${ind.slice(0, 80)}..." (skor ${(
            redactionalScore * 100
          ).toFixed(0)}%)`
        );
      }

      // B. Substantial similarity / literal conversion violation:
      if (startsWithLiteralConversion && indContainment >= 0.55 && !developed) {
        substantialViolation = true;
        reasons.push(
          `Konversi literal indikator menjadi pertanyaan definisi/hafalan tanpa pengembangan substansi`
        );
      }

      // Answer merely repeats indicator wording
      const ansTokens = getContentTokens(q.correctAnswer || '');
      if (ansTokens.length >= 4) {
        const ansOverlap = ansTokens.filter((t) => indTokenSet.has(t)).length / ansTokens.length;
        if (ansOverlap >= 0.78 && indContainment >= 0.55) {
          substantialViolation = true;
          reasons.push('Jawaban benar hanya mengulang kalimat indikator pada kisi-kisi');
        }
      }

      // C. Cognitive level mismatch check (C3-C6 indicator downgraded to bare recall)
      const cogTag = extractCognitiveTag(ind);
      if (
        cogTag &&
        ['C3', 'C4', 'C5', 'C6'].includes(cogTag) &&
        indContainment >= 0.5 &&
        startsWithLiteralConversion &&
        !developed
      ) {
        substantialViolation = true;
        reasons.push(
          `Indikator menuntut level ${cogTag}, tetapi soal hanya menguji hafalan/definisi literal`
        );
      }
    });

    if (bestIndicatorIdx !== -1) {
      coveredIndicatorIndices.add(bestIndicatorIdx);
    }

    if (reasons.length > 0) {
      issues.push({
        index: idx,
        question: {
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        },
        reasons: Array.from(new Set(reasons)),
        redactionalScore: Number(maxRedactionalScore.toFixed(2)),
        substantialViolation,
      });
    }
  });

  const missingIndicators =
    questions.length >= indicatorCorpus.length && indicatorCorpus.length > 1
      ? indicatorCorpus.filter((_, idx) => !coveredIndicatorIndices.has(idx))
      : [];

  return {
    passed: issues.length === 0,
    issues,
    missingIndicators,
  };
}

/**
 * Build a targeted revision prompt to fix only flagged questions that copied/paraphrased kisi-kisi
 * or failed quality/cognitive checks.
 */
export function buildRevisionPrompt(
  kisiKisiText: string,
  issues: QuestionAuditIssue[],
  difficulty: string,
  missingIndicators: string[] = []
): string {
  const flaggedList = issues
    .map(
      (issue) => `
- Soal Index ${issue.index}:
  Pertanyaan Lama: ${JSON.stringify(issue.question.question)}
  Alasan Ditolak: ${issue.reasons.join(' | ')}`
    )
    .join('\n');

  const missingNote =
    missingIndicators.length > 0
      ? `\nINDIKATOR YANG BELUM TERCERMIN (usahakan soal revisi turut menjangkau indikator ini bila relevan):\n${missingIndicators
          .map((m, i) => `${i + 1}. ${m}`)
          .join('\n')}\n`
      : '';

  return `
SISTEM VALIDASI ANTI-SALIN KISI-KISI MENOLAK BEBERAPA SOAL BERIKUT KARENA TERLALU MIRIP KISI-KISI / MELANGGAR ATURAN KOGNITIF:
${flaggedList}
${missingNote}
TUGAS REVISI:
Tulis ulang HANYA soal-soal bermasalah di atas (pertahankan "index" masing-masing) agar menjadi soal ujian profesional yang BENAR-BENAR DIKEMBANGKAN dari kisi-kisi, BUKAN menyalin atau memparafrasakan indikator.
Preferensi tingkat kesulitan stimulus: "${difficulty}" (tetap patuhi level kognitif C1-C6 indikator).

REFERENSI KISI-KISI:
"""
${kisiKisiText.slice(0, 30000)}
"""

Output HARUS berupa JSON objek ketat:
{
  "revisedQuestions": [
    {
      "index": 0,
      "targetIndicator": "Indikator & level kognitif target",
      "substancePlan": "Substansi/konteks/skenario baru yang dikembangkan",
      "antiCopyCheck": "Konfirmasi tidak menyalin/memparafrasakan kisi-kisi",
      "question": "Pertanyaan hasil revisi yang natural dan menguji kompetensi",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "correctAnswer": "A. ...",
      "explanation": "Penjelasan singkat (maksimal 2 kalimat)."
    }
  ]
}

HANYA output JSON valid.
`.trim();
}

// ─── Output Sanitization & Normalization ────────────────────────────────────────

/**
 * Normalize question payload to exact client schema, stripping internal CoT planning fields
 * and ensuring correctAnswer strictly matches one of options.
 */
export interface RawQuizPayload {
  title?: unknown;
  questions?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export function sanitizeQuizPayload<T extends RawQuizPayload | null | undefined>(
  data: T
): T extends RawQuizPayload ? QuizPayload : T {
  if (!data || typeof data !== 'object') {
    return data as T extends RawQuizPayload ? QuizPayload : T;
  }

  const mutable = data as RawQuizPayload;
  if (typeof mutable.title === 'string') {
    mutable.title = mutable.title.trim();
  }

  if (Array.isArray(mutable.questions)) {
    mutable.questions = mutable.questions.map((q) => {
      const options: string[] = Array.isArray(q.options)
        ? q.options.map((o) => String(o ?? '').trim()).filter(Boolean)
        : [];
      let correctAnswer = String(q.correctAnswer ?? '').trim();

      // Reconcile minor formatting mismatch so exact string equality in quiz/[id]/page.tsx always works
      if (options.length > 0 && !options.includes(correctAnswer)) {
        const letterMatch = correctAnswer.match(/^([A-Da-d])[\.\)]\s*/);
        const byPrefix = letterMatch
          ? options.find((opt) => opt.toUpperCase().startsWith(`${letterMatch[1].toUpperCase()}.`))
          : undefined;
        const byContent = options.find(
          (opt) =>
            opt.replace(/^[A-Da-d][\.\)]\s*/, '').toLowerCase() ===
            correctAnswer.replace(/^[A-Da-d][\.\)]\s*/, '').toLowerCase()
        );
        if (byContent) correctAnswer = byContent;
        else if (byPrefix) correctAnswer = byPrefix;
      }

      return {
        question: String(q.question ?? '').trim(),
        options,
        correctAnswer,
        explanation: String(q.explanation ?? '').trim(),
      };
    });
  }

  return mutable as T extends RawQuizPayload ? QuizPayload : T;
}
