import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Clock, ShieldCheck, Moon, Sun, AlertCircle, Shield } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function ScreenTime() {
  const { activeChild, refreshChildren } = useOutletContext() || {};
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [lockHour, setLockHour] = useState('20:00');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [prevId, setPrevId] = useState(activeChild?._id);
  if (activeChild?._id !== prevId) {
    setPrevId(activeChild?._id);
    setDailyMinutes(activeChild?.parentalControls?.dailyTimeLimitMinutes ?? 60);
    setLockHour(activeChild?.parentalControls?.lockAfterHour || '20:00');
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeChild?._id) return;

    try {
      setSaving(true);
      setError('');
      setMessage('');
      await axiosClient.patch(`/parents/children/${activeChild._id}/controls`, {
        dailyTimeLimitMinutes: Number(dailyMinutes),
        lockAfterHour: lockHour
      });
      setMessage('Screen time controls updated successfully!');
      refreshChildren?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update controls.');
    } finally {
      setSaving(false);
    }
  };

  if (!activeChild) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="tiranga-card rounded-3xl p-14 text-center max-w-md w-full">
          <div className="text-6xl mb-4">⏱️</div>
          <h3 className="text-xl font-black text-[#1B2440]">No Child Selected</h3>
          <p className="text-sm text-slate-500 mt-2">Please select a student from the top menu.</p>
        </div>
      </div>
    );
  }

  const presetMinutes = [30, 45, 60, 90, 120, 180];
  const presetHours = ['18:00', '19:00', '20:00', '21:00', '22:00'];

  const [lockHH] = lockHour.split(':').map(Number);
  const lockAngleDeg = (lockHH / 24) * 360 - 90;
  const lockRad = (lockAngleDeg * Math.PI) / 180;
  const cx = 60, cy = 60, r = 46;
  const handX = cx + r * Math.cos(lockRad);
  const handY = cy + r * Math.sin(lockRad);

  const totalBlocks = 16;
  const usedBlocks = Math.round((dailyMinutes / 240) * totalBlocks);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="relative overflow-hidden tiranga-hero-bg rounded-3xl p-6 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#D96B38] flex items-center justify-center shadow-md">
            <Clock size={26} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Parental Screen Time Controls</h1>
            <p className="text-sm text-white/80 mt-0.5">
              Configure learning boundaries for <span className="font-bold text-[#D96B38]">{activeChild.name}</span>
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#2F6F48]/12 border border-[#2F6F48]/30 text-[#2F6F48] text-sm font-bold">
          <ShieldCheck size={18} className="shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#D96B38]/15 border border-[#D96B38]/40 text-[#9a4600] text-sm font-bold">
          <AlertCircle size={18} className="shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="tiranga-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#D96B38]/15 flex items-center justify-center">
              <Sun size={20} className="text-[#D96B38]" />
            </div>
            <div className="flex-1">
              <h2 className="text-base font-black text-[#1B2440]">Daily Learning Limit</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                When {activeChild.name} reaches this limit, lessons pause automatically
              </p>
            </div>
            <span className="text-sm font-black text-[#1B2440] bg-[#1B2440]/8 px-4 py-1.5 rounded-full">
              {dailyMinutes}m / day
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-slate-500 font-medium">Time usage bar (each block = 15 min)</p>
            <div className="flex gap-1 items-end h-10">
              {Array.from({ length: totalBlocks }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm transition-all duration-300"
                  style={{
                    height: `${40 + (i < usedBlocks ? 8 : 0)}%`,
                    background:
                      i < usedBlocks
                        ? usedBlocks >= totalBlocks * 0.8
                          ? '#D96B38'
                          : '#2F6F48'
                        : '#e2e8f0'
                  }}
                />
              ))}
            </div>
          </div>

          <div className="relative">
            <input
              type="range"
              min="15"
              max="240"
              step="15"
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="w-full h-2 cursor-pointer appearance-none rounded-full outline-none"
              style={{
                background: `linear-gradient(to right, #D96B38 ${((dailyMinutes - 15) / (240 - 15)) * 100}%, #e2e8f0 ${((dailyMinutes - 15) / (240 - 15)) * 100}%)`
              }}
            />
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {presetMinutes.map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setDailyMinutes(m)}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  dailyMinutes === m
                    ? 'bg-[#1B2440] text-white border-[#1B2440]'
                    : 'bg-white text-[#1B2440] border-[#1B2440]/15 hover:border-[#D96B38]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#1B2440]/10 flex items-center justify-center">
              <Moon size={20} className="text-[#1B2440]" />
            </div>
            <div className="flex-1">
              <h2 className="text-base font-black text-[#1B2440]">Bedtime Lockout Schedule</h2>
              <p className="text-xs text-slate-500 mt-0.5">Lessons cannot be accessed after this hour until morning</p>
            </div>
            <span className="text-sm font-black text-[#b85600] bg-[#D96B38]/15 px-4 py-1.5 rounded-full border border-[#D96B38]/40">
              Locks at {lockHour}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="shrink-0">
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="56" fill="#fffcf7" stroke="#1B2440" strokeOpacity="0.2" strokeWidth="2" />
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = ((i / 24) * 360 - 90) * (Math.PI / 180);
                  const isMajor = i % 6 === 0;
                  const r1 = isMajor ? 44 : 47;
                  const r2 = 52;
                  return (
                    <line
                      key={i}
                      x1={60 + r1 * Math.cos(angle)}
                      y1={60 + r1 * Math.sin(angle)}
                      x2={60 + r2 * Math.cos(angle)}
                      y2={60 + r2 * Math.sin(angle)}
                      stroke={isMajor ? '#1B2440' : '#cbd5e1'}
                      strokeWidth={isMajor ? 2 : 1}
                    />
                  );
                })}
                <circle
                  cx="60"
                  cy="60"
                  r="38"
                  fill="none"
                  stroke="#D96B38"
                  strokeWidth="12"
                  opacity="0.2"
                  strokeDasharray={`${(lockHH / 24) * 2 * Math.PI * 38} ${2 * Math.PI * 38}`}
                  strokeDashoffset={`${(1 / 4) * 2 * Math.PI * 38}`}
                />
                <line x1="60" y1="60" x2={handX} y2={handY} stroke="#1B2440" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="60" cy="60" r="4" fill="#2F6F48" />
                <text x="60" y="78" textAnchor="middle" fontSize="10" fill="#D96B38" fontWeight="bold">🔒</text>
              </svg>
            </div>

            <div className="flex-1 space-y-4 w-full">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {presetHours.map((h) => (
                  <button
                    type="button"
                    key={h}
                    onClick={() => setLockHour(h)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold transition border text-center cursor-pointer ${
                      lockHour === h
                        ? 'bg-[#1B2440] text-white border-[#1B2440]'
                        : 'bg-white text-[#1B2440] border-[#1B2440]/15 hover:border-[#D96B38]'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 font-medium shrink-0">Custom time:</span>
                <input
                  type="time"
                  value={lockHour}
                  onChange={(e) => setLockHour(e.target.value)}
                  className="flex-1 px-3 py-2 border border-[#1B2440]/15 rounded-xl text-sm font-bold text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-5 border-l-4 border-l-[#2F6F48] space-y-3">
          <h3 className="text-sm font-black text-[#1B2440] flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#2F6F48]" /> Current Settings Summary
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#D96B38]/10 rounded-2xl p-3.5 space-y-0.5">
              <p className="text-[11px] text-[#b85600] font-bold uppercase tracking-wide">Daily Limit</p>
              <p className="text-lg font-black text-[#1B2440]">{dailyMinutes} min</p>
            </div>
            <div className="bg-[#2F6F48]/10 rounded-2xl p-3.5 space-y-0.5">
              <p className="text-[11px] text-[#2F6F48] font-bold uppercase tracking-wide">Bedtime Lock</p>
              <p className="text-lg font-black text-[#1B2440]">{lockHour}</p>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-[#1B2440] hover:bg-[#141A30] text-white font-black text-sm rounded-2xl transition glow-navy flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
        >
          <Shield size={18} className={saving ? 'animate-pulse' : ''} />
          {saving ? 'Saving Changes...' : 'Save Screen Time Rules'}
        </button>
      </form>

      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #1B2440;
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,128,0.4);
        }
        input[type="range"]::-moz-range-thumb {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #1B2440;
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,128,0.4);
        }
      `}</style>
    </div>
  );
}
