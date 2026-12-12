import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BookOpenCheck, CheckCircle2, XCircle, Clock, Download } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function Gradebook() {
  const { activeChild } = useOutletContext() || {};
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeCourse, setActiveCourse] = useState('all');
  const [downloadingReport, setDownloadingReport] = useState(false);

  const handleDownloadReportCard = async () => {
    if (!activeChild?._id || downloadingReport) return;
    setDownloadingReport(true);
    try {
      const res = await axiosClient.get(`/parents/children/${activeChild._id}/report-card`, {
        responseType: 'blob'
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `Report_Card_${activeChild.name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      // Ignore error
    } finally {
      setDownloadingReport(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (activeChild?._id) {
      axiosClient.get(`/parents/children/${activeChild._id}/gradebook`).then(({ data }) => {
        if (active) {
          setGrades(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      }).catch(() => {
        if (active) setLoading(false);
      });
    }
    return () => { active = false; };
  }, [activeChild?._id]);

  if (!activeChild) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="tiranga-card rounded-3xl p-14 text-center max-w-md w-full">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-xl font-black text-[#1B2440]">No Child Selected</h3>
          <p className="text-sm text-slate-500 mt-2">Select a student from the top dropdown to view grades.</p>
        </div>
      </div>
    );
  }

  const scores = grades.filter((g) => typeof g.score === 'number').map((g) => g.score);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const passCount = grades.filter((g) => (g.score || 0) >= (g.passScore || 60)).length;

  const courses = ['all', ...Array.from(new Set(grades.map((g) => g.course).filter(Boolean)))];
  const filtered = activeCourse === 'all' ? grades : grades.filter((g) => g.course === activeCourse);

  const getScoreColor = (score, passScore = 60) => {
    if (score === null || score === undefined) return { text: '#b85600', bg: '#fff3e6', border: '#D96B38' };
    if (score >= passScore) return { text: '#2F6F48', bg: '#e9f7e7', border: '#2F6F48' };
    return { text: '#b85600', bg: '#fff3e6', border: '#D96B38' };
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden tiranga-hero-bg rounded-3xl p-6 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#D96B38] flex items-center justify-center shadow-md">
              <BookOpenCheck size={26} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">{activeChild.name}'s Academic Gradebook</h1>
              <p className="text-sm text-white/80 mt-0.5">Complete record of quizzes, assessments &amp; teacher feedback</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-4 py-2 border border-white/25 text-center">
              <p className="text-xs text-white/80">Avg Score</p>
              <p className="text-2xl font-black text-white">{avgScore}%</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-4 py-2 border border-white/25 text-center">
              <p className="text-xs text-white/80">Passed</p>
              <p className="text-2xl font-black text-[#D96B38]">{passCount}/{grades.length}</p>
            </div>
            <button
              onClick={handleDownloadReportCard}
              disabled={downloadingReport}
              className="px-4 py-3 rounded-2xl bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Download size={14} />
              {downloadingReport ? 'Generating…' : 'Report Card PDF'}
            </button>
          </div>
        </div>
      </div>

      {courses.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {courses.map((course) => (
            <button
              key={course}
              onClick={() => setActiveCourse(course)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                activeCourse === course
                  ? 'bg-[#1B2440] text-white border-[#1B2440]'
                  : 'bg-white text-[#1B2440] border-[#1B2440]/15 hover:border-[#D96B38]'
              }`}
            >
              {course === 'all' ? '📚 All Courses' : course}
            </button>
          ))}
        </div>
      )}

      <div className="tiranga-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#D96B38] border-t-[#1B2440] rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Loading gradebook...</p>
          </div>
        ) : filtered.length > 0 ? (
          <div>
            <div className="grid grid-cols-12 gap-3 px-6 py-4 bg-[#1B2440]/[0.04] border-b border-[#1B2440]/10 text-[11px] font-black uppercase tracking-wider text-[#1B2440]">
              <div className="col-span-5">Assessment</div>
              <div className="col-span-2 text-center">Score</div>
              <div className="col-span-2 text-center">Status</div>
              <div className="col-span-3">Date &amp; Feedback</div>
            </div>
            <div className="divide-y divide-slate-100">
              {filtered.map((item, idx) => {
                const isPending = item.score === null || item.score === undefined;
                const passed = !isPending && item.score >= (item.passScore || 60);
                const colors = getScoreColor(item.score, item.passScore || 60);
                return (
                  <div key={item.submissionId || idx} className="grid grid-cols-12 gap-3 px-6 py-4 items-center hover:bg-[#D96B38]/5 transition-colors">
                    <div className="col-span-5 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#1B2440] bg-[#1B2440]/8 px-2 py-0.5 rounded-md">
                          {item.course}
                        </span>
                        {item.lessonTitle && (
                          <span className="text-[10px] text-slate-400 truncate">• {item.lessonTitle}</span>
                        )}
                      </div>
                      <h3 className="font-bold text-[#1B2440] text-sm leading-tight">{item.assessmentTitle}</h3>
                    </div>

                    <div className="col-span-2 flex flex-col items-center">
                      <span className="text-2xl font-black" style={{ color: colors.text }}>
                        {isPending ? '—' : `${item.score}%`}
                      </span>
                      <span className="text-[10px] text-slate-400">Pass: {item.passScore}%</span>
                    </div>

                    <div className="col-span-2 flex justify-center">
                      <span
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border"
                        style={{ color: colors.text, background: colors.bg, borderColor: colors.border }}
                      >
                        {isPending ? (
                          <><Clock size={12} /> Pending</>
                        ) : passed ? (
                          <><CheckCircle2 size={12} /> Pass</>
                        ) : (
                          <><XCircle size={12} /> Retry</>
                        )}
                      </span>
                    </div>

                    <div className="col-span-3 space-y-1">
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock size={11} />
                        <span>{new Date(item.submittedAt).toLocaleDateString()}</span>
                      </div>
                      {item.rubricFeedback && (
                        <p className="text-[11px] text-slate-600 italic line-clamp-2">
                          "{item.rubricFeedback}"
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-16 text-center">
            <div className="text-5xl mb-3">📝</div>
            <p className="text-sm font-semibold text-[#1B2440]">No grades recorded yet</p>
            <p className="text-xs text-slate-400 mt-1">No submissions found for {activeChild.name}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
