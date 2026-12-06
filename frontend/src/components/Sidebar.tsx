import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Car,
  Users,
  FileText,
  BookmarkCheck,
  Cloud,
  LogOut,
  Globe,
  ChevronLeft,
  ChevronRight,
  Shield,
  UserCheck,
  X
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: any) => void;
  onGoToPublic: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  activeRentalCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onGoToPublic,
  isCollapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  activeRentalCount = 0,
}) => {
  const { user, isAdmin, isCustomer, logout } = useAuth();

  useEffect(() => {
    if (!mobileOpen || !onCloseMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (tab: string) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  const sidebarContent = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && isCollapsed;
    return (
      <aside
        aria-label="Navigasi portal"
        className={`bg-[#141413] border-r border-[#262523] text-[#D6D3D1] flex flex-col justify-between h-dvh shrink-0 overflow-y-auto overscroll-contain safe-top transition-[width] duration-200 ${
          collapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-18 flex items-center justify-between px-4 border-b border-[#262523]">
            <button
              type="button"
              onClick={() => {
                if (isAdmin) {
                  onGoToPublic();
                } else {
                  handleSelect('catalog');
                }
                onCloseMobile?.();
              }}
              className="flex items-center gap-3 overflow-hidden text-left"
              aria-label="Kembali ke halaman utama MotoRent"
            >
              <img src="/logo.svg" alt="" width={36} height={36} className="w-9 h-9 rounded-lg shrink-0" />
              {!collapsed && (
                <div className="leading-none">
                  <span className="font-extrabold text-base tracking-tight text-white block">MotoRent</span>
                  <span className="text-[11px] text-[#A8A29E] font-medium block mt-0.5">
                    {isAdmin ? 'Panel Admin' : 'Portal Penyewa'}
                  </span>
                </div>
              )}
            </button>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu navigasi"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#A8A29E] hover:text-white hover:bg-[#262523] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#A8A29E] hover:text-white hover:bg-[#262523] rounded-lg transition-colors"
              >
                {collapsed ? <ChevronRight className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
              </button>
            )}
          </div>

          {/* Role Strip */}
          {!collapsed && (
            <div className="px-4 py-3 border-b border-[#262523] bg-[#1C1B1A]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-[#262523] text-[#EA580C] flex items-center justify-center shrink-0">
                  {isAdmin ? <Shield className="w-3.5 h-3.5" aria-hidden="true" /> : <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />}
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-white truncate">{user?.name}</div>
                  <div className="text-[11px] text-[#A8A29E] truncate">
                    {isAdmin ? 'Administrator' : 'Penyewa Aktif'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="p-3 space-y-5">
            {isAdmin && (
              <div className="space-y-1">
                {!collapsed && (
                  <div className="px-3 pb-1.5 text-[11px] font-semibold text-[#78716C]">
                    Operasional
                  </div>
                )}

                {[
                  { id: 'dashboard', label: 'Ringkasan Bisnis', title: 'Ringkasan Operasional', icon: LayoutDashboard },
                  { id: 'catalog', label: 'Master Armada', title: 'Kelola Master Armada', icon: Car },
                  { id: 'customers', label: 'Data Pelanggan', title: 'Direktori Pelanggan', icon: Users },
                  { id: 'rentals', label: 'Semua Transaksi', title: 'Kelola Semua Transaksi', icon: FileText },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={item.title}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#EA580C] text-white'
                          : 'text-[#A8A29E] hover:text-white hover:bg-[#262523]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span>{item.label}</span>}
                    </button>
                  );
                })}

                {!collapsed && (
                  <div className="pt-4 px-3 pb-1.5 text-[11px] font-semibold text-[#78716C]">
                    Sistem
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleSelect('diagnostics')}
                  title="Status Sistem & Kesehatan API"
                  aria-current={activeTab === 'diagnostics' ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'diagnostics'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#A8A29E] hover:text-white hover:bg-[#262523]'
                  }`}
                >
                  <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <div className="flex items-center justify-between w-full">
                      <span>Status Sistem</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                    </div>
                  )}
                </button>
              </div>
            )}

            {isCustomer && (
              <div className="space-y-1">
                {!collapsed && (
                  <div className="px-3 pb-1.5 text-[11px] font-semibold text-[#78716C]">
                    Menu Penyewa
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleSelect('catalog')}
                  title="Katalog Armada Sewa"
                  aria-current={activeTab === 'catalog' || activeTab === 'dashboard' ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'catalog' || activeTab === 'dashboard'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#A8A29E] hover:text-white hover:bg-[#262523]'
                  }`}
                >
                  <Car className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>Katalog Sewa</span>}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect('my-rentals')}
                  title="Sewa Saya & Riwayat"
                  aria-current={activeTab === 'my-rentals' ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'my-rentals'
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#A8A29E] hover:text-white hover:bg-[#262523]'
                  }`}
                >
                  <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <div className="flex items-center justify-between w-full">
                      <span>Sewa Saya</span>
                      {activeRentalCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FFF7ED] text-[#C2410C] tabular-nums">
                          {activeRentalCount} Aktif
                        </span>
                      )}
                    </div>
                  )}
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* Bottom Utility Actions */}
        <div className="p-3 border-t border-[#262523] space-y-1 safe-bottom">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onGoToPublic();
                onCloseMobile?.();
              }}
              title="Lihat Halaman Publik"
              className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-xs font-semibold text-[#A8A29E] hover:text-white hover:bg-[#262523] rounded-lg transition-colors"
            >
              <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Halaman Publik</span>}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              logout();
            }}
            title="Keluar dari Akun"
            className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Keluar Akun</span>}
          </button>
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <div className="hidden md:flex shrink-0">{sidebarContent(false)}</div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div
            className="fixed inset-0 bg-[#141413]/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
};
