'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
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
        const snapshot = await getDocs(q);
        const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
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
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-black mb-2 uppercase">Library Kuis</h1>
          <p className="font-bold text-lg text-gray-700">Kumpulan kuis yang pernah kamu buat dan mainkan.</p>
        </div>
        
        {/* Search Bar */}
        <div className="relative max-w-sm w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-500" />
          </div>
          <input
            type="text"
            className="neo-input w-full pl-10"
            placeholder="Cari topik kuis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-24">
          <Loader2 className="animate-spin mx-auto text-neo-fg mb-4" size={48} />
          <p className="font-bold text-xl">Memuat koleksi kuis kamu...</p>
        </div>
      ) : filteredQuizzes.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {filteredQuizzes.map(quiz => (
            <QuizCard 
              key={quiz.id}
              id={quiz.id}
              topic={quiz.topic}
              questionCount={quiz.questions?.length || 0}
              difficulty={quiz.difficulty || 'sedang'}
              method={quiz.method || 'prompt'}
            />
          ))}
        </div>
      ) : (
        <div className="neo-card border-dashed border-4 bg-neo-bg flex flex-col items-center justify-center text-center p-8 min-h-[250px] shadow-none mt-12">
          <div className="bg-neo-pink p-4 rounded-full neo-border mb-4">
            <BookOpen size={32} className="text-white" />
          </div>
          <p className="font-extrabold text-lg mb-4">
            {searchQuery ? 'Tidak ada kuis yang cocok dengan pencarianmu.' : 'Belum ada kuis yang dibuat!'}
          </p>
          {!searchQuery && (
            <Link href="/dashboard" className="neo-button bg-neo-yellow text-sm shadow-[2px_2px_0px_#000]">
              Bikin Kuis Baru Sekarang
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
