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
      {/* Sidebar (Sticky) */}
      <aside className="w-full md:w-64 border-b-4 md:border-b-0 md:border-r-4 border-black bg-white flex flex-col md:sticky md:top-0 md:h-screen">
        <div className="p-6 border-b-4 border-black">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="bg-neo-yellow neo-border p-2 rounded-xl neo-shadow-sm group-hover:-rotate-6 transition-transform">
              <BrainCircuit size={28} className="text-neo-fg" />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase">AI KUIS.</span>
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
            className="neo-button bg-neo-pink w-full flex items-center justify-center gap-2 text-neo-fg hover:bg-red-400 hover:text-white"
          >
            <LogOut size={20} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 w-full overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-8 p-6 lg:p-12">
          <header className="flex justify-between items-center bg-white neo-border px-6 py-4 rounded-2xl neo-shadow-sm">
            <div className="inline-flex items-center gap-2">
              <span className="font-extrabold text-xl">Halo, {user.displayName?.split(' ')[0] || 'User'}!</span>
              <span className="text-2xl">👋</span>
            </div>
            {user.photoURL && (
              <img 
                src={user.photoURL} 
                alt="Profile" 
                className="w-12 h-12 rounded-xl neo-border neo-shadow-sm bg-neo-yellow"
                referrerPolicy="no-referrer"
              />
            )}
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
