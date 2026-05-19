'use client';

import { Play, Share2, FileText, MessageSquare } from 'lucide-react';
import Link from 'next/link';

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
        <div className="flex gap-3 mt-auto">
          <Link
            href={`/dashboard/quiz/${id}`}
            className="flex-1 bg-neo-yellow hover:bg-yellow-300 border-2 border-black rounded-xl py-3 px-4 font-black text-center shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-sm sm:text-base"
          >
            {highestScore !== undefined ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
                Ulangi
              </>
            ) : (
              <>
                <Play size={18} fill="currentColor" /> Mainkan
              </>
            )}
          </Link>
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.origin + `/dashboard/quiz/${id}`);
              alert('Link kuis berhasil disalin!');
            }}
            className="bg-white hover:bg-gray-100 border-2 border-black rounded-xl p-3 shadow-[2px_2px_0px_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center text-black"
            title="Bagikan Kuis"
          >
            <Share2 size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
