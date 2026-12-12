import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { ChevronDown, LogOut, UserPlus, X, Plus, Sparkles, Shield, ShieldCheck } from 'lucide-react';
import { PARENT_NAV } from '../constants/navConfig';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import AvatarBadge from '../components/AvatarBadge';
import AshokaChakra from '../components/AshokaChakra';
import TwoFactorModal from '../components/TwoFactorModal';

export default function ParentLayout() {
  const { user: parent, logout } = useAuth();
  const [kids, setKids] = useState([]);
  const [activeChildId, setActiveChildId] = useState(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [isAddChildOpen, setIsAddChildOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [childForm, setChildForm] = useState({
    name: '',
    email: '',
    password: '',
    dailyTimeLimitMinutes: 60,
    lockAfterHour: '20:00'
  });

  const fetchChildren = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/parents/children');
      if (Array.isArray(data)) {
        setKids(data);
        if (data.length > 0 && !activeChildId) {
          setActiveChildId(data[0]._id);
        }
      }
    } catch {
      // Fallback
    }
  }, [activeChildId]);

  useEffect(() => {
    let active = true;
    axiosClient.get('/parents/children').then(({ data }) => {
      if (active && Array.isArray(data)) {
        setKids(data);
        if (data.length > 0) {
          setActiveChildId((prev) => prev || data[0]._id);
        }
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleCreateChild = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const { data } = await axiosClient.post('/parents/children', childForm);
      setSuccessMsg(`Child account for ${data.child?.name || 'Student'} created successfully!`);
      setChildForm({
        name: '',
        email: '',
        password: '',
        dailyTimeLimitMinutes: 60,
        lockAfterHour: '20:00'
      });
      await fetchChildren();
      if (data.child?._id) {
        setActiveChildId(data.child._id);
      }
      setTimeout(() => {
        setIsAddChildOpen(false);
        setSuccessMsg('');
      }, 1200);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create child account.');
    } finally {
      setFormLoading(false);
    }
  };

  const activeChild = kids.find((k) => k._id === activeChildId) || kids[0] || null;

  return (
    <div className="min-h-screen tiranga-bg text-[#1B2440] flex flex-col">
      {/* Top Editorial Ribbon */}
      <div className="tiranga-ribbon sticky top-0 z-40" />

      {/* ── HEADER ── */}
      <header className="sticky top-[4px] z-30 tiranga-glass border-b border-[#1B2440]/10">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFFAF1] border border-[#E8946F]/60 flex items-center justify-center shadow-xs">
              <AshokaChakra size={26} color="#1B2440" />
            </div>
            <div>
              <p className="font-hand text-base font-bold text-[#3F8F5E] flex items-center gap-1 leading-none">
                <Shield size={12} /> Bharath Vibes Family Hub
              </p>
              <h1 className="font-editorial text-xl font-black text-[#1B2440] tracking-tight">
                Welcome, {parent?.name || 'Parent'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {kids.length > 0 ? (
              <div className="relative">
                <button
                  onClick={() => setSwitcherOpen((v) => !v)}
                  className="flex items-center gap-2.5 rounded-2xl border border-[#E8946F]/55 bg-[#FFFAF1] hover:bg-[#F6B89A]/20 px-4 py-2 font-bold text-xs text-[#1B2440] transition shadow-xs cursor-pointer"
                >
                  <AvatarBadge
                    src={activeChild?.gamification?.avatarUrl}
                    name={activeChild?.name || 'Child'}
                    className="w-6 h-6 rounded-full ring-2 ring-[#E8946F]"
                    textSize="text-[11px]"
                  />
                  <span>{activeChild?.name || 'Select Child'}</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${switcherOpen ? 'rotate-180' : ''}`} />
                </button>

                {switcherOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-3xl bg-[#FFFAF1] shadow-2xl border border-[#1B2440]/12 overflow-hidden z-40 py-2">
                    <p className="px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#5B627A]">
                      Switch Student Profile
                    </p>
                    {kids.map((kid) => (
                      <button
                        key={kid._id}
                        onClick={() => {
                          setActiveChildId(kid._id);
                          setSwitcherOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-bold transition hover:bg-[#E8946F]/12 ${
                          kid._id === activeChild?._id ? 'bg-[#E8946F]/18 text-[#1B2440]' : 'text-[#5B627A]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge
                            src={kid.gamification?.avatarUrl}
                            name={kid.name}
                            className="w-7 h-7 rounded-full ring-1 ring-[#E8946F]"
                            textSize="text-xs"
                          />
                          <span>{kid.name}</span>
                        </div>
                        <span className="text-xs font-black text-[#1B2440] bg-[#E8946F]/20 px-2 py-0.5 rounded-full">
                          ⭐ {kid.gamification?.stars || 0}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#5B627A] flex items-center gap-1.5 bg-[#FFFAF1] px-3 py-1.5 rounded-2xl border border-[#1B2440]/12 font-medium">
                <UserPlus size={14} /> No linked children
              </div>
            )}

            <button
              onClick={() => {
                setErrorMsg('');
                setSuccessMsg('');
                setIsAddChildOpen(true);
              }}
              className="flex items-center gap-1.5 bg-[#3F8F5E] hover:bg-[#2F6F48] text-white font-bold text-xs px-4 py-2 rounded-2xl shadow-xs transition cursor-pointer"
            >
              <Plus size={15} /> Add Child
            </button>

            <button
              onClick={() => setTwoFactorOpen(true)}
              title="Two-Factor Security (2FA)"
              className={`p-2 rounded-2xl border transition cursor-pointer ${
                parent?.twoFactorEnabled
                  ? 'border-[#3F8F5E]/40 bg-[#3F8F5E]/12 text-[#2F6F48]'
                  : 'border-[#1B2440]/15 bg-[#FFFAF1] text-[#5B627A] hover:text-[#1B2440] hover:border-[#E8946F]'
              }`}
            >
              <ShieldCheck size={17} />
            </button>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 rounded-2xl border border-[#1B2440]/15 bg-[#FFFAF1] text-[#5B627A] hover:text-[#1B2440] hover:border-[#E8946F] transition cursor-pointer"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>

        {/* ── HORIZONTAL NAVIGATION TABS ── */}
        <nav className="max-w-6xl mx-auto flex gap-1 px-6 overflow-x-auto">
          {PARENT_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold border-b-2 transition-all ${
                  isActive
                    ? 'border-[#E8946F] text-[#1B2440] bg-[#E8946F]/12 rounded-t-xl'
                    : 'border-transparent text-[#5B627A] hover:text-[#1B2440] hover:bg-[#3F8F5E]/8'
                }`
              }
            >
              {item.icon && <item.icon size={15} />}
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* ── WORKSPACE CONTENT ── */}
      <main className="max-w-6xl w-full mx-auto px-6 py-8 flex-1">
        <Outlet context={{ activeChild, children: kids, refreshChildren: fetchChildren }} />
      </main>

      {/* ── ADD CHILD MODAL ── */}
      {isAddChildOpen && (
        <div className="fixed inset-0 bg-[#000080]/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-[#000080]/15 relative">
            <div className="h-1 tiranga-ribbon rounded-full mb-5" />
            <button
              onClick={() => setIsAddChildOpen(false)}
              className="absolute top-6 right-5 text-slate-400 hover:text-[#000080] p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#FF9933] text-white flex items-center justify-center shadow-md">
                <Sparkles size={22} />
              </div>
              <div>
                <h3 className="text-lg font-black text-[#000080]">Add Child Account</h3>
                <p className="text-xs text-slate-500">Create a student login linked directly to your portal.</p>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-[#FF9933]/15 text-[#9a4600] text-xs font-bold border border-[#FF9933]/40">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-[#138808]/12 text-[#138808] text-xs font-bold border border-[#138808]/30">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleCreateChild} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#000080] mb-1">Child's Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Verma"
                  value={childForm.name}
                  onChange={(e) => setChildForm({ ...childForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#000080]/15 text-xs font-medium focus:outline-none focus:border-[#FF9933] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#000080] mb-1">Child's Login Email / Username</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. aarav@lumina.com"
                  value={childForm.email}
                  onChange={(e) => setChildForm({ ...childForm, email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#000080]/15 text-xs font-medium focus:outline-none focus:border-[#FF9933] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#000080] mb-1">Child's Password</label>
                <input
                  type="password"
                  required
                  placeholder="Create password for kid to log in"
                  value={childForm.password}
                  onChange={(e) => setChildForm({ ...childForm, password: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#000080]/15 text-xs font-medium focus:outline-none focus:border-[#FF9933] transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#000080] mb-1">Daily Limit (Mins)</label>
                  <input
                    type="number"
                    min="15"
                    max="360"
                    value={childForm.dailyTimeLimitMinutes}
                    onChange={(e) => setChildForm({ ...childForm, dailyTimeLimitMinutes: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#000080]/15 text-xs font-medium focus:outline-none focus:border-[#FF9933] transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#000080] mb-1">Lock Hour</label>
                  <input
                    type="text"
                    placeholder="20:00"
                    value={childForm.lockAfterHour}
                    onChange={(e) => setChildForm({ ...childForm, lockAfterHour: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl border border-[#000080]/15 text-xs font-medium focus:outline-none focus:border-[#FF9933] transition"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddChildOpen(false)}
                  className="px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2.5 rounded-2xl bg-[#000080] hover:bg-[#0000a3] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
                >
                  {formLoading ? 'Creating...' : 'Create Child Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {twoFactorOpen && <TwoFactorModal onClose={() => setTwoFactorOpen(false)} />}
    </div>
  );
}
