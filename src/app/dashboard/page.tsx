'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Paperclip, Settings, Sparkles, Send, Loader2, X, ChevronUp, ChevronDown, Bot, Timer, Plus, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import QuizCard from '@/components/QuizCard';
import QuizSettings from '@/components/QuizSettings';
import { motion, AnimatePresence } from 'framer-motion';

const AI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite' },
];

const LOADING_MESSAGES = [
  "🧠 AI lagi mikir keras nih...",
  "📚 Lagi baca-baca materinya...",
  "✍️ Nyusun soal satu per satu...",
  "🔍 Cari pertanyaan yang pas buat kamu...",
  "⚡ Bentar lagi kelar, sabar ya...",
  "🎯 Bikin pilihan jawaban yang tricky...",
  "🤖 Otak AI lagi diperas abis...",
  "🎲 Randomize tingkat kesulitan..."
];

export default function DashboardPage() {
  const [topic, setTopic] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  // Settings State
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('sedang');
  const [timeLimit, setTimeLimit] = useState(0); // 0 = tanpa batas
  const [selectedModel, setSelectedModel] = useState(AI_MODELS[0].id);
  
  // UI State
  const [showSettings, setShowSettings] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentQuizzes, setRecentQuizzes] = useState<any[]>([]);
  const [fetchingQuizzes, setFetchingQuizzes] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const { error: showError, success: showSuccess, info: showInfo } = useToast();

  // Load from Local Storage on Mount and AbortController Cleanup
  useEffect(() => {
    setMounted(true);
    const savedCount = localStorage.getItem('quiz_questionCount');
    const savedDiff = localStorage.getItem('quiz_difficulty');
    const savedTime = localStorage.getItem('quiz_timeLimit');
    const savedModel = localStorage.getItem('quiz_aiModel');
    if (savedCount) setQuestionCount(Number(savedCount));
    if (savedDiff) setDifficulty(savedDiff);
    if (savedTime) setTimeLimit(Number(savedTime));
    if (savedModel && AI_MODELS.find(m => m.id === savedModel)) setSelectedModel(savedModel);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Rotate loading messages
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 3000);
    } else {
      setLoadingMessageIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch Recent Quizzes
  useEffect(() => {
    async function fetchRecent() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'quizzes'),
          where('userId', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        const fetched = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter((quiz: any) => !quiz.savedForLater);
        
        fetched.sort((a: any, b: any) => {
          const dateA = a.createdAt?.toMillis() || 0;
          const dateB = b.createdAt?.toMillis() || 0;
          return dateB - dateA;
        });
        
        setRecentQuizzes(fetched.slice(0, 3));
      } catch (err) {
        console.error("Error fetching recent quizzes:", err);
      } finally {
        setFetchingQuizzes(false);
      }
    }
    fetchRecent();
  }, [user]);

  // Save Settings to Local Storage
  const handleSaveSettings = () => {
    localStorage.setItem('quiz_questionCount', questionCount.toString());
    localStorage.setItem('quiz_difficulty', difficulty);
    localStorage.setItem('quiz_timeLimit', timeLimit.toString());
    setShowSettings(false);
    showSuccess('Pengaturan disimpan!');
  };

  const handleSelectModel = (modelId: string) => {
    setSelectedModel(modelId);
    localStorage.setItem('quiz_aiModel', modelId);
    setShowModelDropdown(false);
  };

  const ALLOWED_TYPES = ['.pdf', '.docx', '.txt'];
  const MAX_FILE_MB = 5;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      const ext = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      
      if (!ALLOWED_TYPES.includes(ext)) {
        showError(`Format tidak didukung. Gunakan: ${ALLOWED_TYPES.join(', ')}`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      if (selectedFile.size > MAX_FILE_MB * 1024 * 1024) {
        showError(`File terlalu besar. Maksimal ${MAX_FILE_MB}MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      setFile(selectedFile);
      showInfo(`File siap: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    showInfo('Pembuatan kuis dibatalkan.');
  };

  const handleGenerate = async () => {
    if (!topic.trim() && !file) {
      showError('Masukkan topik atau upload file dulu!');
      return;
    }
    if (!user) {
      showError('Kamu harus login dulu!');
      return;
    }

    try {
      setLoading(true);

      // Ambil Firebase ID Token untuk autentikasi server
      const idToken = await user.getIdToken();

      let res: Response;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (file) {
        // ── Mode Dokumen ─────────────────────────────────────────────────────
        showInfo('Membaca dokumen dan mengirim ke AI...');
        const formData = new FormData();
        formData.append('file', file);
        formData.append('questionCount', String(questionCount));
        formData.append('difficulty', difficulty);
        formData.append('model', selectedModel);

        res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${idToken}` },
          body: formData,
          signal: controller.signal,
        });
      } else {
        // ── Mode Prompt / Topik ──────────────────────────────────────────────
        res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
          body: JSON.stringify({ type: 'prompt', topic, questionCount, difficulty, model: selectedModel }),
          signal: controller.signal,
        });
      }

      const data = await res.json();
      
      abortControllerRef.current = null;

      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat kuis dari server');
      }
      
      const quizResult = data.data;

      const docRef = await addDoc(collection(db, 'quizzes'), {
        topic: quizResult.title || (file ? file.name : topic),
        originalPrompt: file ? `[Dokumen: ${file.name}]` : topic,
        userId: user.uid,
        questions: quizResult.questions,
        difficulty,
        timeLimit,
        method: file ? 'document' : 'prompt',
        savedForLater: false,
        createdAt: serverTimestamp(),
      });

      showSuccess('Kuis berhasil digenerate!');
      router.push(`/dashboard/quiz/${docRef.id}/success`);
      
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log("Quiz generation aborted by user.");
        setLoading(false);
        abortControllerRef.current = null;
        return;
      }

      console.error("Error generating quiz:", error);
      let errorMessage = error.message || "Terjadi kesalahan tidak terduga.";
      
      // Jika error berupa string JSON dari API (seperti Gemini 503/429 error)
      if (typeof errorMessage === 'string' && (errorMessage.startsWith('{') || errorMessage.includes('high demand') || errorMessage.includes('503') || errorMessage.includes('429') || errorMessage.includes('quota'))) {
        try {
          const parsed = JSON.parse(errorMessage);
          if (parsed.error?.code === 429 || parsed.error?.status === 'RESOURCE_EXHAUSTED') {
            errorMessage = "Yahh, layanan AI sedang kewalahan karena terlalu banyak pengguna. Coba lagi dalam beberapa menit ya! ⏳";
          } else if (parsed.error?.code === 503 || parsed.error?.status === 'UNAVAILABLE') {
            errorMessage = "Server AI sedang sibuk banget (Overloaded). Tunggu sebentar lalu coba lagi ya! 🚀";
          } else if (parsed.error?.message) {
            errorMessage = "Gagal memproses: " + parsed.error.message;
          } else {
            errorMessage = "Gagal memproses kuis dari AI. Coba lagi nanti.";
          }
        } catch (e) {
          // Bukan JSON, tapi mengandung kata kunci
          if (errorMessage.includes("429") || errorMessage.includes("quota") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
            errorMessage = "Layanan AI sedang ramai banget nih. Istirahat dulu sebentar, lalu coba lagi ya! ☕";
          } else if (errorMessage.includes("503") || errorMessage.includes("high demand") || errorMessage.includes("UNAVAILABLE")) {
            errorMessage = "Server AI sedang penuh. Silakan coba lagi sebentar ya! 🚀";
          } else {
            errorMessage = "Terjadi kesalahan saat menghubungi AI. Coba ulangi lagi.";
          }
        }
      } else if (typeof errorMessage === 'object') {
        errorMessage = "Terjadi kesalahan sistem AI. Silakan coba lagi.";
      }
      
      showError(errorMessage);
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading && (topic.trim() || file)) {
        handleGenerate();
      }
    }
  };

  const currentModelLabel = AI_MODELS.find(m => m.id === selectedModel)?.label || selectedModel;

  return (
    <div className={`flex flex-col w-full ${loading ? 'fixed inset-0 z-40 bg-neo-bg md:left-64 pb-[80px] md:pb-6' : 'relative min-h-[calc(100vh-120px)] pb-4'}`}>
      {/* Polka Dot Background (hanya saat loading) */}
      {loading && (
        <div 
          className="absolute inset-0 z-0 opacity-[0.15] pointer-events-none" 
          style={{ 
            backgroundImage: 'radial-gradient(#1C1C1C 2px, transparent 2px)', 
            backgroundSize: '24px 24px' 
          }}
        />
      )}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 md:gap-4 relative z-10 w-full max-w-xl mx-auto overflow-hidden min-h-0 pt-4 md:pt-8">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            className="bg-neo-yellow neo-border p-3 md:p-4 rounded-full neo-shadow shrink-0"
          >
            <Bot size={36} className="text-neo-fg" strokeWidth={1.5} />
          </motion.div>
          
          <div className="h-10 md:h-14 flex items-center justify-center shrink-0">
            <AnimatePresence mode="wait">
              <motion.p
                key={loadingMessageIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="text-xl md:text-2xl font-black text-center px-4"
              >
                {LOADING_MESSAGES[loadingMessageIndex]}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="w-full mt-1 md:mt-2 px-4 flex justify-center flex-1 min-h-[60px] max-h-[260px] overflow-hidden">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="bg-white border-4 border-black rounded-2xl flex flex-col h-full shadow-[4px_4px_0px_#000] overflow-hidden animate-pulse w-full max-w-sm"
            >
              {/* Faux Top Accent */}
              <div className="h-1 md:h-3 w-full bg-gray-200 border-b-4 border-black shrink-0"></div>
              
              <div className="p-2 md:p-5 flex flex-col flex-1 overflow-hidden justify-between">
                {/* Header tags */}
                <div className="flex justify-between items-start mb-1 shrink-0">
                  <div className="flex gap-2">
                    <div className="h-4 w-12 md:h-5 md:w-14 bg-gray-200 rounded-full border-2 border-black"></div>
                    <div className="h-4 w-14 md:h-5 md:w-16 bg-gray-200 rounded-full border-2 border-black"></div>
                  </div>
                  <div className="h-6 w-6 md:h-7 md:w-7 bg-gray-200 rounded-lg border-2 border-black"></div>
                </div>
                
                {/* Title lines */}
                <div className="space-y-2 flex flex-col justify-center my-1">
                  <div className="h-5 bg-gray-200 rounded w-full"></div>
                  <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-5 bg-gray-200 rounded w-5/6"></div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2 mt-auto shrink-0">
                  <div className="flex-1 h-9 bg-gray-200 border-2 border-black rounded-xl"></div>
                  <div className="flex-none w-9 h-9 bg-gray-200 border-2 border-black rounded-xl"></div>
                </div>
              </div>
            </motion.div>
          </div>
          
          <div className="w-full px-4 mt-4">
            <div className="bg-white rounded-full h-4 neo-border overflow-hidden w-full relative">
              <motion.div 
                className="bg-neo-green h-full border-r-2 border-black absolute left-0 top-0" 
                animate={{ width: ['0%', '100%'] }} 
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 mb-6 relative z-10 pt-4">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black mb-2 tracking-tighter">Mau belajar apa<br/>hari ini? ✨</h1>
          <p className="font-bold text-lg md:text-xl text-gray-700">Ketik topik atau upload materi, biar AI yang siapkan kuisnya.</p>
        </div>
      )}

      <div className={`flex flex-col relative transition-all duration-500 ease-in-out z-20 ${loading ? 'mt-auto shrink-0 px-4 md:px-8' : ''}`}>
        {/* Selected File Indicator (Outside & Above Textarea with smooth height transition) */}
        <div 
          className={`grid transition-all duration-300 ease-out z-10 ${
            file ? 'grid-rows-[1fr] opacity-100 translate-y-0' : 'grid-rows-[0fr] opacity-0 translate-y-2'
          }`}
        >
          <div className="overflow-hidden">
            {/* Tambahan margin bottom kecil di dalam biar bayangan (shadow) nggak kepotong */}
            <div className="inline-flex items-center gap-2 bg-neo-green px-4 py-2 rounded-xl neo-border shadow-[2px_2px_0px_#000] mb-2">
              <Paperclip size={16} className="text-neo-fg font-bold" />
              <span className="font-bold text-sm text-neo-fg max-w-[200px] truncate">
                {file?.name}
              </span>
              <button 
                onClick={handleRemoveFile}
                className="ml-2 p-1 hover:bg-black/10 rounded-full transition-colors"
                title="Hapus File"
              >
                <X size={16} className="text-neo-fg font-bold" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Unified Input Interface */}
        <div className="neo-card bg-white p-2 md:p-2 relative rounded-3xl group transition-all focus-within:neo-shadow-lg focus-within:-translate-y-1 overflow-visible">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik topik kuis di sini (misal: Kerajaan Majapahit)..."
            className="w-full bg-transparent px-4 md:px-6 pt-4 md:pt-6 pb-2 text-lg md:text-xl font-bold resize-none focus:outline-none min-h-[80px] md:min-h-[60px]"
            disabled={loading}
          />

          {/* Input Controls (Bottom Area) */}
          <div className="flex items-center justify-between p-2 md:p-3 pt-0 gap-2">
            
            {/* Kiri: File, Settings, & Info */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Add File Button */}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".pdf,.docx,.txt"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-full bg-transparent hover:bg-gray-100 transition-colors flex-shrink-0 text-gray-700 hover:text-black"
                title="Upload Materi"
              >
                <Plus size={24} />
              </button>
              
              {/* Settings Button & Info */}
              <button 
                onClick={() => setShowSettings(true)}
                className="px-3 py-2.5 rounded-xl bg-transparent hover:bg-gray-100 transition-colors group flex items-center gap-2"
                title="Pengaturan Kuis"
              >
                <SlidersHorizontal size={20} className="text-gray-700 group-hover:text-black flex-shrink-0" />
                <span className="font-bold text-[11px] sm:text-xs text-gray-500 group-hover:text-black transition-colors whitespace-nowrap">
                  {questionCount} Soal • {difficulty} {timeLimit > 0 ? `• ${timeLimit}m` : ''}
                </span>
              </button>
            </div>

            {/* Kanan: Model & Send */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Model Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button 
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                  className="flex items-center gap-1 sm:gap-2 bg-transparent hover:bg-gray-100 px-3 py-2.5 rounded-xl transition-colors font-bold text-xs sm:text-sm text-gray-700"
                >
                  <span className="truncate max-w-[80px] sm:max-w-none">{currentModelLabel.replace('Gemini 2.5 ', '')}</span>
                  <ChevronDown size={16} className={`flex-shrink-0 transition-transform duration-200 ${showModelDropdown ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {showModelDropdown && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="absolute bottom-full right-0 mb-3 w-[200px] sm:w-64 bg-white text-neo-fg border-4 border-black rounded-xl shadow-[4px_4px_0px_#000] z-50 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b-4 border-black bg-neo-bg text-xs font-black uppercase tracking-widest">
                        Pilih Model AI
                      </div>
                      <div className="flex flex-col">
                        {AI_MODELS.map((model, index) => (
                          <button
                            key={model.id}
                            onClick={() => handleSelectModel(model.id)}
                            className={`w-full text-left px-4 py-3 font-bold transition-colors ${
                              selectedModel === model.id 
                                ? 'bg-neo-yellow text-black' 
                                : 'bg-white hover:bg-neo-pink/20 text-black'
                            } ${index !== AI_MODELS.length - 1 ? 'border-b-2 border-black/10' : ''}`}
                          >
                            {model.label}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Generate / Cancel Button */}
              {loading ? (
                <button 
                  onClick={handleCancel}
                  className="w-11 h-11 bg-neutral-900 hover:bg-neutral-800 text-white rounded-full flex items-center justify-center transition-all active:scale-95 flex-shrink-0"
                  title="Batalkan"
                >
                  <div className="w-3.5 h-3.5 bg-white rounded-[2px]" />
                </button>
              ) : (
                <button 
                  onClick={handleGenerate}
                  disabled={!topic.trim() && !file}
                  className={`p-2.5 rounded-full transition-all flex items-center justify-center flex-shrink-0 ${
                    !topic.trim() && !file
                      ? 'text-gray-300 cursor-not-allowed' 
                      : 'text-black hover:bg-gray-100 active:scale-95'
                  }`}
                  title="Kirim"
                >
                  <Send size={24} fill="currentColor" strokeWidth={1} />
                </button>
              )}
            </div>
          </div>


        </div>
      </div>

      {/* Recent Quizzes Bento Section */}
      {!loading && (
        <div className="neo-card bg-white mt-8 md:mt-12">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 border-b-4 border-black pb-4">
          <h2 className="text-2xl md:text-3xl font-black flex items-center gap-3">
            <div className="bg-neo-orange p-2 rounded-full neo-border">
              <Sparkles size={24} className="text-white" />
            </div>
            Kuis Terakhir
          </h2>
          {recentQuizzes.length > 0 && (
            <Link href="/dashboard/library" className="font-bold hover:underline decoration-4 underline-offset-4 decoration-neo-pink text-center sm:text-left">
              Lihat Semua
            </Link>
          )}
        </div>
        
        {fetchingQuizzes ? (
          <div className="text-center py-12">
            <Loader2 className="animate-spin mx-auto text-neo-fg" size={48} />
            <p className="font-bold mt-4">Memuat kuis...</p>
          </div>
        ) : recentQuizzes.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentQuizzes.map(quiz => (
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
          <div className="text-center py-12 bg-neo-bg rounded-3xl neo-border border-dashed border-4">
            <p className="font-extrabold text-xl mb-6">Belum ada kuis nih!</p>
            <button 
              onClick={() => document.querySelector('textarea')?.focus()}
              className="neo-button bg-neo-yellow inline-flex shadow-[2px_2px_0px_#000]"
            >
              Bikin Kuis Pertama
            </button>
          </div>
        )}
      </div>
      )}

      {/* Settings Popup Overlay (Rendered via Portal for z-index safety) */}
      {mounted && createPortal(
        <AnimatePresence>
          {showSettings && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 pointer-events-none">
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-black/40 pointer-events-auto"
                onClick={() => setShowSettings(false)}
              />
              
              {/* Modal Content */}
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="bg-white neo-border neo-shadow rounded-3xl max-w-lg w-full relative max-h-[85vh] flex flex-col overflow-hidden pointer-events-auto"
              >
                <div className="p-4 sm:p-6 md:p-8 pb-4 border-b-4 border-black bg-white z-10 flex-shrink-0 relative flex items-center justify-between">
                  <h3 className="text-xl sm:text-2xl font-black">Pengaturan Kuis ⚙️</h3>
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="p-2 hover:bg-gray-200 rounded-xl transition-colors border-2 border-transparent hover:border-black"
                  >
                    <X size={24} />
                  </button>
                </div>
                
                <div className="p-4 sm:p-6 md:p-8 pt-6 overflow-y-auto flex-1">
                  <QuizSettings
                    questionCount={questionCount}
                    setQuestionCount={setQuestionCount}
                    difficulty={difficulty}
                    setDifficulty={setDifficulty}
                    timeLimit={timeLimit}
                    setTimeLimit={setTimeLimit}
                  />

                  <button 
                    onClick={handleSaveSettings}
                    className="neo-button w-full bg-neo-yellow mt-8 shadow-[4px_4px_0px_#000] py-4 text-lg"
                  >
                    Simpan Pengaturan
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
