import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

// Inisialisasi Google Gen AI SDK
// Pastikan NEXT_PUBLIC_GEMINI_API_KEY ada di .env.local
const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, topic, questionCount, difficulty, model } = body;
    
    const selectedModel = model || 'gemini-2.5-flash';

    if (!process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API Key tidak dikonfigurasi' },
        { status: 500 }
      );
    }

    if (type === 'prompt') {
      if (!topic) {
        return NextResponse.json({ error: 'Topik wajib diisi' }, { status: 400 });
      }

      const promptText = `
        Kamu adalah seorang pembuat soal kuis dan evaluator akademik yang sangat profesional.
        Tugasmu adalah membuat kuis pilihan ganda berdasarkan permintaan materi/topik berikut:
        Topik Permintaan: "${topic}"
        Jumlah Soal: ${questionCount}
        Tingkat Kesulitan: ${difficulty}

        ATURAN SANGAT PENTING:
        1. JANGAN PERNAH membuat pertanyaan yang berbunyi "Berdasarkan teks di atas..." atau "Menurut kutipan tersebut..." JIKA teksnya tidak ada di dalam pertanyaan.
        2. Jika soal membutuhkan teks bacaan/konteks (terutama untuk pelajaran Bahasa Indonesia/Inggris), kamu WAJIB memasukkan potongan teks tersebut secara langsung ke dalam string "question".
        3. Berdasarkan soal-soal yang kamu buat, buatlah satu kesimpulan judul kuis yang sangat akurat, spesifik, dan tidak ngawur. Judul ini harus mencerminkan isi kuis yang sebenarnya.

        Format output HARUS berupa JSON objek tunggal yang ketat dengan struktur berikut:
        {
          "title": "Judul kuis yang akurat dan spesifik (Maksimal 6 kata)",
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
      `;

      // Menggunakan model yang dipilih pengguna (default: gemini-2.5-flash)
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: promptText,
        config: {
            temperature: 0.7,
        }
      });

      const responseText = response.text;
      
      // Bersihkan response text dari markdown blok JSON jika ada
      let cleanJson = responseText?.replace(/```json\n?/g, '').replace(/```\n?/g, '') || '{}';
      
      try {
        const quizData = JSON.parse(cleanJson);
        return NextResponse.json({ success: true, data: quizData });
      } catch (parseError) {
        console.error('Gagal parsing JSON dari Gemini:', cleanJson);
        return NextResponse.json(
          { error: 'AI menghasilkan format yang tidak valid', raw: cleanJson },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ error: 'Tipe kuis tidak didukung' }, { status: 400 });

  } catch (error: unknown) {
    console.error('Error generating quiz:', error);
    const errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan internal';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
