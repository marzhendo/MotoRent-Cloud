import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Mail, Lock, User, Phone, CreditCard, AlertCircle } from 'lucide-react';

interface RegisterProps {
  onSuccess?: () => void;
  onNavigateToLogin: () => void;
  onBackToHome: () => void;
}

export const Register: React.FC<RegisterProps> = ({ onSuccess, onNavigateToLogin, onBackToHome }) => {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    license_number: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        license_number: formData.license_number.trim(),
      });
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Pendaftaran gagal. Pastikan format email, nomor telepon, dan SIM sesuai.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F7F7] flex flex-col items-center justify-center p-4 py-8">
      <div className="w-full max-w-lg">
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
            <h1 className="text-2xl font-bold text-[#141413] tracking-tight">Daftar Akun Baru</h1>
            <p className="text-sm text-[#57534E] mt-1">
              Lengkapi data diri dan SIM Anda untuk mulai menyewa.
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
              <label htmlFor="reg-name" className="block text-xs font-semibold text-[#141413] mb-1.5">
                Nama Lengkap Sesuai KTP/SIM
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Budi Setiawan"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCapitalize="none"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="budi@email.com"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimal 6 karakter"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Nomor HP / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                    placeholder="081234567890"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm tabular-nums bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-sim" className="block text-xs font-semibold text-[#141413] mb-1.5">
                  Nomor SIM (A / C)
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="reg-sim"
                    type="text"
                    required
                    value={formData.license_number}
                    onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                    placeholder="SIM-C-123456"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm font-mono bg-[#F7F7F7] border border-transparent focus:bg-white focus:border-[#141413] rounded-xl text-[#141413] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] mt-2 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white font-semibold rounded-full text-sm transition-colors"
            >
              {loading ? 'Mendaftarkan akun...' : 'Daftar Sekarang'}
            </button>
          </form>

          <div className="pt-5 mt-6 border-t border-[#E7E5E4] text-center text-xs text-[#57534E]">
            Sudah punya akun?{' '}
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="font-semibold text-[#EA580C] hover:text-[#C2410C] underline underline-offset-2"
            >
              Masuk di sini
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
