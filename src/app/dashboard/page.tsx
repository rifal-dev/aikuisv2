'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Paperclip, Sparkles, Send, Loader2, X, Bot, Plus, SlidersHorizontal, BrainCircuit, FileSearch, Zap, Star, BookOpen, Target, Hash, ChevronDown, Gem } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import QuizCard from '@/components/QuizCard';
import QuizSettings, { calculateCoinCost } from '@/components/QuizSettings';
import { motion, AnimatePresence } from 'framer-motion';

const AI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', shortLabel: 'Flash' },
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

const AI_ANALYSIS_STEPS = [
  { icon: FileSearch, label: 'Membaca materi', color: 'bg-neo-purple text-white' },
  { icon: BrainCircuit, label: 'Analisis konsep', color: 'bg-neo-blue text-white' },
  { icon: Target, label: 'Menyusun soal', color: 'bg-neo-pink text-white' },
  { icon: Hash, label: 'Generate jawaban', color: 'bg-neo-green text-black' },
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
  const [showUploadModal, setShowUploadModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [recentQuizzes, setRecentQuizzes] = useState<any[]>([]);
  const [fetchingQuizzes, setFetchingQuizzes] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [analysisStep, setAnalysisStep] = useState(0);

  // Batch progress state
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 1, questionsReady: 0 });
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  const [startTime, setStartTime] = useState<string>('');

  const abortControllerRef = useRef<AbortController | null>(null);
  const { user, userCoins, showTopUpModal } = useAuth();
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

  // Rotate loading messages & analysis steps
  useEffect(() => {
    let msgInterval: ReturnType<typeof setInterval>;
    let stepInterval: ReturnType<typeof setInterval>;
    if (loading) {
      const now = new Date();
      setStartTime(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

      msgInterval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 3000);
      stepInterval = setInterval(() => {
        setAnalysisStep((prev) => (prev + 1) % AI_ANALYSIS_STEPS.length);
      }, 2200);
    } else {
      setLoadingMessageIndex(0);
      setAnalysisStep(0);
    }
    return () => { clearInterval(msgInterval); clearInterval(stepInterval); };
  }, [loading]);

  // Scroll diagnostic logs console to bottom
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [analysisStep, batchProgress]);

  // Toggle body attribute to hide mobile bottom bar during generation
  useEffect(() => {
    if (loading) {
      document.body.setAttribute('data-generating', 'true');
    } else {
      document.body.removeAttribute('data-generating');
    }
    return () => document.body.removeAttribute('data-generating');
  }, [loading]);

  // Dynamic diagnostic logs generator
  const getLogs = () => {
    const time = startTime || '12:43:00';
    const logsList = [];
    
    // Batch info header
    if (batchProgress.total > 1) {
      logsList.push(`[${time}] [SYSTEM] Mode Batch: ${batchProgress.total} batch × maks 10 soal`);
      if (batchProgress.current > 0) {
        logsList.push(`[${time}] [SYSTEM] ✅ ${batchProgress.questionsReady} soal berhasil digenerate`);
      }
      if (batchProgress.current < batchProgress.total) {
        logsList.push(`[${time}] [SYSTEM] 🔄 Memproses batch ${batchProgress.current + 1} dari ${batchProgress.total}...`);
      }
    }

    // Step 0: Membaca materi
    if (analysisStep >= 0) {
      logsList.push(`[${time}] [READER_AI] Menginisialisasi modul analisis materi...`);
      logsList.push(`[${time}] [READER_AI] Sumber: ${file ? `Berkas "${file.name}"` : 'Teks Topik Kuis'}`);
      logsList.push(`[${time}] [READER_AI] Memproses konten dan metadata silabus...`);
    }
    if (analysisStep > 0) {
      logsList.push(`[${time}] [READER_AI] Sukses membaca dan menguraikan dokumen.`);
    }

    // Step 1: Analisis konsep
    if (analysisStep >= 1) {
      logsList.push(`[${time}] [CONCEPT_AI] Mengekstrak konsep pembelajaran utama...`);
      logsList.push(`[${time}] [CONCEPT_AI] Menganalisis kata kunci penting & taksonomi Bloom...`);
      logsList.push(`[${time}] [CONCEPT_AI] Memetakan relasi antar konsep pembelajaran...`);
    }
    if (analysisStep > 1) {
      logsList.push(`[${time}] [CONCEPT_AI] Sukses memetakan bagan konsep kuis.`);
    }

    // Step 2: Menyusun soal
    if (analysisStep >= 2) {
      logsList.push(`[${time}] [CREATOR_AI] Merancang ${questionCount} soal kuis tingkat kognitif...`);
      logsList.push(`[${time}] [CREATOR_AI] Formulasi stimulus & distractor pilihan ganda...`);
      logsList.push(`[${time}] [CREATOR_AI] Menguji bias dan tingkat kesulitan (${difficulty})...`);
    }
    if (analysisStep > 2) {
      logsList.push(`[${time}] [CREATOR_AI] Sukses memformulasikan draft butir soal.`);
    }

    // Step 3: Generate jawaban
    if (analysisStep >= 3) {
      logsList.push(`[${time}] [GENERATOR_AI] Menyusun kunci jawaban & pembahasan rasional...`);
      logsList.push(`[${time}] [GENERATOR_AI] Memvalidasi kebenaran fakta butir kuis...`);
      logsList.push(`[${time}] [SYSTEM] Menyusun paket kuis final. Pengiriman dimulai!`);
    }
    
    return logsList;
  };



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



  const ALLOWED_TYPES = ['.pdf', '.docx', '.txt'];
  const MAX_FILE_MB = 15;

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

    // Cek koin di frontend (soft check - backend tetap validasi ulang)
    const estimatedCost = calculateCoinCost(questionCount, difficulty, file ? file.size / (1024 * 1024) : 0);
    if (estimatedCost > 0 && userCoins) {
      const totalCoins = userCoins.daily + userCoins.premium;
      if (totalCoins < estimatedCost) {
        showTopUpModal(estimatedCost);
        return;
      }
    }

    try {
      setLoading(true);

      // Ambil Firebase ID Token untuk autentikasi server
      const idToken = await user.getIdToken();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      // ── Batching & Map-Reduce Logic ──────────────────────────────────────────────────
      const BATCH_SIZE = 10;
      const totalBatches = Math.ceil(questionCount / BATCH_SIZE);
      const allQuestions: any[] = [];
      let quizTitle = topic || (file ? file.name : '');
      
      setBatchProgress({ current: 0, total: totalBatches, questionsReady: 0 });

      let targets: { chunk?: string; subTopic?: string }[] = [];

      // Phase 1: Map (Extract Chunks or Concept Map)
      showInfo('Fase 1: Menganalisis dan memetakan struktur materi...');
      
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('numBatches', String(totalBatches));

        const res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${idToken}` },
          body: formData,
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal mengekstrak dokumen');
        targets = data.chunks.map((c: string) => ({ chunk: c }));
        if (data.title) quizTitle = data.title;
      } else {
        const res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
          body: JSON.stringify({ 
            action: 'concept_map', 
            topic, 
            numBatches: totalBatches 
          }),
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memetakan konsep topik');
        targets = data.subTopics.map((st: string, idx: number) => ({
          subTopic: st,
          chunk: Array.isArray(data.chunks) ? data.chunks[idx] : undefined,
        }));
        if (data.title) quizTitle = data.title;
      }

      if (!targets || targets.length === 0) {
        throw new Error('Gagal memetakan batching materi.');
      }

      // Phase 2: Reduce (Targeted Generation per Batch)
      for (let batchIdx = 0; batchIdx < targets.length; batchIdx++) {
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        
        const remaining = questionCount - allQuestions.length;
        if (remaining <= 0) break;
        
        const batchCount = Math.min(Math.ceil(questionCount / targets.length), remaining);

        setBatchProgress({ current: batchIdx, total: targets.length, questionsReady: allQuestions.length });

        if (batchIdx > 0) {
          // Delay antar-batch diperpanjang menjadi 8 detik untuk menghindari limit Free Tier 15 RPM
          const delayMs = 8000;
          console.log(`[BATCH] Menunggu ${delayMs / 1000}s sebelum batch ${batchIdx + 1}...`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }

        const targetName = targets[batchIdx].subTopic ? `topik "${targets[batchIdx].subTopic}"` : `bagian ${batchIdx + 1}`;
        showInfo(`⏳ Batch ${batchIdx + 1}/${targets.length}: Memproses ${batchCount} soal untuk ${targetName}...`);

        const res = await fetch('/api/generate-quiz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
          body: JSON.stringify({ 
            action: 'generate_batch', 
            topic: topic || quizTitle,
            subTopic: targets[batchIdx].subTopic,
            chunk: targets[batchIdx].chunk,
            questionCount: batchCount,
            totalQuestionCount: questionCount,
            batchIndex: batchIdx,
            difficulty, 
            model: selectedModel
          }),
          signal: controller.signal,
        });

        const data = await res.json();

        if (!res.ok) {
          // Handle 402 Coin Error khusus
          if (res.status === 402 && data.coinError) {
            showTopUpModal(data.requiredCoins || estimatedCost);
            setLoading(false);
            return;
          }
          if (allQuestions.length > 0) {
            console.warn(`[BATCH] Batch ${batchIdx + 1} gagal. Lanjut dengan yang ada.`);
            showInfo(`⚠️ Batch ${batchIdx + 1} gagal. Melanjutkan dengan ${allQuestions.length} soal.`);
            break;
          }
          throw new Error(data.error || 'Gagal membuat kuis dari server');
        }

        if (data.data?.questions) {
          allQuestions.push(...data.data.questions);
        }

        // Ambil judul pintar yang di-generate AI dari batch pertama
        if (batchIdx === 0 && data.data?.title) {
          quizTitle = data.data.title;
        }
      }

      abortControllerRef.current = null;

      // Validasi minimal ada soal
      if (allQuestions.length === 0) {
        throw new Error('AI tidak menghasilkan soal apapun. Coba lagi.');
      }

      setBatchProgress({ current: totalBatches, total: totalBatches, questionsReady: allQuestions.length });

      // Simpan ke Firestore
      const docRef = await addDoc(collection(db, 'quizzes'), {
        topic: quizTitle || (file ? file.name : topic),
        originalPrompt: file ? `[Dokumen: ${file.name}]` : topic,
        userId: user.uid,
        questions: allQuestions,
        difficulty,
        timeLimit,
        method: file ? 'document' : 'prompt',
        savedForLater: false,
        createdAt: serverTimestamp(),
      });

      showSuccess(`Kuis berhasil! ${allQuestions.length} soal digenerate.`);
      router.push(`/dashboard/quiz/${docRef.id}/success`);

    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log("Quiz generation aborted by user.");
        setLoading(false);
        abortControllerRef.current = null;
        setBatchProgress({ current: 0, total: 1, questionsReady: 0 });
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
      setBatchProgress({ current: 0, total: 1, questionsReady: 0 });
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
  const currentModelShortLabel = AI_MODELS.find(m => m.id === selectedModel)?.shortLabel || 'Flash';

  return (
    <div className={`flex flex-col ${loading ? 'fixed inset-0 z-40 bg-neo-bg md:left-64 overflow-hidden' : 'relative w-full min-h-[calc(100vh-120px)] pb-4'}`}>
      {/* Polka Dot Background (hanya saat loading) */}
      {loading && (
        <>
          <div 
            className="absolute inset-0 z-0 opacity-[0.15] pointer-events-none" 
            style={{ 
              backgroundImage: 'radial-gradient(#1C1C1C 2px, transparent 2px)', 
              backgroundSize: '24px 24px' 
            }}
          />

          {/* ── Floating Particles ── */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={`particle-${i}`}
              className="absolute pointer-events-none z-[1]"
              style={{
                left: `${10 + i * 12}%`,
                bottom: '-20px',
              }}
              animate={{
                y: [0, -800],
                opacity: [0, 0.8, 0],
                scale: [1, 0.4],
                x: [0, (i % 2 === 0 ? 30 : -30)],
              }}
              transition={{
                duration: 6 + i * 1.5,
                repeat: Infinity,
                delay: i * 0.8,
                ease: 'easeOut',
              }}
            >
              {i % 4 === 0 && <Sparkles size={16} className="text-neo-purple opacity-40" />}
              {i % 4 === 1 && <Star size={14} className="text-neo-yellow fill-neo-yellow opacity-50" />}
              {i % 4 === 2 && <Zap size={12} className="text-neo-orange opacity-40" />}
              {i % 4 === 3 && <div className="w-3 h-3 bg-neo-pink/40 rounded-full border border-black/10" />}
            </motion.div>
          ))}

          {/* ── Floating Geometric Shapes ── */}
          <motion.div
            className="absolute top-[12%] left-[8%] z-[1] pointer-events-none hidden md:block"
            animate={{ y: [-10, 10], rotate: [-15, 15] }}
            transition={{ duration: 4, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          >
            <div className="w-10 h-10 bg-neo-yellow/30 border-2 border-black/10 rounded-lg rotate-12" />
          </motion.div>
          <motion.div
            className="absolute top-[20%] right-[10%] z-[1] pointer-events-none hidden md:block"
            animate={{ y: [10, -10], rotate: [0, 30] }}
            transition={{ duration: 5, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut', delay: 1 }}
          >
            <div className="w-7 h-7 bg-neo-pink/30 border-2 border-black/10 rounded-full" />
          </motion.div>
          <motion.div
            className="absolute bottom-[25%] left-[6%] z-[1] pointer-events-none hidden lg:block"
            animate={{ y: [-8, 8], x: [-5, 5] }}
            transition={{ duration: 6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut', delay: 0.5 }}
          >
            <BookOpen size={24} className="text-neo-blue/30" />
          </motion.div>
          <motion.div
            className="absolute top-[35%] right-[5%] z-[1] pointer-events-none hidden lg:block"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          >
            <div className="w-6 h-6 bg-neo-green/30 border-2 border-black/10 rotate-45" />
          </motion.div>
          <motion.div
            className="absolute bottom-[18%] right-[12%] z-[1] pointer-events-none"
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <BrainCircuit size={20} className="text-neo-purple/30" />
          </motion.div>
        </>
      )}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full max-w-lg md:max-w-xl mx-auto px-4 py-2 min-h-0 overflow-hidden">
          {/* Inline laser scan keyframes & style */}
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes laserScan {
              0% { top: 0%; opacity: 0; }
              10% { opacity: 1; }
              90% { opacity: 1; }
              100% { top: 100%; opacity: 0; }
            }
            .animate-laser-scan {
              position: absolute;
              left: 0;
              right: 0;
              height: 4px;
              background: linear-gradient(to right, transparent, #A855F7, #FFD600, #A855F7, transparent);
              box-shadow: 0 0 8px #A855F7, 0 0 15px #FFD600;
              animation: laserScan 3s ease-in-out infinite;
              z-index: 10;
            }
          `}} />

          {/* ── AI DIAGNOSTICS NEO-BRUTALIST PANEL ── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full bg-white border-4 border-black rounded-3xl shadow-[6px_6px_0px_#000] overflow-hidden flex flex-col max-h-[360px]"
          >
            {/* Card Header (retro window controls) */}
            <div className="bg-neo-purple text-white px-4 py-3 border-b-4 border-black flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-3 h-3 rounded-full bg-neo-green border-2 border-black animate-pulse flex-shrink-0" />
                <span className="font-black text-xs uppercase tracking-widest truncate font-mono">SYS_DIAGNOSTICS: RUNNING</span>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <div className="w-3 h-3 rounded-full bg-red-500 border border-black" />
                <div className="w-3 h-3 rounded-full bg-yellow-400 border border-black" />
                <div className="w-3 h-3 rounded-full bg-green-500 border border-black" />
              </div>
            </div>

            <div className="p-3 flex flex-col gap-3 min-h-0 flex-1">
              {/* 1. Pemindai Materi (Scanner Area) */}
              <div className="relative h-[120px] rounded-2xl border-[3px] border-black bg-neo-bg overflow-hidden flex flex-col items-center justify-center flex-shrink-0">
                {/* Continuous moving Laser Scan Bar */}
                <div className="animate-laser-scan" />
                
                {/* Circular scanner rings & file/brain icon */}
                <div className="relative w-14 h-14 flex items-center justify-center bg-white border-2 border-black rounded-full mb-1">
                  {/* Rotating dashed ring */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-[-4px] rounded-full border-2 border-dashed border-black/40"
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-[-8px] rounded-full border border-dashed border-neo-purple/50"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="z-10"
                  >
                    {file ? <Paperclip size={20} className="text-black" /> : <BrainCircuit size={20} className="text-black" />}
                  </motion.div>
                </div>

                <span className="font-black text-[10px] sm:text-xs text-gray-800 tracking-wider uppercase font-mono mt-1 z-10">
                  LANGKAH {analysisStep + 1}/4: {AI_ANALYSIS_STEPS[analysisStep].label.toUpperCase()}
                </span>
              </div>

              {/* 2. Diagnostic Console Logs */}
              <div 
                ref={consoleRef}
                className="flex-1 min-h-[90px] rounded-2xl border-[3px] border-black bg-amber-50/40 text-black font-mono text-[9px] sm:text-[10px] md:text-xs p-3 overflow-y-auto space-y-1 shadow-[inset_1px_1px_4px_rgba(0,0,0,0.15)] scroll-smooth"
              >
                {getLogs().map((log, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ opacity: 0, x: -10 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ duration: 0.2 }}
                    className="leading-relaxed border-l-2 border-neo-purple/20 pl-1.5"
                  >
                    {log}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* 3. Integrated Progress Bar Footer */}
            <div className="w-full bg-white border-t-4 border-black p-2.5 flex flex-col gap-1 flex-shrink-0">
              <div className="flex justify-between items-center px-1">
                <span className="text-[9px] font-black text-gray-400 tracking-widest uppercase font-mono">
                  {batchProgress.total > 1 ? `BATCH ${Math.min(batchProgress.current + 1, batchProgress.total)}/${batchProgress.total}` : 'Generating...'}
                </span>
                <motion.span 
                  className="text-[9px] font-black text-neo-purple font-mono"
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  {batchProgress.total > 1 ? `${batchProgress.questionsReady}/${questionCount} SOAL` : `${questionCount} SOAL`} • {difficulty.toUpperCase()}
                </motion.span>
              </div>
              <div className="bg-gray-100 rounded-full h-3 border-[3px] border-black overflow-hidden w-full relative">
                {batchProgress.total > 1 ? (
                  <motion.div 
                    className="bg-neo-green h-full border-r-[3px] border-black absolute left-0 top-0" 
                    animate={{ width: `${Math.max(5, (batchProgress.questionsReady / questionCount) * 100)}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                ) : (
                  <motion.div 
                    className="bg-neo-green h-full border-r-[3px] border-black absolute left-0 top-0" 
                    animate={{ width: ['0%', '100%'] }} 
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        <div className="space-y-4 mb-6 relative z-10 pt-4">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black mb-2 tracking-tighter">Mau belajar apa<br/>hari ini? ✨</h1>
          <p className="font-bold text-lg md:text-xl text-gray-700">Ketik topik atau upload materi, biar AI yang siapkan kuisnya.</p>
        </div>
      )}

      <div className={`flex flex-col relative transition-all duration-500 ease-in-out z-20 ${loading ? 'shrink-0 px-4 md:px-8 pb-2' : ''}`}>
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
        <div className="relative transition-all duration-500 rounded-[28px] w-full">
          {/* Animated SVG Glow Border (Only visible when loading - runs fully around the card) */}
          {loading && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none rounded-3xl z-30">
              <defs>
                <filter id="textarea-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              
              {/* Base faint glow line */}
              <rect
                x="1.5"
                y="1.5"
                width="calc(100% - 3px)"
                height="calc(100% - 3px)"
                rx="24"
                ry="24"
                fill="none"
                stroke="#A855F7"
                strokeWidth="3"
                opacity="0.25"
              />

              {/* Running purple comet head/trail */}
              <rect
                x="1.5"
                y="1.5"
                width="calc(100% - 3px)"
                height="calc(100% - 3px)"
                rx="24"
                ry="24"
                fill="none"
                stroke="#A855F7"
                strokeWidth="4"
                pathLength="100"
                filter="url(#textarea-glow)"
                className="animate-border-run"
                style={{
                  strokeDasharray: '20 80',
                }}
              />

              {/* Running yellow comet head */}
              <rect
                x="1.5"
                y="1.5"
                width="calc(100% - 3px)"
                height="calc(100% - 3px)"
                rx="24"
                ry="24"
                fill="none"
                stroke="#FFD600"
                strokeWidth="4"
                pathLength="100"
                filter="url(#textarea-glow)"
                className="animate-border-run"
                style={{
                  strokeDasharray: '8 92',
                  animationDelay: '-0.4s',
                }}
              />
            </svg>
          )}
          
          <div className={`neo-card bg-white p-2 md:p-2 relative rounded-3xl group transition-all overflow-visible h-full flex flex-col ${!loading ? 'focus-within:neo-shadow-lg focus-within:-translate-y-1' : ''}`}>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik topik kuis di sini (misal: Kerajaan Majapahit)..."
              className={`w-full bg-transparent px-4 md:px-6 pb-2 text-lg md:text-xl font-bold resize-none focus:outline-none ${loading ? 'pt-2 min-h-[36px]' : 'pt-4 md:pt-6 min-h-[80px] md:min-h-[60px]'}`}
              disabled={loading}
            />

            {/* Input Controls (Bottom Area) */}
            <div className="flex flex-wrap items-center justify-between p-2 md:p-3 pt-0 gap-1">
              
              {/* Kiri: File, Settings, & Info */}
              <div className="flex items-center gap-1 min-w-0 flex-shrink">
                {/* Add File Button */}
                <div className="relative">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    className="hidden" 
                    accept=".pdf,.docx,.txt"
                  />
                  <button 
                    onClick={() => setShowUploadModal((prev) => !prev)}
                    className={`p-2 sm:p-2.5 rounded-full transition-colors flex-shrink-0 ${showUploadModal ? 'bg-gray-200 text-black' : 'bg-transparent text-gray-700 hover:bg-gray-100 hover:text-black'}`}
                    title="Upload Materi"
                  >
                    <Plus size={20} className="sm:w-6 sm:h-6" />
                  </button>
                  
                  {/* Upload Popover Menu */}
                  {showUploadModal && !loading && (
                    <div className="absolute left-0 bottom-full mb-2 bg-white border-4 border-black rounded-2xl shadow-[4px_4px_0px_#000] p-3 z-40 w-[240px] animate-in fade-in slide-in-from-bottom-2 duration-150">
                      <div className="flex justify-between items-center mb-2 pb-2 border-b-2 border-gray-100">
                        <span className="font-black text-sm uppercase tracking-tight flex items-center gap-1.5">
                          <Paperclip size={16} className="text-gray-500" />
                          Upload Materi
                        </span>
                        <button onClick={() => setShowUploadModal(false)} className="text-gray-400 hover:text-black transition-colors">
                          <X size={16} />
                        </button>
                      </div>
                      
                      <div className="bg-amber-50 border-2 border-amber-500 rounded-xl p-2 mb-3 shadow-[2px_2px_0px_#B45309]">
                        <p className="font-black text-amber-700 text-xs flex items-center justify-center gap-1 text-center leading-tight">
                          <Gem size={12} className="text-amber-500 fill-amber-500 flex-shrink-0" />
                          Biaya Upload
                        </p>
                        <p className="text-[10px] text-amber-600 font-bold text-center mt-1">
                          1 Koin (≤ 5MB) • 5 Koin (&gt; 5MB)
                        </p>
                      </div>
                      
                      <button 
                        onClick={() => {
                          setShowUploadModal(false);
                          fileInputRef.current?.click();
                        }}
                        className="w-full bg-neo-purple hover:bg-purple-500 text-white font-black py-2.5 rounded-xl text-xs transition-colors border-2 border-black shadow-[2px_2px_0px_#000] active:translate-y-[2px] active:shadow-none uppercase tracking-wide"
                      >
                        Pilih File Dokumen
                      </button>
                    </div>
                  )}
                </div>
                
                {/* Settings Button & Info */}
                <button 
                  onClick={() => setShowSettings(true)}
                  className="px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl bg-transparent hover:bg-gray-100 transition-colors group flex items-center gap-1 sm:gap-2 min-w-0"
                  title="Pengaturan Kuis"
                >
                  <SlidersHorizontal size={18} className="sm:w-5 sm:h-5 text-gray-700 group-hover:text-black flex-shrink-0" />
                  <span className="font-bold text-[10px] sm:text-xs text-gray-500 group-hover:text-black transition-colors whitespace-nowrap truncate">
                    {questionCount} Soal • {difficulty} {timeLimit > 0 ? `• ${timeLimit}m` : ''}
                  </span>
                </button>
              </div>

              {/* Kanan: Model Label & Send */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {/* Clickable Model Selector */}
                <div className="relative">
                  <button 
                    disabled={loading}
                    onClick={() => setShowModelDropdown((prev) => !prev)}
                    className={`flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-xl font-black text-[10px] sm:text-xs text-gray-500 hover:text-black hover:bg-gray-100 transition-all active:scale-95 ${loading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                    title="Pilih Model AI"
                  >
                    <Sparkles size={12} className="sm:w-[13px] sm:h-[13px] flex-shrink-0 text-neo-purple fill-neo-purple/20" />
                    <span className="hidden sm:inline">{currentModelShortLabel}</span>
                    <ChevronDown size={12} className="sm:w-[13px] sm:h-[13px] flex-shrink-0 text-gray-400" />
                  </button>
                  
                  {/* Model Dropdown Menu */}
                  {showModelDropdown && !loading && (
                    <div className="absolute right-0 bottom-full mb-2 bg-white border-4 border-black rounded-2xl shadow-[4px_4px_0px_#000] p-1.5 z-40 min-w-[160px] animate-in fade-in slide-in-from-bottom-2 duration-150">
                      <p className="px-2.5 py-1 text-[9px] font-black text-gray-400 uppercase tracking-widest border-b-2 border-black/10 pb-1.5 mb-1">
                        Pilih Model AI
                      </p>
                      {AI_MODELS.map((model) => (
                        <button
                          key={model.id}
                          onClick={() => {
                            setSelectedModel(model.id);
                            setShowModelDropdown(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-xl font-bold text-xs flex items-center justify-between transition-colors ${
                            selectedModel === model.id 
                              ? 'bg-neo-purple text-white' 
                              : 'text-gray-700 hover:bg-gray-100 hover:text-black'
                          }`}
                        >
                          <span>{model.label}</span>
                          {selectedModel === model.id && (
                            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Generate / Cancel Button */}
                {loading ? (
                  <button 
                    onClick={handleCancel}
                    className="w-9 h-9 sm:w-11 sm:h-11 bg-neutral-900 hover:bg-neutral-800 text-white rounded-full flex items-center justify-center transition-all active:scale-95 flex-shrink-0"
                    title="Batalkan"
                  >
                    <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 bg-white rounded-[2px]" />
                  </button>
                ) : (
                  <button 
                    onClick={handleGenerate}
                    disabled={!topic.trim() && !file}
                    className={`p-2 sm:p-2.5 rounded-full transition-all flex items-center justify-center flex-shrink-0 ${
                      !topic.trim() && !file
                        ? 'text-gray-300 cursor-not-allowed' 
                        : 'text-black hover:bg-gray-100 active:scale-95'
                    }`}
                    title="Kirim"
                  >
                    <Send size={20} className="sm:w-6 sm:h-6" fill="currentColor" strokeWidth={1} />
                  </button>
                )}
              </div>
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
