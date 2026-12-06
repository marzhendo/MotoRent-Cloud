import React, { useState, useEffect } from 'react';
import {
  type Customer,
  type Rental,
  fetchCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  fetchRentals
} from '../api';
import {
  UserCheck,
  UserX,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  Trash2,
  Edit2,
  ShieldAlert,
  History,
  X,
  CheckCircle2
} from 'lucide-react';

export const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    license_number: '',
    status: 'Active' as 'Active' | 'Blacklisted'
  });
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [customerRentals, setCustomerRentals] = useState<Rental[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const showSuccessToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCustomers(statusFilter || undefined, search || undefined);
      setCustomers(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data pelanggan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  useEffect(() => {
    if (!showModal && !historyCustomer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(false);
        setHistoryCustomer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal, historyCustomer]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const openCreateModal = () => {
    setEditingCustomer(null);
    setFormData({ name: '', phone: '', license_number: '', status: 'Active' });
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (cust: Customer) => {
    setEditingCustomer(cust);
    setFormData({
      name: cust.name,
      phone: cust.phone,
      license_number: cust.license_number,
      status: cust.status
    });
    setFormError(null);
    setShowModal(true);
  };

  const openHistoryModal = async (cust: Customer) => {
    setHistoryCustomer(cust);
    setLoadingHistory(true);
    try {
      const data = await fetchRentals(undefined, cust.id);
      setCustomerRentals(data);
    } catch {
      setCustomerRentals([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, formData);
        showSuccessToast(`Data ${formData.name} berhasil diperbarui.`);
      } else {
        await createCustomer(formData);
        showSuccessToast(`Pelanggan ${formData.name} berhasil ditambahkan.`);
      }
      setShowModal(false);
      await loadData();
    } catch (err: any) {
      setFormError(err.message || 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleToggleStatus = async (cust: Customer) => {
    const nextStatus = cust.status === 'Active' ? 'Blacklisted' : 'Active';
    try {
      await updateCustomer(cust.id, { status: nextStatus });
      showSuccessToast(`Status ${cust.name} diubah ke ${nextStatus}.`);
      await loadData();
    } catch (err: any) {
      setError(`Gagal mengubah status: ${err.message}`);
    }
  };

  const handleDelete = async (cust: Customer) => {
    if (!window.confirm(`Hapus data pelanggan ${cust.name} (${cust.id})?`)) return;
    try {
      await deleteCustomer(cust.id);
      showSuccessToast(`Pelanggan ${cust.name} berhasil dihapus.`);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus pelanggan.');
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const totalSpent = customerRentals.reduce(
    (sum, r) => sum + (r.rental_status !== 'Canceled' ? r.total_cost : 0),
    0
  );

  return (
    <div className="space-y-6">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 bg-[#141413] text-white px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold">{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E7E5E4]">
        <div>
          <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">Manajemen Pelanggan</h2>
          <p className="text-sm text-[#57534E] mt-1">
            Kelola identitas penyewa, nomor SIM, status kelayakan, dan riwayat transaksi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.96] text-white font-bold rounded-lg text-xs transition-[background-color,transform] duration-150 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Pelanggan</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <label htmlFor="cust-search" className="sr-only">Cari pelanggan</label>
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="cust-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, telepon, atau nomor SIM..."
            className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-white border border-[#E7E5E4] rounded-lg text-xs text-[#141413] focus:border-[#141413]"
          />
        </form>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter status pelanggan"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 bg-white border border-[#E7E5E4] rounded-lg text-xs font-semibold text-[#141413] focus:border-[#141413]"
          >
            <option value="">Semua Status</option>
            <option value="Active">Aktif</option>
            <option value="Blacklisted">Blacklisted</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            aria-label="Muat ulang data pelanggan"
            title="Muat ulang data pelanggan"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center bg-white border border-[#E7E5E4] hover:bg-[#F7F7F5] rounded-lg text-[#57534E] hover:text-[#141413] transition-colors"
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

      <div className="bg-white rounded-xl border border-[#E7E5E4] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#57534E]">
            <thead className="bg-[#F7F7F5] border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-[#57534E] font-bold">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Nama Lengkap</th>
                <th className="px-5 py-3.5">Kontak</th>
                <th className="px-5 py-3.5">Nomor SIM</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {loading && customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[#78716C]">
                    Memuat data pelanggan...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[#78716C]">
                    Tidak ada data pelanggan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                customers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-[#F7F7F5]/60 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#141413]">{cust.id}</td>
                    <td className="px-5 py-3.5 font-bold text-[#141413]">{cust.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs">{cust.phone}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#141413]">{cust.license_number}</td>
                    <td className="px-5 py-3.5">
                      {cust.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          Blacklisted
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openHistoryModal(cust)}
                          aria-label={`Lihat riwayat sewa ${cust.name}`}
                          title="Riwayat Sewa"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#141413] border border-[#E7E5E4] hover:bg-[#F7F7F5] rounded-md transition-colors"
                        >
                          <History className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(cust)}
                          aria-label={cust.status === 'Active' ? `Blacklist ${cust.name}` : `Aktifkan ${cust.name}`}
                          title={cust.status === 'Active' ? 'Set Blacklist' : 'Set Aktif'}
                          className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-[#E7E5E4] transition-colors ${
                            cust.status === 'Active'
                              ? 'text-[#B45309] hover:bg-[#FFFBEB]'
                              : 'text-[#15803D] hover:bg-[#F0FDF4]'
                          }`}
                        >
                          {cust.status === 'Active' ? (
                            <UserX className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <UserCheck className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(cust)}
                          aria-label={`Edit ${cust.name}`}
                          title="Edit Data"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#EA580C] border border-[#E7E5E4] hover:bg-[#FFF7ED] rounded-md transition-colors"
                        >
                          <Edit2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cust)}
                          aria-label={`Hapus ${cust.name}`}
                          title="Hapus Data"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#B91C1C] border border-[#E7E5E4] hover:bg-[#FEF2F2] rounded-md transition-colors"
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

      {/* Customer History Modal */}
      {historyCustomer && (
        <div role="dialog" aria-modal="true" aria-labelledby="history-modal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/70 p-3 sm:p-4 safe-bottom">
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#E7E5E4] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
            <div className="px-5 sm:px-6 py-4 border-b border-[#E7E5E4] flex items-center justify-between bg-[#F7F7F5] shrink-0">
              <div>
                <h3 id="history-modal-title" className="font-extrabold text-[#141413] text-base">
                  Riwayat Sewa: {historyCustomer.name} ({historyCustomer.id})
                </h3>
                <p className="text-xs text-[#57534E] font-mono">
                  SIM: {historyCustomer.license_number} &middot; {historyCustomer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                aria-label="Tutup riwayat"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#57534E] hover:text-[#141413] rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-[#F7F7F5] rounded-xl border border-[#E7E5E4]">
                  <span className="text-xs text-[#57534E] block">Total Transaksi</span>
                  <span className="text-lg font-extrabold text-[#141413] tabular-nums">{customerRentals.length} kali</span>
                </div>
                <div className="p-3 bg-[#F7F7F5] rounded-xl border border-[#E7E5E4]">
                  <span className="text-xs text-[#57534E] block">Total Belanja</span>
                  <span className="text-lg font-extrabold text-[#EA580C] tabular-nums">{formatIDR(totalSpent)}</span>
                </div>
                <div className="p-3 bg-[#F7F7F5] rounded-xl border border-[#E7E5E4]">
                  <span className="text-xs text-[#57534E] block">Status Akun</span>
                  <span className={`text-sm font-bold ${historyCustomer.status === 'Active' ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {historyCustomer.status}
                  </span>
                </div>
              </div>

              {loadingHistory ? (
                <p className="text-center py-6 text-xs text-[#78716C]">Memuat riwayat...</p>
              ) : customerRentals.length === 0 ? (
                <p className="text-center py-6 text-xs text-[#78716C] bg-[#F7F7F5] rounded-xl border border-[#E7E5E4]">
                  Belum ada riwayat sewa untuk pelanggan ini.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-[#E7E5E4] border border-[#E7E5E4] rounded-xl">
                  {customerRentals.map((r) => (
                    <div key={r.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono font-bold text-[#141413]">{r.id}</span>
                        <span className="text-[#57534E] ml-2">Unit {r.vehicle_id} &middot; {r.duration_days} hari</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#141413] tabular-nums">{formatIDR(r.total_cost)}</span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F7F7F5] border border-[#E7E5E4] text-[11px] font-semibold">
                          {r.rental_status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Customer Modal */}
      {showModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="cust-modal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/70 p-3 sm:p-4 safe-bottom">
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#E7E5E4] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
            <div className="px-5 sm:px-6 py-4 border-b border-[#E7E5E4] bg-[#F7F7F5] flex items-center justify-between shrink-0">
              <h3 id="cust-modal-title" className="font-extrabold text-[#141413] text-base">
                {editingCustomer ? `Edit Pelanggan (${editingCustomer.id})` : 'Tambah Pelanggan Baru'}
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
                <label htmlFor="cust-name" className="block text-xs font-bold text-[#141413] mb-1">Nama Lengkap</label>
                <input
                  id="cust-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                />
              </div>

              <div>
                <label htmlFor="cust-phone" className="block text-xs font-bold text-[#141413] mb-1">Nomor HP / WhatsApp</label>
                <input
                  id="cust-phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                />
              </div>

              <div>
                <label htmlFor="cust-sim" className="block text-xs font-bold text-[#141413] mb-1">Nomor SIM</label>
                <input
                  id="cust-sim"
                  type="text"
                  required
                  value={formData.license_number}
                  onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 font-mono bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                />
              </div>

              <div>
                <label htmlFor="cust-status" className="block text-xs font-bold text-[#141413] mb-1">Status</label>
                <select
                  id="cust-status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full min-h-[42px] px-3 py-2 bg-[#F7F7F5] border border-[#E7E5E4] rounded-lg text-sm text-[#141413] focus:bg-white focus:border-[#141413]"
                >
                  <option value="Active">Aktif</option>
                  <option value="Blacklisted">Blacklisted</option>
                </select>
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
                  {formSubmitting ? 'Menyimpan...' : editingCustomer ? 'Simpan Perubahan' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
