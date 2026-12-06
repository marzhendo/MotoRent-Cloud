import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  type Vehicle,
  type Customer,
  fetchCustomers,
  createRental
} from '../api';
import {
  getTodayLocalYmd,
  addDaysYmd,
  diffDaysYmd,
  parseDayInput,
  BLOCKED_DAY_KEYS
} from '../utils/bookingDates';
import {
  Car,
  Bike,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Minus,
  Plus,
  X
} from 'lucide-react';

interface BookingModalProps {
  vehicle: Vehicle | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (rentalId: string) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  vehicle,
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user, isCustomer } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(() => getTodayLocalYmd());
  const [daysText, setDaysText] = useState<string>('1');
  const [durationDays, setDurationDays] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const syncDays = (next: number) => {
    const clamped = Math.max(1, Math.min(90, Math.trunc(next)));
    setDurationDays(clamped);
    setDaysText(String(clamped));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setStartDate(getTodayLocalYmd());
      syncDays(1);

      if (isCustomer && user?.customer_id) {
        setSelectedCustomerId(user.customer_id);
      }

      fetchCustomers()
        .then((data) => {
          setCustomers(data);
          if (!isCustomer || !user?.customer_id) {
            const firstActive = data.find((c) => c.status === 'Active');
            if (firstActive) {
              setSelectedCustomerId(firstActive.id);
            }
          }
        })
        .catch((err) => setError('Gagal mengambil daftar penyewa: ' + err.message));
    }
  }, [isOpen, isCustomer, user]);

  if (!isOpen || !vehicle) return null;

  const todayYmd = getTodayLocalYmd();
  const effectiveDays = daysText === '' ? 0 : durationDays;
  const returnDate = addDaysYmd(startDate, Math.max(1, effectiveDays || 1));
  const totalCost = (vehicle.daily_rate || 0) * effectiveDays;

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const handleDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseDayInput(e.target.value);
    setDaysText(parsed.text);
    if (parsed.days !== null) {
      setDurationDays(parsed.days);
    }
  };

  const handleDaysBlur = () => {
    if (daysText === '') {
      syncDays(1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      setError('Silakan pilih profil penyewa.');
      return;
    }
    if (!daysText || durationDays < 1) {
      setError('Durasi sewa minimal 1 hari.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await createRental({
        customer_id: selectedCustomerId,
        vehicle_id: vehicle.id,
        duration_days: durationDays,
        start_date: startDate
      });
      onSuccess(res.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Gagal memproses transaksi sewa.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/60 backdrop-blur-xs p-3 sm:p-4 safe-bottom"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-3xl border border-[#E7E5E4] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E7E5E4] flex items-center justify-between shrink-0">
          <h3 id="booking-modal-title" className="font-bold text-[#141413] text-base">
            Konfirmasi Sewa
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pemesanan"
            className="w-10 h-10 flex items-center justify-center text-[#57534E] hover:text-[#141413] hover:bg-[#F7F7F7] rounded-full transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain">
          {error && (
            <div role="alert" className="flex items-start gap-2 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#B91C1C] text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Compact Vehicle Summary */}
          <div className="p-3.5 bg-[#F7F7F7] rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-14 h-11 rounded-xl bg-white border border-[#E7E5E4] overflow-hidden flex items-center justify-center shrink-0 p-1">
                {vehicle.image_url ? (
                  <img src={vehicle.image_url} alt={vehicle.model_name} className="w-full h-full object-contain" />
                ) : vehicle.category === 'Motor' ? (
                  <Bike className="w-5 h-5 text-[#EA580C]" aria-hidden="true" />
                ) : (
                  <Car className="w-5 h-5 text-[#EA580C]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-[#141413] text-sm truncate">{vehicle.model_name}</h4>
                <span className="text-xs text-[#78716C] font-mono block truncate">
                  {vehicle.category} &middot; {vehicle.plate_number}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-sm font-bold text-[#141413] tabular-nums">{formatIDR(vehicle.daily_rate)}</span>
              <span className="text-[11px] text-[#78716C] block">/ hari</span>
            </div>
          </div>

          {/* Customer Profile */}
          {isCustomer && user?.customer_id ? (
            <div className="px-3.5 py-2.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#141413] truncate">{user.name}</span>
              </div>
              <span className="text-[11px] font-semibold text-[#15803D] shrink-0">
                Terverifikasi
              </span>
            </div>
          ) : (
            <div>
              <label htmlFor="booking-customer" className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Penyewa
              </label>
              <select
                id="booking-customer"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F7F7F7] border border-[#E7E5E4] rounded-xl text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
              >
                <option value="">Pilih penyewa...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.status === 'Blacklisted'}>
                    {c.name} - SIM {c.license_number}{c.status === 'Blacklisted' ? ' [Diblokir]' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date Picker: stacked on narrow phones so iOS Safari native date inputs never collide */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="booking-start-date" className="block text-xs font-semibold text-[#57534E] mb-1">
                Tanggal Ambil
              </label>
              <input
                id="booking-start-date"
                type="date"
                min={todayYmd}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value || todayYmd)}
                className="w-full max-w-full min-w-0 min-h-[44px] px-3 py-2 bg-[#F7F7F7] border border-[#E7E5E4] rounded-xl text-base sm:text-sm font-medium text-[#141413] focus:bg-white focus:border-[#141413]"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="booking-end-date" className="block text-xs font-semibold text-[#57534E] mb-1">
                Tanggal Kembali
              </label>
              <input
                id="booking-end-date"
                type="date"
                min={addDaysYmd(startDate, 1)}
                max={addDaysYmd(startDate, 90)}
                value={returnDate}
                onChange={(e) => {
                  if (e.target.value) {
                    syncDays(diffDaysYmd(startDate, e.target.value));
                  }
                }}
                className="w-full max-w-full min-w-0 min-h-[44px] px-3 py-2 bg-[#F7F7F7] border border-[#E7E5E4] rounded-xl text-base sm:text-sm font-medium text-[#141413] focus:bg-white focus:border-[#141413]"
              />
            </div>
          </div>

          {/* Integer Day Stepper */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div>
              <label htmlFor="booking-days" className="block text-xs font-semibold text-[#141413]">
                Durasi Sewa
              </label>
              <span className="text-[11px] text-[#78716C]">Maksimal 90 hari</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => syncDays((effectiveDays || 1) - 1)}
                aria-label="Kurangi 1 hari"
                className="w-10 h-10 rounded-xl border border-[#E7E5E4] bg-white hover:bg-[#F7F7F7] flex items-center justify-center text-[#141413]"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="flex items-center bg-[#F7F7F7] border border-[#E7E5E4] focus-within:border-[#141413] focus-within:bg-white rounded-xl px-2.5 h-10">
                <input
                  id="booking-days"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={daysText}
                  onKeyDown={(e) => {
                    if (BLOCKED_DAY_KEYS.has(e.key)) e.preventDefault();
                  }}
                  onChange={handleDaysChange}
                  onBlur={handleDaysBlur}
                  aria-label="Jumlah hari sewa"
                  className="w-10 text-center bg-transparent text-sm font-bold tabular-nums text-[#141413] focus:outline-none"
                />
                <span className="text-xs text-[#78716C] font-medium pr-1">hari</span>
              </div>
              <button
                type="button"
                onClick={() => syncDays((effectiveDays || 0) + 1)}
                aria-label="Tambah 1 hari"
                className="w-10 h-10 rounded-xl border border-[#E7E5E4] bg-white hover:bg-[#F7F7F7] flex items-center justify-center text-[#141413]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Clean Total Summary */}
          <div className="p-4 bg-[#FFF7ED] rounded-2xl border border-[#FED7AA] flex items-center justify-between gap-3">
            <div>
              <span className="text-xs text-[#78716C] block">
                {formatIDR(vehicle.daily_rate)} &times; {effectiveDays} hari
              </span>
              <span className="text-sm font-bold text-[#141413]">Total Biaya</span>
            </div>
            <span className="text-lg font-extrabold text-[#C2410C] tabular-nums">
              {formatIDR(totalCost)}
            </span>
          </div>

          {/* Footer Actions */}
          <div className="pt-1 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] border border-[#E7E5E4] rounded-full text-sm font-semibold text-[#57534E] hover:bg-[#F7F7F7] transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !daysText || durationDays < 1 || Boolean(selectedCustomer && selectedCustomer.status === 'Blacklisted')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white rounded-full text-sm font-semibold transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Memproses...' : 'Konfirmasi Sewa'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
