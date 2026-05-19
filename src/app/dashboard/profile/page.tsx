'use client';

import { useAuth } from '@/lib/auth-context';
import { Mail, User, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function ProfilePage() {
  const { user } = useAuth();
  
  const [totalKuis, setTotalKuis] = useState(0);
  const [kuisDimainkan, setKuisDimainkan] = useState(0);
  const [rataRataSkor, setRataRataSkor] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'quizzes'),
          where('userId', '==', user.uid)
        );
        const snapshot = await getDocs(q);
        const quizzes = snapshot.docs.map(doc => doc.data());
        
        // Total Kuis: Semua kuis (kuis saya + tersimpan)
        setTotalKuis(quizzes.length);
        
        // Kuis Dimainkan: Hanya kuis di "Kuis Saya" (!savedForLater)
        const kuisSaya = quizzes.filter(q => !q.savedForLater);
        setKuisDimainkan(kuisSaya.length);
        
        // Rata-rata Skor: Dari kuis di "Kuis Saya" yang punya highestScore
        let totalPercentage = 0;
        let countScored = 0;
        
        kuisSaya.forEach(quiz => {
          if (quiz.highestScore !== undefined && quiz.questions && quiz.questions.length > 0) {
            const percentage = (quiz.highestScore / quiz.questions.length) * 100;
            totalPercentage += percentage;
            countScored++;
          }
        });
        
        if (countScored > 0) {
          setRataRataSkor(Math.round(totalPercentage / countScored));
        } else {
          setRataRataSkor(0);
        }
      } catch (error) {
        console.error("Gagal mengambil statistik:", error);
      } finally {
        setLoadingStats(false);
      }
    }
    
    fetchStats();
  }, [user]);

  if (!user) return null;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-4xl font-black mb-2 uppercase">Profil Kamu</h1>
        <p className="font-bold text-lg text-gray-700">Atur akun dan lihat statistik belajarmu.</p>
      </div>

      <div className="neo-card bg-white flex flex-col md:flex-row items-center gap-8 p-8 relative overflow-hidden group">
        <div className="absolute -left-16 -top-16 w-48 h-48 bg-neo-pink rounded-full opacity-20 group-hover:scale-110 transition-transform duration-700 pointer-events-none" />
        
        <div className="relative z-10">
          <img 
            src={user.photoURL || 'https://via.placeholder.com/150'} 
            alt="Profile Avatar" 
            className="w-32 h-32 rounded-full border-4 border-black neo-shadow-sm bg-neo-yellow"
            referrerPolicy="no-referrer"
          />
          <div className="absolute bottom-0 right-0 bg-neo-green neo-border p-2 rounded-full neo-shadow-sm transform translate-x-2 translate-y-2">
            <User size={20} className="text-neo-fg" />
          </div>
        </div>
        
        <div className="flex-1 space-y-4 text-center md:text-left relative z-10">
          <div>
            <h2 className="text-3xl font-black">{user.displayName || 'Pengguna Tanpa Nama'}</h2>
            <div className="flex items-center justify-center md:justify-start gap-2 mt-2 text-gray-700 font-bold bg-gray-100 p-2 rounded-full w-max mx-auto md:mx-0 border-2 border-black/10">
              <div className="bg-neo-blue p-1 rounded-full neo-border">
                <Mail size={14} className="text-neo-fg" />
              </div>
              <span className="px-2">{user.email}</span>
            </div>
          </div>
          
          <div className="inline-block bg-neo-purple neo-border px-4 py-2 rounded-full font-black text-sm shadow-[2px_2px_0px_#000]">
            🌟 AI Kuis Scholar
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="neo-card bg-neo-yellow text-center relative overflow-hidden hover:-translate-y-2 transition-transform cursor-default">
          <div className="absolute top-4 right-4 bg-white p-2 rounded-full neo-border">
            <span className="w-3 h-3 bg-neo-pink rounded-full block"></span>
          </div>
          <div className="text-5xl font-black mb-3 mt-4 h-[60px] flex items-center justify-center">
            {loadingStats ? <Loader2 className="animate-spin text-black" size={40} /> : totalKuis}
          </div>
          <p className="font-extrabold uppercase text-sm bg-white/50 py-1 rounded-full border-2 border-black inline-block px-4">Kuis Dibuat</p>
        </div>
        <div className="neo-card bg-neo-green text-center relative overflow-hidden hover:-translate-y-2 transition-transform cursor-default">
          <div className="absolute top-4 right-4 bg-white p-2 rounded-full neo-border">
            <span className="w-3 h-3 bg-neo-purple rounded-full block"></span>
          </div>
          <div className="text-5xl font-black mb-3 mt-4 h-[60px] flex items-center justify-center">
            {loadingStats ? <Loader2 className="animate-spin text-black" size={40} /> : kuisDimainkan}
          </div>
          <p className="font-extrabold uppercase text-sm bg-white/50 py-1 rounded-full border-2 border-black inline-block px-4">Kuis Dimainkan</p>
        </div>
        <div className="neo-card bg-neo-pink text-center relative overflow-hidden hover:-translate-y-2 transition-transform cursor-default">
          <div className="absolute top-4 right-4 bg-white p-2 rounded-full neo-border">
            <span className="w-3 h-3 bg-neo-orange rounded-full block"></span>
          </div>
          <div className="text-5xl font-black mb-3 mt-4 h-[60px] flex items-center justify-center">
            {loadingStats ? <Loader2 className="animate-spin text-black" size={40} /> : `${rataRataSkor}%`}
          </div>
          <p className="font-extrabold uppercase text-sm bg-white/50 py-1 rounded-full border-2 border-black inline-block px-4">Rata-rata Skor</p>
        </div>
      </div>
      
      {/* Account Settings Section */}
      <div className="neo-card bg-white mt-8">
        <h3 className="text-2xl font-black mb-4">Pengaturan Akun</h3>
        <p className="font-bold mb-6">Akun kamu tertaut dengan Google Authentication. Keamanan dijamin langsung oleh Google.</p>
        
        <button className="neo-button bg-red-400 text-white flex items-center justify-center gap-2">
          Hapus Akun
        </button>
      </div>
    </div>
  );
}
