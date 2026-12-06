import { ArrowLeft } from 'lucide-react';

interface TeamMember {
  name: string;
  nim: string;
  role: string;
  focus: string;
  initials: string;
  accent: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Marzhendo Galang Saputra',
    nim: '103112400102',
    role: 'Frontend UI/UX & System Integration',
    focus: 'Merancang antarmuka publik, portal penyewa, navigasi admin, serta integrasi API end-to-end.',
    initials: 'MG',
    accent: 'bg-[#141413] text-white',
  },
  {
    name: 'Ryan Muhammad Saputra',
    nim: '103112400109',
    role: 'Backend API & Multi-Node Infrastructure',
    focus: 'Mengembangkan layanan FastAPI, locking penyimpanan JSON lintas node, dan konfigurasi runtime cloud.',
    initials: 'RM',
    accent: 'bg-[#EA580C] text-white',
  },
  {
    name: 'Aedil Riski Ansyah',
    nim: '103112400101',
    role: 'Cloud Architecture & Quality Assurance',
    focus: 'Menyusun arsitektur deployment PaaS & kontainer, skenario uji API, serta audit keandalan sistem.',
    initials: 'AR',
    accent: 'bg-[#F7F7F7] text-[#141413] border border-[#E7E5E4]',
  },
  {
    name: "Ma'ruf Sariffudin",
    nim: '103112400128',
    role: 'System Analysis & Documentation',
    focus: 'Menyusun analisis kebutuhan penyewaan area Purwokerto, alur operasional, dan dokumentasi sistem.',
    initials: 'MS',
    accent: 'bg-[#FFF3EC] text-[#C2410C] border border-[#FDBA74]',
  },
];

interface TeamProfileProps {
  onBackToHome: () => void;
  onRequireLogin: () => void;
  isAuthenticated: boolean;
  onEnterApp: () => void;
}

export function TeamProfile({
  onBackToHome,
  onRequireLogin,
  isAuthenticated,
  onEnterApp,
}: TeamProfileProps) {
  return (
    <div className="min-h-dvh bg-white text-[#141413] flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-[#E7E5E4] sticky top-0 z-40 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-2.5 text-left group min-h-[44px]"
              aria-label="Kembali ke beranda MotoRent"
            >
              <img src="/logo.svg" alt="" width={34} height={34} className="w-8.5 h-8.5 rounded-lg shrink-0" />
              <div className="leading-tight">
                <span className="font-bold text-base tracking-tight text-[#141413] block">
                  MotoRent<span className="text-[#EA580C]">.</span>
                </span>
                <span className="text-[11px] font-medium text-[#78716C] block">
                  Purwokerto · Banyumas
                </span>
              </div>
            </button>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold text-[#141413] border border-[#E7E5E4] hover:border-[#141413] hover:bg-[#F7F7F7] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white transition-colors"
              >
                Buka Portal
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequireLogin}
                className="inline-flex items-center px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold bg-[#141413] hover:bg-[#292524] text-white transition-colors"
              >
                Masuk
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Intro Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12 border-b border-[#E7E5E4]">
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#141413] leading-tight">
              Kelompok Baja Hitam
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#57534E] leading-relaxed">
              Tim pengembang aplikasi MotoRent Cloud dari kelas <strong className="font-semibold text-[#141413]">IF-12-02</strong>, Program Studi <strong className="font-semibold text-[#141413]">S1 Teknik Informatika</strong>, Telkom University Purwokerto.
            </p>
          </div>
        </section>

        {/* Team Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEAM_MEMBERS.map((member, index) => (
              <article
                key={member.nim}
                className="bg-white border border-[#E7E5E4] rounded-2xl p-6 flex flex-col justify-between hover:border-[#141413]/30 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-6">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg tracking-tight shrink-0 ${member.accent}`}
                      aria-hidden="true"
                    >
                      {member.initials}
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#78716C] tabular-nums bg-[#F7F7F7] px-2.5 py-1 rounded-full">
                      0{index + 1}
                    </span>
                  </div>

                  <p className="font-mono text-xs font-semibold text-[#EA580C] tracking-wide tabular-nums">
                    NIM {member.nim}
                  </p>
                  <h2 className="mt-1.5 text-lg font-bold text-[#141413] leading-snug">
                    {member.name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[#57534E]">
                    {member.role}
                  </p>
                  <p className="mt-3 text-sm text-[#57534E] leading-relaxed">
                    {member.focus}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#F2EFE9] flex items-center justify-between text-xs text-[#78716C]">
                  <span>IF-12-02</span>
                  <span>Teknik Informatika</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#141413] text-white py-8 border-t border-[#262523]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 text-xs text-[#A8A29E]">
          <p>
            © 2026 MotoRent Purwokerto. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
