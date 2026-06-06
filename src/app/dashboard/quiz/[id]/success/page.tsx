'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { Bookmark, Play, CheckCircle2, Loader2, Download, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { generateQuizPDF } from '@/lib/pdf-generator';

export default function QuizSuccessPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { user } = useAuth();
  const { error: showError, success: showSuccess, info: showInfo } = useToast();
  
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      if (!id || !user) return;
      try {
        const docRef = doc(db, 'quizzes', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Security: cek kepemilikan kuis
          if (data.userId !== user.uid) {
            showError('Kamu tidak punya akses ke kuis ini!');
            router.push('/dashboard');
            return;
          }
          setTopic(data.topic || 'Kuis Baru');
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

  const handlePlayNow = () => {
    router.push(`/dashboard/quiz/${id}`);
  };

  const handleSaveForLater = async () => {
    if (!id) return;
    try {
      setIsSaving(true);
      const docRef = doc(db, 'quizzes', id);
      await updateDoc(docRef, { savedForLater: true });
      showSuccess('Kuis berhasil disimpan untuk nanti!');
      router.push('/dashboard/saved');
    } catch (error) {
      console.error('Gagal menyimpan kuis:', error);
      showError('Gagal menyimpan kuis. Coba lagi!');
      setIsSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!id) return;
    try {
      setIsDownloading(true);
      const docRef = doc(db, 'quizzes', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        generateQuizPDF(docSnap.data() as any);
        showSuccess('PDF berhasil diunduh!');
      } else {
        showError('Data kuis tidak ditemukan.');
      }
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showError('Gagal mengunduh PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/share/${id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      showInfo('🔗 Link kuis berhasil disalin ke clipboard! Bagikan ke temanmu.');
    }).catch(() => {
      showError('Gagal menyalin link.');
    });
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-neo-purple" size={48} />
        <p className="font-bold text-xl">Mempersiapkan kuis kamu...</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ scale: 0.9, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="max-w-3xl mx-auto mt-12"
    >
      <div className="bg-white border-4 border-black rounded-3xl p-6 sm:p-8 md:p-12 shadow-[4px_4px_0px_#000] md:shadow-[8px_8px_0px_#000] text-center relative overflow-hidden">
        
        {/* Dekorasi Background */}
        <div className="absolute -top-12 -left-12 w-32 h-32 md:w-40 md:h-40 bg-neo-yellow rounded-full opacity-30 border-4 border-black"></div>
        <div className="absolute -bottom-12 -right-12 w-24 h-24 md:w-32 md:h-32 bg-neo-pink rounded-full opacity-30 border-4 border-black"></div>

        <div className="relative z-10 flex flex-col items-center">
          <motion.div 
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 12 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
            className="bg-neo-green p-4 rounded-full border-4 border-black shadow-[4px_4px_0px_#000] mb-6"
          >
            <CheckCircle2 size={64} className="text-white" />
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-4xl md:text-5xl font-black mb-4 uppercase tracking-tighter"
          >
            Kuis Berhasil Dibuat! 🎉
          </motion.h1>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gray-100 border-4 border-black rounded-2xl p-6 w-full mb-8 shadow-[4px_4px_0px_#000]"
          >
            <p className="font-bold text-gray-500 mb-2 uppercase text-sm">Topik Kuis</p>
            <h2 className="text-2xl md:text-3xl font-black leading-tight text-neo-purple">
              {topic}
            </h2>
          </motion.div>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="font-bold text-xl text-gray-700 mb-8"
          >
            Kamu mau ngerjain kuisnya sekarang atau disimpen dulu buat belajar nanti?
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col gap-4 w-full"
          >
            <div className="flex flex-col sm:flex-row gap-4 w-full">
              <button 
                onClick={handlePlayNow}
                className="flex-1 bg-neo-yellow hover:bg-yellow-300 border-4 border-black rounded-2xl py-4 px-6 font-black text-xl flex items-center justify-center gap-3 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] active:translate-y-1 active:shadow-none transition-all uppercase"
              >
                <Play size={24} fill="currentColor" />
                Kerjakan Sekarang
              </button>
              
              <button 
                onClick={handleSaveForLater}
                disabled={isSaving}
                className="flex-1 bg-white hover:bg-gray-50 border-4 border-black rounded-2xl py-4 px-6 font-black text-xl flex items-center justify-center gap-3 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] active:translate-y-1 active:shadow-none transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : (
                  <Bookmark size={24} />
                )}
                Simpan untuk Nanti
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full">
              <button 
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex-1 bg-neo-blue hover:bg-blue-400 text-white border-4 border-black rounded-2xl py-4 px-6 font-black text-xl flex items-center justify-center gap-3 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] active:translate-y-1 active:shadow-none transition-all disabled:opacity-70 disabled:cursor-not-allowed uppercase"
              >
                {isDownloading ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : (
                  <Download size={24} />
                )}
                Unduh PDF
              </button>

              <button 
                onClick={handleShare}
                className="flex-1 bg-neo-pink hover:bg-pink-400 text-white border-4 border-black rounded-2xl py-4 px-6 font-black text-xl flex items-center justify-center gap-3 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] active:translate-y-1 active:shadow-none transition-all uppercase"
              >
                <Share2 size={24} />
                Bagikan
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
