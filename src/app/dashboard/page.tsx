'use client';

import { useEffect, useRef, useState } from 'react';
import { Paperclip, Settings, Sparkles, Send, Loader2, X, ChevronUp, Bot, Timer } from 'lucide-react';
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
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }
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
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const router = useRouter();
  const { error: showError, success: showSuccess, info: showInfo } = useToast();

  // Load from Local Storage on Mount
  useEffect(() => {
    const savedCount = localStorage.getItem('quiz_questionCount');
    const savedDiff = localStorage.getItem('quiz_difficulty');
    const savedTime = localStorage.getItem('quiz_timeLimit');
    const savedModel = localStorage.getItem('quiz_aiModel');
    if (savedCount) setQuestionCount(Number(savedCount));
    if (savedDiff) setDifficulty(savedDiff);
    if (savedTime) setTimeLimit(Number(savedTime));
    if (savedModel && AI_MODELS.find(m => m.id === savedModel)) setSelectedModel(savedModel);
  }, []);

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

      let res: Response;

      if (file) {
        // ── Mode Dokumen ─────────────────────────────────────────────────────
        showInfo('Membaca dokumen dan mengirim ke AI...');
        const formData = new FormData();
        formData.append('file', file);
        formData.append('questionCount', String(questionCount));
        formData.append('difficulty', difficulty);

        res = await fetch('/api/generate-quiz', {
          method: 'POST',
          body: formData, // Tanpa Content-Type header, browser otomatis set multipart/form-data
        });
      } else {
        // ── Mode Prompt / Topik ──────────────────────────────────────────────
        res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'prompt', topic, questionCount, difficulty }),
        });
      }

      const data = await res.json();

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
      console.error("Error generating quiz:", error);
      let errorMessage = error.message || "Terjadi kesalahan tidak terduga.";
      
      // Jika error berupa string JSON dari API (seperti Gemini 503 error)
      if (typeof errorMessage === 'string' && (errorMessage.startsWith('{') || errorMessage.includes('high demand') || errorMessage.includes('503'))) {
        try {
          const parsed = JSON.parse(errorMessage);
          if (parsed.error?.code === 503 || parsed.error?.status === 'UNAVAILABLE') {
            errorMessage = "Waduh, server AI sedang sibuk banget nih (Overloaded). Tunggu sebentar lalu coba lagi ya! 🚀";
          } else if (parsed.error?.message) {
            errorMessage = "Gagal memproses: " + parsed.error.message;
          } else {
            errorMessage = "Gagal memproses kuis dari AI. Coba lagi nanti.";
          }
        } catch (e) {
          // Bukan JSON, tapi mengandung kata kunci sibuk
          if (errorMessage.includes("503") || errorMessage.includes("high demand") || errorMessage.includes("UNAVAILABLE")) {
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
    }
  };

  const currentModelLabel = AI_MODELS.find(m => m.id === selectedModel)?.label || selectedModel;

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-5xl md:text-6xl font-black mb-4 tracking-tighter">Mau belajar apa<br/>hari ini? ✨</h1>
        <p className="font-bold text-xl text-gray-700">Ketik topik atau upload materi, biar AI yang siapkan kuisnya.</p>
      </div>

      <div className="flex flex-col relative">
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
        <div className="neo-card bg-white p-2 relative rounded-3xl group transition-all focus-within:neo-shadow-lg focus-within:-translate-y-1">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Ketik topik kuis di sini (misal: Kerajaan Majapahit)..."
            className="w-full bg-transparent px-6 pt-6 pb-2 text-xl font-bold resize-none focus:outline-none min-h-[60px]"
            disabled={loading}
          />

          {/* Input Controls (Bottom Area) */}
          <div className="flex items-center justify-between p-4 pt-2">
            <div className="flex items-center gap-3">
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
                className={`p-3 rounded-xl neo-border transition-transform active:translate-y-1 ${file ? 'bg-neo-green' : 'bg-gray-100 hover:bg-neo-yellow'}`}
                title="Upload Materi"
              >
                <Paperclip size={20} className="text-neo-fg" />
              </button>
              
              {/* Model Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button 
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                  className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 px-4 py-3 rounded-xl neo-border transition-colors font-bold text-sm text-gray-700"
                >
                  <Bot size={18} />
                  <span className="hidden sm:inline">{currentModelLabel}</span>
                  <ChevronUp size={18} className={`transition-transform duration-200 ${showModelDropdown ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu (Opens Upwards like in reference image) */}
                <AnimatePresence>
                  {showModelDropdown && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="absolute bottom-full left-0 mb-3 w-72 bg-white text-neo-fg border-4 border-black rounded-xl shadow-[4px_4px_0px_#000] z-30 overflow-hidden"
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
            </div>

            <div className="flex items-center gap-4">
              {/* Settings Button & Indicator */}
              <div className="flex items-center gap-2 bg-gray-100 p-2 rounded-xl neo-border">
                <span className="font-bold text-xs px-2 text-gray-500 uppercase tracking-widest hidden sm:block">
                  {questionCount} Soal • {difficulty} {timeLimit > 0 ? `• ${timeLimit}m` : ''}
                </span>
                <button 
                  onClick={() => setShowSettings(true)}
                  className="bg-white p-2 rounded-lg border-2 border-black/20 hover:bg-gray-200 transition-colors"
                  title="Pengaturan Kuis"
                >
                  <Settings size={20} className="text-neo-fg" />
                </button>
              </div>

              {/* Generate Button */}
              <button 
                onClick={handleGenerate}
                disabled={loading || (!topic.trim() && !file)}
                className="bg-neo-fg text-white p-4 rounded-xl neo-border border-neo-fg hover:bg-gray-800 transition-transform active:translate-y-1 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
              </button>
            </div>
          </div>

          {/* Settings Popup Overlay */}
          <AnimatePresence>
            {showSettings && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-white/95 backdrop-blur-sm z-20 rounded-3xl flex items-center justify-center p-6"
                onClick={() => setShowSettings(false)}
              >
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="bg-white neo-border neo-shadow rounded-2xl max-w-md w-full relative max-h-[90vh] flex flex-col overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-6 md:p-8 pb-4 border-b-2 border-black/10 bg-white z-10 flex-shrink-0 relative">
                    <button 
                      onClick={() => setShowSettings(false)}
                      className="absolute top-4 right-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      <X size={24} />
                    </button>
                    <h3 className="text-2xl font-black">Pengaturan Kuis ⚙️</h3>
                  </div>
                  
                  <div className="p-6 md:p-8 pt-4 overflow-y-auto flex-1">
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
                      className="neo-button w-full bg-neo-yellow mt-6"
                    >
                      Simpan Pengaturan
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Recent Quizzes Bento Section */}
      <div className="neo-card bg-white mt-12">
        <div className="flex justify-between items-center mb-6 border-b-4 border-black pb-4">
          <h2 className="text-2xl md:text-3xl font-black flex items-center gap-3">
            <div className="bg-neo-orange p-2 rounded-full neo-border">
              <Sparkles size={24} className="text-white" />
            </div>
            Kuis Terakhir
          </h2>
          {recentQuizzes.length > 0 && (
            <Link href="/dashboard/library" className="font-bold hover:underline decoration-4 underline-offset-4 decoration-neo-pink">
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
    </div>
  );
}
