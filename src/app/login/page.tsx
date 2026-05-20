'use client';

import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { BrainCircuit, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
  const { loginWithGoogle } = useAuth();
  const { error: showToastError, success: showToastSuccess } = useToast();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingResend, setLoadingResend] = useState(false);
  const [showResendPanel, setShowResendPanel] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendPassword, setResendPassword] = useState('');
  const [showResendPassword, setShowResendPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToastError('Email dan password wajib diisi!');
      return;
    }

    try {
      setLoadingEmail(true);
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      
      if (!userCredential.user.emailVerified) {
        await auth.signOut();
        showToastError('Email kamu belum diverifikasi! Gunakan tombol "Kirim Ulang Verifikasi" di bawah.');
        // Auto-fill resend form with login credentials
        setResendEmail(email.trim());
        setResendPassword(password);
        setShowResendPanel(true);
        return;
      }

      showToastSuccess('Berhasil masuk! Selamat belajar 🎉');
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Error logging in with email:', err);
      let errMsg = 'Gagal masuk. Silakan cek kembali email dan password kamu.';
      if (
        err.code === 'auth/invalid-credential' || 
        err.code === 'auth/wrong-password' || 
        err.code === 'auth/user-not-found'
      ) {
        errMsg = 'Email atau password salah. Coba periksa kembali ya!';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'Format email tidak valid.';
      } else if (err.code === 'auth/too-many-requests') {
        errMsg = 'Terlalu banyak percobaan masuk yang gagal. Silakan coba lagi nanti.';
      }
      showToastError(errMsg);
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleResendVerification = async () => {
    if (!resendEmail.trim() || !resendPassword.trim()) {
      showToastError('Email dan password wajib diisi untuk mengirim ulang verifikasi.');
      return;
    }
    try {
      setLoadingResend(true);
      console.log('[VERIFIKASI] Mencoba sign in untuk resend verification...');
      const userCredential = await signInWithEmailAndPassword(auth, resendEmail.trim(), resendPassword);
      console.log('[VERIFIKASI] Sign in berhasil. User:', userCredential.user.email);
      console.log('[VERIFIKASI] emailVerified:', userCredential.user.emailVerified);

      if (userCredential.user.emailVerified) {
        showToastSuccess('Email kamu sudah terverifikasi! Silakan login langsung.');
        await auth.signOut();
        setShowResendPanel(false);
        return;
      }

      console.log('[VERIFIKASI] Mengirim email verifikasi...');
      await sendEmailVerification(userCredential.user);
      console.log('[VERIFIKASI] sendEmailVerification() berhasil dipanggil! Cek inbox/spam.');
      
      await auth.signOut();
      showToastSuccess('Email verifikasi berhasil dikirim! 📨 Cek inbox DAN folder spam kamu. Email dari noreply@aikuis-xxxxx.firebaseapp.com');
    } catch (err: any) {
      console.error('[VERIFIKASI] Error:', err);
      console.error('[VERIFIKASI] Error code:', err.code);
      console.error('[VERIFIKASI] Error message:', err.message);
      
      let errMsg = 'Gagal mengirim ulang email verifikasi.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        errMsg = 'Email atau password salah. Coba periksa kembali!';
      } else if (err.code === 'auth/too-many-requests') {
        errMsg = 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
      }
      showToastError(errMsg);
    } finally {
      setLoadingResend(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoadingGoogle(true);
      await loginWithGoogle();
      showToastSuccess('Berhasil masuk dengan Google!');
    } catch (err) {
      console.error('Google login error:', err);
      showToastError('Gagal masuk dengan Google.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <Link href="/" className="absolute top-6 left-6 flex items-center gap-2">
        <div className="bg-neo-yellow neo-border p-2 rounded-lg neo-shadow-sm">
          <BrainCircuit size={24} className="text-neo-fg" />
        </div>
        <span className="text-xl font-black tracking-tighter hidden sm:block">AI KUIS.</span>
      </Link>

      <div className="flex flex-col gap-6 max-w-md w-full">
        {/* Login Card */}
        <div className="neo-card bg-neo-pink w-full flex flex-col gap-6 p-8">
          <div className="flex flex-col items-center text-center">
            <div className="bg-white neo-border p-4 rounded-full neo-shadow mb-2">
              <BrainCircuit size={48} className="text-neo-purple" />
            </div>
            <h1 className="text-4xl font-black mb-1">Masuk</h1>
            <p className="font-bold text-sm text-gray-700">Siap untuk bikin kuis seru hari ini?</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col text-left gap-1">
              <label className="font-black text-xs uppercase tracking-widest text-neo-fg ml-1">Email</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className="w-full bg-white border-4 border-black rounded-2xl px-4 py-3 font-bold text-black outline-none placeholder:text-gray-400 placeholder:font-bold shadow-[4px_4px_0px_#000] focus:shadow-[6px_6px_0px_#000] focus:-translate-y-0.5 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col text-left gap-1">
              <label className="font-black text-xs uppercase tracking-widest text-neo-fg ml-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  required
                  className="w-full bg-white border-4 border-black rounded-2xl pl-4 pr-12 py-3 font-bold text-black outline-none placeholder:text-gray-400 placeholder:font-bold shadow-[4px_4px_0px_#000] focus:shadow-[6px_6px_0px_#000] focus:-translate-y-0.5 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingEmail || loadingGoogle}
              className="neo-button w-full bg-neo-yellow text-base flex items-center justify-center gap-2 mt-2"
            >
              {loadingEmail ? <Loader2 className="animate-spin text-neo-fg" size={20} /> : 'Masuk Sekarang'}
            </button>
          </form>

          <div className="flex items-center my-1">
            <div className="flex-grow border-t-2 border-black/30"></div>
            <span className="px-3 font-black text-xs uppercase tracking-widest text-black/60">atau</span>
            <div className="flex-grow border-t-2 border-black/30"></div>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={loadingEmail || loadingGoogle}
            className="neo-button w-full bg-white text-base flex items-center justify-center gap-3"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 animate-pulse" />
            {loadingGoogle ? <Loader2 className="animate-spin text-neo-fg" size={20} /> : 'Masuk dengan Google'}
          </button>

          <p className="text-sm font-bold text-center mt-2">
            Belum punya akun?{' '}
            <Link href="/register" className="text-neo-fg underline decoration-4 underline-offset-2 hover:text-neo-purple transition-colors font-black">
              Daftar Sekarang
            </Link>
          </p>
        </div>

        {/* Resend Verification Card - Only shows after unverified login attempt */}
        {showResendPanel && (
          <div className="neo-card bg-white w-full flex flex-col gap-4 p-6">
            <div className="flex items-center gap-3 mb-1">
              <div className="bg-neo-purple neo-border p-2 rounded-lg neo-shadow-sm">
                <Mail size={20} className="text-white" />
              </div>
              <div className="text-left">
                <p className="font-black text-sm">Email belum diverifikasi!</p>
                <p className="text-xs font-bold text-gray-500">Kirim ulang email verifikasi</p>
              </div>
            </div>

            <p className="text-xs font-bold text-gray-600 bg-yellow-100 border-2 border-yellow-400 rounded-xl p-3">
              💡 Klik tombol di bawah untuk mengirim ulang email verifikasi. Pastikan cek folder <strong>Spam/Junk</strong> juga!
            </p>

            <button
              type="button"
              onClick={handleResendVerification}
              disabled={loadingResend}
              className="neo-button w-full bg-neo-purple text-white text-base flex items-center justify-center gap-2"
            >
              {loadingResend ? (
                <Loader2 className="animate-spin text-white" size={20} />
              ) : (
                <>
                  <Mail size={18} />
                  Kirim Ulang Verifikasi Email 📨
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

