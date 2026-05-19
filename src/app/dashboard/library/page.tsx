'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocsFromServer } from 'firebase/firestore';
import QuizCard from '@/components/QuizCard';

export default function LibraryPage() {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function fetchQuizzes() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'quizzes'),
          where('userId', '==', user.uid)
        );
        const snapshot = await getDocsFromServer(q);
        const fetched = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter((quiz: any) => !quiz.savedForLater);
        
        // Sort client-side to avoid Firebase composite index requirement
        fetched.sort((a: any, b: any) => {
          const dateA = a.createdAt?.toMillis() || 0;
          const dateB = b.createdAt?.toMillis() || 0;
          return dateB - dateA;
        });

        setQuizzes(fetched);
      } catch (err) {
        console.error("Error fetching library quizzes:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchQuizzes();
  }, [user]);

  const filteredQuizzes = quizzes.filter(quiz => 
    quiz.topic.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-10">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4 md:gap-6 bg-neo-purple p-5 md:p-8 rounded-2xl md:rounded-3xl border-4 border-black shadow-[4px_4px_0px_#000] md:shadow-[8px_8px_0px_#000]">
        <div className="text-white text-center md:text-left">
          <h1 className="text-3xl md:text-5xl font-black mb-1 md:mb-2 uppercase tracking-tight">Library Kuis 📚</h1>
          <p className="font-bold text-base md:text-xl text-white/90">Koleksi kuis yang pernah kamu bikin dan mainkan.</p>
        </div>
        
        {/* Search Bar */}
        <div className="relative w-full lg:max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
            <Search className="h-5 w-5 md:h-6 md:w-6 text-black" />
          </div>
          <input
            type="text"
            className="w-full bg-white text-black border-4 border-black rounded-2xl pl-10 md:pl-12 pr-4 py-3 md:py-4 font-black text-base md:text-lg shadow-[4px_4px_0px_#000] focus:shadow-[6px_6px_0px_#000] focus:outline-none focus:-translate-y-1 transition-all placeholder:text-gray-400 placeholder:font-bold"
            placeholder="Cari topik kuis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Content Section */}
      {loading ? (
        <div className="text-center py-24 bg-white border-4 border-black rounded-3xl shadow-[8px_8px_0px_#000]">
          <Loader2 className="animate-spin mx-auto text-neo-fg mb-4" size={48} />
          <p className="font-black text-xl">Memuat koleksi kuis kamu...</p>
        </div>
      ) : filteredQuizzes.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {filteredQuizzes.map(quiz => (
            <QuizCard 
              key={quiz.id}
              id={quiz.id}
              topic={quiz.topic}
              questionCount={quiz.questions?.length || 0}
              difficulty={quiz.difficulty || 'sedang'}
              method={quiz.method || 'prompt'}
              highestScore={quiz.highestScore}
              playCount={quiz.playCount}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border-4 border-dashed border-black rounded-3xl flex flex-col items-center justify-center text-center p-12 min-h-[300px]">
          <div className="bg-neo-pink p-5 rounded-full border-4 border-black shadow-[4px_4px_0px_#000] mb-6 rotate-12">
            <BookOpen size={48} className="text-white" />
          </div>
          <h3 className="font-black text-3xl mb-3">
            {searchQuery ? 'Kuis Tidak Ditemukan!' : 'Library Masih Kosong!'}
          </h3>
          <p className="font-bold text-xl text-gray-600 mb-8 max-w-md">
            {searchQuery ? 'Coba cari dengan kata kunci lain ya.' : 'Kamu belum punya kuis sama sekali. Yuk bikin kuis pertamamu sekarang!'}
          </p>
          {!searchQuery && (
            <Link 
              href="/dashboard" 
              className="bg-neo-yellow hover:bg-yellow-300 border-4 border-black rounded-2xl py-4 px-8 font-black text-xl shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-1 active:translate-y-0 active:shadow-none transition-all uppercase tracking-widest"
            >
              Bikin Kuis 🚀
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
