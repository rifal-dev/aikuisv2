'use client';

import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { ArrowRight, BrainCircuit, FileText, Sparkles, Trophy, Loader2, Play, BookOpen, Target, Zap, Bot, Upload, CheckCircle2, ChevronDown, HelpCircle, Star, Heart, Flame, Lightbulb, Puzzle, RotateCcw, Download } from 'lucide-react';

// Floating shape component
function FloatingShape({ className, children, duration = 6, delay = 0, yRange = [-15, 15], rotateRange = [0, 360] }: {
  className?: string; children?: React.ReactNode; duration?: number; delay?: number; yRange?: number[]; rotateRange?: number[];
}) {
  return (
    <motion.div
      className={`absolute pointer-events-none select-none ${className}`}
      animate={{
        y: yRange,
        rotate: rotateRange,
      }}
      transition={{
        y: { duration, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut', delay },
        rotate: { duration: duration * 2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut', delay },
      }}
    >
      {children}
    </motion.div>
  );
}
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useState, useEffect } from 'react';

const FAQ_DATA = [
  {
    question: "AIKUIS itu apa sih?",
    answer: "AIKUIS adalah platform belajar yang bisa bikin kuis pilihan ganda secara otomatis dari topik apapun yang kamu mau. Tinggal ketik topiknya atau upload materi, nanti AI yang buatin soal-soalnya. Simpel kan?"
  },
  {
    question: "Gratis nggak? Ada biaya tersembunyi?",
    answer: "Gratis 100%, nggak ada biaya apapun. Cukup daftar pakai email atau Google, terus langsung bisa bikin kuis sepuasnya."
  },
  {
    question: "Bisa upload file apa aja?",
    answer: "Untuk sekarang kamu bisa upload file PDF, Word (.docx), dan TXT. Ukuran maksimal 5MB per file. AI bakal baca isi dokumennya dan bikin kuis dari materi di dalamnya."
  },
  {
    question: "Soalnya bagus nggak? Akurat nggak?",
    answer: "Soal digenerate pakai model AI dari Google (Gemini). Kualitasnya cukup bagus untuk latihan belajar sehari-hari. Tapi tetap ya, AI bisa salah sesekali — jadi anggap aja sebagai teman latihan, bukan sumber kebenaran mutlak."
  },
  {
    question: "Data saya aman nggak?",
    answer: "Aman. Autentikasi pakai Firebase dari Google, dan semua data kuis kamu cuma bisa diakses oleh akun kamu sendiri. Kita nggak jual atau share data kamu ke siapapun."
  },
  {
    question: "Bisa dipakai di HP?",
    answer: "Bisa banget. Tampilan AIKUIS sudah responsive, jadi bisa diakses dari HP, tablet, maupun laptop dengan nyaman."
  }
];

export default function Home() {
  const { user, loading } = useAuth();
  const { scrollYProgress } = useScroll();
  const yPos = useTransform(scrollYProgress, [0, 1], [0, 200]);

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Animasi hero slider
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = [
    { title: "Ketik Topik...", text: "Sejarah Kerajaan Majapahit" },
    { title: "AI Bekerja ✨", text: "Loading 10 Soal Sulit..." },
    { title: "Kuis Siap!", text: "Siapa pendiri Majapahit?" }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="min-h-screen bg-neo-bg relative overflow-x-clip font-sans">
      {/* Background Polka Dots */}
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '30px 30px' }}></div>

      {/* === Floating Decorations Hero === */}
      <FloatingShape className="top-32 left-[5%] z-[5] hidden md:block" duration={5} delay={0} yRange={[-12, 12]} rotateRange={[-15, 15]}>
        <div className="w-12 h-12 bg-neo-yellow border-3 border-black rounded-lg shadow-[3px_3px_0px_#000] rotate-12" />
      </FloatingShape>
      <FloatingShape className="top-48 right-[8%] z-[5] hidden lg:block" duration={7} delay={1} yRange={[-18, 18]} rotateRange={[0, 30]}>
        <div className="w-8 h-8 bg-neo-pink border-2 border-black rounded-full shadow-[2px_2px_0px_#000]" />
      </FloatingShape>
      <FloatingShape className="top-[420px] left-[12%] z-[5] hidden md:block" duration={6} delay={0.5} yRange={[-10, 10]} rotateRange={[-20, 20]}>
        <Star size={28} className="text-neo-orange fill-neo-orange" strokeWidth={2} />
      </FloatingShape>
      <FloatingShape className="top-64 left-[45%] z-[5] hidden lg:block" duration={8} delay={2} yRange={[-20, 20]} rotateRange={[-10, 10]}>
        <div className="w-6 h-6 bg-neo-green border-2 border-black shadow-[2px_2px_0px_#000] rotate-45" />
      </FloatingShape>
      <FloatingShape className="top-20 left-[30%] z-[5] hidden lg:block" duration={9} delay={1.5} yRange={[-8, 8]} rotateRange={[0, 360]}>
        <Sparkles size={20} className="text-neo-purple" strokeWidth={2.5} />
      </FloatingShape>
      <FloatingShape className="top-[500px] right-[4%] z-[5] hidden md:block" duration={10} delay={0.8} yRange={[-15, 15]} rotateRange={[-10, 10]}>
        <BrainCircuit size={24} className="text-neo-blue opacity-40" strokeWidth={2} />
      </FloatingShape>
      <FloatingShape className="top-[300px] right-[35%] z-[5] hidden lg:block" duration={6} delay={3} yRange={[-8, 8]} rotateRange={[0, 20]}>
        <Zap size={18} className="text-neo-yellow fill-neo-yellow opacity-40" strokeWidth={2} />
      </FloatingShape>

      {/* Navigation */}
      <nav className="p-6 sticky top-0 z-50 backdrop-blur-md bg-neo-bg/80 border-b-4 border-black">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 group">
            <div className="bg-neo-yellow border-2 border-black p-2 rounded-xl shadow-[2px_2px_0px_#000] group-hover:rotate-12 transition-transform">
              <BrainCircuit size={28} className="text-black" />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase">AIKUIS.</span>
          </div>
          <div className="flex gap-4 items-center">
            {loading ? (
              <div className="border-2 border-black bg-white px-4 py-2 rounded-xl flex items-center justify-center shadow-[2px_2px_0px_#000] animate-pulse">
                <Loader2 className="animate-spin text-black mr-2" size={16} />
                <span className="text-xs font-black uppercase">Memuat...</span>
              </div>
            ) : user ? (
              <Link href="/dashboard" className="bg-neo-green hover:bg-green-400 text-black border-2 border-black rounded-xl py-2 px-6 font-black uppercase text-sm shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0px_#000] transition-all flex items-center gap-2">
                Dashboard <ArrowRight size={18} strokeWidth={3} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="bg-white hover:bg-gray-100 text-black border-2 border-black rounded-xl py-2 px-6 font-black uppercase text-sm shadow-[4px_4px_0px_#000] active:translate-y-1 active:shadow-[2px_2px_0px_#000] transition-all hidden sm:block">
                  Login
                </Link>
                <Link href="/register" className="bg-neo-purple hover:bg-purple-400 text-white border-2 border-black rounded-xl py-2 px-6 font-black uppercase text-sm shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-1 active:translate-y-0 active:shadow-[2px_2px_0px_#000] transition-all">
                  Mulai Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-12 lg:pt-24 pb-20 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="space-y-8"
        >
          <div className="inline-block bg-neo-pink border-2 border-black shadow-[4px_4px_0px_#000] px-4 py-2 rounded-full font-black text-sm uppercase tracking-widest transform -rotate-2 hover:rotate-2 transition-transform cursor-default">
            ✨ Bikin Kuis Sekejap Mata
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.1] tracking-tight uppercase">
            Belajar jadi lebih seru lewat <span className="text-neo-purple inline-block transform hover:scale-110 transition-transform">AIKUIS</span>.
          </h1>
          <p className="text-xl font-bold max-w-lg leading-relaxed text-gray-800">
            Ketik topik atau upload materi kamu, sisanya biar AI yang buatin kuisnya. Nggak perlu ribet, langsung jadi dalam hitungan detik.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link href={user ? "/dashboard" : "/register"} className="bg-neo-yellow hover:bg-yellow-300 border-4 border-black rounded-2xl py-4 px-8 font-black text-xl uppercase shadow-[6px_6px_0px_#000] hover:shadow-[8px_8px_0px_#000] hover:-translate-y-1 active:translate-y-1 active:shadow-[2px_2px_0px_#000] transition-all flex items-center gap-3">
              Coba Sekarang <Zap size={24} className="fill-black" />
            </Link>
          </div>
        </motion.div>

        {/* Hero Visual - Animated Slider */}
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative h-[400px] sm:h-[450px] w-full max-w-md mx-auto lg:ml-auto"
        >
          <div className="absolute inset-0 bg-neo-blue border-4 border-black rounded-3xl shadow-[12px_12px_0px_#000] rotate-3"></div>
          <div className="absolute inset-0 bg-neo-green border-4 border-black rounded-3xl shadow-[8px_8px_0px_#000] -rotate-3"></div>
          
          <div className="absolute inset-0 bg-white border-4 border-black rounded-3xl p-8 flex flex-col justify-between">
            <div className="flex justify-between items-center border-b-4 border-black pb-4">
              <h3 className="text-xl font-black uppercase">Demo AI</h3>
              <span className="bg-neo-yellow border-2 border-black px-3 py-1 font-black text-sm rounded-xl shadow-[2px_2px_0px_#000]">Live</span>
            </div>
            
            <div className="flex-1 flex items-center justify-center relative overflow-hidden">
              {slides.map((slide, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8, x: 100 }}
                  animate={{ 
                    opacity: currentSlide === index ? 1 : 0, 
                    scale: currentSlide === index ? 1 : 0.8,
                    x: currentSlide === index ? 0 : -100
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className={`absolute w-full text-center ${currentSlide === index ? 'pointer-events-auto' : 'pointer-events-none'}`}
                >
                  <p className="text-sm font-black text-gray-500 uppercase mb-4 tracking-widest">{slide.title}</p>
                  <div className={`p-6 rounded-2xl border-4 border-black shadow-[4px_4px_0px_#000] font-black text-xl lg:text-2xl ${
                    index === 0 ? 'bg-white' : index === 1 ? 'bg-neo-pink text-white animate-pulse' : 'bg-neo-yellow'
                  }`}>
                    {slide.text}
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="flex justify-center gap-2 mt-4 border-t-4 border-black pt-4">
              {slides.map((_, idx) => (
                <div key={idx} className={`h-3 rounded-full border-2 border-black transition-all duration-300 ${currentSlide === idx ? 'w-8 bg-neo-purple' : 'w-3 bg-gray-300'}`} />
              ))}
            </div>
          </div>
        </motion.div>
      </main>

      {/* Features Section */}
      <section className="border-t-4 border-black bg-white relative z-10 py-24 px-6 overflow-hidden">
        {/* Floating decorations - Features */}
        <FloatingShape className="top-16 right-[6%] z-[1]" duration={7} delay={0} yRange={[-14, 14]} rotateRange={[-25, 25]}>
          <div className="w-10 h-10 bg-neo-blue border-2 border-black rounded-full shadow-[2px_2px_0px_#000] opacity-40" />
        </FloatingShape>
        <FloatingShape className="bottom-20 left-[4%] z-[1]" duration={6} delay={1} yRange={[-10, 10]} rotateRange={[0, 45]}>
          <Heart size={22} className="text-neo-pink fill-neo-pink opacity-30" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="top-1/2 right-[3%] z-[1] hidden lg:block" duration={8} delay={2} yRange={[-16, 16]} rotateRange={[-30, 30]}>
          <div className="w-7 h-7 bg-neo-yellow border-2 border-black shadow-[2px_2px_0px_#000] rotate-45 opacity-40" />
        </FloatingShape>
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight mb-4 inline-block relative">
              <span className="relative z-10">Apa aja yang bisa kamu lakuin?</span>
              <span className="absolute bottom-2 left-0 w-full h-4 bg-neo-yellow z-0 -rotate-1"></span>
            </h2>
            <p className="text-xl font-bold text-gray-600 max-w-2xl mx-auto">Bukan cuma bikin kuis doang — semua yang kamu butuhin buat latihan belajar udah ada di sini.</p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { bg: 'bg-neo-purple text-white', icon: <Upload size={32} className="text-neo-purple" strokeWidth={3} />, iconBg: 'rotate-3', title: 'Upload Materi', desc: 'Punya rangkuman atau catatan dalam bentuk PDF, Word, atau TXT? Tinggal upload, AI yang baca dan buatin soalnya.', descColor: 'text-white/90' },
              { bg: 'bg-neo-yellow', icon: <Bot size={32} className="text-neo-yellow" strokeWidth={3} />, iconBg: '-rotate-3', title: 'Powered by AI', desc: 'Ditenagai oleh Gemini 2.5 Flash dari Google — cepat, akurat, dan siap bikin soal berkualitas dalam hitungan detik.', descColor: 'text-gray-800' },
              { bg: 'bg-neo-pink text-white', icon: <BookOpen size={32} className="text-neo-pink" strokeWidth={3} />, iconBg: 'rotate-6', title: 'Simpan & Koleksi', desc: 'Kuis yang udah kamu bikin tersimpan rapi di Library. Bisa dimainkan ulang kapan aja kamu mau.', descColor: 'text-white/90' },
              { bg: 'bg-neo-green', icon: <Target size={32} className="text-neo-green" strokeWidth={3} />, iconBg: '-rotate-6', title: 'Lacak Progres', desc: 'Lihat skor kamu, berapa kuis yang udah dibuat, dan seberapa jauh perkembangan belajar kamu.', descColor: 'text-gray-800' },
            ].map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                whileHover={{ y: -10 }}
                className={`${card.bg} border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_#000]`}
              >
                <div className={`bg-white p-3 rounded-2xl border-4 border-black inline-block mb-4 ${card.iconBg}`}>
                  {card.icon}
                </div>
                <h3 className="text-2xl font-black uppercase mb-2">{card.title}</h3>
                <p className={`font-bold ${card.descColor}`}>{card.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard Preview Section (Ngintip Dalam) */}
      <section className="border-t-4 border-black bg-neo-yellow relative z-10 py-24 px-6 overflow-hidden">
        <FloatingShape className="top-10 left-[8%] z-[1] hidden md:block" duration={8} delay={0.5} yRange={[-15, 15]} rotateRange={[-10, 10]}>
          <div className="w-16 h-16 bg-neo-blue border-4 border-black rounded-full opacity-20" />
        </FloatingShape>
        <FloatingShape className="bottom-12 right-[6%] z-[1]" duration={7} delay={1} yRange={[-12, 12]} rotateRange={[0, 45]}>
          <Star size={40} className="text-neo-pink fill-neo-pink opacity-30" strokeWidth={2} />
        </FloatingShape>
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight mb-4 inline-block relative bg-white px-6 py-2 border-4 border-black rounded-2xl shadow-[6px_6px_0px_#000] rotate-1">
              Bocoran Tampilannya Nih 🤫
            </h2>
            <p className="text-xl font-bold text-gray-800 max-w-2xl mx-auto mt-6">Biar nggak penasaran, ini sekilas tampilan di dalam AIKUIS. Simpel, nggak ribet, dan pastinya bikin fokus belajar.</p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Mockup 1: Proses AI (Generating) */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
              whileHover={{ y: -5 }}
              className="bg-white border-4 border-black rounded-3xl overflow-hidden shadow-[8px_8px_0px_#000] flex flex-col"
            >
              <div className="bg-neo-purple text-white p-4 border-b-4 border-black flex justify-between items-center">
                <h4 className="font-black uppercase tracking-wider text-sm flex items-center gap-2"><Bot size={16} /> Lagi Bikin Soal...</h4>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col items-center justify-center bg-gray-50 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}>
                  <BrainCircuit size={48} className="text-neo-purple mb-4" strokeWidth={1.5} />
                </motion.div>
                <div className="w-full bg-white rounded-full h-4 border-2 border-black mb-3 overflow-hidden shadow-[2px_2px_0px_#000]">
                  <motion.div 
                    className="bg-neo-green h-full border-r-2 border-black" 
                    animate={{ width: ['0%', '100%'] }} 
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                </div>
                <p className="font-bold text-sm text-gray-500 animate-pulse">Baca dokumen PDF bentar ya...</p>
              </div>
            </motion.div>

            {/* Mockup 2: Halaman Kuis / Library */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.2 }}
              whileHover={{ y: -5 }}
              className="bg-white border-4 border-black rounded-3xl overflow-hidden shadow-[8px_8px_0px_#000] flex flex-col"
            >
              <div className="bg-neo-blue text-white p-4 border-b-4 border-black flex justify-between items-center">
                <h4 className="font-black uppercase tracking-wider text-sm flex items-center gap-2"><BookOpen size={16} /> Library Kuis</h4>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                </div>
              </div>
              <div className="p-4 flex-1 bg-[#fdfaf6] flex items-center justify-center relative overflow-hidden">
                {/* Decorative elements behind */}
                <div className="absolute -right-4 -top-4 w-20 h-20 bg-neo-yellow/20 rounded-full blur-xl" />
                <div className="absolute -left-4 -bottom-4 w-20 h-20 bg-neo-pink/20 rounded-full blur-xl" />
                
                <div className="bg-white border-4 border-black rounded-2xl p-4 shadow-[6px_6px_0px_#000] w-full max-w-[240px] transform hover:-translate-y-1 transition-transform rotate-1 relative z-10">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex gap-1.5">
                      <span className="bg-neo-yellow border-2 border-black rounded-full px-2 py-0.5 text-[9px] font-black uppercase">Sedang</span>
                      <span className="bg-neo-green border-2 border-black rounded-full px-2 py-0.5 text-[9px] font-black uppercase">30 Soal</span>
                    </div>
                    <span className="bg-neo-purple border-2 border-black rounded-lg w-6 h-6 flex items-center justify-center shadow-[1px_1px_0px_#000]"><FileText size={10} className="text-white" /></span>
                  </div>
                  <div className="mb-4">
                    <span className="bg-white border-2 border-black rounded-full px-2 py-0.5 text-[10px] font-black flex items-center gap-1 w-max shadow-[2px_2px_0px_#000]"><Star size={10} className="text-neo-yellow fill-neo-yellow"/> 17/30</span>
                  </div>
                  <h5 className="font-black text-[15px] mb-5 leading-snug">Asesmen Sumatif Akhir Tahun Bahasa...</h5>
                  <div className="flex gap-2">
                    <button className="flex-1 bg-neo-yellow border-2 border-black rounded-xl py-2 text-[10px] font-black uppercase flex items-center justify-center gap-1.5 shadow-[2px_2px_0px_#000] active:translate-y-0.5 active:shadow-[0px_0px_0px_#000] transition-all"><RotateCcw size={12} strokeWidth={3}/> Ulangi</button>
                    <button className="w-9 h-9 shrink-0 bg-white border-2 border-black rounded-xl flex items-center justify-center shadow-[2px_2px_0px_#000] active:translate-y-0.5 active:shadow-[0px_0px_0px_#000] transition-all"><Download size={14} strokeWidth={3}/></button>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Mockup 3: Sedang Mengerjakan Kuis */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: 0.3 }}
              whileHover={{ y: -5 }}
              className="bg-white border-4 border-black rounded-3xl overflow-hidden shadow-[8px_8px_0px_#000] flex flex-col lg:mt-0"
            >
              <div className="bg-neo-pink text-white p-4 border-b-4 border-black flex justify-between items-center z-10">
                <h4 className="font-black uppercase tracking-wider text-sm flex items-center gap-2"><Target size={16} /> Lagi Ngerjain Kuis</h4>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                  <div className="w-3 h-3 rounded-full bg-white/50" />
                </div>
              </div>
              <div className="p-4 flex-1 bg-[#fdfaf6] flex gap-3 relative">
                {/* Sidebar Navigasi Mini */}
                <div className="w-1/4 border-r-2 border-black/20 pr-3 flex flex-col gap-2">
                  <div className="text-[7px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1"><Puzzle size={8}/> Navigasi</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="bg-neo-green border border-black rounded text-[9px] font-black text-center py-1 shadow-[1px_1px_0px_#000]">1</div>
                    <div className="bg-white border border-gray-300 rounded text-[9px] font-bold text-center py-1 text-gray-400">2</div>
                    <div className="bg-white border border-gray-300 rounded text-[9px] font-bold text-center py-1 text-gray-400">3</div>
                    <div className="bg-white border border-gray-300 rounded text-[9px] font-bold text-center py-1 text-gray-400">4</div>
                  </div>
                </div>

                {/* Main Quiz Area */}
                <div className="flex-1 relative pt-2">
                  <div className="absolute -top-1 -left-2 bg-[#6eb9f7] text-white text-[10px] font-black px-3 py-1 border-2 border-black rounded-lg -rotate-6 z-10 shadow-[2px_2px_0px_#000]">Soal 1</div>
                  
                  <div className="bg-white border-4 border-black rounded-xl p-3.5 shadow-[4px_4px_0px_#000] h-full flex flex-col">
                    <p className="font-black text-[10px] mb-3 leading-snug">Q.S. Al-Isra' ayat 32 melarang perbuatan zina karena merupakan perbuatan keji...</p>
                    <div className="flex flex-col gap-2">
                      <div className="bg-neo-yellow border-2 border-black rounded-lg p-2 shadow-[2px_2px_0px_#000] flex items-start gap-2 transform -translate-y-0.5">
                        <span className="text-[10px] font-black">A.</span>
                        <div className="text-[9px] font-bold mt-[1px] leading-tight text-black">Menjaga keturunan dan nasab yang jelas dalam masyarakat.</div>
                      </div>
                      <div className="bg-gray-100 rounded-lg p-2 flex items-start gap-2 border border-transparent">
                        <span className="text-[10px] font-bold text-gray-500">B.</span>
                        <div className="text-[9px] font-medium mt-[1px] leading-tight text-gray-500">Menghindari beban ekonomi akibat pernikahan dini.</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="border-t-4 border-black bg-neo-bg relative z-10 py-24 px-6 overflow-hidden">
        {/* Floating decorations - How It Works */}
        <FloatingShape className="top-12 left-[7%] z-[1] hidden md:block" duration={6} delay={0.5} yRange={[-12, 12]} rotateRange={[0, 360]}>
          <Lightbulb size={26} className="text-neo-orange opacity-30" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="bottom-16 right-[5%] z-[1]" duration={7} delay={1.5} yRange={[-10, 10]} rotateRange={[-20, 20]}>
          <div className="w-9 h-9 bg-neo-purple border-2 border-black rounded-full shadow-[2px_2px_0px_#000] opacity-30" />
        </FloatingShape>
        <FloatingShape className="top-1/3 right-[10%] z-[1] hidden lg:block" duration={9} delay={0} yRange={[-18, 18]} rotateRange={[-15, 15]}>
          <Puzzle size={22} className="text-neo-green opacity-30" strokeWidth={2.5} />
        </FloatingShape>
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight mb-4">
              Tiga langkah, kuis langsung jadi 💡
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Garis Penghubung (Hanya Desktop) */}
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-2 bg-black -translate-y-1/2 z-0 border-y-2 border-black border-dashed"></div>

            {[
              { num: '1', numBg: 'bg-white', numText: '', label: 'Kasih Topik', labelBg: 'bg-neo-yellow', labelText: '', labelRotate: 'rotate-2', desc: 'Tulis apa yang mau kamu pelajari, atau upload langsung file materinya.' },
              { num: '2', numBg: 'bg-neo-purple', numText: 'text-white', label: 'AI Proses', labelBg: 'bg-white', labelText: '', labelRotate: '-rotate-2', desc: 'Dalam beberapa detik, soal pilihan ganda langsung digenerate otomatis.' },
              { num: '3', numBg: 'bg-neo-green', numText: '', label: 'Kerjain!', labelBg: 'bg-neo-pink', labelText: 'text-white', labelRotate: 'rotate-2', desc: 'Langsung main, simpan buat nanti, atau download sebagai PDF — terserah kamu.' },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.2 }}
                className="relative z-10 flex flex-col items-center text-center group"
              >
                <div className={`w-24 h-24 ${step.numBg} ${step.numText} border-4 border-black rounded-full flex items-center justify-center text-4xl font-black shadow-[6px_6px_0px_#000] mb-6 group-hover:-translate-y-2 transition-transform`}>
                  {step.num}
                </div>
                <h3 className={`text-2xl font-black uppercase mb-3 ${step.labelBg} ${step.labelText} px-4 py-1 border-2 border-black rounded-xl ${step.labelRotate}`}>{step.label}</h3>
                <p className="font-bold text-lg">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t-4 border-black bg-white relative z-10 py-24 px-6 overflow-hidden">
        {/* Background Polka Dots */}
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '30px 30px' }}></div>

        {/* Floating decorations - FAQ */}
        <FloatingShape className="top-20 left-[3%] z-[1] hidden md:block" duration={7} delay={0} yRange={[-10, 10]} rotateRange={[-15, 15]}>
          <div className="w-12 h-12 bg-neo-green border-4 border-black rounded-lg shadow-[4px_4px_0px_#000] rotate-12" />
        </FloatingShape>
        <FloatingShape className="bottom-24 right-[4%] z-[1]" duration={6} delay={1} yRange={[-14, 14]} rotateRange={[0, 30]}>
          <Star size={32} className="text-neo-yellow fill-neo-yellow" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="top-40 right-[15%] z-[1] hidden lg:block" duration={8} delay={2} yRange={[-20, 20]} rotateRange={[0, 360]}>
          <Sparkles size={36} className="text-neo-purple opacity-50" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="bottom-40 left-[10%] z-[1]" duration={9} delay={0.5} yRange={[-15, 15]} rotateRange={[-45, 45]}>
          <div className="w-10 h-10 bg-neo-pink border-4 border-black rounded-full shadow-[4px_4px_0px_#000]" />
        </FloatingShape>

        <div className="max-w-3xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <motion.div
              animate={{ rotate: [6, -6, 6] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-block bg-neo-orange border-4 border-black p-3 rounded-2xl shadow-[4px_4px_0px_#000] mb-6"
            >
              <HelpCircle size={36} className="text-white" strokeWidth={3} />
            </motion.div>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight mb-4">
              Masih Ada Pertanyaan?
            </h2>
            <p className="text-xl font-bold text-gray-600">Mungkin jawabannya udah ada di bawah.</p>
          </motion.div>

          <div className="space-y-6">
            {FAQ_DATA.map((faq, index) => {
              const bgColors = ['bg-neo-pink', 'bg-neo-blue', 'bg-neo-green', 'bg-neo-yellow', 'bg-neo-orange', 'bg-neo-purple'];
              const textColors = ['text-white', 'text-white', 'text-black', 'text-black', 'text-white', 'text-white'];
              const activeBg = bgColors[index % bgColors.length];
              const activeText = textColors[index % textColors.length];
              const isOpen = openFaq === index;

              return (
                <motion.div 
                  key={index} 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className={`border-4 border-black rounded-2xl overflow-hidden shadow-[6px_6px_0px_#000] hover:shadow-[8px_8px_0px_#000] transition-all bg-white hover:-translate-y-1`}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className={`w-full flex items-center justify-between p-5 sm:p-6 text-left font-black text-lg sm:text-xl transition-all duration-300 ${activeBg} ${activeText}`}
                  >
                    <span className="pr-4">{faq.question}</span>
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className={`shrink-0 p-1 rounded-full border-2 border-current bg-black/10`}
                    >
                      <ChevronDown size={28} strokeWidth={3} />
                    </motion.div>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden border-t-4 border-black"
                      >
                        <div className="p-5 sm:p-6 bg-white bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
                          <p className="font-bold text-gray-800 text-base sm:text-lg leading-relaxed">{faq.answer}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="border-t-4 border-black bg-neo-blue py-24 px-6 text-center relative overflow-hidden">
        {/* Dekorasi Latar */}
        <motion.div className="absolute top-10 left-10 text-white opacity-20" animate={{ rotate: [0, 10, 0], scale: [1, 1.05, 1] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}>
          <BrainCircuit size={120} strokeWidth={1} />
        </motion.div>
        <motion.div className="absolute bottom-10 right-10 text-white opacity-20" animate={{ rotate: [0, -10, 0], y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
          <Trophy size={120} strokeWidth={1} />
        </motion.div>
        <FloatingShape className="top-1/4 left-[20%] z-[1]" duration={5} delay={0} yRange={[-20, 20]} rotateRange={[0, 360]}>
          <Sparkles size={28} className="text-white opacity-20" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="bottom-1/4 right-[20%] z-[1]" duration={7} delay={1} yRange={[-15, 15]} rotateRange={[-45, 45]}>
          <Flame size={24} className="text-white opacity-15" strokeWidth={2} />
        </FloatingShape>
        <FloatingShape className="top-1/2 left-[8%] z-[1] hidden md:block" duration={6} delay={2} yRange={[-12, 12]} rotateRange={[0, 30]}>
          <div className="w-6 h-6 bg-white/10 border-2 border-white/20 rounded-full" />
        </FloatingShape>
        <FloatingShape className="top-[30%] right-[12%] z-[1] hidden lg:block" duration={8} delay={0.5} yRange={[-18, 18]} rotateRange={[-20, 20]}>
          <div className="w-5 h-5 bg-white/10 border-2 border-white/20 rotate-45" />
        </FloatingShape>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, type: 'spring' }}
          className="relative z-10 max-w-3xl mx-auto flex flex-col items-center"
        >
          <h2 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter mb-8 leading-none">
            Yuk, langsung coba aja.
          </h2>
          <p className="text-2xl font-bold text-white mb-10 max-w-xl">
            Nggak perlu mikir lama. Daftar gratis, bikin kuis pertama kamu, dan lihat sendiri hasilnya.
          </p>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Link 
              href={user ? "/dashboard" : "/register"} 
              className="bg-neo-yellow hover:bg-yellow-300 text-black border-4 border-black rounded-3xl py-6 px-12 font-black text-2xl md:text-3xl uppercase shadow-[8px_8px_0px_#000] hover:shadow-[12px_12px_0px_#000] hover:-translate-y-2 active:translate-y-2 active:shadow-none transition-all flex items-center gap-4 group"
            >
              Mulai Sekarang 
              <ArrowRight size={32} strokeWidth={4} className="group-hover:translate-x-2 transition-transform" />
            </Link>
          </motion.div>
        </motion.div>
      </section>
      
      {/* Footer */}
      <footer className="bg-black text-white py-8 text-center border-t-4 border-black">
        <p className="font-bold uppercase tracking-widest text-sm">&copy; 2026 AIKUIS • Bikin Belajar Makin Seru</p>
      </footer>
    </div>
  );
}
