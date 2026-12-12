import React, { useState, useEffect } from 'react';
import { Users, BookOpen, Award, TrendingUp, PieChart, Sparkles, CheckCircle2, ArrowUpRight, Zap } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import AshokaChakra from '../../components/AshokaChakra';

export default function CohortAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        setLoading(true);
        const res = await axiosClient.get('/teacher/analytics');
        setData(res.data);
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <AshokaChakra size={44} color="#1B2440" fast />
        <p className="text-xs font-bold text-[#1B2440]">Computing cohort intelligence...</p>
      </div>
    );
  }

  const totalCourses = data?.totalCourses || 0;
  const totalStudents = data?.totalStudents || 0;
  const totalSubmissions = data?.totalSubmissions || 0;
  const avgScore = data?.avgScore || 0;
  const courses = data?.courses || [];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl tiranga-hero-bg p-8 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#D96B38] text-white">
              <Sparkles size={13} /> Platform Insights
            </span>
            <h1 className="text-3xl font-black tracking-tight text-white">Cohort &amp; Course Analytics</h1>
            <p className="text-xs text-white/80 max-w-xl">
              Track real-time student participation, academic milestones, average test benchmarks, and curriculum reach.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-white bg-[#2F6F48] px-4 py-2 rounded-2xl flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              Live Telemetry
            </span>
          </div>
        </div>
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="tiranga-card rounded-3xl p-6 group card-hover border-t-4 border-t-[#D96B38]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Active Courses</span>
            <div className="w-10 h-10 rounded-2xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center group-hover:scale-110 transition">
              <BookOpen size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">{totalCourses}</p>
          <div className="flex items-center gap-1 text-xs text-[#2F6F48] font-bold mt-2">
            <TrendingUp size={14} /> Full curriculum catalog
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 group card-hover border-t-4 border-t-[#2F6F48]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Total Learners</span>
            <div className="w-10 h-10 rounded-2xl bg-[#2F6F48]/12 text-[#2F6F48] flex items-center justify-center group-hover:scale-110 transition">
              <Users size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">{totalStudents}</p>
          <div className="flex items-center gap-1 text-xs text-[#1B2440] font-bold mt-2">
            <Zap size={14} className="text-[#D96B38]" /> Active cohort learners
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 group card-hover border-t-4 border-t-[#D96B38]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Submissions</span>
            <div className="w-10 h-10 rounded-2xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center group-hover:scale-110 transition">
              <Award size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">{totalSubmissions}</p>
          <div className="flex items-center gap-1 text-xs text-[#b85600] font-bold mt-2">
            <CheckCircle2 size={14} /> Assessments completed
          </div>
        </div>

        <div className="tiranga-card rounded-3xl p-6 group card-hover border-t-4 border-t-[#1B2440]">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Cohort Benchmark</span>
            <div className="w-10 h-10 rounded-2xl bg-[#1B2440]/10 text-[#1B2440] flex items-center justify-center group-hover:scale-110 transition">
              <PieChart size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-[#1B2440]">{avgScore}%</p>
          <div className="w-full bg-slate-100 h-2.5 rounded-full mt-3 overflow-hidden">
            <div className="tiranga-ribbon h-full rounded-full transition-all duration-700" style={{ width: `${avgScore}%` }} />
          </div>
        </div>
      </div>

      {/* Course Distribution Table */}
      <div className="tiranga-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
              <BookOpen size={20} className="text-[#D96B38]" /> Course Distribution &amp; Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Overview of active curriculum modules and tier classifications</p>
          </div>

          <span className="text-xs font-bold text-[#1B2440] bg-[#1B2440]/8 px-3 py-1 rounded-full">
            {courses.length} courses cataloged
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1B2440]/10 text-[#1B2440] font-black uppercase tracking-wider">
                <th className="pb-3.5 px-4">Course Title</th>
                <th className="pb-3.5 px-4">Difficulty Level</th>
                <th className="pb-3.5 px-4">Curriculum Scope</th>
                <th className="pb-3.5 px-4">Publish State</th>
                <th className="pb-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {courses.length > 0 ? (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-[#D96B38]/5 transition-colors">
                    <td className="py-4 px-4 font-bold text-[#1B2440] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#D96B38]" />
                      {c.title}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`font-black px-2.5 py-1 rounded-lg uppercase text-[10px] border ${
                          c.level === 'beginner'
                            ? 'bg-[#2F6F48]/12 text-[#2F6F48] border-[#2F6F48]/30'
                            : c.level === 'intermediate'
                            ? 'bg-[#D96B38]/15 text-[#b85600] border-[#D96B38]/40'
                            : 'bg-[#1B2440]/10 text-[#1B2440] border-[#1B2440]/25'
                        }`}
                      >
                        {c.level}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 font-bold">{c.modulesCount} Learning Modules</td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 bg-[#2F6F48]/12 text-[#2F6F48] font-bold px-3 py-1 rounded-full border border-[#2F6F48]/30">
                        <CheckCircle2 size={13} /> Published
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="text-xs font-bold text-[#1B2440] hover:text-[#D96B38] flex items-center justify-end gap-1 cursor-pointer">
                        View Matrix <ArrowUpRight size={13} />
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    No active courses found. Create courses in the Curriculum Builder to generate analytics.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
