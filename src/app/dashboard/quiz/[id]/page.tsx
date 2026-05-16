'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { ArrowRight, BrainCircuit, CheckCircle2, Loader2, XCircle } from 'lucide-react';

interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface QuizData {
  topic: string;
  userId: string;
  questions: Question[];
  highestScore?: number;
  playCount?: number;
}

export default function QuizExecutionPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const router = useRouter();
  const { error: showError } = useToast();

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!id || !user) return;
      try {
        const docRef = doc(db, 'quizzes', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setQuiz(docSnap.data() as QuizData);
        } else {
          showError('Kuis tidak ditemukan!');
          router.push('/dashboard');
        }
      } catch (error) {
        console.error('Error fetching quiz:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [id, user, router, showError]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-neo-purple" size={48} />
        <p className="font-bold text-lg">Mempersiapkan Kuis...</p>
      </div>
    );
  }

  if (!quiz) return null;

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const totalQuestions = quiz.questions.length;
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

  const handleSelectAnswer = (option: string) => {
    if (isFinished) return;
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIndex]: option
    });
  };

  const handleNext = async () => {
    if (isLastQuestion) {
      setIsSaving(true);
      // Calculate score
      let score = 0;
      quiz.questions.forEach((q, idx) => {
        if (selectedAnswers[idx] === q.correctAnswer) score++;
      });
      
      // Save score to Firebase
      try {
        const docRef = doc(db, 'quizzes', id);
        const newPlayCount = (quiz.playCount || 0) + 1;
        const updates: any = { 
          lastPlayedAt: serverTimestamp(),
          savedForLater: false,
          highestScore: score, // Selalu simpan skor terakhir (latest)
          playCount: newPlayCount
        };
        
        await updateDoc(docRef, updates);
      } catch (e) {
        console.error("Failed to save score:", e);
      } finally {
        setIsSaving(false);
        setIsFinished(true);
      }
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  if (isFinished) {
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) score++;
    });

    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="neo-card bg-neo-yellow text-center p-12 relative overflow-hidden group">
          {/* Decorative accents */}
          <div className="absolute top-4 left-4 bg-white p-2 rounded-full neo-border">
            <span className="w-4 h-4 bg-neo-pink rounded-full block"></span>
          </div>
          <div className="absolute bottom-4 right-4 bg-white p-2 rounded-full neo-border">
            <span className="w-4 h-4 bg-neo-green rounded-full block"></span>
          </div>
          <div className="absolute top-1/2 left-8 w-12 h-12 bg-neo-purple rounded-full opacity-50 blur-sm pointer-events-none" />
          <div className="absolute top-1/4 right-12 w-16 h-16 bg-neo-orange rounded-full opacity-50 blur-sm pointer-events-none" />

          <h2 className="text-4xl md:text-5xl font-black mb-6 relative z-10">Kuis Selesai! 🎉</h2>
          <div className="text-2xl font-bold mb-4 relative z-10">Skor Kamu:</div>
          <div className="text-7xl md:text-8xl font-black bg-white inline-block px-12 py-6 rounded-3xl neo-border shadow-[4px_4px_0px_#000] relative z-10 hover:scale-105 transition-transform cursor-default">
            {score}/{totalQuestions}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-3xl font-black flex items-center gap-3">
            <div className="bg-neo-blue p-2 rounded-full neo-border">
              <BrainCircuit size={24} className="text-neo-fg" />
            </div>
            Review AI
          </h3>
          
          {quiz.questions.map((q, idx) => {
            const userAnswer = selectedAnswers[idx];
            const isCorrect = userAnswer === q.correctAnswer;
            
            return (
              <div key={idx} className={`neo-card p-8 border-4 ${isCorrect ? 'bg-neo-bg border-neo-green/50' : 'bg-neo-bg border-neo-pink/50'}`}>
                <div className="flex gap-4 items-start mb-6">
                  <div className={`flex-shrink-0 mt-1 bg-white p-2 rounded-full neo-border ${isCorrect ? 'text-neo-green shadow-[2px_2px_0px_#000]' : 'text-neo-pink shadow-[2px_2px_0px_#000]'}`}>
                    {isCorrect ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
                  </div>
                  <div className="w-full">
                    <h4 className="font-black text-xl mb-4 leading-snug">{q.question}</h4>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="flex items-start gap-2 bg-white p-4 rounded-xl border-2 border-black/10">
                        <span className="font-extrabold w-32 flex-shrink-0 flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-full ${isCorrect ? 'bg-neo-green' : 'bg-neo-pink'}`}></span>
                          Jawabanmu:
                        </span>
                        <span className={`font-bold ${isCorrect ? 'text-green-600' : 'text-red-500'}`}>
                          {userAnswer || 'Tidak dijawab'}
                        </span>
                      </div>
                      {!isCorrect && (
                        <div className="flex items-start gap-2 bg-neo-green/20 p-4 rounded-xl border-2 border-neo-green">
                          <span className="font-extrabold w-32 flex-shrink-0 flex items-center gap-2">
                            <span className="w-3 h-3 bg-neo-green rounded-full"></span>
                            Benar:
                          </span>
                          <span className="font-bold text-green-700">{q.correctAnswer}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border-2 border-black/20 shadow-[2px_2px_0px_rgba(0,0,0,0.1)]">
                  <div className="font-black mb-2 flex items-center gap-2 text-neo-purple">
                    <BrainCircuit size={18} /> Penjelasan AI:
                  </div>
                  <p className="text-gray-800 font-bold leading-relaxed">{q.explanation}</p>
                </div>
              </div>
            );
          })}
        </div>

        <button onClick={() => router.push('/dashboard')} className="neo-button bg-white w-full text-xl mt-8 flex justify-center py-4 hover:bg-neo-yellow">
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  // Active Quiz View
  const progressPercentage = ((currentQuestionIndex) / totalQuestions) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header & Progress */}
      <div className="flex items-center justify-between bg-white neo-border p-4 rounded-2xl neo-shadow-sm sticky top-4 z-10">
        <h2 className="font-extrabold text-xl truncate pr-4 px-4">{quiz.topic}</h2>
        <div className="flex-shrink-0 font-black bg-neo-yellow neo-border px-6 py-2 rounded-xl">
          {currentQuestionIndex + 1} / {totalQuestions}
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="h-4 w-full bg-white neo-border rounded-full overflow-hidden">
        <div 
          className="h-full bg-neo-green border-r-4 border-black transition-all duration-300"
          style={{ width: `${progressPercentage}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="neo-card bg-white min-h-[400px] flex flex-col p-8 md:p-12 relative overflow-hidden">
        <div className="absolute -left-10 -top-10 w-32 h-32 bg-neo-pink rounded-full opacity-20 pointer-events-none" />
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-neo-blue rounded-full opacity-20 pointer-events-none" />

        <h3 className="text-3xl md:text-4xl font-black mb-12 leading-snug relative z-10 text-center">
          {currentQuestion.question}
        </h3>

        <div className="space-y-4 flex-1 relative z-10 max-w-2xl mx-auto w-full">
          {currentQuestion.options.map((option, i) => {
            const isSelected = selectedAnswers[currentQuestionIndex] === option;
            return (
              <button
                key={i}
                onClick={() => handleSelectAnswer(option)}
                className={`w-full text-left p-6 rounded-2xl border-4 font-bold text-xl transition-all ${
                  isSelected 
                  ? 'border-black bg-neo-yellow translate-x-4 neo-shadow' 
                  : 'border-transparent bg-gray-100 hover:border-black/20 hover:bg-gray-200'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="pt-12 flex justify-end relative z-10">
          <button
            onClick={handleNext}
            disabled={!selectedAnswers[currentQuestionIndex] || isSaving}
            className="neo-button bg-neo-orange flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-xl"
          >
            {isSaving ? (
              <>Menyimpan... <Loader2 className="animate-spin" size={24} /></>
            ) : isLastQuestion ? (
              'Lihat Hasil'
            ) : (
              <>Selanjutnya <ArrowRight size={24} strokeWidth={3} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
