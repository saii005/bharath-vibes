import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AvatarBadge from '../components/AvatarBadge';
import AshokaChakra from '../components/AshokaChakra';
import TwoFactorModal from '../components/TwoFactorModal';

export default function AdminLayout() {
  const { user: admin, logout } = useAuth();
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF4E8] font-sans text-[#1B2440] selection:bg-[#F6B89A]/40 selection:text-[#141A30]">
      <div className="tiranga-ribbon w-full fixed top-0 left-0 right-0 z-50" />

      <header className="sticky top-[4px] z-40 tiranga-glass border-b border-[#1B2440]/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFFAF1] border border-[#E8946F]/60 shadow-xs flex items-center justify-center">
              <AshokaChakra size={24} color="#1B2440" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-editorial font-black text-lg tracking-tight text-[#1B2440]">
                  Bharath Vibes
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#1B2440]/8 text-[#1B2440] border border-[#1B2440]/15 flex items-center gap-1">
                  <Sparkles size={10} className="text-[#E8946F]" />
                  Admin Governance
                </span>
              </div>
              <p className="font-hand text-sm font-bold text-[#3F8F5E] -mt-0.5">
                Platform moderation, accounts &amp; telemetry
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-2">
            <NavLink
              to="/admin/overview"
              className={({ isActive }) =>
                `px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-[#1B2440] text-[#FBF4E8] shadow-xs'
                    : 'text-[#5B627A] hover:bg-[#1B2440]/8 hover:text-[#1B2440]'
                }`
              }
            >
              <LayoutDashboard size={15} />
              Overview
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setTwoFactorOpen(true)}
              title={admin?.twoFactorEnabled ? '2FA Enabled — Manage' : 'Enable 2FA Security'}
              className={`px-3 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                admin?.twoFactorEnabled
                  ? 'border-[#3F8F5E]/40 bg-[#3F8F5E]/12 text-[#2F6F48]'
                  : 'border-[#1B2440]/15 bg-[#FFFAF1] text-[#1B2440] hover:border-[#E8946F]'
              }`}
            >
              <ShieldCheck size={15} />
              <span className="hidden sm:inline">
                {admin?.twoFactorEnabled ? '2FA Active' : 'Enable 2FA'}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-[#1B2440]/12">
              <AvatarBadge
                name={admin?.name || 'Admin'}
                src={admin?.avatarUrl}
                className="w-9 h-9 rounded-2xl ring-1 ring-[#E8946F]"
              />
              <div className="leading-tight">
                <p className="text-xs font-extrabold text-[#1B2440]">
                  {admin?.name || 'Platform Admin'}
                </p>
                <p className="font-hand text-sm font-bold text-[#E8946F] -mt-0.5">
                  Administrator
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-2.5 rounded-2xl border border-[#1B2440]/15 bg-[#FFFAF1] text-[#5B627A] hover:text-[#1B2440] hover:border-[#E8946F] transition-all cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 tiranga-bg pt-4 pb-12 px-6">
        <div className="max-w-7xl mx-auto mt-4">
          <Outlet />
        </div>
      </main>

      {twoFactorOpen && <TwoFactorModal onClose={() => setTwoFactorOpen(false)} />}
    </div>
  );
}
