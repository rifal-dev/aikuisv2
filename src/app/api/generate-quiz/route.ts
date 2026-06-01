import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_TEXT_CHARS = 50000;

// ─── Prompt Builder ──────────────────────────────────────────────────────────

function buildPromptFromTopic(topic: string, questionCount: number, difficulty: string, previousQuestions: string[] = []): string {
  const previousQuestionsText = previousQuestions.length > 0 
    ? `\n\nPERINGATAN PENTING ANTI-DUPLIKASI:\nBerikut adalah daftar pertanyaan yang SUDAH ADA sebelumnya. JANGAN MEMBUAT PERTANYAAN YANG MIRIP dengan daftar ini. Cari sudut pandang, topik, atau konsep lain yang belum ditanyakan:\n${previousQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
    : '';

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
5. Jika soal mengandung potongan kode pemrograman, WAJIB gunakan format Markdown Code Block (misal: \`\`\`javascript ... \`\`\`). Gunakan newline (\\n) yang benar agar kode mudah dibaca.

Format output HARUS berupa JSON objek tunggal yang ketat:
{
  "title": "Judul kuis yang akurat dan spesifik (Maksimal 8 kata)",
  "questions": [
    {
      "question": "Pertanyaan lengkap. Jika ada kode, tulis seperti ini:\\n\\n\`\`\`javascript\\nconsole.log('hello');\\n\`\`\`\\n\\nApa outputnya?",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan singkat (maksimal 2 kalimat) mengapa A benar."
    }
  ]
}

ATURAN PENJELASAN:
- Field "explanation" WAJIB singkat dan padat, MAKSIMAL 2 kalimat saja.
- Fokus pada alasan mengapa jawaban benar, tidak perlu menjelaskan semua pilihan salah.

Jangan berikan teks tambahan apapun selain JSON tersebut. Pastikan JSON valid.${previousQuestionsText}
  `.trim();
}

function buildPromptFromDocument(
  docText: string,
  fileName: string,
  questionCount: number,
  difficulty: string,
  previousQuestions: string[] = []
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
      "question": "Pertanyaan lengkap. Jika ada kode, gunakan markdown:\\n\\n\`\`\`javascript\\nlet a = 1;\\n\`\`\`",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan singkat (maksimal 2 kalimat) mengapa ini benar."
    }
  ]
}

ATURAN PENJELASAN:
- Field "explanation" WAJIB singkat dan padat, MAKSIMAL 2 kalimat saja.
- Fokus pada alasan mengapa jawaban benar berdasarkan isi dokumen.
${previousQuestions.length > 0 ? `\nPERINGATAN PENTING ANTI-DUPLIKASI:\nBerikut adalah daftar pertanyaan yang SUDAH DIBUAT sebelumnya. JANGAN membuat pertanyaan yang materinya mirip dengan daftar ini. Gali informasi lain dari teks:\n${previousQuestions.map((q, i) => `- ${q}`).join('\n')}` : ''}
  `.trim();
}

// ─── Document Parser ──────────────────────────────────────────────────────────

async function parseDocument(buffer: Buffer, fileName: string): Promise<string> {
  if (typeof global !== 'undefined' && typeof (global as any).DOMMatrix === 'undefined') {
    (global as any).DOMMatrix = class DOMMatrix { constructor() { } };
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
];

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://aikuis-juaravibecoding.web.app',
  'https://aikuis-juaravibecoding.firebaseapp.com',
  'https://aikuis-325181661037.asia-southeast2.run.app',
  'https://aikuis.vercel.app'
];

function sanitizeModel(model: string | undefined): string {
  if (model && ALLOWED_MODELS.includes(model)) return model;
  return 'gemini-2.5-flash'; // fallback
}

// We no longer strip HTML because ReactMarkdown handles escaping safely,
// and stripping HTML destroys legitimate HTML/React code blocks in questions.

function sanitizeQuizData(data: any): any {
  if (!data) return data;
  if (data.title) data.title = data.title.trim();
  if (data.questions && Array.isArray(data.questions)) {
    data.questions = data.questions.map((q: any) => ({
      question: (q.question || '').trim(),
      options: (q.options || []).map((o: string) => o.trim()),
      correctAnswer: (q.correctAnswer || '').trim(),
      explanation: (q.explanation || '').trim(),
    }));
  }
  return data;
}

/**
 * Robust JSON extractor: tries multiple strategies to parse AI response into JSON.
 * Handles cases where AI wraps JSON in markdown code fences or adds extra text.
 */
function extractJsonFromAI(responseText: string): any {
  // Strategy 1: Try parsing as-is
  try {
    return JSON.parse(responseText.trim());
  } catch { /* continue */ }

  // Strategy 2: Strip leading/trailing markdown code fences
  const stripped = responseText
    .replace(/^[\s\S]*?```(?:json)?\s*\n?/i, '')
    .replace(/\n?\s*```[\s\S]*$/i, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch { /* continue */ }

  // Strategy 3: Find the first { and last } to extract the JSON object
  const firstBrace = responseText.indexOf('{');
  const lastBrace = responseText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = responseText.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(candidate);
    } catch { /* continue */ }
  }

  // All strategies failed
  return null;
}

/**
 * Generate quiz with auto-retry and exponential backoff.
 * Uses Gemini JSON mode for reliable output.
 * Retries up to maxRetries times with increasing delays between attempts.
 */
async function generateQuizWithRetry(
  model: string,
  prompt: string,
  temperature: number,
  maxRetries = 2
): Promise<{ data: any; error: string | null }> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          temperature: temperature,
          responseMimeType: 'application/json',
        },
      });

      const responseText = response.text || '{}';
      const parsed = extractJsonFromAI(responseText);

      if (parsed && parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return { data: parsed, error: null };
      }

      console.warn(`[RETRY] Attempt ${attempt + 1} - Invalid JSON structure, retrying...`);
    } catch (err: any) {
      const msg = err?.message || '';
      // Don't retry on rate limit or quota errors
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        throw err;
      }
      // Don't retry on auth errors
      if (msg.includes('401') || msg.includes('403')) {
        throw err;
      }
      // Don't retry on model-not-found errors (404)
      if (msg.includes('404') || msg.includes('NOT_FOUND')) {
        throw err;
      }
      console.warn(`[RETRY] Attempt ${attempt + 1} - Error: ${msg.slice(0, 100)}, retrying...`);
      if (attempt === maxRetries) throw err;
    }

    // Exponential backoff: wait before retrying (2s, 6s, 14s)
    if (attempt < maxRetries) {
      const backoffMs = Math.min(2000 * Math.pow(2, attempt) + Math.random() * 1000, 15000);
      console.log(`[BACKOFF] Waiting ${Math.round(backoffMs)}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
  return { data: null, error: 'AI menghasilkan format yang tidak valid setelah beberapa percobaan.' };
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
    const isVercel = origin.endsWith('.vercel.app') || origin === 'https://aikuis.vercel.app';
    if (origin && !isVercel && !ALLOWED_ORIGINS.some(o => origin.startsWith(o))) {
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
      let previousQuestions: string[] = [];
      try {
        const prevQStr = formData.get('previousQuestions') as string;
        if (prevQStr) previousQuestions = JSON.parse(prevQStr);
      } catch (e) {
        console.warn('Gagal memparsing previousQuestions', e);
      }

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

      const prompt = buildPromptFromDocument(docText, file.name, questionCount, difficulty, previousQuestions);
      const result = await generateQuizWithRetry(model, prompt, 0.6);

      if (result.data) {
        const quizData = sanitizeQuizData(result.data);
        console.log(`[LOG] Quiz generated | user=${userId} | model=${model} | mode=document | questions=${quizData.questions?.length} | duration=${Date.now() - requestStart}ms`);
        return NextResponse.json({ success: true, data: quizData });
      } else {
        console.error(`[ERROR] JSON parse failed after retries | user=${userId} | mode=document`);
        return NextResponse.json(
          { error: result.error || 'AI menghasilkan format yang tidak valid. Coba ulangi lagi.' },
          { status: 500 }
        );
      }
    }

    // ── Mode: Prompt / Topik ──────────────────────────────────────────────
    const body = await req.json();
    const { type, topic, questionCount, difficulty, model: rawModel, previousQuestions = [] } = body;
    const model = sanitizeModel(rawModel);

    if (type === 'prompt') {
      if (!topic) {
        return NextResponse.json({ error: 'Topik wajib diisi' }, { status: 400 });
      }

      const prompt = buildPromptFromTopic(topic, questionCount || 10, difficulty || 'sedang', previousQuestions);
      const result = await generateQuizWithRetry(model, prompt, 0.7);

      if (result.data) {
        const quizData = sanitizeQuizData(result.data);
        console.log(`[LOG] Quiz generated | user=${userId} | model=${model} | mode=prompt | topic="${topic.slice(0, 50)}" | questions=${quizData.questions?.length} | duration=${Date.now() - requestStart}ms`);
        return NextResponse.json({ success: true, data: quizData });
      } else {
        console.error(`[ERROR] JSON parse failed after retries | user=${userId} | mode=prompt`);
        return NextResponse.json(
          { error: result.error || 'AI menghasilkan format yang tidak valid. Coba ulangi lagi.' },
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

