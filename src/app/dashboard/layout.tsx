'use client';

import { useAuth } from '@/lib/auth-context';
import { BrainCircuit, LayoutDashboard, Library, LogOut, User, Bookmark } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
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
    <div className="min-h-screen flex flex-col md:flex-row bg-neo-bg">
      {/* Sidebar (Desktop Only) */}
      <aside className="hidden md:flex w-full md:w-64 border-r-4 border-black bg-white flex-col sticky top-0 h-screen">
        <div className="p-6 border-b-4 border-black">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="bg-neo-yellow neo-border p-2 rounded-xl neo-shadow-sm group-hover:-rotate-6 transition-transform">
              <BrainCircuit size={28} className="text-neo-fg" />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase">AIKUIS.</span>
          </Link>
        </div>

        <nav className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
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

        <div className="p-6 border-t-4 border-black">
          <button 
            onClick={logout}
            className="neo-button bg-red-500 w-full flex items-center justify-center gap-2 text-white hover:bg-red-600"
          >
            <LogOut size={20} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 w-full overflow-y-auto pb-24 md:pb-0">
        <div id="dashboard-wrapper" className="max-w-6xl mx-auto space-y-8 p-4 sm:p-6 lg:p-12">
          {/* Mobile Header (Shows Logo on Mobile) */}
          <header id="dashboard-header" className="flex justify-between items-center bg-white neo-border px-4 py-3 sm:px-6 sm:py-4 rounded-2xl neo-shadow-sm mt-2 md:mt-0">
            <div className="flex items-center gap-2">
              {/* Show logo on mobile only since desktop has it in sidebar */}
              <div className="md:hidden bg-neo-yellow neo-border p-1.5 rounded-lg mr-2">
                <BrainCircuit size={20} className="text-neo-fg" />
              </div>
              <span className="font-extrabold text-lg sm:text-xl truncate max-w-[150px] sm:max-w-xs">
                Halo, {user.displayName?.split(' ')[0] || 'User'}!
              </span>
              <span className="text-xl sm:text-2xl">👋</span>
            </div>
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
              alt="Profile" 
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl neo-border neo-shadow-sm bg-white object-cover"
              referrerPolicy="no-referrer"
            />
          </header>
          {children}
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
