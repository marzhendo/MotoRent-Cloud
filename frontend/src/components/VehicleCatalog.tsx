import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  type Vehicle,
  type VehicleCreate,
  fetchVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle
} from '../api';
import { BookingModal } from './BookingModal';
import {
  Car,
  Bike,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  Trash2,
  Edit2,
  Wrench,
  CheckCircle2,
  Users,
  X,
  Upload,
  Image as ImageIcon
} from 'lucide-react';

const MAX_UPLOAD_BYTES = 300 * 1024;

function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<\s*(?:script|foreignObject)\b[^>]*>[\s\S]*?<\s*\/\s*(?:script|foreignObject)\s*>/gi, '')
    .replace(/<\s*(?:script|foreignObject)\b[^>]*\/>/gi, '')
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '');
}

export const VehicleCatalog: React.FC = () => {
  const { isAdmin } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Booking Modal State
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);
  const [showBookingModal, setShowBookingModal] = useState<boolean>(false);

  // Admin Create/Edit Modal State
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState<VehicleCreate>({
    model_name: '',
    category: 'Motor',
    plate_number: '',
    daily_rate: 100000,
    status: 'Available',
    seats: 2,
    transmission: 'Matic',
    image_url: undefined
  });
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const showSuccessToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchVehicles(
        activeCategory || undefined,
        statusFilter || undefined,
        search || undefined
      );
      setVehicles(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data armada.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, [activeCategory, statusFilter]);

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadVehicles();
  };

  const openCreateModal = () => {
    if (!isAdmin) return;
    setEditingVehicle(null);
    setFormData({
      model_name: '',
      category: 'Motor',
      plate_number: '',
      daily_rate: 100000,
      status: 'Available',
      seats: 2,
      transmission: 'Matic',
      image_url: undefined
    });
    setImageFileName(null);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (veh: Vehicle) => {
    if (!isAdmin) return;
    setEditingVehicle(veh);
    setFormData({
      model_name: veh.model_name,
      category: veh.category,
      plate_number: veh.plate_number,
      daily_rate: veh.daily_rate,
      status: veh.status,
      seats: veh.seats ?? (veh.category === 'Mobil' ? 7 : 2),
      transmission: veh.transmission || 'Matic',
      image_url: veh.image_url || undefined
    });
    setImageFileName(null);
    setFormError(null);
    setShowModal(true);
  };

  const handleVehicleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isWebp = file.type === 'image/webp' || lowerName.endsWith('.webp');
    const isSvg = file.type === 'image/svg+xml' || lowerName.endsWith('.svg');

    if (!isWebp && !isSvg) {
      setFormError('Format gambar harus .webp atau .svg.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setFormError('Ukuran gambar maksimal 300 KB agar penyimpanan tetap ringan.');
      e.target.value = '';
      return;
    }

    setFormError(null);

    if (isSvg) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = typeof reader.result === 'string' ? reader.result : '';
          if (!text.toLowerCase().includes('<svg')) {
            setFormError('File SVG tidak valid (elemen <svg> tidak ditemukan).');
            return;
          }
          const cleanSvg = sanitizeSvgMarkup(text);
          const bytes = new TextEncoder().encode(cleanSvg);
          let binary = '';
          bytes.forEach((b) => {
            binary += String.fromCharCode(b);
          });
          const dataUri = `data:image/svg+xml;base64,${btoa(binary)}`;
          setFormData((prev) => ({ ...prev, image_url: dataUri }));
          setImageFileName(file.name);
        } catch {
          setFormError('Gagal memproses file SVG.');
        }
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:image/webp;base64,')) {
          setFormData((prev) => ({ ...prev, image_url: reader.result as string }));
          setImageFileName(file.name);
        } else {
          setFormError('File WebP tidak terbaca dengan benar.');
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setFormSubmitting(true);
    setFormError(null);

    try {
      const payload: VehicleCreate = {
        ...formData,
        image_url: formData.image_url ?? '',
      };
      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, payload);
        showSuccessToast(`Data unit ${formData.model_name} berhasil diperbarui.`);
      } else {
        await createVehicle(payload);
        showSuccessToast(`Unit ${formData.model_name} berhasil didaftarkan.`);
      }
      setShowModal(false);
      await loadVehicles();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan saat menyimpan data armada.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleToggleMaintenance = async (veh: Vehicle) => {
    if (!isAdmin) return;
    const nextStatus = veh.status === 'Maintenance' ? 'Available' : 'Maintenance';
    try {
      await updateVehicle(veh.id, { status: nextStatus });
      showSuccessToast(`Status ${veh.model_name} diubah ke ${nextStatus}.`);
      await loadVehicles();
    } catch (err: any) {
      setError(`Gagal mengubah status: ${err.message}`);
    }
  };

  const handleDelete = async (veh: Vehicle) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus unit armada ${veh.model_name} (${veh.id})?`)) return;
    try {
      await deleteVehicle(veh.id);
      showSuccessToast(`Unit ${veh.model_name} berhasil dihapus.`);
      await loadVehicles();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus unit armada.');
    }
  };

  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const handleBookingSuccess = (rentalId: string) => {
    showSuccessToast(`Pemesanan ${rentalId} berhasil dikonfirmasi.`);
    loadVehicles();
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 bg-[#141413] text-white px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold">{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E7E5E4]">
        <div>
          <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">
            {isAdmin ? 'Master Armada Kendaraan' : 'Katalog Armada Siap Sewa'}
          </h2>
          <p className="text-sm text-[#57534E] mt-1">
            {isAdmin
              ? 'Kelola daftar unit motor dan mobil, tarif harian, serta status perawatan armada.'
              : 'Pilih motor atau mobil yang tersedia untuk langsung menjadwalkan pemesanan.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.96] text-white font-bold rounded-lg text-xs transition-[background-color,transform] duration-150 shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Unit</span>
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="inline-flex items-center bg-white p-1 rounded-xl border border-[#E7E5E4] self-start">
          {[
            { id: '', label: 'Semua' },
            { id: 'Motor', label: 'Motor' },
            { id: 'Mobil', label: 'Mobil' }
          ].map((cat) => (
            <button
              key={cat.id || 'all'}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeCategory === cat.id
                  ? 'bg-[#141413] text-white'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-64">
            <label htmlFor="catalog-search" className="sr-only">Cari armada atau plat nomor</label>
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="catalog-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari armada / plat..."
              className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-white border border-[#E7E5E4] rounded-lg text-xs text-[#141413] focus:border-[#141413]"
            />
          </form>

          <select
            aria-label="Filter status kendaraan"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[42px] px-3 py-1.5 bg-white border border-[#E7E5E4] rounded-lg text-xs font-semibold text-[#141413] focus:border-[#141413]"
          >
            <option value="">Semua Status</option>
            <option value="Available">Tersedia</option>
            <option value="Rented">Sedang Disewa</option>
            <option value="Maintenance">Perawatan</option>
          </select>

          <button
            type="button"
            onClick={loadVehicles}
            aria-label="Muat ulang armada"
            title="Muat ulang armada"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center bg-white border border-[#E7E5E4] hover:bg-[#F7F7F5] rounded-lg text-[#57534E] hover:text-[#141413] transition-colors shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#B91C1C] text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="font-bold">Tutup</button>
        </div>
      )}

      {/* CUSTOMER VIEW: STRICT RENTAL CATALOG CARDS ONLY */}
      {!isAdmin && (
        <div>
          {loading && vehicles.length === 0 ? (
            <div className="bg-white p-12 text-center text-[#57534E] rounded-xl border border-[#E7E5E4] text-sm">
              Memuat katalog armada...
            </div>
          ) : vehicles.length === 0 ? (
            <div className="bg-white p-12 text-center text-[#57534E] rounded-xl border border-[#E7E5E4] text-sm">
              Tidak ada unit armada yang sesuai filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((veh) => {
                const isAvailable = veh.status === 'Available';
                return (
                  <article
                    key={veh.id}
                    className="group bg-white rounded-2xl border border-[#E7E5E4] hover:border-[#D6D3D1] transition-colors flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="aspect-[16/10] bg-[#F7F7F5] rounded-xl overflow-hidden flex items-center justify-center p-4 img-outline-light">
                        {veh.image_url ? (
                          <img
                            src={veh.image_url}
                            alt={veh.model_name}
                            width={800}
                            height={480}
                            className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : veh.category === 'Motor' ? (
                          <Bike className="w-10 h-10 text-[#78716C]" aria-hidden="true" />
                        ) : (
                          <Car className="w-10 h-10 text-[#78716C]" aria-hidden="true" />
                        )}
                      </div>

                      <div className="pt-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#57534E]">
                            {veh.category} &middot; <span className="font-mono text-[#141413]">{veh.plate_number}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                              isAvailable
                                ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                                : veh.status === 'Rented'
                                ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                                : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                            }`}
                          >
                            {isAvailable ? 'Tersedia' : veh.status === 'Rented' ? 'Disewa' : 'Perawatan'}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#141413] tracking-tight">
                          {veh.model_name}
                        </h3>

                        <div className="flex items-center gap-4 text-xs text-[#57534E]">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#78716C]" aria-hidden="true" />
                            {veh.seats || (veh.category === 'Motor' ? 2 : 7)} Kursi
                          </span>
                          <span>{veh.transmission || (veh.category === 'Motor' ? 'Matic' : 'Manual')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#E7E5E4] flex items-center justify-between gap-3">
                      <div>
                        <span className="text-lg font-extrabold text-[#141413] tabular-nums">
                          {formatIDR(veh.daily_rate)}
                        </span>
                        <span className="text-xs text-[#57534E]"> / hari</span>
                      </div>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => {
                          setBookingVehicle(veh);
                          setShowBookingModal(true);
                        }}
                        className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold transition-[background-color,transform] duration-150 ${
                          isAvailable
                            ? 'bg-[#141413] hover:bg-[#EA580C] active:scale-[0.96] text-white'
                            : 'bg-[#F7F7F5] text-[#78716C] border border-[#E7E5E4]'
                        }`}
                      >
                        {isAvailable ? 'Pesan Unit Ini' : 'Tidak Tersedia'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADMIN VIEW: FLEET MANAGEMENT TABLE */}
      {isAdmin && (
        <div className="bg-white rounded-xl border border-[#E7E5E4] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#57534E]">
              <thead className="bg-[#F7F7F5] border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-[#57534E] font-bold">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Unit Armada</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Tarif / Hari</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {loading && vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-[#78716C]">
                      Memuat daftar armada...
                    </td>
                  </tr>
                ) : vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-[#78716C]">
                      Tidak ada data armada yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((veh) => (
                    <tr key={veh.id} className="hover:bg-[#F7F7F5]/60 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#141413]">
                        {veh.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded-lg bg-[#F7F7F5] border border-[#E7E5E4] overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                            {veh.image_url ? (
                              <img src={veh.image_url} alt={veh.model_name} className="w-full h-full object-contain" />
                            ) : veh.category === 'Motor' ? (
                              <Bike className="w-4 h-4 text-[#78716C]" aria-hidden="true" />
                            ) : (
                              <Car className="w-4 h-4 text-[#78716C]" aria-hidden="true" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-[#141413] text-sm">{veh.model_name}</div>
                            <div className="text-xs text-[#78716C] font-mono">{veh.plate_number}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-[#141413]">
                        {veh.category}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-[#141413] tabular-nums">
                        {formatIDR(veh.daily_rate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                            veh.status === 'Available'
                              ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                              : veh.status === 'Rented'
                              ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                              : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                          }`}
                        >
                          {veh.status === 'Available' ? 'Tersedia' : veh.status === 'Rented' ? 'Disewa' : 'Perawatan'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {veh.status === 'Available' && (
                            <button
                              type="button"
                              onClick={() => {
                                setBookingVehicle(veh);
                                setShowBookingModal(true);
                              }}
                              className="min-h-[36px] px-2.5 py-1 bg-[#141413] hover:bg-[#EA580C] text-white rounded-md text-xs font-bold transition-colors"
                            >
                              Sewakan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleMaintenance(veh)}
                            aria-label={veh.status === 'Maintenance' ? 'Kembalikan ke Tersedia' : 'Atur ke Perawatan'}
                            title={veh.status === 'Maintenance' ? 'Kembalikan ke Tersedia' : 'Atur ke Perawatan'}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-[#E7E5E4] text-[#B45309] hover:bg-[#FFFBEB] transition-colors"
                          >
                            <Wrench className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(veh)}
                            aria-label={`Edit ${veh.model_name}`}
                            title="Edit Armada"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-[#E7E5E4] text-[#141413] hover:bg-[#F7F7F5] transition-colors"
                          >
                            <Edit2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(veh)}
                            aria-label={`Hapus ${veh.model_name}`}
                            title="Hapus Unit"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-[#E7E5E4] text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Add/Edit Modal */}
      {isAdmin && showModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="vehicle-modal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/70 p-3 sm:p-4 safe-bottom">
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#E7E5E4] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#E7E5E4] bg-[#F7F7F5] flex items-center justify-between shrink-0">
              <h3 id="vehicle-modal-title" className="font-extrabold text-[#141413] text-base">
                {editingVehicle ? `Edit Armada (${editingVehicle.id})` : 'Tambah Unit Armada Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Tutup modal"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#57534E] hover:text-[#141413] rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain">
              {formError && (
                <div role="alert" className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-[#B91C1C] text-xs">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="veh-model" className="block text-xs font-bold text-[#141413] mb-1">
                  Model Kendaraan
                </label>
                <input
                  id="veh-model"
                  type="text"
                  required
                  value={formData.model_name}
                  onChange={(e) => setFormData({ ...formData, model_name: e.target.value })}
                  placeholder="Contoh: Honda PCX 160"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="veh-cat" className="block text-xs font-bold text-[#141413] mb-1">
                    Kategori
                  </label>
                  <select
                    id="veh-cat"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  >
                    <option value="Motor">Motor</option>
                    <option value="Mobil">Mobil</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="veh-plate" className="block text-xs font-bold text-[#141413] mb-1">
                    Plat Nomor
                  </label>
                  <input
                    id="veh-plate"
                    type="text"
                    required
                    value={formData.plate_number}
                    onChange={(e) => setFormData({ ...formData, plate_number: e.target.value })}
                    placeholder="R 1234 AB"
                    className="w-full min-h-[42px] px-3.5 py-2 font-mono bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="veh-rate" className="block text-xs font-bold text-[#141413] mb-1">
                    Tarif Harian (IDR)
                  </label>
                  <input
                    id="veh-rate"
                    type="number"
                    required
                    min={10000}
                    step={1000}
                    value={formData.daily_rate}
                    onChange={(e) => setFormData({ ...formData, daily_rate: parseInt(e.target.value) || 0 })}
                    className="w-full min-h-[42px] px-3.5 py-2 tabular-nums bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  />
                </div>

                <div>
                  <label htmlFor="veh-status" className="block text-xs font-bold text-[#141413] mb-1">
                    Status
                  </label>
                  <select
                    id="veh-status"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  >
                    <option value="Available">Tersedia</option>
                    <option value="Rented">Disewa</option>
                    <option value="Maintenance">Perawatan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="veh-seats" className="block text-xs font-bold text-[#141413] mb-1">
                    Kapasitas Kursi
                  </label>
                  <input
                    id="veh-seats"
                    type="number"
                    min={1}
                    max={20}
                    value={formData.seats ?? 2}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seats: Math.max(1, Math.min(20, parseInt(e.target.value) || 2)),
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 tabular-nums bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  />
                </div>

                <div>
                  <label htmlFor="veh-transmission" className="block text-xs font-bold text-[#141413] mb-1">
                    Transmisi
                  </label>
                  <select
                    id="veh-transmission"
                    value={formData.transmission || 'Matic'}
                    onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                  >
                    <option value="Matic">Matic</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#141413] mb-1.5">
                  Foto / Ikon Unit (.webp atau .svg)
                </span>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F7F5] border border-[#E7E5E4]">
                  <div className="w-20 h-14 rounded-lg bg-white border border-[#E7E5E4] overflow-hidden flex items-center justify-center shrink-0 p-1">
                    {formData.image_url ? (
                      <img
                        src={formData.image_url}
                        alt="Pratinjau armada"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-[#A8A29E]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="veh-image-upload"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white border border-[#E7E5E4] hover:border-[#141413] text-xs font-bold text-[#141413] cursor-pointer transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                        <span>{formData.image_url ? 'Ganti Gambar' : 'Unggah WebP / SVG'}</span>
                      </label>
                      {formData.image_url && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, image_url: undefined }));
                            setImageFileName(null);
                          }}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      id="veh-image-upload"
                      type="file"
                      accept=".webp,.svg,image/webp,image/svg+xml"
                      onChange={handleVehicleImageChange}
                      className="sr-only"
                    />
                    <p className="text-[11px] text-[#78716C] mt-1 truncate">
                      {imageFileName
                        ? `Dipilih: ${imageFileName}`
                        : 'Maks. 300 KB · Disimpan langsung di katalog'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] px-4 py-2 border border-[#E7E5E4] rounded-lg text-sm font-semibold text-[#57534E] hover:bg-[#F7F7F5]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="min-h-[44px] px-5 py-2 bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.96] disabled:opacity-50 text-white rounded-lg text-sm font-bold transition-[background-color,transform] duration-150"
                >
                  {formSubmitting ? 'Menyimpan...' : editingVehicle ? 'Simpan Perubahan' : 'Simpan Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BookingModal
        vehicle={bookingVehicle}
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onSuccess={handleBookingSuccess}
      />
    </div>
  );
};
