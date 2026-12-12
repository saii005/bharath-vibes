import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Star, Sparkles, Trophy, Flame, Lock, Camera } from 'lucide-react';
import axiosClient, { uploadMediaFile } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import AvatarBadge from '../../components/AvatarBadge';
import AshokaChakra from '../../components/AshokaChakra';

export default function Rewards() {
  const { refreshStats } = useOutletContext() || {};
  const { updateUserAvatar } = useAuth();
  const [data, setData] = useState({ stars: 0, xp: 0, badges: [] });
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    async function loadRewards() {
      try {
        setLoading(true);
        const res = await axiosClient.get('/kids/rewards');
        if (res.data) {
          setData(res.data);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    loadRewards();
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const res = await uploadMediaFile('avatar', file);
      if (res?.url) {
        setData((prev) => ({ ...prev, avatarUrl: res.url }));
        updateUserAvatar(res.url);
        refreshStats?.();
      }
    } catch {
      // Ignore error
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const stars = data.stars || 0;
  const xp = data.xp || 0;
  const level = Math.floor(xp / 50) + 1;
  const currentLevelBaseXP = (level - 1) * 50;
  const nextLevelXP = level * 50;
  const levelProgress = Math.min(100, Math.round(((xp - currentLevelBaseXP) / 50) * 100));

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <AshokaChakra size={48} color="#1B2440" fast />
        <p className="text-[#1B2440] text-sm font-bold tracking-wider">Loading your rewards…</p>
      </div>
    );
  }

  const defaultBadges = [
    { id: 'first_step', name: 'First Adventure', icon: '🌟', description: 'Joined Bharath Vibes', unlocked: true },
    { id: 'star_collector', name: 'Star Collector', icon: '⭐', description: 'Earned 5+ stars', unlocked: stars >= 5 },
    { id: 'xp_master', name: 'Knowledge Seeker', icon: '🏆', description: 'Reached 50+ XP', unlocked: xp >= 50 },
    { id: 'quiz_ace', name: 'Quiz Ace', icon: '🎯', description: 'Scored 100% on a quiz', unlocked: stars >= 1 }
  ];
  const badges = data.badges && data.badges.length > 0 ? data.badges : defaultBadges;

  return (
    <div className="space-y-8">
      {/* ── Level Banner ── */}
      <div className="rounded-3xl overflow-hidden relative tiranga-hero-bg text-white shadow-xl">
        <div className="h-1.5 tiranga-ribbon" />
        <div className="p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="Change your explorer avatar"
              className="relative group w-20 h-20 rounded-3xl overflow-hidden shrink-0 cursor-pointer border-2 border-[#D96B38] shadow-lg"
            >
              <AvatarBadge src={data.avatarUrl} name="Explorer" className="w-full h-full rounded-3xl" textSize="text-2xl" />
              <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-[10px] font-bold gap-1">
                <Camera size={16} />
                {uploadingAvatar ? 'Saving…' : 'Change'}
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-0.5 rounded-full bg-[#D96B38] text-white">
                  Rank {level}
                </span>
                <span className="text-xs text-white/85 font-semibold flex items-center gap-1">
                  <Flame size={13} className="text-[#D96B38]" /> Active Learner
                </span>
              </div>
              <h1 className="text-3xl font-black text-white mt-1">Level {level} Explorer</h1>
              <p className="text-xs text-white/75 mt-0.5 font-medium">
                Keep learning to unlock master badges! Click avatar to customize.
              </p>
            </div>
          </div>

          <div className="w-full md:w-80 rounded-2xl p-4 bg-white/10 border border-white/20 backdrop-blur-md">
            <div className="flex justify-between text-xs font-bold text-white/90 mb-2">
              <span>{xp} XP</span>
              <span>Level {level + 1} → {nextLevelXP} XP</span>
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden bg-black/30">
              <div
                className="h-full rounded-full tiranga-ribbon transition-all duration-700"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-white/80 mt-2 text-right">{nextLevelXP - xp} XP to next level 🚀</p>
          </div>
        </div>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="tiranga-card rounded-3xl p-6 flex items-center gap-4 card-hover border-t-4 border-t-[#D96B38]">
          <div className="w-14 h-14 rounded-2xl bg-[#D96B38]/15 border border-[#D96B38]/30 flex items-center justify-center shrink-0">
            <Star size={28} className="fill-[#D96B38] text-[#D96B38]" />
          </div>
          <div>
            <p className="text-3xl font-black text-[#1B2440]">{stars}</p>
            <p className="text-xs font-bold text-[#b85600] uppercase tracking-wider">Golden Stars</p>
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 flex items-center gap-4 card-hover border-t-4 border-t-[#1B2440]">
          <div className="w-14 h-14 rounded-2xl bg-[#1B2440]/10 border border-[#1B2440]/20 flex items-center justify-center shrink-0">
            <Sparkles size={28} className="text-[#1B2440]" />
          </div>
          <div>
            <p className="text-3xl font-black text-[#1B2440]">{xp}</p>
            <p className="text-xs font-bold text-[#1B2440]/70 uppercase tracking-wider">Total XP Earned</p>
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 flex items-center gap-4 card-hover border-t-4 border-t-[#2F6F48]">
          <div className="w-14 h-14 rounded-2xl bg-[#2F6F48]/12 border border-[#2F6F48]/30 flex items-center justify-center shrink-0">
            <Trophy size={28} className="text-[#2F6F48]" />
          </div>
          <div>
            <p className="text-3xl font-black text-[#1B2440]">
              {badges.filter((b) => b.unlocked).length} / {badges.length}
            </p>
            <p className="text-xs font-bold text-[#2F6F48] uppercase tracking-wider">Badges Unlocked</p>
          </div>
        </div>
      </div>

      {/* ── Badges Showcase Grid ── */}
      <div className="tiranga-card rounded-3xl p-6 space-y-5">
        <h2 className="text-xl font-black text-[#1B2440] flex items-center gap-2">
          <Trophy className="text-[#D96B38]" size={22} /> Badge Collection
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-5 rounded-3xl flex flex-col items-center text-center relative transition-all duration-300 border ${
                badge.unlocked
                  ? 'bg-gradient-to-b from-[#D96B38]/10 via-white to-[#2F6F48]/10 border-[#D96B38]/40 hover:scale-105 shadow-sm'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-3 ${
                  badge.unlocked
                    ? 'bg-white border-2 border-[#D96B38] shadow-sm float'
                    : 'bg-slate-200 border border-slate-300'
                }`}
              >
                {badge.unlocked ? badge.icon : <Lock size={20} className="text-slate-500" />}
              </div>

              <h3 className={`font-bold text-sm ${badge.unlocked ? 'text-[#1B2440]' : 'text-slate-500'}`}>
                {badge.name}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">{badge.description}</p>

              <span
                className={`mt-3 text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full ${
                  badge.unlocked
                    ? 'bg-[#2F6F48] text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {badge.unlocked ? '✓ Unlocked' : 'Locked'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
