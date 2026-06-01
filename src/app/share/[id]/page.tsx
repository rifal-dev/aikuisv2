'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { BrainCircuit, Loader2, Download, Save, Users, AlertCircle, LogIn } from 'lucide-react';
import { motion } from 'framer-motion';
import { generateQuizPDF } from '@/lib/pdf-generator';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface QuizData {
  id: string;
  topic: string;
  difficulty: string;
  questions: any[];
  timeLimit?: number;
  originalPrompt?: string;
  method?: string;
}

export default function ShareQuizPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { error: showError, success: showSuccess, info: showInfo } = useToast();

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cloning, setCloning] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (authLoading) return; // Wait for auth state to resolve
      
      try {
        // Fetch directly from Firestore using client SDK
        // This works because the user's auth token is automatically included
        const docRef = doc(db, 'quizzes', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setQuiz({
            id: docSnap.id,
            topic: data.topic || '',
            difficulty: data.difficulty || '',
            questions: data.questions || [],
            timeLimit: data.timeLimit || 0,
            originalPrompt: data.originalPrompt || '',
            method: data.method || 'prompt',
          });
        } else {
          showError('Kuis tidak ditemukan.');
        }
      } catch (error: any) {
        console.error('Error fetching shared quiz:', error);
        // If permission denied, user needs to login first
        if (error?.code === 'permission-denied' || error?.message?.includes('permission')) {
          setNeedsLogin(true);
        } else {
          showError('Gagal memuat kuis.');
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchQuiz();
  }, [id, authLoading, user]);

  const handleLogin = () => {
    router.push(`/login?redirect=/share/${id}`);
  };

  const handleDownloadPDF = () => {
    if (!quiz) return;
    try {
      generateQuizPDF(quiz);
      showSuccess('PDF berhasil diunduh!');
    } catch (e) {
      showError('Gagal mengunduh PDF');
    }
  };

  const handlePlayOrSave = async () => {
    if (!quiz) return;

    // Jika belum login, redirect ke halaman login
    if (!user) {
      showInfo('Silakan login terlebih dahulu untuk menyimpan dan memainkan kuis.');
      router.push(`/login?redirect=/share/${id}`);
      return;
    }

    try {
      setCloning(true);

      // Cek apakah ini kuis milik sendiri
      const originalRef = doc(db, 'quizzes', id);
      const originalSnap = await getDoc(originalRef);
      if (originalSnap.exists() && originalSnap.data().userId === user.uid) {
        showInfo('Ini kuis kamu sendiri. Membuka kuis...');
        router.push(`/dashboard/quiz/${id}`);
        return;
      }

      showInfo('Menduplikasi kuis ke akun kamu...');

      // Clone kuis ke akun user
      const docRef = await addDoc(collection(db, 'quizzes'), {
        topic: quiz.topic,
        userId: user.uid,
        questions: quiz.questions,
        difficulty: quiz.difficulty,
        timeLimit: quiz.timeLimit || 0,
        method: quiz.method || 'shared',
        originalPrompt: quiz.originalPrompt || '',
        savedForLater: false,
        createdAt: serverTimestamp(),
        sharedFrom: id,
      });

      showSuccess('Kuis berhasil disimpan! Membuka kuis...');
      router.push(`/dashboard/quiz/${docRef.id}`);
      
    } catch (error) {
      console.error('Clone error:', error);
      showError('Gagal menyimpan kuis. Silakan coba lagi.');
      setCloning(false);
    }
  };

  // Loading state
  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neo-bg">
        <Loader2 className="animate-spin text-neo-purple" size={48} />
        <p className="font-bold text-lg mt-4">Memuat Kuis...</p>
      </div>
    );
  }

  // User needs to login to view this quiz
  if (needsLogin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neo-bg p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl border-4 border-black shadow-[8px_8px_0px_#000] text-center max-w-md w-full"
        >
          <div className="bg-neo-purple p-4 rounded-full border-4 border-black shadow-[4px_4px_0px_#000] w-fit mx-auto mb-6">
            <LogIn className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-black mb-2">Login Diperlukan</h1>
          <p className="text-gray-600 font-medium mb-6">
            Seseorang membagikan kuis ini denganmu! Silakan login terlebih dahulu untuk melihat dan memainkan kuisnya.
          </p>
          <button 
            onClick={handleLogin}
            className="w-full neo-button bg-neo-yellow text-black py-3 font-black text-lg"
          >
            Login Sekarang
          </button>
        </motion.div>
      </div>
    );
  }

  // Quiz not found
  if (!quiz) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-neo-bg p-6">
        <div className="bg-white p-8 rounded-2xl border-4 border-black shadow-[8px_8px_0px_#000] text-center max-w-md w-full">
          <AlertCircle className="w-16 h-16 text-neo-pink mx-auto mb-4" />
          <h1 className="text-2xl font-black mb-2">Kuis Tidak Ditemukan</h1>
          <p className="text-gray-600 font-medium mb-6">Mungkin link yang kamu buka salah atau kuis sudah dihapus oleh pemiliknya.</p>
          <button 
            onClick={() => router.push('/')}
            className="w-full neo-button bg-neo-blue text-white py-3 font-bold"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  // Quiz loaded successfully
  return (
    <div className="min-h-screen bg-neo-bg flex items-center justify-center p-4 sm:p-6 md:p-12 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-10 left-10 w-24 h-24 bg-neo-yellow rounded-full border-4 border-black mix-blend-multiply opacity-50 blur-sm"></div>
      <div className="absolute bottom-10 right-10 w-32 h-32 bg-neo-blue rounded-full border-4 border-black mix-blend-multiply opacity-50 blur-sm"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-white border-4 border-black rounded-2xl shadow-[8px_8px_0px_#000] overflow-hidden relative z-10"
      >
        <div className="bg-neo-purple border-b-4 border-black p-6 sm:p-8 flex items-start gap-4">
          <div className="bg-white p-3 border-4 border-black rounded-xl rotate-[-5deg] shadow-[4px_4px_0px_#000]">
            <BrainCircuit size={32} className="text-neo-purple" />
          </div>
          <div className="flex-1 text-white">
            <h2 className="font-black text-xs uppercase tracking-widest mb-1 text-white/80">Kuis Publik</h2>
            <h1 className="text-2xl sm:text-3xl font-black leading-tight line-clamp-3">{quiz.topic}</h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 border-2 border-black rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-[4px_4px_0px_rgba(0,0,0,0.1)]">
              <span className="text-3xl font-black text-neo-purple">{quiz.questions.length}</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Soal</span>
            </div>
            <div className="bg-gray-50 border-2 border-black rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-[4px_4px_0px_rgba(0,0,0,0.1)]">
              <span className="text-lg font-black text-neo-green uppercase">{quiz.difficulty}</span>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider mt-1">Kesulitan</span>
            </div>
          </div>

          <div className="bg-neo-blue/10 border-2 border-neo-blue text-neo-blue p-4 rounded-xl flex items-start gap-3">
            <Users className="w-6 h-6 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-bold leading-relaxed">
              Seseorang telah membagikan kuis ini denganmu! Kamu bisa memainkannya secara interaktif atau mengunduhnya sebagai PDF.
            </p>
          </div>

          <div className="pt-4 border-t-2 border-dashed border-gray-200 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handlePlayOrSave}
              disabled={cloning}
              className="flex-1 neo-button bg-neo-yellow py-3.5 px-4 flex items-center justify-center gap-2 group shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] transition-all"
            >
              {cloning ? (
                <><Loader2 className="animate-spin w-5 h-5" /> Menyimpan...</>
              ) : (
                <>
                  <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span className="font-black">Simpan & Mainkan</span>
                </>
              )}
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={cloning}
              className="sm:w-auto neo-button bg-white text-black py-3.5 px-6 flex items-center justify-center gap-2 shadow-[4px_4px_0px_#000] hover:bg-gray-50"
            >
              <Download className="w-5 h-5" />
              <span className="font-black">Unduh PDF</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
