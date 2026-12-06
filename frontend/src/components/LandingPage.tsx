import React, { useState, useEffect, useCallback } from 'react';
import {
  fetchVehicles,
  createRental,
  type Vehicle,
} from '../api';
import {
  getTodayLocalYmd,
  addDaysYmd,
  diffDaysYmd,
  parseDayInput,
  BLOCKED_DAY_KEYS,
} from '../utils/bookingDates';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  RefreshCw,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  X,
  Bike,
  Car,
  ChevronDown,
  Menu,
  Users,
  ArrowRight,
  KeyRound,
  Umbrella,
  Minus,
  Plus,
} from 'lucide-react';

interface LandingPageProps {
  onRequireLogin: (vehicleId?: string) => void;
  onNavigateToRegister: () => void;
  onEnterApp: () => void;
  onOpenTeamPage: () => void;
  pendingVehicleId: string | null;
  onClearPendingVehicle: () => void;
}

const ROUTE_GUIDES = [
  {
    id: 'stasiun',
    area: 'Stasiun PWT -> Pusat Kota',
    title: 'Dari stasiun langsung jalan ke Alun-alun & kuliner kota',
    recommendation: 'Unit matic ringkas seperti Beat atau Vario 160 pas untuk jalan kota dan gang kecil.',
    category: 'Motor' as const,
    cta: 'Cari Motor Kota',
  },
  {
    id: 'baturraden',
    area: 'Lokawisata Baturraden & Limpakuwus',
    title: 'Tanjakan lereng Slamet butuh tarikan stabil',
    recommendation: 'NMAX 155 atau mobil keluarga Avanza & Xpander nyaman untuk rombongan.',
    category: 'Mobil' as const,
    cta: 'Cari Mobil Keluarga',
  },
  {
    id: 'kampus',
    area: 'Telkom, UNSOED & UMP',
    title: 'Antar langsung ke area kos dan kampus',
    recommendation: 'Sewa harian atau mingguan buat urusan KKN, magang, atau keluarga berkunjung.',
    category: 'Motor' as const,
    cta: 'Lihat Unit Kampus',
  },
];

const SERVICE_STANDARDS = [
  {
    icon: Umbrella,
    title: 'Helm & Jas Hujan Siap',
    desc: 'Setiap unit motor sudah lengkap dengan 2 helm SNI bersih dan jas hujan di jok.',
  },
  {
    icon: MapPin,
    title: 'Antar Stasiun, Hotel, atau Kos',
    desc: 'Tidak sempat ke garasi? Kami antar unit langsung ke titik jemput di area Purwokerto.',
  },
  {
    icon: KeyRound,
    title: 'Bisa Lepas Kunci',
    desc: 'Proses verifikasi cepat pakai SIM aktif, tarif harian transparan sejak awal.',
  },
  {
    icon: ShieldCheck,
    title: 'Unit Dicek Sebelum Jalan',
    desc: 'Rem, ban, dan lampu selalu dicek berkala sebelum kendaraan diserahkan ke penyewa.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Apa saja syarat sewa lepas kunci di MotoRent?',
    a: 'Cukup punya akun terverifikasi dengan nomor telepon aktif dan SIM A atau SIM C yang masih berlaku saat serah terima unit.',
  },
  {
    q: 'Bisa minta unit diantar ke Stasiun Purwokerto atau kampus?',
    a: 'Bisa. Anda dapat ambil di garasi atau minta pengantaran ke Stasiun Purwokerto, hotel kota, dan area kampus Telkom, UNSOED, atau UMP.',
  },
  {
    q: 'Apakah sewa motor sudah dapat helm dan jas hujan?',
    a: 'Ya, setiap penyewaan motor sudah termasuk 2 helm SNI bersih dan jas hujan tanpa biaya tambahan.',
  },
  {
    q: 'Bagaimana sistem hitung tarif sewanya?',
    a: 'Tarif dihitung per 24 jam sesuai nominal harian di kartu unit. Total biaya tampil jelas sebelum Anda konfirmasi sewa.',
  },
];

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

export function LandingPage({
  onRequireLogin,
  onNavigateToRegister,
  onEnterApp,
  onOpenTeamPage,
  pendingVehicleId,
  onClearPendingVehicle,
}: LandingPageProps) {
  const { user, isAuthenticated, isAdmin, isCustomer } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Booking Modal State
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);
  const [bookingStartDate, setBookingStartDate] = useState<string>(() => getTodayLocalYmd());
  const [daysText, setDaysText] = useState<string>('1');
  const [durationDays, setDurationDays] = useState<number>(1);
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const syncBookingDays = (next: number) => {
    const clamped = Math.max(1, Math.min(90, Math.trunc(next)));
    setDurationDays(clamped);
    setDaysText(String(clamped));
  };

  const loadVehicles = useCallback(
    async (cat = categoryFilter, st = statusFilter, search = searchQuery) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchVehicles(
          cat || undefined,
          st || undefined,
          search.trim() || undefined
        );
        setVehicles(data);
        setFailedImages({});
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar armada.');
      } finally {
        setLoading(false);
      }
    },
    [categoryFilter, statusFilter, searchQuery]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadVehicles(categoryFilter, statusFilter, searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [categoryFilter, statusFilter, searchQuery, loadVehicles]);

  // Auto-open booking modal after login redirect if pendingVehicleId is present
  useEffect(() => {
    if (!pendingVehicleId || !isAuthenticated || vehicles.length === 0) return;
    const target = vehicles.find((v) => v.id === pendingVehicleId);
    if (target) {
      if (isCustomer && target.status === 'Available') {
        setBookingVehicle(target);
        setBookingStartDate(getTodayLocalYmd());
        syncBookingDays(1);
        setBookingError(null);
        setBookingSuccess(null);
      }
      onClearPendingVehicle();
    }
  }, [pendingVehicleId, isAuthenticated, isCustomer, vehicles, onClearPendingVehicle]);

  // Close booking modal with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (bookingVehicle) {
          setBookingVehicle(null);
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bookingVehicle, mobileMenuOpen]);

  const handleSelectRouteCategory = (cat: 'Motor' | 'Mobil') => {
    setCategoryFilter(cat);
    const el = document.getElementById('katalog-armada');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setCategoryFilter('');
    setStatusFilter('');
    setSearchQuery('');
  };

  const handleBookClick = (veh: Vehicle) => {
    if (!isAuthenticated) {
      onRequireLogin(veh.id);
      return;
    }
    if (isAdmin) {
      onEnterApp();
      return;
    }
    setBookingVehicle(veh);
    setBookingStartDate(getTodayLocalYmd());
    syncBookingDays(1);
    setBookingError(null);
    setBookingSuccess(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingVehicle || !user?.customer_id) {
      setBookingError('Profil penyewa tidak ditemukan pada akun ini.');
      return;
    }
    if (!daysText || durationDays < 1) {
      setBookingError('Durasi sewa minimal 1 hari.');
      return;
    }
    setBookingLoading(true);
    setBookingError(null);
    try {
      const rental = await createRental({
        customer_id: user.customer_id,
        vehicle_id: bookingVehicle.id,
        duration_days: durationDays,
        start_date: bookingStartDate,
      });
      setBookingSuccess(
        `Pesanan ${bookingVehicle.model_name} (${rental.duration_days} hari) berhasil dibuat.`
      );
      loadVehicles(categoryFilter, statusFilter, searchQuery);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Gagal membuat pesanan sewa.');
    } finally {
      setBookingLoading(false);
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const hasActiveFilter = Boolean(categoryFilter || statusFilter || searchQuery.trim());

  return (
    <div className="min-h-dvh bg-white text-[#141413] flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E5E4] safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 min-h-[44px] shrink-0"
          >
            <img src="/logo.svg" alt="" width={34} height={34} className="w-8.5 h-8.5 rounded-lg" />
            <div className="leading-tight">
              <span className="font-bold text-base tracking-tight text-[#141413] block">
                MotoRent<span className="text-[#EA580C]">.</span>
              </span>
              <span className="text-[11px] font-medium text-[#78716C] block">
                Purwokerto · Banyumas
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi utama">
            <button
              type="button"
              onClick={() => scrollToSection('katalog-armada')}
              className="px-3.5 py-2 min-h-[44px] rounded-full text-sm font-medium text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] transition-colors"
            >
              Armada
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rute-wisata')}
              className="px-3.5 py-2 min-h-[44px] rounded-full text-sm font-medium text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] transition-colors"
            >
              Rute Wisata
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('layanan')}
              className="px-3.5 py-2 min-h-[44px] rounded-full text-sm font-medium text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] transition-colors"
            >
              Layanan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="px-3.5 py-2 min-h-[44px] rounded-full text-sm font-medium text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] transition-colors"
            >
              Tanya Jawab
            </button>
            <a
              href="/tim"
              onClick={(e) => {
                e.preventDefault();
                onOpenTeamPage();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-full text-sm font-semibold text-[#141413] hover:bg-[#FFF3EC] hover:text-[#C2410C] transition-colors"
            >
              <Users className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              <span>Profil Tim</span>
            </a>
          </nav>

          {/* Right Auth Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onEnterApp}
                className="px-5 py-2 min-h-[44px] rounded-full text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white transition-colors"
              >
                Buka Portal
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onRequireLogin()}
                  className="px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold text-[#141413] hover:bg-[#F7F7F7] transition-colors"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={onNavigateToRegister}
                  className="px-5 py-2 min-h-[44px] rounded-full text-sm font-semibold bg-[#141413] hover:bg-[#292524] text-white transition-colors"
                >
                  Daftar
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full text-[#141413] hover:bg-[#F7F7F7] transition-colors"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E7E5E4] bg-white px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('katalog-armada')}
              className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#141413] hover:bg-[#F7F7F7]"
            >
              Armada
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rute-wisata')}
              className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#141413] hover:bg-[#F7F7F7]"
            >
              Rute Wisata
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('layanan')}
              className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#141413] hover:bg-[#F7F7F7]"
            >
              Layanan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#141413] hover:bg-[#F7F7F7]"
            >
              Tanya Jawab
            </button>
            <a
              href="/tim"
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                onOpenTeamPage();
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#C2410C] bg-[#FFF3EC]"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Profil Tim</span>
            </a>

            <div className="pt-2 border-t border-[#E7E5E4] flex items-center gap-2">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onEnterApp();
                  }}
                  className="flex-1 min-h-[44px] rounded-full text-sm font-semibold bg-[#EA580C] text-white"
                >
                  Buka Portal
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onRequireLogin();
                    }}
                    className="flex-1 min-h-[44px] rounded-full text-sm font-semibold border border-[#E7E5E4] text-[#141413]"
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigateToRegister();
                    }}
                    className="flex-1 min-h-[44px] rounded-full text-sm font-semibold bg-[#141413] text-white"
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="hero" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F7F7F7] text-xs font-semibold text-[#57534E] mb-5">
              <MapPin className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
              <span>Wisata Baturraden · Area Kampus Telkom & UNSOED · Bisa Lepas Kunci</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#141413] leading-[1.08]">
              Sewa motor & mobil di Purwokerto.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl">
              Antar ke Stasiun Purwokerto, hotel, atau kos kampus. Tarif harian jelas, motor sudah termasuk 2 helm SNI dan jas hujan.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('katalog-armada')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors"
              >
                <span>Cari Armada</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('rute-wisata')}
                className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] rounded-full border border-[#E7E5E4] hover:border-[#141413] text-[#141413] text-sm font-semibold transition-colors"
              >
                Rute Wisata
              </button>
            </div>
          </div>

          {/* 3 Real Local Facts Strip */}
          <div className="mt-10 pt-6 border-t border-[#E7E5E4] grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <div>
              <p className="text-xs font-medium text-[#78716C]">Titik Jemput</p>
              <p className="text-sm font-semibold text-[#141413] mt-0.5">Stasiun PWT, Hotel, & Area Kampus</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#78716C]">Perlengkapan Motor</p>
              <p className="text-sm font-semibold text-[#141413] mt-0.5">2 Helm SNI & Jas Hujan Bersih</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#78716C]">Tarif Harian</p>
              <p className="text-sm font-semibold text-[#141413] mt-0.5 tabular-nums">Mulai Rp 80.000 / 24 jam</p>
            </div>
          </div>
        </section>

        {/* Fleet Catalog + Floating Segmented Pill Search Bar */}
        <section id="katalog-armada" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          {/* Airbnb/Uber Inspired Floating Segmented Pill Search Bar */}
          <div className="bg-white border border-[#E7E5E4] rounded-3xl lg:rounded-full shadow-[0_8px_28px_rgba(20,20,19,0.07)] p-2.5 lg:p-2 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2">
              {/* Segment 1: Category Pill Selector */}
              <div
                className="inline-flex items-center bg-[#F7F7F7] rounded-full p-1 shrink-0"
                role="group"
                aria-label="Filter kategori kendaraan"
              >
                {[
                  { label: 'Semua', value: '' },
                  { label: 'Motor', value: 'Motor' },
                  { label: 'Mobil', value: 'Mobil' },
                ].map((opt) => {
                  const active = categoryFilter === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setCategoryFilter(opt.value)}
                      className={`px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold transition-colors flex-1 lg:flex-initial ${
                        active
                          ? 'bg-[#141413] text-white'
                          : 'text-[#57534E] hover:text-[#141413]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:block w-px h-7 bg-[#E7E5E4] mx-1" aria-hidden="true" />

              {/* Segment 2: Search Input */}
              <div className="flex-1 flex items-center gap-2.5 px-3 min-h-[44px] bg-[#F7F7F7] lg:bg-transparent rounded-2xl lg:rounded-none">
                <Search className="w-4 h-4 text-[#78716C] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari Vario, NMAX, Avanza, atau plat R..."
                  aria-label="Cari kendaraan berdasarkan nama atau plat nomor"
                  className="w-full bg-transparent text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus kata kunci"
                    className="p-1.5 text-[#78716C] hover:text-[#141413] rounded-full"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="hidden lg:block w-px h-7 bg-[#E7E5E4] mx-1" aria-hidden="true" />

              {/* Segment 3: Status Select + Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter status ketersediaan"
                  className="flex-1 lg:flex-initial bg-[#F7F7F7] border border-transparent hover:border-[#E7E5E4] text-[#141413] text-base sm:text-sm font-medium rounded-full px-4 py-2 min-h-[44px] focus:outline-none focus:border-[#EA580C]"
                >
                  <option value="">Semua Status</option>
                  <option value="Available">Tersedia</option>
                  <option value="Rented">Sedang Disewa</option>
                </select>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3.5 py-2 min-h-[44px] rounded-full text-xs font-semibold text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] transition-colors"
                  >
                    Reset
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => loadVehicles(categoryFilter, statusFilter, searchQuery)}
                  disabled={loading}
                  aria-label="Segarkan katalog armada"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white transition-colors shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Results Summary Header */}
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141413]">
                Armada Siap Jalan
              </h2>
              <p className="text-sm text-[#57534E] mt-0.5 tabular-nums">
                {loading
                  ? 'Memuat daftar kendaraan...'
                  : `Menampilkan ${vehicles.length} unit${categoryFilter ? ` kategori ${categoryFilter}` : ''}`}
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-6 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C] flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadVehicles()}
                className="font-semibold underline min-h-[44px] px-2"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Photo-First Fleet Grid */}
          {loading && vehicles.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((item) => (
                <div key={item} className="animate-pulse">
                  <div className="bg-[#F7F7F7] rounded-2xl aspect-[16/10] mb-3" />
                  <div className="h-4 bg-[#F7F7F7] rounded w-2/3 mb-2" />
                  <div className="h-3 bg-[#F7F7F7] rounded w-1/2 mb-3" />
                  <div className="h-11 bg-[#F7F7F7] rounded-full w-full" />
                </div>
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <div className="bg-[#F7F7F7] rounded-2xl p-10 text-center">
              <p className="text-base font-bold text-[#141413]">
                Unit yang dicari tidak ditemukan
              </p>
              <p className="text-sm text-[#57534E] mt-1">
                Coba ubah kata kunci pencarian atau tampilkan semua kategori.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center px-5 py-2.5 min-h-[44px] rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#292524]"
              >
                Tampilkan Semua Unit
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
              {vehicles.map((veh) => {
                const isAvailable = veh.status === 'Available';
                const showFallbackIcon = !veh.image_url || failedImages[veh.id];

                return (
                  <article key={veh.id} className="group flex flex-col">
                    {/* Photo-First Clean Stage */}
                    <div className="relative bg-[#F7F7F7] rounded-2xl aspect-[16/10] overflow-hidden flex items-center justify-center p-4">
                      {showFallbackIcon ? (
                        <div className="flex flex-col items-center gap-1.5 text-[#A8A29E]">
                          {veh.category === 'Mobil' ? (
                            <Car className="w-10 h-10" aria-hidden="true" />
                          ) : (
                            <Bike className="w-10 h-10" aria-hidden="true" />
                          )}
                          <span className="text-xs font-medium">{veh.model_name}</span>
                        </div>
                      ) : (
                        <img
                          src={veh.image_url || ''}
                          alt={veh.model_name}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [veh.id]: true }))
                          }
                          className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      )}

                      {/* Top Category Badge */}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#141413] text-xs font-semibold shadow-xs">
                        {veh.category}
                      </span>

                      {/* Top Availability Status */}
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isAvailable
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : veh.status === 'Rented'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#E7E5E4] text-[#57534E]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAvailable
                              ? 'bg-[#15803D]'
                              : veh.status === 'Rented'
                              ? 'bg-[#B45309]'
                              : 'bg-[#57534E]'
                          }`}
                          aria-hidden="true"
                        />
                        {isAvailable
                          ? 'Tersedia'
                          : veh.status === 'Rented'
                          ? 'Disewa'
                          : 'Perawatan'}
                      </span>
                    </div>

                    {/* Concise 3-Line Info Block */}
                    <div className="pt-3.5 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Line 1: Model & Daily Rate */}
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-base font-bold text-[#141413] truncate">
                            {veh.model_name}
                          </h3>
                          <p className="text-sm font-bold text-[#141413] tabular-nums shrink-0">
                            {formatRupiah(veh.daily_rate)}
                            <span className="text-xs font-normal text-[#78716C]">/hr</span>
                          </p>
                        </div>

                        {/* Line 2: Specs & Plate */}
                        <p className="mt-1 text-xs text-[#57534E] truncate">
                          {veh.seats || (veh.category === 'Mobil' ? 7 : 2)} Kursi ·{' '}
                          {veh.transmission || 'Matic'} ·{' '}
                          <span className="font-mono text-[#78716C]">{veh.plate_number}</span>
                        </p>
                      </div>

                      {/* Line 3: Primary Action Pill */}
                      <button
                        type="button"
                        disabled={!isAvailable && !isAdmin}
                        onClick={() => handleBookClick(veh)}
                        className={`mt-3.5 w-full min-h-[44px] rounded-full text-sm font-semibold transition-colors ${
                          isAdmin
                            ? 'bg-[#141413] hover:bg-[#EA580C] text-white'
                            : isAvailable
                            ? 'bg-[#141413] hover:bg-[#EA580C] text-white'
                            : 'bg-[#F7F7F7] text-[#A8A29E] cursor-not-allowed'
                        }`}
                      >
                        {isAdmin
                          ? 'Kelola di Portal Admin'
                          : isAvailable
                          ? 'Sewa Sekarang'
                          : veh.status === 'Rented'
                          ? 'Sedang Disewa'
                          : 'Sedang Perawatan'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Purwokerto Route Guide */}
        <section id="rute-wisata" className="bg-[#F7F7F7] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
                Mau jalan ke mana di Purwokerto?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#57534E]">
                Pilih unit sesuai rute perjalanan wisata, kota, atau aktivitas kampus Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {ROUTE_GUIDES.map((route) => (
                <article
                  key={route.id}
                  className="bg-white rounded-2xl p-6 flex flex-col justify-between border border-[#E7E5E4]/80"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#EA580C]">
                      {route.area}
                    </p>
                    <h3 className="mt-2 text-base font-bold text-[#141413] leading-snug">
                      {route.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                      {route.recommendation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectRouteCategory(route.category)}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] hover:text-[#EA580C] min-h-[44px] self-start transition-colors"
                  >
                    <span>{route.cta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Service Standards */}
        <section id="layanan" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
              Kenapa sewa di MotoRent
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SERVICE_STANDARDS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#F7F7F7] rounded-2xl p-5"
                >
                  <div className="w-10 h-10 rounded-xl bg-white text-[#EA580C] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[#141413]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#57534E] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141413] mb-6">
            Tanya Jawab
          </h2>

          <div className="divide-y divide-[#E7E5E4] border-y border-[#E7E5E4]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-4 min-h-[44px] flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base text-[#141413] hover:text-[#EA580C] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#EA580C]' : 'text-[#78716C]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm text-[#57534E] leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#141413] text-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="" width={28} height={28} className="w-7 h-7 rounded-md" />
              <span className="font-bold text-base">
                MotoRent<span className="text-[#EA580C]">.</span>
              </span>
            </div>
            <p className="mt-2 text-xs text-[#A8A29E] max-w-md">
              Rental motor dan mobil area Purwokerto, Stasiun PWT, dan Baturraden.
            </p>
            <p className="mt-1.5 text-xs text-[#78716C]">
              © 2026 MotoRent. All rights reserved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#D6D3D1]">
            <button
              type="button"
              onClick={() => scrollToSection('katalog-armada')}
              className="hover:text-white min-h-[44px]"
            >
              Armada
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rute-wisata')}
              className="hover:text-white min-h-[44px]"
            >
              Rute Wisata
            </button>
            <a
              href="/tim"
              onClick={(e) => {
                e.preventDefault();
                onOpenTeamPage();
              }}
              className="hover:text-[#EA580C] font-semibold text-white min-h-[44px] inline-flex items-center"
            >
              Profil Tim
            </a>
            <button
              type="button"
              onClick={isAuthenticated ? onEnterApp : () => onRequireLogin()}
              className="hover:text-[#EA580C] min-h-[44px]"
            >
              {isAuthenticated ? 'Buka Portal' : 'Masuk'}
            </button>
          </div>
        </div>
      </footer>

      {/* Customer Booking Modal */}
      {bookingVehicle && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 safe-bottom"
          onClick={() => setBookingVehicle(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-[#E7E5E4] max-h-[90dvh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E7E5E4]">
              <div>
                <p className="text-xs font-semibold text-[#EA580C]">Konfirmasi Sewa</p>
                <h3 id="booking-modal-title" className="text-lg font-bold text-[#141413] mt-0.5">
                  {bookingVehicle.model_name}
                </h3>
                <p className="text-xs text-[#57534E] font-mono mt-0.5">
                  {bookingVehicle.plate_number} · {formatRupiah(bookingVehicle.daily_rate)}/hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingVehicle(null)}
                aria-label="Tutup modal sewa"
                className="w-10 h-10 rounded-full hover:bg-[#F7F7F7] flex items-center justify-center text-[#57534E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingSuccess ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#141413]">{bookingSuccess}</p>
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingVehicle(null);
                      onEnterApp();
                    }}
                    className="flex-1 min-h-[44px] rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold"
                  >
                    Lihat Sewa Saya
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingVehicle(null)}
                    className="flex-1 min-h-[44px] rounded-full border border-[#E7E5E4] text-sm font-semibold text-[#141413]"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="pt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="landing-start-date" className="block text-xs font-semibold text-[#57534E] mb-1">
                      Tanggal Ambil
                    </label>
                    <input
                      id="landing-start-date"
                      type="date"
                      min={getTodayLocalYmd()}
                      value={bookingStartDate}
                      onChange={(e) => setBookingStartDate(e.target.value || getTodayLocalYmd())}
                      className="w-full max-w-full min-w-0 min-h-[44px] px-3 py-2 bg-[#F7F7F7] border border-[#E7E5E4] rounded-xl text-base sm:text-sm font-medium text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="landing-end-date" className="block text-xs font-semibold text-[#57534E] mb-1">
                      Tanggal Kembali
                    </label>
                    <input
                      id="landing-end-date"
                      type="date"
                      min={addDaysYmd(bookingStartDate, 1)}
                      max={addDaysYmd(bookingStartDate, 90)}
                      value={addDaysYmd(bookingStartDate, Math.max(1, daysText === '' ? 1 : durationDays))}
                      onChange={(e) => {
                        if (e.target.value) {
                          syncBookingDays(diffDaysYmd(bookingStartDate, e.target.value));
                        }
                      }}
                      className="w-full max-w-full min-w-0 min-h-[44px] px-3 py-2 bg-[#F7F7F7] border border-[#E7E5E4] rounded-xl text-base sm:text-sm font-medium text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div>
                    <label htmlFor="booking-days-input" className="block text-xs font-semibold text-[#141413]">
                      Durasi Sewa
                    </label>
                    <span className="text-[11px] text-[#78716C]">Maksimal 90 hari</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => syncBookingDays((daysText === '' ? 1 : durationDays) - 1)}
                      aria-label="Kurangi 1 hari"
                      className="w-10 h-10 rounded-xl border border-[#E7E5E4] bg-white hover:bg-[#F7F7F7] flex items-center justify-center text-[#141413]"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="flex items-center bg-[#F7F7F7] border border-[#E7E5E4] focus-within:border-[#141413] focus-within:bg-white rounded-xl px-2.5 h-10">
                      <input
                        id="booking-days-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={daysText}
                        onKeyDown={(e) => {
                          if (BLOCKED_DAY_KEYS.has(e.key)) e.preventDefault();
                        }}
                        onChange={(e) => {
                          const parsed = parseDayInput(e.target.value);
                          setDaysText(parsed.text);
                          if (parsed.days !== null) {
                            setDurationDays(parsed.days);
                          }
                        }}
                        onBlur={() => {
                          if (daysText === '') syncBookingDays(1);
                        }}
                        aria-label="Jumlah hari sewa"
                        className="w-10 text-center bg-transparent text-sm font-bold tabular-nums text-[#141413] focus:outline-none"
                      />
                      <span className="text-xs text-[#78716C] font-medium pr-1">hari</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => syncBookingDays((daysText === '' ? 0 : durationDays) + 1)}
                      aria-label="Tambah 1 hari"
                      className="w-10 h-10 rounded-xl border border-[#E7E5E4] bg-white hover:bg-[#F7F7F7] flex items-center justify-center text-[#141413]"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#78716C] block">
                      {formatRupiah(bookingVehicle.daily_rate)} &times; {daysText === '' ? 0 : durationDays} hari
                    </span>
                    <span className="text-sm font-bold text-[#141413]">Total Biaya</span>
                  </div>
                  <span className="text-lg font-extrabold text-[#C2410C] tabular-nums">
                    {formatRupiah(bookingVehicle.daily_rate * (daysText === '' ? 0 : durationDays))}
                  </span>
                </div>

                {bookingError && (
                  <p className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-xl">
                    {bookingError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setBookingVehicle(null)}
                    className="flex-1 min-h-[44px] rounded-full border border-[#E7E5E4] text-sm font-semibold text-[#141413]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={bookingLoading || !daysText || durationDays < 1}
                    className="flex-1 min-h-[44px] rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {bookingLoading ? 'Memproses...' : 'Konfirmasi Sewa'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
