'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { ArrowLeft, CheckCircle2, MessageCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import Link from 'next/link';

interface QuizData {
  topic: string;
  userId: string;
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
}

export default function ReviewQuizPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { user } = useAuth();
  const { error: showError } = useToast();

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!id || !user) return;
      try {
        const docRef = doc(db, 'quizzes', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data() as QuizData;
          if (data.userId !== user.uid) {
            showError('Kamu tidak punya akses ke kuis ini!');
            router.push('/dashboard');
            return;
          }
          setQuiz(data);
        } else {
          showError('Kuis tidak ditemukan!');
          router.push('/dashboard');
        }
      } catch (error) {
        console.error('Error fetching quiz:', error);
        showError('Gagal memuat data kuis.');
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [id, user, router, showError]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neo-bg flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-neo-purple" size={48} />
        <p className="font-bold text-xl">Memuat Review Kuis...</p>
      </div>
    );
  }

  if (!quiz) return null;

  return (
    <div className="min-h-screen bg-neo-bg pb-20">
      {/* Header */}
      <div className="bg-neo-blue border-b-4 border-black sticky top-0 z-30 shadow-[0_4px_0px_#000]">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard"
              className="bg-white p-2 rounded-xl border-4 border-black hover:bg-gray-100 hover:-translate-y-1 hover:shadow-[4px_4px_0px_#000] active:translate-y-0 active:shadow-none transition-all"
            >
              <ArrowLeft size={24} className="text-black" />
            </Link>
            <div>
              <h1 className="text-white font-black text-xl md:text-2xl uppercase tracking-wide line-clamp-1">
                Review Kuis
              </h1>
              <p className="text-white/80 font-bold text-sm line-clamp-1">{quiz.topic}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-8">
        <div className="space-y-8">
          {quiz.questions.map((q, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-[4px_4px_0px_#000]"
            >
              {/* Question Header */}
              <div className="bg-neo-yellow border-b-4 border-black px-4 py-3 flex items-center gap-3">
                <span className="bg-black text-white font-black px-3 py-1 rounded-lg text-sm">
                  Soal {index + 1}
                </span>
              </div>

              <div className="p-5 md:p-6">
                {/* Question Text */}
                <div className="text-lg md:text-xl font-bold mb-6">
                  <MarkdownRenderer content={q.question} />
                </div>

                {/* Options */}
                <div className="grid gap-3 mb-6">
                  {q.options.map((opt, i) => {
                    const isCorrect = opt === q.correctAnswer;
                    return (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border-4 ${
                          isCorrect 
                            ? 'border-neo-green bg-neo-green/10' 
                            : 'border-black/10 bg-gray-50'
                        } flex items-center justify-between`}
                      >
                        <div className="font-bold">
                          <MarkdownRenderer content={opt} className="!text-base" />
                        </div>
                        {isCorrect && (
                          <div className="bg-neo-green rounded-full p-1 border-2 border-black">
                            <CheckCircle2 size={18} className="text-white" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* AI Explanation */}
                <div className="bg-neo-purple/10 border-4 border-neo-purple rounded-xl p-4 md:p-5 relative mt-8">
                  <div className="absolute -top-5 left-4 bg-neo-purple text-white border-4 border-black px-3 py-1 rounded-xl font-black text-sm flex items-center gap-2 transform -rotate-2">
                    <MessageCircle size={16} fill="currentColor" /> Penjelasan AI
                  </div>
                  <div className="mt-2 text-black font-medium">
                    <MarkdownRenderer content={q.explanation} />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        
        {/* Footer Actions */}
        <div className="mt-12 flex justify-center pb-12">
          <Link
            href="/dashboard"
            className="bg-neo-yellow hover:bg-yellow-300 border-4 border-black rounded-2xl py-4 px-8 font-black text-xl flex items-center gap-3 shadow-[6px_6px_0px_#000] hover:-translate-y-1 active:translate-y-1 active:shadow-none transition-all uppercase"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
