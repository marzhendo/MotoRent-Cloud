import React, { useState, useEffect } from 'react';
import {
  fetchSystemInfo,
  fetchVehicles,
  fetchCustomers,
  fetchRentals,
  type SystemInfo
} from '../api';
import {
  RefreshCw,
  Activity,
  Server,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play
} from 'lucide-react';

interface ServiceCheck {
  name: string;
  endpoint: string;
  status: 'ok' | 'error';
  latencyMs: number;
  detail: string;
}

interface PingLogEntry {
  id: number;
  timestamp: string;
  instanceId: string;
  status: '200 OK' | 'ERROR';
  latencyMs: number;
}

export const CloudDiagnostics: React.FC = () => {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [services, setServices] = useState<ServiceCheck[]>([]);
  const [pingLogs, setPingLogs] = useState<PingLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [probingBurst, setProbingBurst] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const formatUptime = (seconds?: number) => {
    if (seconds === undefined || seconds === null) return '-';
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hours > 0) return `${hours}j ${mins}m ${secs}d`;
    if (mins > 0) return `${mins}m ${secs}d`;
    return `${secs} detik`;
  };

  const formatTimeNow = () => {
    return new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const runHealthCheck = async () => {
    try {
      setLoading(true);
      setError(null);

      const measure = async <T,>(fn: () => Promise<T>): Promise<{ data?: T; ms: number; ok: boolean }> => {
        const start = performance.now();
        try {
          const data = await fn();
          return { data, ms: Math.max(1, Math.round(performance.now() - start)), ok: true };
        } catch {
          return { ms: Math.max(1, Math.round(performance.now() - start)), ok: false };
        }
      };

      const [infoRes, vehRes, custRes, rentRes] = await Promise.all([
        measure(() => fetchSystemInfo()),
        measure(() => fetchVehicles()),
        measure(() => fetchCustomers()),
        measure(() => fetchRentals())
      ]);

      if (infoRes.ok && infoRes.data) {
        setSystemInfo(infoRes.data);
        const entry: PingLogEntry = {
          id: Date.now(),
          timestamp: formatTimeNow(),
          instanceId: infoRes.data.instance_id,
          status: '200 OK',
          latencyMs: infoRes.ms
        };
        setPingLogs((prev) => [entry, ...prev].slice(0, 10));
      } else {
        setError('Sebagian layanan tidak merespons. Periksa koneksi backend.');
      }

      const ongoingCount = rentRes.data
        ? rentRes.data.filter((r) => r.rental_status === 'Ongoing').length
        : 0;

      setServices([
        {
          name: 'API Gateway & Kesehatan Server',
          endpoint: '/api/info',
          status: infoRes.ok ? 'ok' : 'error',
          latencyMs: infoRes.ms,
          detail: infoRes.data ? `Node ${infoRes.data.instance_id}` : 'Tidak terjangkau'
        },
        {
          name: 'Layanan Katalog Armada',
          endpoint: '/api/vehicles',
          status: vehRes.ok ? 'ok' : 'error',
          latencyMs: vehRes.ms,
          detail: vehRes.data ? `${vehRes.data.length} unit terdaftar` : 'Gagal memuat'
        },
        {
          name: 'Layanan Direktori Pelanggan',
          endpoint: '/api/customers',
          status: custRes.ok ? 'ok' : 'error',
          latencyMs: custRes.ms,
          detail: custRes.data ? `${custRes.data.length} profil penyewa` : 'Gagal memuat'
        },
        {
          name: 'Layanan Transaksi Sewa',
          endpoint: '/api/rentals',
          status: rentRes.ok ? 'ok' : 'error',
          latencyMs: rentRes.ms,
          detail: rentRes.data
            ? `${rentRes.data.length} total (${ongoingCount} berjalan)`
            : 'Gagal memuat'
        }
      ]);
    } catch (err: any) {
      setError(err.message || 'Gagal memeriksa status sistem.');
    } finally {
      setLoading(false);
    }
  };

  const runDistributionProbe = async () => {
    setProbingBurst(true);
    setError(null);
    try {
      for (let i = 0; i < 5; i++) {
        const start = performance.now();
        try {
          const data = await fetchSystemInfo();
          const ms = Math.max(1, Math.round(performance.now() - start));
          setSystemInfo(data);
          const okEntry: PingLogEntry = {
            id: Date.now() + i,
            timestamp: formatTimeNow(),
            instanceId: data.instance_id,
            status: '200 OK',
            latencyMs: ms
          };
          setPingLogs((prev) => [okEntry, ...prev].slice(0, 10));
        } catch {
          const ms = Math.max(1, Math.round(performance.now() - start));
          const errEntry: PingLogEntry = {
            id: Date.now() + i,
            timestamp: formatTimeNow(),
            instanceId: '-',
            status: 'ERROR',
            latencyMs: ms
          };
          setPingLogs((prev) => [errEntry, ...prev].slice(0, 10));
        }
      }
    } finally {
      setProbingBurst(false);
    }
  };

  useEffect(() => {
    runHealthCheck();
  }, []);

  const allOperational = services.length > 0 && services.every((s) => s.status === 'ok');
  const avgLatency =
    services.length > 0
      ? Math.round(services.reduce((sum, s) => sum + s.latencyMs, 0) / services.length)
      : 0;
  const distinctNodes = Array.from(new Set(pingLogs.filter((l) => l.status === '200 OK').map((l) => l.instanceId)));

  return (
    <div className="space-y-6">
      {/* Operational Status Banner */}
      <div className="bg-white p-6 rounded-xl border border-[#E7E5E4] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#15803D]">
            <span
              className={`w-2 h-2 rounded-full ${allOperational ? 'bg-[#15803D]' : 'bg-[#B45309]'}`}
              aria-hidden="true"
            />
            <span>{allOperational ? 'Semua Layanan Operasional' : 'Memeriksa Kesehatan Layanan'}</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#141413] tracking-tight">
            Status Sistem &amp; Kesehatan API
          </h2>
          <p className="text-sm text-[#57534E]">
            Pantau latensi respons tiap layanan, waktu aktif server, dan distribusi permintaan antar node.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading || probingBurst}
            onClick={runHealthCheck}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 bg-[#F7F7F5] hover:bg-[#EFEEEA] active:scale-[0.96] disabled:opacity-50 text-[#141413] border border-[#E7E5E4] rounded-lg text-xs font-bold transition-[background-color,transform] duration-150"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Uji Koneksi</span>
          </button>

          <button
            type="button"
            disabled={loading || probingBurst}
            onClick={runDistributionProbe}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.96] disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-[background-color,transform] duration-150"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{probingBurst ? 'Menguji 5x...' : 'Uji Distribusi (5x)'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Compact Live Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E7E5E4] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
            <span>Node Terakhir Merespons</span>
            <Server className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
          </div>
          <div className="font-mono text-sm font-bold text-[#141413] truncate">
            {systemInfo ? systemInfo.instance_id : 'Memeriksa...'}
          </div>
          <div className="text-xs text-[#78716C] tabular-nums">
            {distinctNodes.length} node terdeteksi sesi ini
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E7E5E4] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
            <span>Rata-Rata Latensi API</span>
            <Activity className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-[#141413] tabular-nums">
            {avgLatency} ms
          </div>
          <div className="text-xs text-[#78716C]">
            Diukur langsung dari 4 endpoint inti
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E7E5E4] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
            <span>Uptime Server Aktif</span>
            <Clock className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-extrabold text-[#141413] tabular-nums">
            {formatUptime(systemInfo?.uptime_seconds)}
          </div>
          <div className="text-xs text-[#78716C]">
            {systemInfo ? `${systemInfo.service} v${systemInfo.version}` : 'Memuat versi...'}
          </div>
        </div>
      </div>

      {/* Main Split: Service Health List + Live Node Probe Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Core Service Checks (Status Page Style) */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#E7E5E4] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7E5E4] bg-[#F7F7F5] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141413]">Kesehatan Layanan Inti</h3>
            <span className="text-xs text-[#57534E] tabular-nums">{services.length} endpoint</span>
          </div>

          <div className="divide-y divide-[#E7E5E4]">
            {services.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#78716C]">Memeriksa layanan...</div>
            ) : (
              services.map((svc) => (
                <div key={svc.endpoint} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {svc.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-sm font-bold text-[#141413] truncate">{svc.name}</span>
                    </div>
                    <div className="text-xs text-[#78716C] mt-0.5 pl-6">
                      <span className="font-mono text-[#57534E]">{svc.endpoint}</span> &middot; {svc.detail}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                        svc.status === 'ok'
                          ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      }`}
                    >
                      {svc.status === 'ok' ? 'Operasional' : 'Gangguan'}
                    </span>
                    <div className="text-[11px] font-mono text-[#78716C] tabular-nums mt-0.5">
                      {svc.latencyMs} ms
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Live Request & Node Distribution Log */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#E7E5E4] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E7E5E4] bg-[#F7F7F5] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141413]">Riwayat Uji Koneksi &amp; Node</h3>
            <span className="text-xs text-[#57534E] tabular-nums">10 terakhir</span>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs text-[#57534E]">
              <thead className="border-b border-[#E7E5E4] text-[11px] uppercase tracking-wider text-[#78716C] font-bold">
                <tr>
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-5 py-3">Node Server</th>
                  <th className="px-5 py-3">HTTP</th>
                  <th className="px-5 py-3 text-right">Latensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {pingLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-[#78716C]">
                      Belum ada catatan ping. Klik Uji Koneksi untuk memulai.
                    </td>
                  </tr>
                ) : (
                  pingLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F7F7F5]/60 transition-colors">
                      <td className="px-5 py-2.5 font-mono text-[#57534E] tabular-nums">{log.timestamp}</td>
                      <td className="px-5 py-2.5 font-mono font-semibold text-[#141413]">{log.instanceId}</td>
                      <td className="px-5 py-2.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === '200 OK'
                              ? 'bg-[#F0FDF4] text-[#15803D]'
                              : 'bg-[#FEF2F2] text-[#B91C1C]'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#141413]">
                        {log.latencyMs} ms
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
