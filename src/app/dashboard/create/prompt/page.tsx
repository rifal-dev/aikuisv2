'use client';

import { BrainCircuit, Loader2, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';

export default function CreatePromptPage() {
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('mudah');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const { error: showError, success: showSuccess } = useToast();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    if (!user) {
      showError('Kamu harus login dulu!');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'prompt', topic, questionCount, difficulty }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat kuis dari server');
      }
      
      // Simpan kuis ke Firestore
      const docRef = await addDoc(collection(db, 'quizzes'), {
        topic,
        userId: user.uid,
        questions: data.data,
        difficulty,
        method: 'prompt',
        savedForLater: false,
        createdAt: serverTimestamp(),
      });

      showSuccess('Kuis berhasil digenerate!');
      // Pindah ke halaman sukses
      router.push(`/dashboard/quiz/${docRef.id}/success`);
      
    } catch (error: any) {
      console.error(error);
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8 mx-auto">
      <div className="bg-neo-pink neo-border p-8 rounded-2xl neo-shadow-sm relative overflow-hidden">
        <div className="absolute -right-4 -top-4 opacity-50">
          <Wand2 size={120} className="text-white" />
        </div>
        <h1 className="text-4xl md:text-5xl font-black mb-4 relative z-10">Generate via Teks</h1>
        <p className="font-bold text-xl relative z-10 max-w-lg">Ketik topik yang ingin kamu pelajari, AI akan meracik soal-soalnya!</p>
      </div>

      <form onSubmit={handleGenerate} className="bg-white p-6 md:p-8 rounded-2xl neo-border neo-shadow-sm space-y-8">
        <div className="space-y-4">
          <label className="font-extrabold text-xl block ml-2">Topik Kuis</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Contoh: Sejarah Kemerdekaan Indonesia..."
            className="neo-input w-full text-lg"
            required
            disabled={loading}
          />
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <label className="font-extrabold text-xl block ml-2">Jumlah Soal</label>
            <select 
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="neo-input w-full cursor-pointer bg-white text-lg font-bold"
              disabled={loading}
            >
              <option value={5}>5 Soal (Singkat)</option>
              <option value={10}>10 Soal (Ideal)</option>
              <option value={15}>15 Soal (Tantangan)</option>
            </select>
          </div>

          <div className="space-y-4">
            <label className="font-extrabold text-xl block ml-2">Tingkat Kesulitan</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="neo-input w-full cursor-pointer bg-white text-lg font-bold"
              disabled={loading}
            >
              <option value="mudah">Mudah (Dasar)</option>
              <option value="sedang">Sedang (Menengah)</option>
              <option value="sulit">Sulit (Expert)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !topic.trim()}
          className="neo-button w-full bg-neo-yellow text-2xl flex items-center justify-center gap-4 mt-8 py-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={32} />
              Merapal Mantra AI...
            </>
          ) : (
            <>
              Generate Kuis!
            </>
          )}
        </button>
      </form>
    </div>
  );
}
