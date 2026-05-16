'use client';

import { useAuth } from '@/lib/auth-context';
import { BrainCircuit } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPage() {
  const { loginWithGoogle, loading } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <Link href="/" className="absolute top-6 left-6 flex items-center gap-2">
        <div className="bg-neo-yellow neo-border p-2 rounded-lg neo-shadow-sm">
          <BrainCircuit size={24} className="text-neo-fg" />
        </div>
        <span className="text-xl font-black tracking-tighter hidden sm:block">AI KUIS.</span>
      </Link>

      <div className="neo-card bg-neo-green max-w-md w-full flex flex-col items-center text-center gap-6 p-8 transform rotate-1">
        <div className="bg-white neo-border p-4 rounded-full neo-shadow mb-2">
          <BrainCircuit size={48} className="text-neo-purple" />
        </div>
        
        <div>
          <h1 className="text-4xl font-black mb-2">Daftar</h1>
          <p className="font-bold text-lg">Mulai petualangan belajarmu sekarang!</p>
        </div>

        <button 
          onClick={loginWithGoogle}
          disabled={loading}
          className="neo-button w-full bg-white text-lg flex items-center justify-center gap-3 mt-4"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
          {loading ? 'Memproses...' : 'Daftar dengan Google'}
        </button>

        <p className="text-sm font-bold mt-4">
          Dengan mendaftar, kamu setuju dengan syarat dan ketentuan AI Kuis.
        </p>
      </div>
    </div>
  );
}
