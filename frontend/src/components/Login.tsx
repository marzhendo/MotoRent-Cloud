import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Mail, Lock, AlertCircle } from 'lucide-react';

interface LoginProps {
  onSuccess?: () => void;
  onNavigateToRegister: () => void;
  onBackToHome: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSuccess, onNavigateToRegister, onBackToHome }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({ email: email.trim(), password });
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-semibold text-[#57534E] hover:text-[#141413] transition-colors mb-3"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </button>

        <div className="bg-white rounded-3xl border border-[#E7E5E4] shadow-[0_10px_30px_rgba(20,20,19,0.06)] p-7 sm:p-8">
          <div className="flex items-center gap-2.5 mb-6">
            <img src="/logo.svg" alt="" width={34} height={34} className="w-8.5 h-8.5 rounded-lg" />
            <span className="font-bold text-base tracking-tight text-[#141413]">
              MotoRent<span className="text-[#EA580C]">.</span>
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#141413] tracking-tight">Masuk ke Akun</h1>
            <p className="text-sm text-[#57534E] mt-1">
              Masukkan email dan kata sandi Anda untuk melanjutkan.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#141413] mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#141413] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] mt-2 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white font-semibold rounded-full text-sm transition-colors"
            >
              {loading ? 'Memeriksa akun...' : 'Masuk'}
            </button>
          </form>

          <div className="pt-5 mt-6 border-t border-[#E7E5E4] text-center text-xs text-[#57534E]">
            Belum punya akun penyewa?{' '}
            <button
              type="button"
              onClick={onNavigateToRegister}
              className="font-semibold text-[#EA580C] hover:text-[#C2410C] underline underline-offset-2"
            >
              Daftar akun baru
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
