'use client';

import { BookOpen } from 'lucide-react';
import Link from 'next/link';

interface QuizCardProps {
  id: string;
  topic: string;
  questionCount: number;
  difficulty: string;
  method?: string; // 'prompt' atau 'document'
  createdAt?: Date | any;
}

export default function QuizCard({ id, topic, questionCount, difficulty, method = 'prompt' }: QuizCardProps) {
  // Tentukan warna berdasarkan tingkat kesulitan
  let diffColor = 'bg-neo-pink';
  if (difficulty === 'sedang') diffColor = 'bg-neo-yellow';
  if (difficulty === 'sulit') diffColor = 'bg-neo-orange';

  // Tentukan warna ikon berdasarkan metode
  const iconColor = method === 'document' ? 'bg-neo-purple' : 'bg-neo-blue';

  return (
    <div className="neo-card bg-white hover:-translate-y-2 transition-transform group relative">
      <div className="flex justify-between items-start mb-6">
        <div className={`${iconColor} p-3 rounded-full neo-border neo-shadow-sm group-hover:rotate-12 transition-transform`}>
          <BookOpen size={24} className="text-neo-fg" />
        </div>
        <div className="flex gap-2">
          <span className={`${diffColor} neo-border px-3 py-1 text-xs font-black rounded-full shadow-[2px_2px_0px_#000] capitalize`}>
            {difficulty}
          </span>
          <span className="bg-neo-green neo-border px-3 py-1 text-xs font-black rounded-full shadow-[2px_2px_0px_#000]">
            {questionCount} Soal
          </span>
        </div>
      </div>
      
      <h3 className="text-2xl font-black mb-3 line-clamp-2 leading-tight">{topic}</h3>
      
      <p className="font-bold text-sm text-gray-500 mb-6 flex items-center gap-2">
        <span className={`w-3 h-3 ${iconColor} rounded-full neo-border`}></span>
        Dibuat via {method === 'document' ? 'Dokumen' : 'Teks'}
      </p>
      
      <div className="flex gap-3">
        <Link 
          href={`/dashboard/quiz/${id}`}
          className="neo-button bg-neo-yellow text-sm py-2 px-4 flex-1 shadow-[2px_2px_0px_#000] text-center"
        >
          Mainkan
        </Link>
        <button 
          onClick={() => {
            navigator.clipboard.writeText(window.location.origin + `/dashboard/quiz/${id}`);
            alert('Link disalin!'); // Simple feedback for now
          }}
          className="neo-button bg-white text-sm py-2 px-4 flex-1 shadow-[2px_2px_0px_#000] text-center"
        >
          Share
        </button>
      </div>
    </div>
  );
}
