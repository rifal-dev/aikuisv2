'use client';

import { Play, FileText, ScanSearch, MessageSquare, Download, Loader2, Share2, Gem } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { generateQuizPDF } from '@/lib/pdf-generator';
import { useToast } from '@/lib/toast-context';

interface QuizCardProps {
  id: string;
  topic: string;
  questionCount: number;
  difficulty: string;
  method?: string; // 'prompt' atau 'document'
  createdAt?: Date | any;
  highestScore?: number;
  playCount?: number;
}

export default function QuizCard({ id, topic, questionCount, difficulty, method = 'prompt', highestScore, playCount }: QuizCardProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { error: showError, success: showSuccess, info: showInfo } = useToast();
  const { user, userCoins, showTopUpModal } = useAuth();
  const [savedIndex, setSavedIndex] = useState(0);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const idx = localStorage.getItem(`quiz_index_${id}`);
    if (idx) {
      setSavedIndex(parseInt(idx, 10));
    }
  }, [id]);

  const handleDownload = async () => {
    if (!user) {
      showError('Harap login untuk mengunduh PDF.');
      return;
    }

    const COST = questionCount > 20 ? 2 : 0;
    
    if (COST > 0 && userCoins) {
      const totalCoins = userCoins.daily + userCoins.premium;
      if (totalCoins < COST) {
        showTopUpModal(COST);
        return;
      }
    }

    try {
      setIsDownloading(true);

      if (COST > 0) {
        const userRef = doc(db, 'users', user.uid);
        await runTransaction(db, async (transaction) => {
          const userDoc = await transaction.get(userRef);
          if (!userDoc.exists()) throw new Error("User not found");
          
          const data = userDoc.data();
          let dailyCoins = data.dailyCoins || 0;
          let premiumCoins = data.premiumCoins || 0;
          const today = new Date().toISOString().split('T')[0];
          
          if (data.lastResetDate !== today) {
            dailyCoins = 5;
            transaction.update(userRef, { dailyCoins: 5, lastResetDate: today });
          }
          
          const totalCoins = dailyCoins + premiumCoins;
          if (totalCoins < COST) {
            throw new Error("Koin tidak mencukupi");
          }
          
          let remaining = COST;
          const dailyDeduct = Math.min(dailyCoins, remaining);
          remaining -= dailyDeduct;
          const premiumDeduct = remaining;
          
          transaction.update(userRef, {
            dailyCoins: dailyCoins - dailyDeduct,
            premiumCoins: premiumCoins - premiumDeduct,
          });
        });
      }

      const docRef = doc(db, 'quizzes', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        generateQuizPDF(docSnap.data() as any);
        showSuccess(COST > 0 ? `PDF berhasil diunduh! (-${COST} Koin)` : 'PDF berhasil diunduh! (Gratis)');
      } else {
        showError('Data kuis tidak ditemukan.');
      }
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      if (error.message === "Koin tidak mencukupi") {
        showTopUpModal(COST);
      } else {
        showError('Gagal mengunduh PDF.');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/share/${id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      showInfo('🔗 Link berhasil disalin!');
    }).catch(() => {
      showError('Gagal menyalin link.');
    });
  };

  // Tentukan warna berdasarkan tingkat kesulitan (sesuai Quiz Settings)
  let diffColor = 'bg-neo-yellow'; // default sedang
  if (difficulty === 'mudah') diffColor = 'bg-neo-green';
  if (difficulty === 'sulit') diffColor = 'bg-neo-pink';

  // Tentukan warna ikon berdasarkan metode
  const iconColor = method === 'document' ? 'bg-neo-purple' : 'bg-neo-blue';

  return (
    <div className="group relative bg-white border-4 border-black rounded-2xl flex flex-col h-full hover:-translate-y-2 hover:shadow-[8px_8px_0px_#000] shadow-[4px_4px_0px_#000] transition-all duration-300 overflow-hidden">

      {/* Decorative Top Accent */}
      <div className={`h-3 w-full ${diffColor} border-b-4 border-black`}></div>

      <div className="p-5 flex flex-col flex-1">
        {/* Header: Tags & Icon */}
        <div className="flex justify-between items-start mb-5">
          <div className="flex gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full border-2 border-black text-[10px] sm:text-xs font-black uppercase tracking-wider ${diffColor}`}>
              {difficulty}
            </span>
            <span className="px-3 py-1 rounded-full border-2 border-black bg-neo-green text-[10px] sm:text-xs font-black uppercase tracking-wider">
              {questionCount} Soal
            </span>
            {highestScore !== undefined && (
              <span className="px-3 py-1 rounded-full border-2 border-black bg-white text-[10px] sm:text-xs font-black tracking-wider flex items-center gap-1 shadow-[2px_2px_0px_#000] -rotate-2">
                ⭐ {highestScore}/{questionCount}
              </span>
            )}
            {playCount !== undefined && playCount > 1 && (
              <span className="px-2 py-1 rounded-full border-2 border-black bg-blue-500 text-white text-[10px] sm:text-xs font-black flex items-center gap-0.5 shadow-[2px_2px_0px_#000]">
                🔄 {playCount - 1}×
              </span>
            )}
          </div>

          {/* Method Icon */}
          <div
            className={`p-2 rounded-xl border-2 border-black ${iconColor} shadow-[2px_2px_0px_#000] group-hover:rotate-12 group-hover:scale-110 transition-transform`}
            title={method === 'document' ? 'Dibuat dari Dokumen' : 'Dibuat dari Teks/Prompt'}
          >
            {method === 'document' ? <FileText size={18} className="text-white" /> : <MessageSquare size={18} className="text-white" />}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-xl sm:text-2xl font-black mb-4 line-clamp-3 leading-tight flex-1">
          {topic}
        </h3>

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mt-auto">
          <Link
            href={`/dashboard/quiz/${id}`}
            className="w-full bg-neo-yellow hover:bg-yellow-300 border-2 border-black rounded-xl py-2 px-3 shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center text-black"
            title={highestScore !== undefined ? "Ulangi Kuis" : (isMounted && savedIndex > 0 ? "Lanjutkan Kuis" : "Mainkan Kuis")}
          >
            {highestScore !== undefined ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
            ) : (isMounted && savedIndex > 0) ? (
              <span className="flex items-center gap-1.5 font-black uppercase tracking-wide text-sm">
                <Play size={18} fill="currentColor" /> Lanjutkan
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-black uppercase tracking-wide text-sm">
                <Play size={18} fill="currentColor" /> Mainkan
              </span>
            )}
          </Link>

          {highestScore !== undefined && (
            <Link
              href={`/dashboard/quiz/${id}/review`}
              className="flex-1 bg-neo-blue text-white hover:bg-blue-600 border-2 border-black rounded-xl p-2 shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center"
              title="Review Kunci Jawaban & Penjelasan"
            >
              <ScanSearch size={20} />
            </Link>
          )}

          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex-1 relative bg-white hover:bg-gray-100 disabled:opacity-50 border-2 border-black rounded-xl p-2 shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center text-black"
            title="Unduh Kuis PDF"
          >
            <span className={`absolute -top-1 -right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[8px] sm:text-[9px] font-black border border-black shadow-[1px_1px_0px_#000] z-10 ${questionCount > 20 ? 'bg-amber-400 text-black' : 'bg-neo-green text-black'}`}>
              {questionCount > 20 ? <><Gem size={8} /> 2</> : 'FREE'}
            </span>
            {isDownloading ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
          </button>

          <button
            onClick={handleShare}
            className="flex-1 bg-neo-pink hover:bg-pink-400 text-white border-2 border-black rounded-xl p-2 shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center"
            title="Bagikan Kuis"
          >
            <Share2 size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
