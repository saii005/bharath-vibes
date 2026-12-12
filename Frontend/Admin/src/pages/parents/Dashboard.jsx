import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { Clock, Star, BookOpen, ChevronRight, CheckCircle2, GraduationCap, Check, Sparkles, Moon } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import AvatarBadge from '../../components/AvatarBadge';

export default function Dashboard() {
  const { activeChild } = useOutletContext() || {};
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(false);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);
  const [enrollSuccessMsg, setEnrollSuccessMsg] = useState('');

  const loadProgress = (childId) => {
    if (!childId) return;
    axiosClient.get(`/parents/children/${childId}/progress`).then(({ data }) => {
      setProgress(Array.isArray(data) ? data : []);
    }).catch(() => {});
  };

  useEffect(() => {
    let active = true;
    if (activeChild?._id) {
      axiosClient.get(`/parents/children/${activeChild._id}/progress`).then(({ data }) => {
        if (active) {
          setProgress(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      }).catch(() => {
        if (active) setLoading(false);
      });
    }
    axiosClient.get('/parents/available-courses').then(({ data }) => {
      if (active && Array.isArray(data)) {
        setAvailableCourses(data);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [activeChild?._id]);

  const handleEnroll = async (courseId) => {
    if (!activeChild?._id || enrollingCourseId) return;
    setEnrollingCourseId(courseId);
    setEnrollSuccessMsg('');
    try {
      await axiosClient.post(`/parents/children/${activeChild._id}/enroll`, { courseId });
      setEnrollSuccessMsg('Course successfully enrolled!');
      loadProgress(activeChild._id);
      setTimeout(() => setEnrollSuccessMsg(''), 3000);
    } catch {
      // Handle error
    } finally {
      setEnrollingCourseId(null);
    }
  };

  if (!activeChild) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="tiranga-card rounded-3xl p-14 text-center max-w-md w-full border border-[#D96B38]/30">
          <div className="text-6xl mb-4">👨‍👩‍👧</div>
          <h3 className="text-xl font-black text-[#1B2440]">No Child Selected</h3>
          <p className="text-sm text-slate-500 mt-2">
            Register or link a student account from the header to view progress.
          </p>
        </div>
      </div>
    );
  }

  const screenTimeLimit = activeChild.parentalControls?.dailyTimeLimitMinutes || 60;
  const lockHour = activeChild.parentalControls?.lockAfterHour || '20:00';
  const totalStars = activeChild.gamification?.stars || 0;
  const totalXP = activeChild.gamification?.xp || 0;

  let totalLessonsCompleted = 0;
  progress.forEach((p) => {
    p.lessonProgress?.forEach((lp) => {
      if (lp.isComplete) totalLessonsCompleted++;
    });
  });

  const screenTimeToday = progress.reduce((acc, p) => acc + (p.totalScreenTimeMinutesToday || 0), 0);
  const enrolledCourseIds = new Set(progress.map((p) => p.course?._id || p.course));
  const screenPct = Math.min(100, Math.round((screenTimeToday / screenTimeLimit) * 100));
  const screenColor = screenTimeToday >= screenTimeLimit ? '#D96B38' : '#2F6F48';

  return (
    <div className="space-y-8">
      {enrollSuccessMsg && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#2F6F48] text-white text-sm font-bold glow-green">
          <CheckCircle2 size={18} className="shrink-0" />
          {enrollSuccessMsg}
        </div>
      )}

      {/* Welcome Banner */}
      <div className="relative overflow-hidden tiranga-hero-bg rounded-3xl p-6 md:p-8 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl ring-4 ring-[#D96B38] overflow-hidden bg-white">
                <AvatarBadge
                  src={activeChild.gamification?.avatarUrl}
                  name={activeChild.name}
                  className="w-full h-full rounded-2xl"
                  textSize="text-2xl"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#D96B38] rounded-full flex items-center justify-center shadow-md">
                <Star size={12} className="text-white fill-white" />
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-[#D96B38] uppercase tracking-widest">Learning Journey</span>
              <h1 className="text-2xl md:text-3xl font-black text-white mt-0.5">{activeChild.name}</h1>
              <p className="text-sm text-white/80 mt-1">Track milestones, curriculum progress &amp; achievements</p>
            </div>
          </div>

          <Link
            to="/parents/screen-time"
            className="shrink-0 flex items-center gap-2 px-6 py-3 bg-[#D96B38] hover:bg-[#e88420] text-white font-bold text-sm rounded-2xl transition shadow-lg"
          >
            <Clock size={16} /> Manage Screen Time
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="tiranga-card rounded-3xl p-5 space-y-3 border-t-4 border-t-[#D96B38]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Screen Time</span>
            <div className="w-9 h-9 rounded-xl bg-[#D96B38]/15 flex items-center justify-center">
              <Clock size={16} className="text-[#D96B38]" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#1B2440]">{screenTimeToday}m</p>
          <div className="space-y-1">
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${screenPct}%`, background: screenColor }} />
            </div>
            <p className="text-[11px] text-slate-500">of {screenTimeLimit}m daily limit</p>
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-5 space-y-3 border-t-4 border-t-[#1B2440]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bedtime Lock</span>
            <div className="w-9 h-9 rounded-xl bg-[#1B2440]/10 flex items-center justify-center">
              <Moon size={16} className="text-[#1B2440]" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#1B2440]">{lockHour}</p>
          <p className="text-[11px] text-slate-500">Access locks automatically at night</p>
        </div>

        <div className="tiranga-card rounded-3xl p-5 space-y-3 border-t-4 border-t-[#D96B38]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Stars &amp; XP</span>
            <div className="w-9 h-9 rounded-xl bg-[#D96B38]/15 flex items-center justify-center">
              <Sparkles size={16} className="text-[#D96B38]" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#1B2440]">
            ⭐ {totalStars} <span className="text-slate-300 font-light">·</span> ⚡ {totalXP}
          </p>
          <p className="text-[11px] text-slate-500">Level {Math.floor(totalXP / 50) + 1} Explorer</p>
        </div>

        <div className="tiranga-card rounded-3xl p-5 space-y-3 border-t-4 border-t-[#2F6F48]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Completed</span>
            <div className="w-9 h-9 rounded-xl bg-[#2F6F48]/12 flex items-center justify-center">
              <CheckCircle2 size={16} className="text-[#2F6F48]" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#1B2440]">{totalLessonsCompleted}</p>
          <p className="text-[11px] text-slate-500">Lessons milestones achieved</p>
        </div>
      </div>

      {/* Enrolled Courses Progress */}
      <div className="tiranga-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
            <BookOpen size={20} className="text-[#D96B38]" /> Enrolled Course Progress
          </h2>
          <Link to="/parents/gradebook" className="text-xs font-bold text-[#1B2440] hover:text-[#D96B38] flex items-center gap-1 transition">
            View Gradebook <ChevronRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-8 h-8 border-2 border-[#D96B38] border-t-[#1B2440] rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Loading progress...</p>
          </div>
        ) : progress.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {progress.map((p) => {
              const doneCount = p.lessonProgress?.filter((l) => l.isComplete).length || 0;
              const totalCount = p.lessonProgress?.length || 0;
              const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
              const subCount = p.submissions?.length || 0;
              return (
                <div key={p._id} className="p-5 rounded-2xl border border-[#1B2440]/12 bg-white space-y-3 card-hover">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-[#1B2440] bg-[#1B2440]/8 px-2.5 py-0.5 rounded-full">
                      {p.course?.level || 'Course'}
                    </span>
                    <span className="text-[11px] font-bold text-[#2F6F48]">{doneCount}/{totalCount} Lessons</span>
                  </div>
                  <h3 className="font-bold text-[#1B2440]">{p.course?.title || 'Enrolled Course'}</h3>
                  <div className="space-y-1">
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="h-full rounded-full tiranga-ribbon transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] text-slate-500">{pct}% complete</p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>📝 {subCount} Quizzes completed</span>
                    <span>Last active: {new Date(p.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 bg-[#D96B38]/5 rounded-2xl border border-dashed border-[#D96B38]/40">
            <div className="text-4xl mb-2">📚</div>
            <p className="text-sm font-semibold text-[#1B2440]">No active courses yet</p>
            <p className="text-xs text-slate-500 mt-1">Explore available courses below and enroll {activeChild.name}!</p>
          </div>
        )}
      </div>

      {/* Available Courses Catalog */}
      <div className="tiranga-card rounded-3xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
            <GraduationCap size={20} className="text-[#2F6F48]" /> Available Courses &amp; Cohorts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Enroll {activeChild.name} into teacher-led courses</p>
        </div>

        {availableCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableCourses.map((c) => {
              const isEnrolled = enrolledCourseIds.has(c._id);
              const lessonCount = c.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) || 0;
              return (
                <div
                  key={c._id}
                  className={`rounded-2xl border flex flex-col justify-between transition-all card-hover ${
                    isEnrolled
                      ? 'border-[#2F6F48]/40 bg-[#2F6F48]/5'
                      : 'border-[#1B2440]/12 bg-white hover:border-[#D96B38]'
                  }`}
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-[#b85600] bg-[#D96B38]/15 px-2.5 py-0.5 rounded-full">
                        {c.program || 'Curriculum'}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">{c.level || 'All Levels'}</span>
                    </div>
                    <h3 className="font-bold text-[#1B2440] text-sm leading-snug">{c.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {c.description || 'Interactive learning track with lessons and real-time assessments.'}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>📖 {lessonCount} Lessons</span>
                      {c.teacher?.name && <span>👨‍🏫 {c.teacher.name}</span>}
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    {isEnrolled ? (
                      <div className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-[#2F6F48] bg-[#2F6F48]/12 rounded-xl border border-[#2F6F48]/30">
                        <Check size={14} /> Enrolled &amp; Active
                      </div>
                    ) : (
                      <button
                        onClick={() => handleEnroll(c._id)}
                        disabled={enrollingCourseId === c._id}
                        className="w-full py-2.5 bg-[#1B2440] hover:bg-[#141A30] text-white font-bold text-xs rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        {enrollingCourseId === c._id ? 'Enrolling...' : `Enroll ${activeChild.name}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <div className="text-4xl mb-2">🎓</div>
            <p className="text-sm text-slate-500">No courses published yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
