'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { BrainCircuit, CheckCircle2, Loader2, XCircle, ChevronLeft, ChevronRight, LayoutGrid, Send, Timer, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MarkdownRenderer from '@/components/MarkdownRenderer';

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
  timeLimit?: number; // in minutes, 0 or undefined = no limit
}

export default function QuizExecutionPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const router = useRouter();
  const { error: showError } = useToast();

  const STORAGE_KEY = `quiz_answers_${id}`;
  const STORAGE_IDX_KEY = `quiz_index_${id}`;

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => {
    if (typeof window === 'undefined') return 0;
    const saved = sessionStorage.getItem(`quiz_index_${id}`);
    return saved ? parseInt(saved, 10) : 0;
  });
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>(() => {
    if (typeof window === 'undefined') return {};
    const saved = sessionStorage.getItem(`quiz_answers_${id}`);
    return saved ? JSON.parse(saved) : {};
  });
  const [isFinished, setIsFinished] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null); // seconds
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasAutoSubmitted = useRef(false);

  // Persist answers to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selectedAnswers));
  }, [selectedAnswers, STORAGE_KEY]);

  // Persist current index
  useEffect(() => {
    sessionStorage.setItem(STORAGE_IDX_KEY, String(currentQuestionIndex));
  }, [currentQuestionIndex, STORAGE_IDX_KEY]);

  // ── Timer Logic ──────────────────────────────────────────────────────────────
  const STORAGE_TIMER_KEY = `quiz_timer_${id}`;

  // Initialize timer once quiz is loaded
  useEffect(() => {
    if (!quiz || isFinished) return;
    const limit = quiz.timeLimit;
    if (!limit || limit <= 0) {
      setTimeRemaining(null);
      return;
    }

    // Restore from sessionStorage if available
    const saved = sessionStorage.getItem(STORAGE_TIMER_KEY);
    if (saved) {
      const remaining = parseInt(saved, 10);
      setTimeRemaining(remaining > 0 ? remaining : 0);
    } else {
      setTimeRemaining(limit * 60);
    }
  }, [quiz, isFinished, STORAGE_TIMER_KEY]);

  // Countdown interval
  useEffect(() => {
    if (timeRemaining === null || timeRemaining <= 0 || isFinished) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev === null) return null;
        const next = prev - 1;
        sessionStorage.setItem(STORAGE_TIMER_KEY, String(next));
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeRemaining !== null && timeRemaining > 0 && !isFinished, STORAGE_TIMER_KEY]);

  // Auto-submit when time runs out
  useEffect(() => {
    if (timeRemaining === 0 && !isFinished && !hasAutoSubmitted.current) {
      hasAutoSubmitted.current = true;
      setTimedOut(true);
      handleSubmitRef.current();
    }
  }, [timeRemaining, isFinished]);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!id || !user) return;
      try {
        const docRef = doc(db, 'quizzes', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data() as QuizData;
          // Security: cek kepemilikan kuis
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
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [id, user, router, showError]);

  const handleSubmit = useCallback(async () => {
    if (!quiz) return;
    if (timerRef.current) clearInterval(timerRef.current);
    setIsSaving(true);
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) score++;
    });

    try {
      const docRef = doc(db, 'quizzes', id);
      await updateDoc(docRef, {
        lastPlayedAt: serverTimestamp(),
        savedForLater: false,
        highestScore: score,
        playCount: increment(1),
      });
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_IDX_KEY);
      sessionStorage.removeItem(`quiz_timer_${id}`);
    } catch (e) {
      console.error('Failed to save score:', e);
    } finally {
      setIsSaving(false);
      setIsFinished(true);
    }
  }, [quiz, selectedAnswers, id, STORAGE_KEY, STORAGE_IDX_KEY]);

  // Ref to latest handleSubmit for use in timer effect
  const handleSubmitRef = useRef(handleSubmit);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-neo-purple" size={48} />
        <p className="font-bold text-lg">Mempersiapkan Kuis...</p>
      </div>
    );
  }

  if (!quiz) return null;

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const totalQuestions = quiz.questions.length;

  const handleSelectAnswer = (option: string) => {
    if (isFinished) return;
    setSelectedAnswers(prev => ({ ...prev, [currentQuestionIndex]: option }));
  };

  // ── Timer Display Helper ──────────────────────────────────────────────────────
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const timerUrgent = timeRemaining !== null && timeRemaining <= 60;
  const timerWarning = timeRemaining !== null && timeRemaining <= 180 && !timerUrgent;

  // ---- Results Screen ----
  if (isFinished) {
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctAnswer) score++;
    });
    const pct = Math.round((score / totalQuestions) * 100);
    const isGreat = pct >= 80;
    const isOk = pct >= 50 && pct < 80;

    // Score label & color
    const scoreLabel = isGreat ? '🏆 Luar Biasa!' : isOk ? '👍 Cukup Baik!' : '📚 Perlu Belajar Lagi';
    const scoreAccent = isGreat ? 'bg-neo-green' : isOk ? 'bg-neo-yellow' : 'bg-neo-pink';

    return (
      <div className="min-h-screen bg-neo-bg">
        {/* Score Hero — animated slide-in */}
        <div className={`${scoreAccent} border-b-4 border-black`}>
          <div className="max-w-4xl mx-auto px-6 py-10 md:py-16 flex flex-col md:flex-row items-center gap-8 md:gap-12">
            {/* Score Circle */}
            <motion.div 
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              className="relative flex-shrink-0"
            >
              <div className="w-36 h-36 md:w-44 md:h-44 rounded-full bg-white border-4 border-black shadow-[6px_6px_0px_#000] flex flex-col items-center justify-center">
                <span className="text-4xl md:text-5xl font-black leading-none">{score}</span>
                <span className="text-sm font-bold text-gray-500 mt-1">dari {totalQuestions}</span>
              </div>
              {/* Animated ring */}
              <svg className="absolute inset-0 -rotate-90 w-full h-full" viewBox="0 0 144 144">
                <circle cx="72" cy="72" r="64" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="8" />
                <circle
                  cx="72" cy="72" r="64"
                  fill="none"
                  stroke="#1C1C1C"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 64}`}
                  strokeDashoffset={`${2 * Math.PI * 64 * (1 - pct / 100)}`}
                  className="transition-all duration-[1.5s] ease-out"
                />
              </svg>
            </motion.div>

            {/* Score Info */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-center md:text-left"
            >
              <p className="text-sm font-bold uppercase tracking-widest text-black/60 mb-1">{quiz.topic}</p>
              <h1 className="text-3xl md:text-4xl font-black mb-2">{scoreLabel}</h1>
              <p className="text-lg font-bold text-black/70">
                Kamu menjawab benar <span className="font-black text-black">{score} dari {totalQuestions} soal</span> ({pct}%)
              </p>
              <div className="mt-6 flex flex-wrap gap-3 justify-center md:justify-start">
                <button
                  onClick={() => router.push(`/dashboard/quiz/${id}`)}
                  className="bg-white border-4 border-black rounded-xl py-2.5 px-6 font-black text-base shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-0.5 transition-all"
                >
                  🔄 Ulangi Kuis
                </button>
                <button
                  onClick={() => router.push('/dashboard/library')}
                  className="bg-black text-white border-4 border-black rounded-xl py-2.5 px-6 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.3)] hover:bg-gray-800 transition-all"
                >
                  Kuis Saya →
                </button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Review Section */}
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-black p-2 rounded-xl">
              <BrainCircuit size={20} className="text-white" />
            </div>
            <h2 className="text-xl font-black">Review Jawaban</h2>
            <span className="ml-auto text-sm font-bold text-gray-500">{score} benar · {totalQuestions - score} salah</span>
          </div>

          {quiz.questions.map((q, idx) => {
            const userAnswer = selectedAnswers[idx];
            const isCorrect = userAnswer === q.correctAnswer;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className={`rounded-2xl border-4 border-black overflow-hidden shadow-[4px_4px_0px_#000] transition-all`}
              >
                {/* Question Header */}
                <div className={`flex items-center gap-3 px-5 py-3 border-b-4 border-black ${isCorrect ? 'bg-neo-green' : 'bg-neo-pink'}`}>
                  <span className="font-black text-sm">No. {idx + 1}</span>
                  {isCorrect
                    ? <CheckCircle2 size={18} className="ml-auto" />
                    : <XCircle size={18} className="ml-auto" />}
                  <span className="font-black text-sm">{isCorrect ? 'Benar' : 'Salah'}</span>
                </div>

                <div className="bg-white p-5 space-y-4">
                  {/* Question Text */}
                  <div className="font-semibold text-base leading-relaxed text-gray-900">
                    <MarkdownRenderer content={q.question} />
                  </div>

                  {/* Answers */}
                  <div className="grid sm:grid-cols-2 gap-2">
                      <div className={`rounded-xl border-2 p-3 text-sm overflow-hidden ${isCorrect ? 'border-green-400 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                        <p className="font-black text-xs uppercase mb-1 text-gray-500">Jawabanmu</p>
                        <div className={`font-bold ${isCorrect ? 'text-green-700' : 'text-red-600'}`}>
                          <MarkdownRenderer content={userAnswer || '—'} />
                        </div>
                      </div>
                      {!isCorrect && (
                        <div className="rounded-xl border-2 border-green-400 bg-green-50 p-3 text-sm overflow-hidden">
                          <p className="font-black text-xs uppercase mb-1 text-gray-500">Jawaban Benar</p>
                          <div className="font-bold text-green-700">
                            <MarkdownRenderer content={q.correctAnswer} />
                          </div>
                        </div>
                      )}
                  </div>

                  {/* AI Explanation */}
                  <div className="bg-gray-50 rounded-xl border-2 border-black/10 p-4">
                    <p className="font-black text-xs uppercase text-gray-400 mb-2 flex items-center gap-1">
                      <BrainCircuit size={12} /> Penjelasan AI
                    </p>
                    <div className="text-sm font-medium text-gray-700 leading-relaxed">
                      <MarkdownRenderer content={q.explanation} />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}

          <button
            onClick={() => router.push('/dashboard/library')}
            className="w-full mt-4 neo-button bg-white text-base flex justify-center py-3 hover:bg-neo-yellow"
          >
            Kembali ke Kuis Saya
          </button>
        </div>
      </div>
    );
  }

  // ---- Active Quiz Screen ----
  const answeredCount = Object.keys(selectedAnswers).length;
  const isAllAnswered = answeredCount === totalQuestions;

  return (
    <div className="flex flex-col md:flex-row h-screen bg-neo-bg w-full">
      {/* Sidebar Navigasi (Horizontal on Mobile, Vertical on Desktop) */}
      <div className="w-full md:w-72 bg-white border-b-4 md:border-b-0 md:border-r-4 border-black flex flex-col flex-shrink-0 md:h-screen z-30">
        <div className="p-3 md:p-4 border-b-4 border-black bg-neo-yellow flex items-center justify-between">
          <h2 className="font-black text-sm md:text-base leading-tight line-clamp-1 md:line-clamp-2 flex-1 mr-2" title={quiz.topic}>{quiz.topic}</h2>
          
          {/* Timer Display Mobile Only - Top Right */}
          <div className="md:hidden">
            {timeRemaining !== null && (
              <div className={`px-3 py-1 rounded-full border-2 border-black flex items-center gap-1 font-black text-sm ${
                timerUrgent ? 'bg-red-500 text-white animate-pulse' : timerWarning ? 'bg-amber-400' : 'bg-white'
              }`}>
                <Timer size={14} strokeWidth={3} />
                {formatTime(timeRemaining)}
              </div>
            )}
          </div>
        </div>

        {/* Question Navigation: Horizontal scroll on mobile, Grid on desktop */}
        <div className="p-3 md:flex-1 overflow-x-auto md:overflow-y-auto bg-gray-50 md:bg-white">
          <div className="hidden md:flex items-center gap-2 font-bold text-gray-500 mb-3 uppercase text-xs tracking-widest">
            <LayoutGrid size={14} /> Navigasi Soal
          </div>

          <div className="flex md:grid md:grid-cols-6 gap-2 md:gap-1.5 pb-2 md:pb-0 w-max md:w-auto">
            {quiz.questions.map((_, idx) => {
              const isAnswered = !!selectedAnswers[idx];
              const isCurrent = currentQuestionIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={[
                    'w-10 h-10 md:w-auto md:aspect-square flex-shrink-0 rounded-lg border-2 font-bold text-xs flex items-center justify-center transition-all',
                    isCurrent ? 'border-black scale-110 shadow-[2px_2px_0px_#000] z-10' : 'border-black/20 hover:border-black/50',
                    isCurrent && isAnswered ? 'bg-neo-green text-black' : '',
                    isCurrent && !isAnswered ? 'bg-neo-yellow text-black' : '',
                    !isCurrent && isAnswered ? 'bg-neo-green text-black border-black' : '',
                    !isCurrent && !isAnswered ? 'bg-white text-gray-400' : '',
                  ].join(' ')}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Timer Display Desktop Only */}
        {timeRemaining !== null && (
          <div className={`hidden md:block p-3 border-t-4 border-black transition-colors ${
            timerUrgent ? 'bg-red-100 animate-pulse' : timerWarning ? 'bg-amber-50' : 'bg-neo-purple/10'
          }`}>
            <div className="flex items-center gap-2 mb-1">
              {timerUrgent ? (
                <AlertTriangle size={14} className="text-red-600" strokeWidth={3} />
              ) : (
                <Timer size={14} className="text-neo-purple" strokeWidth={3} />
              )}
              <span className="font-bold text-xs uppercase tracking-widest text-gray-500">Sisa Waktu</span>
            </div>
            <div className={`font-black text-2xl tracking-wider tabular-nums ${
              timerUrgent ? 'text-red-600' : timerWarning ? 'text-amber-600' : 'text-neo-purple'
            }`}>
              {formatTime(timeRemaining)}
            </div>
            {/* Mini progress bar for time */}
            {quiz.timeLimit && quiz.timeLimit > 0 && (
              <div className="h-1.5 w-full bg-white border border-black/10 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full transition-all duration-1000 rounded-full ${
                    timerUrgent ? 'bg-red-500' : timerWarning ? 'bg-amber-400' : 'bg-neo-purple'
                  }`}
                  style={{ width: `${(timeRemaining / (quiz.timeLimit * 60)) * 100}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Progress Bar (Bottom of Sidebar/Top bar) */}
        <div className="p-2 md:p-3 border-t-4 border-black bg-white md:bg-gray-50 flex items-center md:block gap-3">
          <div className="font-bold text-xs md:text-sm md:mb-2 whitespace-nowrap">Terjawab: <span className="md:hidden">{answeredCount}/{totalQuestions}</span></div>
          <div className="h-2 md:h-3 w-full bg-gray-200 md:bg-white border-2 border-black rounded-full overflow-hidden flex-1">
            <div className="h-full bg-neo-green transition-all" style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}></div>
          </div>
          <div className="hidden md:block text-right text-xs font-bold mt-1">{answeredCount} / {totalQuestions}</div>
        </div>
      </div>

      {/* Konten Soal */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 pb-32">
          <div className="max-w-3xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div 
                key={currentQuestionIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-white border-4 border-black rounded-2xl p-5 md:p-10 shadow-[4px_4px_0px_#000] md:shadow-[8px_8px_0px_#000] relative mt-4 md:mt-0"
              >
                <div className="absolute -top-4 -left-2 md:-left-4 bg-neo-blue text-white font-black px-3 py-1.5 md:px-4 md:py-2 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000] rotate-[-5deg] text-xs md:text-sm">
                  Soal {currentQuestionIndex + 1}
                </div>

              {/* Teks soal proporsional */}
              <div className="text-lg md:text-xl font-semibold mt-4 mb-8 leading-relaxed text-gray-900">
                <MarkdownRenderer content={currentQuestion.question} />
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((option, i) => {
                  const isSelected = selectedAnswers[currentQuestionIndex] === option;
                  return (
                    <button
                      key={i}
                      onClick={() => handleSelectAnswer(option)}
                      className={`w-full text-left p-4 rounded-xl border-4 font-medium text-base transition-all overflow-hidden ${
                        isSelected
                          ? 'border-black bg-neo-yellow translate-x-2 shadow-[4px_4px_0px_#000]'
                          : 'border-transparent bg-gray-100 hover:border-black/20 hover:bg-gray-200'
                      }`}
                    >
                      <MarkdownRenderer content={option} />
                    </button>
                  );
                })}
              </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Bar Sticky */}
        <div className="absolute bottom-0 left-0 w-full bg-white border-t-4 border-black p-3 md:p-5 flex items-center justify-between z-20 pb-safe shadow-[0_-4px_0px_rgba(0,0,0,0.1)]">
          <button
            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
            className="neo-button bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 md:gap-2 py-2.5 md:py-3 px-3 md:px-6"
          >
            <ChevronLeft size={20} strokeWidth={3} />
            <span className="font-black text-sm md:text-base hidden sm:inline">Sebelumnya</span>
          </button>

          {currentQuestionIndex === totalQuestions - 1 ? (
            <button
              onClick={handleSubmit}
              disabled={!isAllAnswered || isSaving}
              title={!isAllAnswered ? `Masih ada ${totalQuestions - answeredCount} soal yang belum dijawab` : 'Kirim Jawaban'}
              className="neo-button bg-neo-green disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 py-2.5 md:py-3 px-4 md:px-8 shadow-[4px_4px_0px_#000]"
            >
              {isSaving ? (
                <><Loader2 className="animate-spin" size={20} /><span className="font-black text-sm md:text-base">Menyimpan...</span></>
              ) : (
                <><span className="font-black text-sm md:text-base">Kirim Jawaban</span> <Send size={18} strokeWidth={3} /></>
              )}
            </button>
          ) : (
            <button
              onClick={() => setCurrentQuestionIndex(prev => Math.min(totalQuestions - 1, prev + 1))}
              className="neo-button bg-neo-yellow flex items-center gap-1 md:gap-2 py-2.5 md:py-3 px-4 md:px-6 shadow-[4px_4px_0px_#000]"
            >
              <span className="font-black text-sm md:text-base">Selanjutnya</span>
              <ChevronRight size={20} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
