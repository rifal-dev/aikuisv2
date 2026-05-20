'use client';

import { motion } from 'framer-motion';
import { ArrowRight, BrainCircuit, FileText, Sparkles, Trophy, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

export default function Home() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen pb-20">
      {/* Navigation */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="bg-neo-yellow neo-border p-2 rounded-lg neo-shadow-sm">
            <BrainCircuit size={28} className="text-neo-fg" />
          </div>
          <span className="text-2xl font-black tracking-tighter">AI KUIS.</span>
        </div>
        <div className="flex gap-4 items-center">
          {loading ? (
            <div className="neo-border bg-white px-4 py-2 rounded-xl flex items-center justify-center neo-shadow-sm animate-pulse">
              <Loader2 className="animate-spin text-neo-fg mr-2" size={16} />
              <span className="text-xs font-black">Memuat...</span>
            </div>
          ) : user ? (
            <Link href="/dashboard" className="neo-button bg-neo-yellow text-sm py-2 px-4 flex items-center gap-2">
              Dashboard <ArrowRight size={16} strokeWidth={3} />
            </Link>
          ) : (
            <>
              <Link href="/login" className="neo-button bg-white text-sm py-2 px-4 hidden sm:block">
                Login
              </Link>
              <Link href="/register" className="neo-button bg-neo-purple text-white text-sm py-2 px-4">
                Mulai Sekarang
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-12 lg:pt-24 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8">
          <div className="inline-block bg-neo-pink neo-border neo-shadow-sm px-4 py-2 rounded-full font-bold text-sm transform -rotate-2">
            ✨ Juara Vibe Coding 2026
          </div>
          <h1 className="text-5xl lg:text-7xl font-black leading-[1.1] tracking-tight">
            Belajar Makin Seru Pakai <span className="text-neo-purple underline decoration-8 underline-offset-4">AI Kuis</span>.
          </h1>
          <p className="text-xl font-medium max-w-lg leading-relaxed">
            Generate kuis interaktif dari teks, dokumen, atau prompt apapun dalam hitungan detik. 
            Code Less, Build More, Learn Faster!
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link href="/dashboard" className="neo-button bg-neo-yellow text-lg flex items-center gap-2">
              Bikin Kuis Sekarang <ArrowRight size={20} strokeWidth={3} />
            </Link>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="relative">
          {/* Main Card */}
          <motion.div 
            initial={{ rotate: -5, scale: 0.9, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="neo-card bg-neo-green relative z-10 p-8 flex flex-col gap-6"
          >
            <div className="flex justify-between items-center border-b-4 border-black pb-4">
              <h3 className="text-2xl font-black">Kuis: Sejarah AI</h3>
              <span className="bg-white neo-border px-3 py-1 font-bold text-sm rounded-md">5 Soal</span>
            </div>
            <div className="space-y-4">
              <p className="font-bold text-lg">Siapa yang dikenal sebagai bapak AI?</p>
              <div className="grid grid-cols-1 gap-3">
                <button className="neo-button bg-white text-left w-full">A. Alan Turing</button>
                <button className="neo-button bg-white text-left w-full">B. Albert Einstein</button>
                <button className="neo-button bg-white text-left w-full">C. Isaac Newton</button>
              </div>
            </div>
          </motion.div>

          {/* Decorative Elements */}
          <motion.div 
            animate={{ rotate: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 5 }}
            className="absolute -top-10 -right-10 bg-neo-pink neo-border p-4 rounded-full neo-shadow z-0"
          >
            <Sparkles size={40} />
          </motion.div>
          <motion.div 
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="absolute -bottom-10 -left-10 bg-neo-blue neo-border p-4 rounded-xl neo-shadow z-20 transform -rotate-12"
          >
            <Trophy size={40} />
          </motion.div>
          <div className="absolute top-1/2 -right-16 bg-white neo-border p-4 rounded-xl neo-shadow z-20 transform rotate-12 hidden md:block">
            <FileText size={40} className="text-neo-orange" />
          </div>
        </div>
      </main>
    </div>
  );
}
