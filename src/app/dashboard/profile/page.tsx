'use client';

import { useAuth } from '@/lib/auth-context';
import { Mail, User, Loader2, Award, Zap, Target, Trash2, ShieldAlert, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { deleteUser } from 'firebase/auth';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  
  const [totalKuis, setTotalKuis] = useState(0);
  const [kuisDimainkan, setKuisDimainkan] = useState(0);
  const [rataRataSkor, setRataRataSkor] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  const handleDeleteAccount = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      // 1. Hapus semua kuis user dari Firestore
      const q = query(collection(db, 'quizzes'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(d => deleteDoc(doc(db, 'quizzes', d.id)));
      await Promise.all(deletePromises);

      // 2. Hapus akun Firebase Auth
      await deleteUser(user);
      
      // 3. Redirect ke halaman utama
      router.push('/');
    } catch (error: any) {
      console.error("Gagal menghapus akun:", error);
      if (error.code === 'auth/requires-recent-login') {
        alert('Untuk keamanan, kamu perlu login ulang sebelum menghapus akun. Silakan logout, login lagi, lalu coba hapus akun.');
      } else {
        alert('Gagal menghapus akun. Silakan coba lagi.');
      }
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-10 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center gap-4 border-b-4 border-black pb-6">
        <div className="bg-neo-yellow p-3 rounded-2xl neo-border -rotate-6">
          <User size={36} strokeWidth={3} className="text-black" />
        </div>
        <div>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">Profil Kamu</h1>
          <p className="font-bold text-lg text-gray-700 mt-1">Markas komando untuk akun dan prestasimu.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Kolom Kiri: ID Card */}
        <div className="lg:col-span-1">
          <div className="neo-card bg-[#E0E7FF] p-8 relative overflow-hidden flex flex-col items-center text-center h-full group">
            {/* Ornamen Background */}
            <div className="absolute -right-12 -top-12 w-40 h-40 bg-neo-purple rounded-full opacity-20 group-hover:scale-150 transition-transform duration-700 pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-neo-pink rounded-full opacity-20 group-hover:scale-150 transition-transform duration-700 pointer-events-none" />
            
            <div className="relative z-10 mb-6 mt-4">
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                alt="Profile Avatar" 
                className="w-32 h-32 rounded-full border-4 border-black relative z-10 object-cover bg-white"
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-2 -right-2 z-20 bg-neo-green neo-border p-2 rounded-full transform rotate-12">
                <Award size={24} className="text-black" />
              </div>
            </div>
            
            <div className="relative z-10 space-y-4 w-full">
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tight break-words">{user.displayName || 'Anonim'}</h2>
                <div className="inline-flex items-center gap-2 mt-3 font-bold bg-white px-4 py-2 rounded-xl neo-border w-full justify-center overflow-hidden">
                  <Mail size={16} className="text-neo-blue flex-shrink-0" />
                  <span className="text-sm truncate">{user.email}</span>
                </div>
              </div>
              
              <div className="w-full h-1 bg-black/10 rounded-full my-4"></div>
              
              <div className="inline-block bg-neo-yellow neo-border px-4 py-2 rounded-xl font-black text-sm shadow-[2px_2px_0px_#000] w-full transform -rotate-2 hover:rotate-0 transition-transform">
                🌟 AIKUIS Scholar
              </div>

              {/* Tombol Logout */}
              <button 
                onClick={logout}
                className="w-full bg-red-500 text-white font-black uppercase tracking-widest py-3 px-6 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_#000] active:translate-y-2 active:shadow-none transition-all flex items-center justify-center gap-3 mt-4"
              >
                <LogOut size={20} strokeWidth={3} />
                Keluar
              </button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Stats & Danger Zone */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Stats Bento Grid */}
          <div>
            <h3 className="text-2xl font-black mb-4 uppercase tracking-tight flex items-center gap-2">
              <Target size={24} className="text-neo-orange" />
              Statistik Belajar
            </h3>
            
            <div className="grid sm:grid-cols-2 gap-6">
              {/* Card 1: Kuis Dibuat */}
              <div className="neo-card bg-neo-yellow relative overflow-hidden group hover:-translate-y-2 transition-transform">
                <div className="absolute top-4 right-4 bg-white p-2 rounded-xl neo-border rotate-6 group-hover:rotate-12 transition-transform">
                  <Zap size={20} className="text-neo-yellow fill-neo-yellow" />
                </div>
                <div className="p-2">
                  <p className="font-extrabold uppercase text-sm mb-2 text-black/70">Kuis Dibuat</p>
                  <div className="text-6xl font-black">
                    {loadingStats ? <Loader2 className="animate-spin text-black" size={48} /> : totalKuis}
                  </div>
                </div>
              </div>

              {/* Card 2: Kuis Dimainkan */}
              <div className="neo-card bg-neo-green relative overflow-hidden group hover:-translate-y-2 transition-transform">
                <div className="absolute top-4 right-4 bg-white p-2 rounded-xl neo-border -rotate-6 group-hover:-rotate-12 transition-transform">
                  <Target size={20} className="text-neo-green" />
                </div>
                <div className="p-2">
                  <p className="font-extrabold uppercase text-sm mb-2 text-black/70">Kuis Dimainkan</p>
                  <div className="text-6xl font-black">
                    {loadingStats ? <Loader2 className="animate-spin text-black" size={48} /> : kuisDimainkan}
                  </div>
                </div>
              </div>

              {/* Card 3: Rata-rata Skor (Full width) */}
              <div className="neo-card bg-neo-pink sm:col-span-2 flex flex-col sm:flex-row items-center justify-between gap-4 hover:-translate-y-2 transition-transform">
                <div className="text-center sm:text-left">
                  <p className="font-extrabold uppercase text-sm mb-2 text-black/70">Akurasi Jawaban</p>
                  <h4 className="text-2xl font-black uppercase">Rata-Rata Skor</h4>
                </div>
                <div className="bg-white px-6 py-4 rounded-2xl neo-border shadow-[4px_4px_0px_#000] rotate-2">
                  <div className="text-5xl font-black text-neo-pink">
                    {loadingStats ? <Loader2 className="animate-spin text-black" size={40} /> : `${rataRataSkor}%`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Account Settings / Danger Zone */}
          <div className="neo-card bg-white border-dashed border-4 border-black/20 hover:border-black transition-colors">
            <h3 className="text-2xl font-black mb-2 uppercase tracking-tight flex items-center gap-2 text-red-500">
              <ShieldAlert size={24} />
              Zona Bahaya
            </h3>
            <p className="font-bold text-gray-600 mb-6">
              Akun kamu saat ini tertaut dengan Google Authentication. Semua pengaturan keamanan langsung dikelola oleh Google. Jika kamu ingin menghapus seluruh data dari AIKUIS, gunakan tombol di bawah ini.
            </p>
            
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-red-500 text-white font-black uppercase tracking-widest py-4 px-6 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_#000] active:translate-y-2 active:shadow-none transition-all flex items-center justify-center gap-3 w-full sm:w-auto"
            >
              <Trash2 size={20} strokeWidth={3} />
              Hapus Akun Permanen
            </button>
          </div>

        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={() => !deleting && setShowDeleteConfirm(false)}
          />
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 relative" style={{ border: '3px solid #1c1c1c', boxShadow: '4px 4px 0px 0px rgba(28,28,28,1)', zIndex: 1 }}>
            <div className="text-center mb-6">
              <div className="bg-red-100 p-4 rounded-full border-4 border-red-500 inline-block mb-4">
                <ShieldAlert size={40} className="text-red-500" />
              </div>
              <h3 className="text-2xl font-black uppercase text-red-500">Yakin Hapus Akun?</h3>
              <p className="font-bold text-gray-600 mt-3">
                Semua data kuis dan riwayat belajar kamu akan <span className="text-red-500 font-black">dihapus permanen</span> dan tidak bisa dikembalikan.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 bg-gray-100 hover:bg-gray-200 font-black uppercase tracking-widest py-3 px-6 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_#000] transition-all text-center disabled:opacity-50"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 bg-red-500 text-white font-black uppercase tracking-widest py-3 px-6 rounded-xl border-4 border-black shadow-[4px_4px_0px_#000] hover:translate-y-1 hover:shadow-[2px_2px_0px_#000] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 size={20} strokeWidth={3} />
                    Hapus Sekarang
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
