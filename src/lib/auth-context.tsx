'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { auth, googleProvider, db } from './firebase';
import { useRouter } from 'next/navigation';
import { Gem, AlertCircle, X, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  userCoins: { daily: number; premium: number } | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  showTopUpModal: (requiredCoins?: number) => void;
  closeTopUpModal: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  userCoins: null,
  loginWithGoogle: async () => {},
  logout: async () => {},
  showTopUpModal: () => {},
  closeTopUpModal: () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userCoins, setUserCoins] = useState<{ daily: number; premium: number } | null>(null);
  const [topUpModalState, setTopUpModalState] = useState<{ show: boolean; required?: number }>({ show: false });
  const router = useRouter();

  // 1. Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setUserCoins(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Initialize User Doc & Listen to Coins
  useEffect(() => {
    if (!user) return;
    let unsubscribeDoc: () => void;

    const initUser = async () => {
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        // Dapatkan tanggal hari ini (waktu lokal klien) format YYYY-MM-DD
        const today = new Date().toISOString().split('T')[0];

        if (!userSnap.exists()) {
          // User baru: berikan 5 koin gratis
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            dailyCoins: 5,
            premiumCoins: 0,
            lastResetDate: today
          });
        } else {
          // User lama: cek apakah perlu reset koin harian
          const data = userSnap.data();
          if (data.lastResetDate !== today) {
            await updateDoc(userRef, {
              dailyCoins: 5, // Reset ke 5
              lastResetDate: today
            });
          }
        }

        // Mulai listen perubahan koin secara realtime
        unsubscribeDoc = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserCoins({
              daily: data.dailyCoins || 0,
              premium: data.premiumCoins || 0
            });
          }
        });
        
        setLoading(false);
      } catch (err) {
        console.error("Error init user:", err);
        setLoading(false);
      }
    };

    initUser();

    return () => {
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, [user]);

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
      router.push('/dashboard');
    } catch (error) {
      console.error('Error logging in with Google:', error);
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const showTopUpModal = (requiredCoins?: number) => setTopUpModalState({ show: true, required: requiredCoins });
  const closeTopUpModal = () => setTopUpModalState({ show: false });

  return (
    <AuthContext.Provider value={{ user, loading, userCoins, loginWithGoogle, logout, showTopUpModal, closeTopUpModal }}>
      {children}
      
      {topUpModalState.show && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={closeTopUpModal}
          />
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-8 relative flex flex-col items-center text-center" style={{ border: '3px solid #1c1c1c', boxShadow: '4px 4px 0px 0px rgba(28,28,28,1)', zIndex: 1 }}>
            <button 
              onClick={closeTopUpModal}
              className="absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
            >
              <X size={20} className="text-gray-600" />
            </button>
            
            <div className="bg-amber-100 p-4 rounded-full border-4 border-amber-500 inline-block mb-4">
              <Gem size={40} className="text-amber-500" />
            </div>
            
            <h3 className="text-2xl font-black uppercase tracking-tight text-amber-600 mb-2">
              Koin Tidak Cukup!
            </h3>
            
            <p className="font-bold text-gray-600 mb-6">
              {topUpModalState.required ? (
                <>Kamu butuh <span className="text-amber-600 font-black">{topUpModalState.required} Koin</span> untuk melakukan aksi ini.</>
              ) : (
                'Koin harianmu sudah habis.'
              )}
              <br/>Top-Up sekarang biar bisa lanjut belajar!
            </p>
            
            <Link 
              href="/dashboard/topup"
              onClick={closeTopUpModal}
              className="w-full bg-neo-yellow hover:bg-yellow-300 border-4 border-black rounded-xl py-3 px-4 font-black text-lg flex items-center justify-center gap-2 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] active:translate-y-1 active:shadow-none transition-all uppercase"
            >
              Top-Up Koin <ChevronRight size={20} strokeWidth={3} />
            </Link>
          </div>
        </div>,
        document.body
      )}
    </AuthContext.Provider>
  );
}
