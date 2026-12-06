import React, { useState, useEffect } from 'react';
import {
  type Rental,
  type Customer,
  type Vehicle,
  fetchRentals,
  fetchCustomers,
  fetchVehicles,
  returnRental,
  cancelRental
} from '../api';
import {
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Printer
} from 'lucide-react';

interface RentalManagementProps {
  customerId?: string;
  isCustomerView?: boolean;
  compact?: boolean;
}

export const RentalManagement: React.FC<RentalManagementProps> = ({
  customerId,
  isCustomerView = false,
  compact = false
}) => {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [vehicles, setVehicles] = useState<Record<string, Vehicle>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [rentalData, customerList, vehicleList] = await Promise.all([
        fetchRentals(statusFilter || undefined, customerId),
        fetchCustomers().catch(() => []),
        fetchVehicles().catch(() => [])
      ]);

      const custMap: Record<string, Customer> = {};
      customerList.forEach((c) => {
        custMap[c.id] = c;
      });

      const vehMap: Record<string, Vehicle> = {};
      vehicleList.forEach((v) => {
        vehMap[v.id] = v;
      });

      setCustomers(custMap);
      setVehicles(vehMap);
      setRentals(rentalData);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat transaksi sewa.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, customerId]);

  const handleReturn = async (rental: Rental) => {
    const veh = vehicles[rental.vehicle_id];
    const vehName = veh ? veh.model_name : rental.vehicle_id;
    if (!window.confirm(`Konfirmasi pengembalian unit ${vehName} (${rental.id})?`)) {
      return;
    }

    try {
      setActionLoadingId(rental.id);
      await returnRental(rental.id);
      setSuccessToast(`Pengembalian unit ${vehName} berhasil diproses.`);
      setTimeout(() => setSuccessToast(null), 4000);
      await loadData();
    } catch (err: any) {
      setError(`Gagal memproses pengembalian: ${err.message}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancel = async (rental: Rental) => {
    const veh = vehicles[rental.vehicle_id];
    const vehName = veh ? veh.model_name : rental.vehicle_id;
    if (!window.confirm(`Batalkan transaksi sewa ${rental.id} (${vehName})?`)) {
      return;
    }

    try {
      setActionLoadingId(rental.id);
      await cancelRental(rental.id);
      setSuccessToast(`Transaksi ${rental.id} berhasil dibatalkan.`);
      setTimeout(() => setSuccessToast(null), 4000);
      await loadData();
    } catch (err: any) {
      setError(`Gagal membatalkan sewa: ${err.message}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredRentals = rentals.filter((r) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    const cust = customers[r.customer_id];
    const veh = vehicles[r.vehicle_id];
    return (
      r.id.toLowerCase().includes(s) ||
      r.customer_id.toLowerCase().includes(s) ||
      (cust && cust.name.toLowerCase().includes(s)) ||
      (veh && veh.model_name.toLowerCase().includes(s)) ||
      (veh && veh.plate_number.toLowerCase().includes(s))
    );
  });

  const totalRentals = rentals.length;
  const activeRentals = rentals.filter((r) => r.rental_status === 'Ongoing').length;
  const completedRentals = rentals.filter((r) => r.rental_status === 'Completed').length;
  const totalRevenue = rentals
    .filter((r) => r.rental_status === 'Completed' || r.rental_status === 'Ongoing')
    .reduce((acc, curr) => acc + (curr.total_cost || 0), 0);

  // ================= CUSTOMER VIEW =================
  if (isCustomerView) {
    const ongoingList = filteredRentals.filter((r) => r.rental_status === 'Ongoing');
    const pastList = filteredRentals.filter((r) => r.rental_status !== 'Ongoing');

    return (
      <div className="space-y-6">
        {successToast && (
          <div role="status" className="fixed bottom-6 right-6 z-50 bg-[#141413] text-white px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3 border border-white/10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold">{successToast}</span>
          </div>
        )}

        <div className="bg-white p-6 rounded-xl border border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">Riwayat Sewa Saya</h2>
            <p className="text-sm text-[#57534E] mt-1">
              Pantau kendaraan yang sedang disewa, jadwal kembali, dan bukti transaksi Anda.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 bg-[#F7F7F5] hover:bg-[#EFEEEA] text-[#141413] border border-[#E7E5E4] font-semibold rounded-lg text-xs transition-colors self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Segarkan</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#B91C1C] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Active Rentals */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#141413] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#EA580C]" aria-hidden="true" />
            <span>Sedang Disewa ({ongoingList.length})</span>
          </h3>

          {ongoingList.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-[#E7E5E4] text-center text-[#57534E] text-xs">
              Saat ini Anda tidak memiliki kendaraan yang sedang aktif disewa.
            </div>
          ) : (
            <div className="space-y-3">
              {ongoingList.map((rental) => {
                const veh = vehicles[rental.vehicle_id];
                return (
                  <div
                    key={rental.id}
                    className="bg-white rounded-xl border border-[#EA580C]/40 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-16 rounded-lg bg-[#F7F7F5] border border-[#E7E5E4] overflow-hidden shrink-0 p-1 flex items-center justify-center">
                        <img
                          src={veh?.image_url || '/vehicles/placeholder.svg'}
                          alt={veh?.model_name || 'Kendaraan'}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-bold bg-[#F7F7F5] text-[#141413] border border-[#E7E5E4] px-2 py-0.5 rounded-md">
                            {rental.id}
                          </span>
                          <span className="text-[11px] font-semibold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] px-2 py-0.5 rounded-md">
                            Berjalan
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-[#141413]">
                          {veh?.model_name || rental.vehicle_id}
                        </h4>
                        <p className="text-xs text-[#57534E] font-mono">
                          {veh?.plate_number} &middot; {rental.duration_days} hari
                        </p>
                        <p className="text-xs text-[#78716C]">
                          Mulai: {formatDate(rental.rented_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full md:w-auto justify-between border-t md:border-t-0 border-[#E7E5E4] pt-4 md:pt-0">
                      <div className="sm:text-right">
                        <span className="text-xs text-[#78716C] block">Total Biaya</span>
                        <span className="text-lg font-extrabold text-[#141413] tabular-nums block">
                          {formatIDR(rental.total_cost)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionLoadingId === rental.id}
                          onClick={() => handleReturn(rental)}
                          className="min-h-[42px] px-4 py-2 bg-[#141413] hover:bg-[#15803D] active:scale-[0.96] text-white rounded-lg text-xs font-bold transition-[background-color,transform] duration-150"
                        >
                          {actionLoadingId === rental.id ? 'Memproses...' : 'Kembalikan Unit'}
                        </button>
                        <button
                          type="button"
                          disabled={actionLoadingId === rental.id}
                          onClick={() => handleCancel(rental)}
                          className="min-h-[42px] px-3 py-2 border border-[#E7E5E4] hover:border-[#B91C1C] text-[#57534E] hover:text-[#B91C1C] rounded-lg text-xs font-semibold transition-colors"
                        >
                          Batalkan
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Past History */}
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-[#141413]">Riwayat Selesai ({pastList.length})</h3>

          {pastList.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-[#E7E5E4] text-center text-[#57534E] text-xs">
              Belum ada riwayat transaksi selesai.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pastList.map((rental) => {
                const veh = vehicles[rental.vehicle_id];
                const isCompleted = rental.rental_status === 'Completed';
                return (
                  <div
                    key={rental.id}
                    className="bg-white rounded-xl border border-[#E7E5E4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-11 rounded-lg bg-[#F7F7F5] border border-[#E7E5E4] overflow-hidden shrink-0 p-1">
                        <img
                          src={veh?.image_url || '/vehicles/placeholder.svg'}
                          alt={veh?.model_name || 'Armada'}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-[#57534E]">{rental.id}</span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                              isCompleted
                                ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                                : 'bg-[#F7F7F5] text-[#57534E] border-[#E7E5E4]'
                            }`}
                          >
                            {isCompleted ? 'Selesai' : 'Dibatalkan'}
                          </span>
                        </div>
                        <h4 className="font-bold text-[#141413] text-sm mt-0.5">
                          {veh?.model_name || rental.vehicle_id} ({veh?.plate_number})
                        </h4>
                        <div className="text-xs text-[#78716C]">
                          {rental.duration_days} hari &middot; {formatDate(rental.rented_at)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7E5E4]">
                      <div className="sm:text-right">
                        <span className="text-[11px] text-[#78716C] block">Total</span>
                        <span className="text-sm font-extrabold text-[#141413] tabular-nums">
                          {formatIDR(rental.total_cost)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 border border-[#E7E5E4] hover:bg-[#F7F7F5] rounded-lg text-xs font-semibold text-[#141413] transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cetak</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= ADMIN VIEW =================
  return (
    <div className="space-y-5">
      {successToast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 bg-[#141413] text-white px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold">{successToast}</span>
        </div>
      )}

      {!compact && (
        <>
          <div className="bg-white p-6 rounded-xl border border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">Semua Transaksi Sewa</h2>
              <p className="text-sm text-[#57534E] mt-1">
                Pantau sewa aktif, proses pengembalian unit, pembatalan, dan rekap pendapatan.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 bg-[#F7F7F5] hover:bg-[#EFEEEA] text-[#141413] border border-[#E7E5E4] rounded-lg text-xs font-semibold transition-colors self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Segarkan</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#E7E5E4]">
              <span className="text-xs font-semibold text-[#57534E] block">Total Transaksi</span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#141413] tabular-nums block mt-1">{totalRentals}</span>
            </div>
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#E7E5E4]">
              <span className="text-xs font-semibold text-[#57534E] block">Sedang Berjalan</span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#B45309] tabular-nums block mt-1">{activeRentals} Unit</span>
            </div>
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#E7E5E4]">
              <span className="text-xs font-semibold text-[#57534E] block">Selesai</span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#15803D] tabular-nums block mt-1">{completedRentals} Unit</span>
            </div>
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#E7E5E4]">
              <span className="text-xs font-semibold text-[#57534E] block">Total Omset</span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#EA580C] tabular-nums block mt-1 truncate">{formatIDR(totalRevenue)}</span>
            </div>
          </div>
        </>
      )}

      {error && (
        <div role="alert" className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#B91C1C] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <label htmlFor="rental-search" className="sr-only">Cari transaksi</label>
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="rental-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ID sewa, nama penyewa, armada, atau plat..."
            className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-white border border-[#E7E5E4] rounded-lg text-xs text-[#141413] focus:border-[#141413]"
          />
        </div>

        <select
          aria-label="Filter status sewa"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 bg-white border border-[#E7E5E4] rounded-lg text-xs font-semibold text-[#141413] focus:border-[#141413]"
        >
          <option value="">Semua Status</option>
          <option value="Ongoing">Sedang Berjalan</option>
          <option value="Completed">Selesai</option>
          <option value="Canceled">Dibatalkan</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-[#E7E5E4] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#57534E]">
            <thead className="bg-[#F7F7F5] border-b border-[#E7E5E4] uppercase tracking-wider text-[#57534E] font-bold">
              <tr>
                <th className="px-5 py-3.5">Kode</th>
                <th className="px-5 py-3.5">Penyewa</th>
                <th className="px-5 py-3.5">Armada</th>
                <th className="px-5 py-3.5">Biaya</th>
                <th className="px-5 py-3.5">Jadwal</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {loading && filteredRentals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#78716C]">
                    Memuat transaksi sewa...
                  </td>
                </tr>
              ) : filteredRentals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#78716C]">
                    Belum ada transaksi sewa.
                  </td>
                </tr>
              ) : (
                filteredRentals.map((rental) => {
                  const cust = customers[rental.customer_id];
                  const veh = vehicles[rental.vehicle_id];
                  return (
                    <tr key={rental.id} className="hover:bg-[#F7F7F5]/60 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#141413]">{rental.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-[#141413]">{cust?.name || rental.customer_id}</div>
                        <div className="text-[11px] font-mono text-[#78716C]">{cust?.phone || '-'}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-7 rounded-md bg-[#F7F7F5] border border-[#E7E5E4] overflow-hidden shrink-0 p-0.5">
                            <img
                              src={veh?.image_url || '/vehicles/placeholder.svg'}
                              alt={veh?.model_name || 'Unit'}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-[#141413]">{veh?.model_name || rental.vehicle_id}</div>
                            <div className="text-[11px] font-mono text-[#78716C]">{veh?.plate_number}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-[#141413] tabular-nums">{formatIDR(rental.total_cost)}</div>
                        <div className="text-[11px] text-[#78716C] tabular-nums">{rental.duration_days} hari</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-[#141413]">{formatDate(rental.rented_at)}</div>
                        {rental.returned_at && (
                          <div className="text-[11px] text-[#15803D]">Kembali: {formatDate(rental.returned_at)}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                            rental.rental_status === 'Ongoing'
                              ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                              : rental.rental_status === 'Completed'
                              ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                              : 'bg-[#F7F7F5] text-[#57534E] border-[#E7E5E4]'
                          }`}
                        >
                          {rental.rental_status === 'Ongoing'
                            ? 'Berjalan'
                            : rental.rental_status === 'Completed'
                            ? 'Selesai'
                            : 'Dibatalkan'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {rental.rental_status === 'Ongoing' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={actionLoadingId === rental.id}
                              onClick={() => handleReturn(rental)}
                              className="min-h-[34px] px-2.5 py-1 bg-[#141413] hover:bg-[#15803D] text-white rounded-md text-[11px] font-bold transition-colors"
                            >
                              Selesai
                            </button>
                            <button
                              type="button"
                              disabled={actionLoadingId === rental.id}
                              onClick={() => handleCancel(rental)}
                              className="min-h-[34px] px-2.5 py-1 border border-[#E7E5E4] hover:border-[#B91C1C] text-[#57534E] hover:text-[#B91C1C] rounded-md text-[11px] font-semibold transition-colors"
                            >
                              Batalkan
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 border border-[#E7E5E4] hover:bg-[#F7F7F5] text-[#141413] rounded-md text-[11px] font-semibold transition-colors"
                          >
                            <Printer className="w-3 h-3" aria-hidden="true" />
                            <span>Cetak</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
