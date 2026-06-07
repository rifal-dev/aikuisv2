import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_TEXT_CHARS = 50000;

// ─── Map-Reduce Prompt Builder & Chunking ──────────────────────────────────────

function buildPromptFromSubTopic(topic: string, subTopic: string, questionCount: number, difficulty: string): string {
  return `
Kamu adalah seorang guru dan pembuat soal kuis akademik yang sangat profesional.
Tugasmu adalah membuat soal pilihan ganda yang akurat dan berbobot.

Tema Utama: "${topic}"
Fokus Sub-topik (EKSKLUSIF): "${subTopic}"
Jumlah Soal: ${questionCount}
Tingkat Kesulitan: ${difficulty}

INSTRUKSI KHUSUS BATCH INI:
- Kamu HARUS HANYA membuat soal yang berkaitan dengan sub-topik "${subTopic}". 
- JANGAN menyentuh area materi lain di luar sub-topik tersebut untuk mencegah duplikasi dengan soal di batch lain.
- Pastikan tingkat kognitif soal disesuaikan dengan tingkat kesulitan "${difficulty}".
- Jika sub-topik kurang spesifik, buat sedetail mungkin sesuai pemahaman ahli.

ATURAN MUTLAK (WAJIB DIPATUHI):
1. DILARANG KERAS membuat soal yang merujuk pada "teks di atas", "wacana berikut", atau "gambar di bawah" KECUALI teks tersebut ditulis utuh di dalam "question".
2.Jika soal membutuhkan teks bacaan (misalnya soal Bahasa Indonesia/Inggris yang menguji literasi/analisis), tuliskan paragraf atau kutipan teksnya langsung di awal field "question", baru diikuti pertanyaannya.
3. Pilihan jawaban harus logis dan pengecoh harus menantang.
4. Gunakan format Markdown Code Block jika soal mengandung kode.
5.Buatlah judul kuis yang sangat spesifik dan mencerminkan isi soal namun dengan judul yang singkat, JANGAN hanya menyalin topik secara mentah.

Format output HARUS berupa JSON objek tunggal yang ketat:
{
  "title": "Judul kuis yang akurat dan spesifik (Maksimal 4 kata)",
  "questions": [
    {
      "question": "Pertanyaan lengkap. Jika ada kode, tulis seperti ini:\\n\\n\`\`\`javascript\\nconsole.log('hello');\\n\`\`\`\\n\\nApa outputnya?",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan ringkas (maksimal 2 kalimat)."
    }
  ]
}

- Field "explanation" WAJIB singkat dan padat.
- HANYA output JSON yang valid.
  `.trim();
}

function buildPromptFromChunk(chunkText: string, questionCount: number, difficulty: string): string {
  // Deteksi otomatis jenis dokumen berdasarkan konten
  const lowerText = chunkText.toLowerCase();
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
Kamu adalah evaluator akademik profesional. Kamu diberikan sebuah potongan spesifik (chunk) dari dokumen pendidikan.
Fokusmu adalah mengekstrak ilmu dari potongan dokumen ini menjadi soal kuis yang berkualitas.

Jumlah Soal yang Diminta: ${questionCount}
Tingkat Kesulitan: ${difficulty}

---
${docTypeInstruction}
---

ATURAN UMUM (WAJIB DIPATUHI):
1. Buat tepat ${questionCount} soal pilihan ganda HANYA dari informasi yang ada dalam teks di bawah ini.
2. JANGAN membuat soal menggunakan pengetahuan umum di luar teks ini, untuk mencegah duplikasi dengan soal dari bab lainnya.
3. JANGAN membuat pertanyaan "Berdasarkan dokumen di atas..." tanpa menyertakan konteks kutipannya langsung di field "question".
4. Pilihan jawaban harus masuk akal dan pengecoh harus menantang.
5. Gunakan format Markdown Code Block jika soal mengandung kode.
6. Buatlah judul kuis yang sangat spesifik dan mencerminkan isi soal namun dengan judul yang singkat.

POTONGAN TEKS DOKUMEN:
"""
${chunkText.slice(0, 50000)}
"""

Format output HARUS berupa JSON objek tunggal yang ketat:
{
  "title": "Judul kuis yang akurat dan spesifik (Maksimal 4 kata)",
  "questions": [
    {
      "question": "Pertanyaan lengkap. Jika ada kode, tulis seperti ini:\\n\\n\`\`\`javascript\\nconsole.log('hello');\\n\`\`\`\\n\\nApa outputnya?",
      "options": ["A. Pilihan 1", "B. Pilihan 2", "C. Pilihan 3", "D. Pilihan 4"],
      "correctAnswer": "A. Pilihan 1",
      "explanation": "Penjelasan ringkas (maksimal 2 kalimat)."
    }
  ]
}
  `.trim();
}

function buildConceptMapPrompt(topic: string, numChunks: number): string {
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

function splitTextIntoChunks(text: string, numChunks: number): string[] {
  const paragraphs = text.split(/\n+/).filter(p => p.trim().length > 20);
  if (paragraphs.length < numChunks) {
    const chunkSize = Math.ceil(text.length / numChunks);
    const chunks = [];
    for (let i = 0; i < numChunks; i++) {
      chunks.push(text.slice(i * chunkSize, (i + 1) * chunkSize));
    }
    return chunks;
  }

  const chunks: string[] = [];
  const parasPerChunk = Math.ceil(paragraphs.length / numChunks);
  for (let i = 0; i < numChunks; i++) {
    const chunk = paragraphs.slice(i * parasPerChunk, (i + 1) * parasPerChunk).join('\\n\\n');
    if (chunk) chunks.push(chunk);
  }
  return chunks.length > 0 ? chunks : [text];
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

import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { checkRateLimit } from '@/lib/rate-limiter';
import { FieldValue } from 'firebase-admin/firestore';

// ─── Coin System ────────────────────────────────────────────────────────────────

function calculateRequiredCoins(questionCount: number, difficulty: string, fileSizeMB?: number): number {
  let cost = 0;
  if (questionCount > 40) cost += 10;
  else if (questionCount > 30) cost += 8;
  else if (questionCount > 20) cost += 5;
  else if (questionCount > 15) cost += 2;
  if (difficulty === 'sulit') cost += 2;
  
  if (fileSizeMB !== undefined && fileSizeMB > 0) {
    if (fileSizeMB <= 5) cost += 1;
    else cost += 5;
  }
  
  return cost;
}

async function checkAndDeductCoins(
  userId: string,
  requiredCoins: number
): Promise<{ success: boolean; error?: string; remainingTotal?: number }> {
  if (requiredCoins <= 0) return { success: true, remainingTotal: -1 };

  const userRef = adminDb.collection('users').doc(userId);

  try {
    const result = await adminDb.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        return { success: false, error: 'Data pengguna tidak ditemukan.' };
      }

      const data = userDoc.data()!;
      let dailyCoins = data.dailyCoins || 0;
      let premiumCoins = data.premiumCoins || 0;

      // Reset harian jika tanggal berubah
      const today = new Date().toISOString().split('T')[0];
      if (data.lastResetDate !== today) {
        dailyCoins = 5;
        transaction.update(userRef, { dailyCoins: 5, lastResetDate: today });
      }

      const totalCoins = dailyCoins + premiumCoins;
      if (totalCoins < requiredCoins) {
        return {
          success: false,
          error: `Koin tidak cukup! Butuh ${requiredCoins} koin, kamu punya ${totalCoins}. 💎`,
          remainingTotal: totalCoins,
        };
      }

      // Potong dari dailyCoins dulu, sisanya dari premiumCoins
      let remaining = requiredCoins;
      const dailyDeduct = Math.min(dailyCoins, remaining);
      remaining -= dailyDeduct;
      const premiumDeduct = remaining;

      transaction.update(userRef, {
        dailyCoins: dailyCoins - dailyDeduct,
        premiumCoins: premiumCoins - premiumDeduct,
      });

      return {
        success: true,
        remainingTotal: totalCoins - requiredCoins,
      };
    });

    return result;
  } catch (err: any) {
    console.error('[COIN] Transaction error:', err);
    return { success: false, error: 'Gagal memproses koin. Coba lagi.' };
  }
}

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
  try { return JSON.parse(responseText.trim()); } catch { }

  // Strategy 2: Strip leading/trailing markdown code fences
  const stripped = responseText
    .replace(/^[\s\S]*?```(?:json)?\s*\n?/i, '')
    .replace(/\n?\s*```[\s\S]*$/i, '')
    .trim();
  try { return JSON.parse(stripped); } catch { }

  // Strategy 3: Dynamic extraction for Object or Array
  const firstBrace = responseText.indexOf('{');
  const lastBrace = responseText.lastIndexOf('}');
  const firstBracket = responseText.indexOf('[');
  const lastBracket = responseText.lastIndexOf(']');

  const isObject = firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket);

  if (isObject && lastBrace > firstBrace) {
    try { return JSON.parse(responseText.slice(firstBrace, lastBrace + 1)); } catch { }
  } else if (!isObject && firstBracket !== -1 && lastBracket > firstBracket) {
    try { return JSON.parse(responseText.slice(firstBracket, lastBracket + 1)); } catch { }
  }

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
    let isHighDemand = false;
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

      // Support array for concept map, or object for questions
      if (parsed) {
        if (Array.isArray(parsed) && parsed.length > 0) {
          return { data: parsed, error: null }; // for concept map
        } else if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          return { data: parsed, error: null }; // for questions
        }
      }

      console.warn(`[RETRY] Attempt ${attempt + 1} - Invalid JSON structure, retrying...`);
    } catch (err: any) {
      const msg = err?.message || '';
      
      // Deteksi jika API sedang antrian panjang atau kena limit Free Tier
      if (msg.includes('503') || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        isHighDemand = true;
      }
      
      // Jangan retry untuk error auth atau model tidak ditemukan
      if (msg.includes('401') || msg.includes('403') || msg.includes('404') || msg.includes('NOT_FOUND')) {
        throw err;
      }
      
      console.warn(`[RETRY] Attempt ${attempt + 1} - Error: ${msg.slice(0, 100)}, retrying...`);
      if (attempt === maxRetries) throw err;
    }

    // Exponential backoff: tunggu lebih lama jika server sedang High Demand (Free Tier)
    if (attempt < maxRetries) {
      const baseDelay = isHighDemand ? 6000 : 2000; // Mulai dari 6 detik jika High Demand
      const backoffMs = Math.min(baseDelay * Math.pow(2, attempt) + Math.random() * 1000, 20000);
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

    // ── Phase 1 & 2 Request Parser ──────────────────────────────────────────────
    const contentType = req.headers.get('content-type') || '';

    // ── Analyze File & Create Chunks (Map Phase) ──
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const numBatches = Number(formData.get('numBatches')) || 1;

      if (!file) return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: `Ukuran file maksimal 15MB.` }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      let docText: string;
      try { docText = await parseDocument(buffer, file.name); }
      catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }

      if (!docText || docText.trim().length < 50) {
        return NextResponse.json({ error: 'Dokumen terlalu singkat.' }, { status: 400 });
      }

      const chunks = splitTextIntoChunks(docText, numBatches);
      return NextResponse.json({ success: true, title: file.name, chunks });
    }

    // ── Generate Questions or Concept Map from JSON payload ──
    const body = await req.json();
    const { action, topic, subTopic, chunk, questionCount, difficulty, model: rawModel, numBatches } = body;
    const model = sanitizeModel(rawModel);

    // ── Concept Mapping (Map Phase for Prompt Mode) ──
    if (action === 'concept_map') {
      const prompt = buildConceptMapPrompt(topic, numBatches || 1);
      const result = await generateQuizWithRetry(model, prompt, 0.7);
      if (result.data && Array.isArray(result.data)) {
        return NextResponse.json({ success: true, title: topic, subTopics: result.data });
      } else {
        return NextResponse.json({ error: 'Gagal memecah topik.' }, { status: 500 });
      }
    }

    // ── Generate Batch (Reduce Phase) ──
    if (action === 'generate_batch') {
      // Koin hanya dipotong pada batch pertama (batchIndex === 0)
      const batchIndex = body.batchIndex ?? 0;
      const totalQuestionCount = body.totalQuestionCount ?? questionCount;
      
      if (batchIndex === 0) {
        const fileSizeMB = body.fileSizeMB;
        const requiredCoins = calculateRequiredCoins(totalQuestionCount, difficulty, fileSizeMB);
        if (requiredCoins > 0) {
          const coinResult = await checkAndDeductCoins(userId, requiredCoins);
          if (!coinResult.success) {
            return NextResponse.json(
              { error: coinResult.error, coinError: true, remainingCoins: coinResult.remainingTotal },
              { status: 402 }
            );
          }
          console.log(`[COIN] Deducted ${requiredCoins} coins from user ${userId}. Remaining: ${coinResult.remainingTotal}`);
        }
      }

      let prompt = '';
      if (chunk) {
        prompt = buildPromptFromChunk(chunk, questionCount, difficulty);
      } else if (subTopic) {
        prompt = buildPromptFromSubTopic(topic, subTopic, questionCount, difficulty);
      } else {
        return NextResponse.json({ error: 'Butuh chunk teks atau subTopic.' }, { status: 400 });
      }

      const result = await generateQuizWithRetry(model, prompt, 0.6);
      if (result.data) {
        const quizData = sanitizeQuizData(result.data);
        return NextResponse.json({ success: true, data: quizData });
      } else {
        return NextResponse.json({ error: 'Format AI tidak valid.' }, { status: 500 });
      }
    }

    return NextResponse.json({ error: 'Action tidak valid' }, { status: 400 });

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

