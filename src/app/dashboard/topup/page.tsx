'use client';

import { useState, useEffect } from 'react';
import Script from 'next/script';
import { Gem, Zap, Star, ShieldCheck, Crown, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { useRouter } from 'next/navigation';

const PACKAGES = [
  { id: 'pkg_starter', name: 'Paket Ngetes', price: 5000, coins: 50, icon: Gem, color: 'bg-white', tag: '' },
  { id: 'pkg_popular', name: 'Paket Belajar', price: 12000, coins: 150, icon: Zap, color: 'bg-neo-yellow', tag: 'Paling Laris' },
  { id: 'pkg_pro', name: 'Paket Ambis', price: 22000, coins: 300, icon: Star, color: 'bg-neo-pink text-white', tag: 'Hemat 26%' },
  { id: 'pkg_jumbo', name: 'Paket Sultan', price: 65000, coins: 1000, icon: Crown, color: 'bg-neo-blue text-white', tag: 'Hemat 35%' },
];

export default function TopUpPage() {
  const { user, userCoins } = useAuth();
  const { error: showError, success: showSuccess, info: showInfo } = useToast();
  const router = useRouter();
  
  const [loadingPkg, setLoadingPkg] = useState<string | null>(null);

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
  };

  const handleBuy = async (pkg: typeof PACKAGES[0]) => {
    if (!user) {
      showError('Harap login terlebih dahulu');
      return;
    }
    
    setLoadingPkg(pkg.id);
    
    try {
      const idToken = await user.getIdToken();
      
      // 1. Generate Token dari Backend
      const res = await fetch('/api/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          packageId: pkg.id,
          price: pkg.price,
          coins: pkg.coins,
          packageName: pkg.name
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat transaksi');
      }
      
      // 2. Tampilkan Midtrans Snap
      if (typeof window !== 'undefined' && (window as any).snap) {
        (window as any).snap.pay(data.token, {
          onSuccess: async function (result: any) {
            showInfo('Memverifikasi pembayaran...');
            
            // 3. Verifikasi ke backend
            const verifyRes = await fetch('/api/topup/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`
              },
              body: JSON.stringify({ orderId: data.orderId })
            });
            
            const verifyData = await verifyRes.json();
            
            if (verifyRes.ok && verifyData.success) {
              showSuccess(`Top-up ${pkg.coins} Koin berhasil! 🎉`);
            } else {
              showError(verifyData.message || 'Gagal memverifikasi pembayaran');
            }
            setLoadingPkg(null);
          },
          onPending: function (result: any) {
            showInfo('Selesaikan pembayaran sesuai instruksi.');
            setLoadingPkg(null);
          },
          onError: function (result: any) {
            showError('Pembayaran gagal atau dibatalkan.');
            setLoadingPkg(null);
          },
          onClose: function () {
            setLoadingPkg(null);
          }
        });
      } else {
        throw new Error('Midtrans Snap script belum dimuat');
      }

    } catch (err: any) {
      console.error(err);
      showError(err.message || 'Terjadi kesalahan sistem');
      setLoadingPkg(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Script 
        src="https://app.sandbox.midtrans.com/snap/snap.js" 
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || 'SB-Mid-client-YOUR_CLIENT_KEY_HERE'}
        strategy="lazyOnload"
      />

      {/* Header Info */}
      <div className="bg-white rounded-3xl neo-border neo-shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-b-8">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight flex items-center justify-center sm:justify-start gap-3">
            <ShieldCheck className="text-neo-green" size={36} strokeWidth={3} />
            Top-Up Koin
          </h1>
          <p className="text-gray-600 font-bold mt-2">Dapatkan koin untuk generate soal lebih banyak & cerdas!</p>
        </div>
        <div className="bg-amber-100 border-4 border-amber-400 rounded-2xl p-4 flex flex-col items-center min-w-[150px] shadow-[4px_4px_0px_#B45309] -rotate-2">
          <span className="text-xs font-black uppercase text-amber-700 tracking-widest mb-1">Koin Kamu</span>
          <div className="flex items-center gap-2">
            <Gem size={24} className="text-amber-500 fill-amber-500" />
            <span className="text-3xl font-black text-amber-600">
              {userCoins ? userCoins.daily + userCoins.premium : 0}
            </span>
          </div>
        </div>
      </div>

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {PACKAGES.map((pkg, idx) => {
          const Icon = pkg.icon;
          const isPopular = pkg.id === 'pkg_popular';
          
          return (
            <div 
              key={pkg.id}
              className={`relative flex flex-col bg-white border-4 border-black rounded-3xl overflow-hidden transition-all duration-300 ${
                isPopular ? 'scale-105 shadow-[8px_8px_0px_#000] z-10' : 'hover:-translate-y-2 hover:shadow-[6px_6px_0px_#000] shadow-[4px_4px_0px_#000]'
              }`}
            >
              {pkg.tag && (
                <div className="absolute top-0 right-0 bg-black text-white text-[10px] sm:text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-bl-xl z-20">
                  {pkg.tag}
                </div>
              )}
              
              <div className={`p-6 sm:p-8 flex-1 flex flex-col items-center text-center ${pkg.color} border-b-4 border-black`}>
                <div className="bg-black/10 p-3 rounded-2xl mb-4">
                  <Icon size={40} className={pkg.color.includes('text-white') ? 'text-white' : 'text-black'} strokeWidth={2.5} />
                </div>
                <h3 className="text-xl font-black uppercase tracking-wider mb-1">{pkg.name}</h3>
                
                <div className="mt-4 flex items-center justify-center gap-2">
                  <Gem size={28} className={pkg.color.includes('text-white') ? 'text-amber-200 fill-amber-200' : 'text-amber-500 fill-amber-500'} />
                  <span className="text-4xl font-black">{pkg.coins}</span>
                </div>
              </div>
              
              <div className="p-6 bg-white flex flex-col justify-between">
                <div className="text-center mb-6">
                  <span className="text-2xl font-black text-gray-800">{formatRupiah(pkg.price)}</span>
                </div>
                
                <button
                  onClick={() => handleBuy(pkg)}
                  disabled={loadingPkg !== null}
                  className="w-full neo-button bg-neo-green hover:bg-green-400 py-3 text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  {loadingPkg === pkg.id ? (
                    <><Loader2 className="animate-spin" size={20} /> Memproses...</>
                  ) : (
                    <>Beli Sekarang <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Footer Info */}
      <div className="bg-gray-100 border-4 border-gray-300 rounded-2xl p-6 text-center text-gray-600 font-bold text-sm">
        <p>✨ Transaksi aman dan otomatis menggunakan Midtrans. Koin akan langsung bertambah setelah pembayaran berhasil.</p>
      </div>
    </div>
  );
}
