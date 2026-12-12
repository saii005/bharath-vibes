import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { LogOut, Sparkles, Camera, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axiosClient, { uploadMediaFile } from '../api/axiosClient';
import { connectSocket } from '../api/socketClient';
import { TEACHER_NAV } from '../constants/navConfig';
import SharedNav from '../components/SharedNav';
import AvatarBadge from '../components/AvatarBadge';
import AshokaChakra from '../components/AshokaChakra';
import TwoFactorModal from '../components/TwoFactorModal';

export default function TeacherLayout() {
  const { user: teacher, logout, updateUserAvatar } = useAuth();
  const [pendingGradingCount, setPendingGradingCount] = useState(0);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const avatarInputRef = useRef(null);

  const fetchPendingGrading = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/teacher/submissions');
      if (Array.isArray(data)) {
        const pending = data.filter((s) => !s.isGraded).length;
        setPendingGradingCount(pending);
      }
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => {
    let active = true;
    axiosClient.get('/teacher/submissions').then(({ data }) => {
      if (active && Array.isArray(data)) {
        const pending = data.filter((s) => !s.isGraded).length;
        setPendingGradingCount(pending);
      }
    }).catch(() => {});

    const refreshUnread = () => {
      axiosClient.get('/messages/unread-count').then(({ data }) => {
        if (active && typeof data?.unreadCount === 'number') {
          setUnreadMsgCount(data.unreadCount);
        }
      }).catch(() => {});
    };

    refreshUnread();
    const socket = connectSocket();
    if (socket) {
      socket.on('message:new', refreshUnread);
      socket.on('messages:read', refreshUnread);
    }
    return () => {
      active = false;
      if (socket) {
        socket.off('message:new', refreshUnread);
        socket.off('messages:read', refreshUnread);
      }
    };
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const data = await uploadMediaFile('avatar', file);
      if (data?.url) {
        updateUserAvatar(data.url);
      }
    } catch {
      // Keep current avatar on failure
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const navItems = TEACHER_NAV.map((item) => ({
    ...item,
    badge:
      item.label === 'Grading Queue' && pendingGradingCount > 0
        ? pendingGradingCount
        : item.label === 'Messages' && unreadMsgCount > 0
        ? unreadMsgCount
        : undefined,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF4E8] text-[#1B2440]">
      {/* Top Editorial Ribbon */}
      <div className="tiranga-ribbon sticky top-0 z-30" />

      <div className="flex flex-1 min-h-[calc(100vh-4px)]">
        {/* ── NIGHT CANVAS STUDIO SIDEBAR ── */}
        <aside className="w-68 shrink-0 tiranga-hero-bg text-[#FBF4E8] border-r border-[#1B2440]/20 flex flex-col justify-between relative z-20">
          <div>
            {/* Brand header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/12">
              <div className="grid place-items-center w-10 h-10 rounded-2xl bg-[#FFFAF1] border border-[#E8946F] shadow-sm">
                <AshokaChakra size={24} color="#1B2440" />
              </div>
              <div>
                <p className="font-editorial font-black text-white text-base tracking-tight flex items-center gap-1.5">
                  Bharath Vibes
                </p>
                <p className="font-hand text-sm text-[#F6B89A] font-semibold flex items-center gap-1 -mt-0.5">
                  <Sparkles size={11} className="text-[#F6B89A]" /> Educator Studio
                </p>
              </div>
            </div>

            <SharedNav navItems={navItems} variant="sidebar" />
          </div>

          {/* Instructor profile & logout */}
          <div className="px-5 py-4 border-t border-white/12 bg-black/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                title="Upload profile avatar"
                className="relative group cursor-pointer shrink-0"
              >
                <AvatarBadge
                  src={teacher?.avatarUrl}
                  name={teacher?.name || 'Instructor'}
                  className="w-10 h-10 rounded-2xl ring-2 ring-[#E8946F]"
                />
                <span className="absolute inset-0 rounded-2xl bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                  <Camera size={14} />
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#141A30] ${
                    uploadingAvatar ? 'bg-[#E8946F] animate-pulse' : 'bg-[#3F8F5E]'
                  }`}
                />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <div className="text-sm truncate">
                <p className="font-bold text-white leading-tight truncate">{teacher?.name || 'Instructor'}</p>
                <p className="font-hand text-sm text-[#74C69D] font-semibold">Head Educator</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setTwoFactorOpen(true)}
                title={teacher?.twoFactorEnabled ? '2FA Enabled — Manage' : 'Enable 2FA Security'}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  teacher?.twoFactorEnabled
                    ? 'border-[#3F8F5E]/60 bg-[#3F8F5E]/25 text-[#9EE897] hover:bg-[#3F8F5E]/35'
                    : 'border-white/15 text-white/75 hover:text-[#F6B89A] hover:bg-white/10'
                }`}
              >
                <ShieldCheck size={15} />
              </button>
              <button
                onClick={logout}
                title="Sign Out"
                className="p-2 rounded-xl border border-white/15 text-white/75 hover:text-[#F6B89A] hover:bg-white/10 transition-all cursor-pointer"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </aside>

        {/* ── WORKSPACE CONTENT ── */}
        <main className="flex-1 tiranga-bg text-[#1B2440] px-8 py-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <Outlet context={{ refreshPendingGrading: fetchPendingGrading }} />
          </div>
        </main>
      </div>

      {twoFactorOpen && <TwoFactorModal onClose={() => setTwoFactorOpen(false)} />}
    </div>
  );
}
