'use client';

import { useAuth } from '@/lib/auth-context';
import { BrainCircuit, LayoutDashboard, Library, LogOut, User, Bookmark, Gem, Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Komponen Badge Koin yang reusable
function CoinBadge({ daily, premium, size = 'md' }: { daily: number; premium: number; size?: 'sm' | 'md' }) {
  const total = daily + premium;
  const isLow = total <= 2;
  return (
    <Link
      href="/dashboard/topup"
      className={`flex items-center gap-1.5 font-black rounded-xl neo-border transition-all hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_#000] active:translate-y-0 active:shadow-none cursor-pointer ${
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
      } ${isLow ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-gradient-to-r from-amber-100 to-yellow-200 text-amber-800'}`}
      title={`Koin Harian: ${daily} | Koin Premium: ${premium}`}
    >
      <Gem size={size === 'sm' ? 14 : 16} className={isLow ? 'text-red-500' : 'text-amber-500'} />
      <span>{total}</span>
      <div className="bg-white/50 rounded-full ml-0.5">
        <Plus size={size === 'sm' ? 12 : 14} strokeWidth={4} />
      </div>
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, userCoins, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neo-bg">
        <div className="animate-spin text-neo-purple">
          <BrainCircuit size={64} />
        </div>
      </div>
    );
  }

  if (!user) return null;

  const navLinks = [
    { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { href: '/dashboard/library', label: 'Kuis Saya', icon: Library },
    { href: '/dashboard/saved', label: 'Tersimpan', icon: Bookmark },
    { href: '/dashboard/profile', label: 'Profil', icon: User },
  ];

  // Sembunyikan sidebar saat user sedang mengerjakan kuis
  const isQuizExecution = pathname.match(/^\/dashboard\/quiz\/[^\/]+$/);

  if (isQuizExecution) {
    return (
      <div className="min-h-screen bg-neo-bg">
        {children}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col md:flex-row bg-neo-bg">
      {/* Sidebar (Desktop Only) */}
      <aside className="hidden md:flex w-full md:w-64 border-r-4 border-black bg-white flex-col h-full">
        <div className="p-4 sm:p-5 border-b-4 border-black">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="bg-neo-yellow neo-border p-2 rounded-xl neo-shadow-sm group-hover:-rotate-6 transition-transform">
              <BrainCircuit size={24} className="text-neo-fg" />
            </div>
            <span className="text-xl font-black tracking-tighter uppercase">AIKUIS.</span>
          </Link>
        </div>

        {/* Saldo Koin di Sidebar Desktop */}
        {userCoins && (
          <Link 
            href="/dashboard/topup"
            className="px-4 py-3 border-b-4 border-black bg-amber-50 hover:bg-amber-100 transition-colors flex items-center justify-between group cursor-pointer"
          >
             <div className="flex items-center gap-2">
                <div className="bg-gradient-to-tr from-amber-400 to-yellow-300 p-1.5 rounded-lg border-2 border-black neo-shadow-sm group-hover:rotate-12 transition-transform">
                   <Gem size={14} className="text-amber-900" />
                </div>
                <div className="flex flex-col justify-center">
                   <span className="text-[10px] font-black text-amber-800 uppercase leading-tight">Saldo Koin</span>
                   <span className="text-[9px] font-bold text-amber-600 leading-tight">H: {userCoins.daily} • P: {userCoins.premium}</span>
                </div>
             </div>
             <div className="flex items-center gap-1">
               <span className="font-black text-lg text-amber-600 drop-shadow-sm">
                 {userCoins.daily + userCoins.premium}
               </span>
               <div className="bg-amber-200 text-amber-800 rounded-full p-0.5 border border-amber-400 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                 <Plus size={14} strokeWidth={4} />
               </div>
             </div>
          </Link>
        )}

        <nav className="flex-1 p-4 sm:p-5 flex flex-col gap-2 overflow-y-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`neo-button flex items-center gap-3 w-full justify-start ${
                  isActive ? 'bg-neo-yellow translate-x-1 neo-shadow' : 'bg-white hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
                <span className="font-bold">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 sm:p-5 border-t-4 border-black">
          <button 
            onClick={logout}
            className="neo-button bg-red-500 w-full flex items-center justify-center gap-2 text-white hover:bg-red-600 py-2.5"
          >
            <LogOut size={20} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 w-full flex flex-col overflow-hidden relative">
        {/* Header - Fixed at Top */}
        <div className="w-full px-4 pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pt-8 max-w-6xl mx-auto shrink-0 z-40 relative">
          <header id="dashboard-header" className="flex justify-between items-center bg-white neo-border px-4 py-3 sm:px-6 sm:py-4 rounded-2xl shadow-[4px_4px_0px_#000] mb-6">
            <div className="flex items-center gap-2 min-w-0">
              {/* Show logo on mobile only since desktop has it in sidebar */}
              <div className="md:hidden bg-neo-yellow neo-border p-1.5 rounded-lg mr-1 flex-shrink-0">
                <BrainCircuit size={20} className="text-neo-fg" />
              </div>
              <span className="font-extrabold text-lg sm:text-xl truncate max-w-[120px] sm:max-w-xs">
                Halo, {user.displayName?.split(' ')[0] || 'User'}!
              </span>
              <span className="text-xl sm:text-2xl flex-shrink-0">👋</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              {/* Saldo Koin di Header Mobile & Desktop */}
              {userCoins && (
                <CoinBadge daily={userCoins.daily} premium={userCoins.premium} size="sm" />
              )}
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                alt="Profile" 
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl neo-border neo-shadow-sm bg-white object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </header>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pb-24 md:pb-0 w-full px-4 sm:px-6 lg:px-10">
          <div id="dashboard-wrapper" className="max-w-6xl mx-auto space-y-6 sm:space-y-8 pb-8">
            {children}
          </div>
        </div>
      </main>

      {/* Bottom Navigation (Mobile Only) */}
      <nav id="mobile-bottom-nav" className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t-4 border-black flex items-center justify-around p-2 z-50 transition-all duration-500">
        {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${
                  isActive ? 'bg-neo-yellow neo-border -translate-y-2 shadow-[2px_2px_0px_#000]' : 'text-gray-500 hover:text-black'
                }`}
                style={{ minWidth: '64px' }}
              >
                <Icon size={24} className={isActive ? "text-black" : ""} />
                <span className={`text-[10px] font-black uppercase mt-1 ${isActive ? "text-black" : ""}`}>{link.label}</span>
              </Link>
            );
          })}
      </nav>
    </div>
  );
}
