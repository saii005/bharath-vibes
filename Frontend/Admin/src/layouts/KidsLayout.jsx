import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Star, LogOut, Camera } from 'lucide-react';
import { KID_NAV } from '../constants/navConfig';
import { useAuth } from '../context/AuthContext';
import axiosClient, { uploadMediaFile } from '../api/axiosClient';
import AvatarBadge from '../components/AvatarBadge';
import AshokaChakra from '../components/AshokaChakra';

const MotionDiv = motion.div;

function ConfettiParticle({ x, color, drift = 0 }) {
  return (
    <MotionDiv
      className="absolute w-3 h-3 rounded-full pointer-events-none"
      style={{ background: color, left: `${x}%`, top: '50%' }}
      initial={{ y: 0, opacity: 1, scale: 1 }}
      animate={{ y: [-20, 180], opacity: [1, 1, 0], scale: [1, 1.2, 0.5], x: [0, drift] }}
      transition={{ duration: 1.8, ease: 'easeOut' }}
    />
  );
}

const NAV_EMOJIS = { Learn: '🚀', 'My Rewards': '🏆', 'Ask Teacher': '💬' };
const NAV_DESCRIPTIONS = {
  Learn: 'Explore lessons & quizzes',
  'My Rewards': 'Stars, XP & badges',
  'Ask Teacher': 'Chat & get help'
};

export default function KidsLayout() {
  const { user, logout, updateUserAvatar } = useAuth();
  const [stats, setStats] = useState({
    stars: user?.gamification?.stars ?? 0,
    xp: user?.gamification?.xp ?? 0,
    avatarUrl: user?.avatarUrl || user?.gamification?.avatarUrl || '/avatars/default.png'
  });
  const [showConfetti, setShowConfetti] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/kids/rewards');
      if (data) {
        setStats({
          stars: data.stars ?? 0,
          xp: data.xp ?? 0,
          avatarUrl: data.avatarUrl || '/avatars/default.png'
        });
      }
    } catch {
      // Keep existing stats
    }
  }, []);

  useEffect(() => {
    let active = true;
    axiosClient.get('/kids/rewards').then(({ data }) => {
      if (active && data) {
        setStats({
          stars: data.stars ?? 0,
          xp: data.xp ?? 0,
          avatarUrl: data.avatarUrl || '/avatars/default.png'
        });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const data = await uploadMediaFile('avatar', file);
      if (data?.url) {
        setStats((prev) => ({ ...prev, avatarUrl: data.url }));
        updateUserAvatar(data.url);
      }
    } catch {
      // Ignore error
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const celebrate = () => {
    setShowConfetti(true);
    fetchStats();
    setTimeout(() => setShowConfetti(false), 2000);
  };

  const confettiColors = ['#E8946F', '#FFFAF1', '#3F8F5E', '#1B2440', '#D9A93A', '#3F8F5E'];

  return (
    <div className="min-h-screen tiranga-bg text-[#1B2440] flex flex-col">
      {/* Top Editorial Accent Ribbon */}
      <div className="tiranga-ribbon sticky top-0 z-30" />

      {/* ── HEADER ── */}
      <header className="sticky top-[4px] z-20 tiranga-glass border-b border-[#1B2440]/10">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-5 py-3.5">
          {/* Avatar + name */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              title="Click to upload your explorer avatar"
              className="relative group cursor-pointer"
            >
              <AvatarBadge
                src={stats.avatarUrl}
                name={user?.name || 'Explorer'}
                className="w-12 h-12 rounded-2xl ring-2 ring-[#E8946F] shadow-sm"
                textSize="text-lg"
              />
              <span className="absolute inset-0 rounded-2xl bg-[#1B2440]/65 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                <Camera size={16} />
              </span>
              {uploadingAvatar && (
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#E8946F] animate-ping" />
              )}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <div>
              <div className="flex items-center gap-2">
                <AshokaChakra size={16} color="#1B2440" />
                <span className="font-hand text-base font-bold text-[#3F8F5E]">
                  Bharath Vibes Student Studio
                </span>
              </div>
              <p className="font-editorial text-xl font-black text-[#1B2440] leading-tight">
                Hi, {user?.name || 'Explorer'}! 👋
              </p>
            </div>
          </div>

          {/* Stats + logout */}
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 rounded-2xl bg-[#E8946F]/18 border border-[#E8946F]/45 px-3.5 py-1.5 text-sm font-black text-[#1B2440]">
              <Star size={16} className="fill-[#E8946F] text-[#E8946F]" />
              {stats.stars}
            </span>
            <span className="flex items-center gap-1.5 rounded-2xl bg-[#3F8F5E]/14 border border-[#3F8F5E]/35 px-3.5 py-1.5 text-sm font-black text-[#2F6F48]">
              <Sparkles size={16} />
              {stats.xp} XP
            </span>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-2.5 rounded-2xl bg-[#FFFAF1] border border-[#1B2440]/15 text-[#5B627A] hover:text-[#1B2440] hover:border-[#E8946F] transition-all cursor-pointer"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* ── NAV CARDS ── */}
      <nav className="max-w-5xl w-full mx-auto grid grid-cols-3 gap-4 px-5 pt-6">
        {KID_NAV.map((item, idx) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group relative flex flex-col items-center gap-2.5 rounded-[24px] py-5 px-4 font-bold transition-all duration-300 overflow-hidden card-hover ${
                isActive
                  ? 'bg-[#1B2440] text-[#FBF4E8] glow-navy border border-[#1B2440]'
                  : 'tiranga-card text-[#1B2440] hover:border-[#E8946F]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{
                    background: idx === 0 ? '#E8946F' : idx === 1 ? '#D9A93A' : '#3F8F5E'
                  }}
                />
                <div className={`text-3xl transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>
                  {NAV_EMOJIS[item.label] || '✨'}
                </div>
                <div className="text-center">
                  <span className={`font-editorial text-base font-black block ${isActive ? 'text-[#FBF4E8]' : 'text-[#1B2440]'}`}>
                    {item.label}
                  </span>
                  <span className={`text-[11px] font-medium hidden sm:block ${isActive ? 'text-[#FBF4E8]/75' : 'text-[#5B627A]'}`}>
                    {NAV_DESCRIPTIONS[item.label] || ''}
                  </span>
                </div>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── MAIN CONTENT ── */}
      <main className="max-w-5xl w-full mx-auto px-5 py-6 flex-1">
        <Outlet context={{ celebrate, refreshStats: fetchStats }} />
      </main>

      {/* ── TIRANGA CONFETTI ── */}
      <AnimatePresence>
        {showConfetti && (
          <MotionDiv
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <MotionDiv
              className="absolute inset-0 flex items-center justify-center text-8xl"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.2, 1], opacity: [0, 1, 1] }}
              exit={{ scale: 1.3, opacity: 0 }}
              transition={{ duration: 0.5 }}
            >
              🎉
            </MotionDiv>
            {confettiColors.map((color, i) => (
              <ConfettiParticle key={i} x={15 + i * 14} color={color} drift={(i % 2 === 0 ? 1 : -1) * (20 + i * 10)} />
            ))}
          </MotionDiv>
        )}
      </AnimatePresence>
    </div>
  );
}
