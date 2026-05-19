import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_TEXT_CHARS = 50000;

// ─── Prompt Builder ──────────────────────────────────────────────────────────

function buildPromptFromTopic(topic: string, questionCount: number, difficulty: string): string {
  return `
Kamu adalah seorang guru dan pembuat soal kuis akademik yang sangat profesional.
Tugasmu adalah membuat kuis pilihan ganda yang akurat dan berbobot berdasarkan topik yang diminta.

Topik Permintaan: "${topic}"
Jumlah Soal: ${questionCount}
Tingkat Kesulitan: ${difficulty}

INSTRUKSI KHUSUS BERDASARKAN TOPIK:
- Jika topik yang diminta bersifat umum (contoh: "materi bahasa indonesia kelas 11", "matematika kelas 11"), kamu harus memilih sub-materi inti dari kurikulum standar materi tersebut secara spesifik dan membuat soal yang menguji pemahaman konsep secara mendalam.
- Jika topik spesifik (contoh: "Sejarah Kerajaan Majapahit"), buat soal detail terkait sejarah tersebut.
- Pastikan tingkat kognitif soal disesuaikan dengan tingkat kesulitan "${difficulty}".

ATURAN MUTLAK (WAJIB DIPATUHI):
1. DILARANG KERAS membuat soal yang merujuk pada "teks di atas", "wacana berikut", "gambar di bawah", atau "puisi tersebut" KECUALI kamu BENAR-BENAR menuliskan teks/wacana/puisi tersebut secara utuh di dalam teks "question".
2. Jika soal membutuhkan teks bacaan (misalnya soal Bahasa Indonesia/Inggris yang menguji literasi/analisis), tuliskan paragraf atau kutipan teksnya langsung di awal field "question", baru diikuti pertanyaannya.
3. Semua pilihan jawaban harus logis dan tidak terlalu mudah ditebak (pengecoh harus bagus).
4. Buatlah judul kuis yang sangat spesifik dan mencerminkan isi soal, JANGAN hanya menyalin topik secara mentah.

Format output HARUS berupa JSON objek tunggal yang ketat:
{
  "title": "Judul kuis yang akurat dan spesifik (Maksimal 8 kata)",
  "questions": [
    {
      "question": "Pertanyaan lengkap. (Jika butuh teks rujukan, masukkan teksnya di sini sebelum pertanyaannya)",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan detail mengapa A benar dan yang lain salah."
    }
  ]
}

Jangan berikan teks tambahan apapun selain JSON tersebut. Pastikan JSON valid.
  `.trim();
}

function buildPromptFromDocument(
  docText: string,
  fileName: string,
  questionCount: number,
  difficulty: string
): string {
  // Deteksi otomatis jenis dokumen berdasarkan konten
  const lowerText = docText.toLowerCase();
  const isKisiKisi =
    lowerText.includes('kisi-kisi') ||
    lowerText.includes('kisi kisi') ||
    lowerText.includes('indikator soal') ||
    lowerText.includes('kompetensi dasar') ||
    lowerText.includes(' kd ') ||
    lowerText.includes('indikator pencapaian') ||
    lowerText.includes('level kognitif') ||
    lowerText.includes('bentuk soal');

  const docTypeInstruction = isKisiKisi
    ? `JENIS DOKUMEN TERDETEKSI: KISI-KISI SOAL

INSTRUKSI KHUSUS KISI-KISI:
- Buat soal pilihan ganda yang MENGUKUR kompetensi setiap indikator yang ada dalam kisi-kisi.
- JANGAN membuat soal tentang "apa itu kisi-kisi" atau "sebutkan indikator nomor sekian".
- Fokus pada UJI PEMAHAMAN SISWA terhadap materi yang menjadi acuan setiap indikator.
- Jika indikator menyebut topik tertentu (misal: "menganalisis ciri cerpen"), buat soal yang benar-benar menguji kemampuan analisis tersebut, lengkap dengan teks/kutipan yang dibutuhkan di dalam soal.
- Setiap soal harus mencerminkan salah satu indikator dari kisi-kisi.`
    : `JENIS DOKUMEN TERDETEKSI: MATERI / MODUL / BAHAN AJAR

INSTRUKSI KHUSUS MATERI:
- Buat soal berdasarkan konsep, fakta, dan pemahaman dari isi materi yang diberikan.
- Variasikan tingkat kognitif (C1 ingatan, C2 pemahaman, C3 aplikasi) sesuai tingkat kesulitan "${difficulty}".
- SEMUA jawaban harus bisa ditemukan atau disimpulkan langsung dari teks dokumen.
- Jangan membuat soal yang menjebak atau melenceng dari isi dokumen.
- Jika butuh kutipan teks sebagai konteks soal, masukkan potongan teks tersebut ke dalam field "question".`;

  return `
Kamu adalah evaluator akademik profesional. Kamu diberikan isi dari dokumen pendidikan berikut:

Nama File: "${fileName}"
Jumlah Soal yang Diminta: ${questionCount}
Tingkat Kesulitan: ${difficulty}

---
${docTypeInstruction}
---

ATURAN UMUM (WAJIB DIPATUHI):
1. Buat tepat ${questionCount} soal pilihan ganda.
2. Setiap soal HARUS bisa dijawab berdasarkan isi dokumen di bawah ini.
3. JANGAN membuat soal dari pengetahuan umum di luar dokumen.
4. JANGAN membuat pertanyaan "Berdasarkan dokumen di atas..." tanpa menyertakan kutipannya langsung di field "question".
5. Pilihan jawaban harus masuk akal dan tidak terlalu mudah ditebak.
6. Buat judul kuis yang spesifik berdasarkan isi dokumen (bukan nama file).

ISI DOKUMEN:
"""
${docText.slice(0, MAX_TEXT_CHARS)}
"""

Format output HARUS berupa JSON objek tunggal yang ketat. JANGAN tambahkan teks apapun di luar JSON:
{
  "title": "Judul kuis spesifik berdasarkan isi dokumen (Maksimal 8 kata)",
  "questions": [
    {
      "question": "Pertanyaan lengkap. Sertakan kutipan teks jika soal merujuk pada bagian tertentu.",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan mengapa ini benar, merujuk pada isi dokumen."
    }
  ]
}
  `.trim();
}

// ─── Document Parser ──────────────────────────────────────────────────────────

async function parseDocument(buffer: Buffer, fileName: string): Promise<string> {
  if (typeof global !== 'undefined' && typeof (global as any).DOMMatrix === 'undefined') {
    (global as any).DOMMatrix = class DOMMatrix { constructor() {} };
  }

  const ext = fileName.split('.').pop()?.toLowerCase();

  if (ext === 'txt') {
    return buffer.toString('utf-8');
  }

  if (ext === 'pdf') {
    const pdfParseModule = require('pdf-parse');
    let pdfParseFunc = typeof pdfParseModule === 'function' ? pdfParseModule : 
                       (pdfParseModule.default || pdfParseModule.PDFParse);

    if (typeof pdfParseFunc !== 'function') {
      throw new Error(`Gagal memuat parser PDF. Module tipe: ${typeof pdfParseModule}`);
    }

    const data = await pdfParseFunc(buffer);
    return data.text;
  }

  if (ext === 'docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error(`Format file .${ext} tidak didukung. Gunakan PDF, DOCX, atau TXT.`);
}

// ─── Security: Auth, Rate Limit, Validation ─────────────────────────────────

import { adminAuth } from '@/lib/firebase-admin';
import { checkRateLimit } from '@/lib/rate-limiter';

const ALLOWED_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://aikuis-juaravibecoding.web.app',
  'https://aikuis-juaravibecoding.firebaseapp.com',
  'https://aikuis-325181661037.asia-southeast2.run.app',
];

function sanitizeModel(model: string | undefined): string {
  if (model && ALLOWED_MODELS.includes(model)) return model;
  return 'gemini-2.5-flash'; // fallback
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '').trim();
}

function sanitizeQuizData(data: any): any {
  if (!data) return data;
  if (data.title) data.title = stripHtml(data.title);
  if (data.questions && Array.isArray(data.questions)) {
    data.questions = data.questions.map((q: any) => ({
      question: stripHtml(q.question || ''),
      options: (q.options || []).map((o: string) => stripHtml(o)),
      correctAnswer: stripHtml(q.correctAnswer || ''),
      explanation: stripHtml(q.explanation || ''),
    }));
  }
  return data;
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const requestStart = Date.now();
  let userId = 'unknown';

  try {
    // ── Security: API Key Check ────────────────────────────────────────────
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Layanan AI belum dikonfigurasi.' },
        { status: 500 }
      );
    }

    // ── Security: CSRF / Origin Check ──────────────────────────────────────
    const origin = req.headers.get('origin') || '';
    if (origin && !ALLOWED_ORIGINS.some(o => origin.startsWith(o))) {
      console.warn(`[SECURITY] Blocked request from unauthorized origin: ${origin}`);
      return NextResponse.json(
        { error: 'Akses ditolak.' },
        { status: 403 }
      );
    }

    // ── Security: Auth Verification ────────────────────────────────────────
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    if (!token) {
      return NextResponse.json(
        { error: 'Kamu harus login dulu untuk membuat kuis.' },
        { status: 401 }
      );
    }

    try {
      const decoded = await adminAuth.verifyIdToken(token);
      userId = decoded.uid;
    } catch (authErr) {
      console.warn(`[SECURITY] Invalid auth token attempt`);
      return NextResponse.json(
        { error: 'Sesi login sudah habis. Silakan login ulang.' },
        { status: 401 }
      );
    }

    // ── Security: Rate Limiting ────────────────────────────────────────────
    const rateCheck = checkRateLimit(userId);
    if (!rateCheck.allowed) {
      const retrySeconds = Math.ceil(rateCheck.retryAfterMs / 1000);
      console.warn(`[RATE_LIMIT] User ${userId} exceeded rate limit. Retry in ${retrySeconds}s`);
      return NextResponse.json(
        { error: `Kamu terlalu sering membuat kuis. Tunggu ${retrySeconds} detik lagi ya! ⏳` },
        { status: 429 }
      );
    }

    // ── Parse Request ──────────────────────────────────────────────────────
    const contentType = req.headers.get('content-type') || '';

    // ── Mode: Document Upload ─────────────────────────────────────────────
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const questionCount = Number(formData.get('questionCount')) || 10;
      const difficulty = (formData.get('difficulty') as string) || 'sedang';
      const model = sanitizeModel(formData.get('model') as string);

      if (!file) {
        return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `Ukuran file terlalu besar. Maksimal 5MB, ukuran file kamu: ${(file.size / 1024 / 1024).toFixed(1)}MB` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      let docText: string;

      try {
        docText = await parseDocument(buffer, file.name);
      } catch (parseErr: any) {
        return NextResponse.json({ error: parseErr.message }, { status: 400 });
      }

      if (!docText || docText.trim().length < 50) {
        return NextResponse.json(
          { error: 'Dokumen tidak bisa dibaca atau isinya terlalu singkat. Coba file lain.' },
          { status: 400 }
        );
      }

      const prompt = buildPromptFromDocument(docText, file.name, questionCount, difficulty);

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: { temperature: 0.6 },
      });

      const responseText = response.text || '{}';
      const cleanJson = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

      try {
        const quizData = sanitizeQuizData(JSON.parse(cleanJson));
        console.log(`[LOG] Quiz generated | user=${userId} | model=${model} | mode=document | questions=${quizData.questions?.length} | duration=${Date.now() - requestStart}ms`);
        return NextResponse.json({ success: true, data: quizData });
      } catch {
        console.error(`[ERROR] JSON parse failed | user=${userId} | mode=document`);
        return NextResponse.json(
          { error: 'AI menghasilkan format yang tidak valid. Coba ulangi lagi.' },
          { status: 500 }
        );
      }
    }

    // ── Mode: Prompt / Topik ──────────────────────────────────────────────
    const body = await req.json();
    const { type, topic, questionCount, difficulty, model: rawModel } = body;
    const model = sanitizeModel(rawModel);

    if (type === 'prompt') {
      if (!topic) {
        return NextResponse.json({ error: 'Topik wajib diisi' }, { status: 400 });
      }

      const prompt = buildPromptFromTopic(topic, questionCount || 10, difficulty || 'sedang');

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: { temperature: 0.7 },
      });

      const responseText = response.text || '{}';
      const cleanJson = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

      try {
        const quizData = sanitizeQuizData(JSON.parse(cleanJson));
        console.log(`[LOG] Quiz generated | user=${userId} | model=${model} | mode=prompt | topic="${topic.slice(0, 50)}" | questions=${quizData.questions?.length} | duration=${Date.now() - requestStart}ms`);
        return NextResponse.json({ success: true, data: quizData });
      } catch {
        console.error(`[ERROR] JSON parse failed | user=${userId} | mode=prompt`);
        return NextResponse.json(
          { error: 'AI menghasilkan format yang tidak valid. Coba ulangi lagi.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ error: 'Tipe request tidak didukung' }, { status: 400 });

  } catch (error: unknown) {
    // ── Security: Sanitize error — jangan kirim detail internal ke client ──
    console.error(`[ERROR] Unexpected error | user=${userId} | duration=${Date.now() - requestStart}ms |`, error);
    
    const rawMessage = error instanceof Error ? error.message : '';
    
    // Deteksi error spesifik dari Gemini dan berikan pesan ramah
    if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
      return NextResponse.json({ error: 'Layanan AI sedang sibuk. Coba lagi sebentar ya!' }, { status: 503 });
    }
    if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('quota')) {
      return NextResponse.json({ error: 'Layanan AI sedang ramai. Coba lagi dalam beberapa menit.' }, { status: 429 });
    }
    
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat membuat kuis. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}

