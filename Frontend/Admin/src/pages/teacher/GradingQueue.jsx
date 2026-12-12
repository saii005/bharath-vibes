import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ClipboardCheck, Clock, Award, Save, Sparkles, Filter, CheckCircle2, AlertCircle, X, Search, Paperclip, ExternalLink } from 'lucide-react';
import axiosClient, { resolveMediaUrl } from '../../api/axiosClient';

export default function GradingQueue() {
  const { refreshPendingGrading } = useOutletContext() || {};
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeForm, setGradeForm] = useState({ score: 100, rubricFeedback: '' });
  const [saving, setSaving] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axiosClient.get('/teacher/submissions');
      setSubmissions(Array.isArray(data) ? data : []);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    axiosClient.get('/teacher/submissions').then(({ data }) => {
      if (active) {
        setSubmissions(Array.isArray(data) ? data : []);
        setLoading(false);
      }
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const handleOpenGradeModal = (sub) => {
    setSelectedSubmission(sub);
    setGradeForm({
      score: sub.score ?? 100,
      rubricFeedback: sub.rubricFeedback || 'Excellent effort and accurate understanding!'
    });
  };

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!selectedSubmission) return;

    try {
      setSaving(true);
      await axiosClient.post(`/teacher/submissions/${selectedSubmission.submissionId}/grade`, {
        score: Number(gradeForm.score),
        rubricFeedback: gradeForm.rubricFeedback
      });
      setSelectedSubmission(null);
      fetchSubmissions();
      refreshPendingGrading?.();
    } catch {
      // Handle error
    } finally {
      setSaving(false);
    }
  };

  const filtered = submissions.filter((s) => {
    const matchesFilter =
      filter === 'pending' ? !s.isGraded : filter === 'graded' ? s.isGraded : true;
    const matchesSearch =
      !searchQuery ||
      s.student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.assessmentTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.courseTitle?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const pendingCount = submissions.filter((s) => !s.isGraded).length;
  const gradedCount = submissions.filter((s) => s.isGraded).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl tiranga-hero-bg p-8 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#D96B38] text-white">
              <Sparkles size={13} /> Evaluation Hub
            </span>
            <h1 className="text-3xl font-black tracking-tight text-white">Student Grading Queue</h1>
            <p className="text-xs text-white/80 max-w-xl">
              Review assignment submissions, inspect uploaded attachments, and leave rubric feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-[#D96B38]/20 border border-[#D96B38]/50 text-white flex items-center gap-2">
              <AlertCircle size={16} className="text-[#D96B38]" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D96B38]">Pending</p>
                <p className="text-xl font-black">{pendingCount}</p>
              </div>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-[#2F6F48]/25 border border-[#2F6F48]/60 text-white flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#3F8F5E]" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#3F8F5E]">Evaluated</p>
                <p className="text-xl font-black">{gradedCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="tiranga-card rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student, quiz, or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#1B2440]/15 rounded-2xl text-xs font-medium text-[#1B2440] placeholder-slate-400 focus:outline-none focus:border-[#D96B38] transition"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[#1B2440]/[0.05] p-1.5 rounded-2xl w-full sm:w-auto">
          <button
            onClick={() => setFilter('all')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === 'all' ? 'bg-[#1B2440] text-white shadow-sm' : 'text-[#1B2440]/70 hover:text-[#1B2440]'
            }`}
          >
            All ({submissions.length})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === 'pending' ? 'bg-[#D96B38] text-white shadow-sm' : 'text-[#1B2440]/70 hover:text-[#1B2440]'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('graded')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === 'graded' ? 'bg-[#2F6F48] text-white shadow-sm' : 'text-[#1B2440]/70 hover:text-[#1B2440]'
            }`}
          >
            Graded ({gradedCount})
          </button>
        </div>
      </div>

      {/* Submissions List */}
      <div className="tiranga-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1B2440] border-t-transparent mb-3" />
            <p className="text-xs font-bold text-slate-400">Loading submissions...</p>
          </div>
        ) : filtered.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div
                key={item.submissionId}
                className={`p-6 hover:bg-[#D96B38]/5 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-l-4 ${
                  item.isGraded ? 'border-l-[#2F6F48]' : 'border-l-[#D96B38]'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-full text-white font-black text-xs flex items-center justify-center shadow-xs"
                      style={{ background: 'linear-gradient(135deg, #D96B38, #1B2440, #2F6F48)' }}
                    >
                      {item.student?.name ? item.student.name.charAt(0).toUpperCase() : 'S'}
                    </div>
                    <span className="text-sm font-black text-[#1B2440]">{item.student?.name || 'Student'}</span>
                    <span className="text-[11px] font-bold text-[#1B2440] bg-[#1B2440]/8 px-2.5 py-0.5 rounded-full">
                      {item.courseTitle}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">• {item.lessonTitle}</span>
                  </div>

                  <h3 className="text-base font-bold text-[#1B2440] flex items-center gap-2">
                    <Award size={16} className="text-[#D96B38]" />
                    {item.assessmentTitle}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock size={13} /> Submitted on {new Date(item.submittedAt).toLocaleDateString()}
                    </span>
                    {item.attachmentUrl && (
                      <a
                        href={resolveMediaUrl(item.attachmentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#1B2440] bg-[#D96B38]/15 px-2.5 py-0.5 rounded-full border border-[#D96B38]/40 hover:bg-[#D96B38]/25 transition"
                      >
                        <Paperclip size={12} /> {item.attachmentName || 'View Attachment'}
                      </a>
                    )}
                    {item.rubricFeedback && (
                      <span className="text-slate-600 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200 italic">
                        Feedback: "{item.rubricFeedback}"
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                  <div className="text-right">
                    <span className={`text-2xl font-black ${item.isGraded ? 'text-[#2F6F48]' : 'text-[#D96B38]'}`}>
                      {item.isGraded ? `${item.score}%` : 'Pending'}
                    </span>
                    <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                      {item.isGraded ? 'Evaluated' : 'Needs Review'}
                    </p>
                  </div>

                  <button
                    onClick={() => handleOpenGradeModal(item)}
                    className={`px-5 py-2.5 font-bold text-xs rounded-2xl transition shadow-sm cursor-pointer ${
                      item.isGraded
                        ? 'bg-slate-100 hover:bg-slate-200 text-[#1B2440]'
                        : 'bg-[#1B2440] hover:bg-[#141A30] text-white'
                    }`}
                  >
                    {item.isGraded ? 'Edit Grade' : 'Grade Submission'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-3xl bg-[#D96B38]/12 flex items-center justify-center text-[#D96B38]">
              <ClipboardCheck size={28} />
            </div>
            <p className="text-base font-bold text-[#1B2440]">No submissions matching criteria</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Students have either not submitted any quizzes for this filter, or your search returned zero results.
            </p>
          </div>
        )}
      </div>

      {/* Grade Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-[#1B2440]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="h-1 tiranga-ribbon rounded-full" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-[#1B2440]">Grade Assessment Submission</h3>
                <p className="text-xs text-slate-500">
                  Student: <strong className="text-[#1B2440]">{selectedSubmission.student?.name}</strong> • {selectedSubmission.assessmentTitle}
                </p>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-[#1B2440] hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            {selectedSubmission.attachmentUrl && (
              <div className="p-4 rounded-2xl bg-[#D96B38]/10 border border-[#D96B38]/35 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white text-[#D96B38] flex items-center justify-center shadow-xs shrink-0">
                    <Paperclip size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#1B2440] truncate">
                      {selectedSubmission.attachmentName || 'Student Assignment Attachment'}
                    </p>
                    <p className="text-[10px] text-[#b85600] font-semibold">Uploaded homework file</p>
                  </div>
                </div>
                <a
                  href={resolveMediaUrl(selectedSubmission.attachmentUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 bg-[#1B2440] hover:bg-[#141A30] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shrink-0 transition"
                >
                  Open File <ExternalLink size={12} />
                </a>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-50 border border-[#1B2440]/10 space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#1B2440]/60 flex items-center gap-1.5">
                <Filter size={13} /> Student Answers
              </h4>
              {Array.isArray(selectedSubmission.answers) && selectedSubmission.answers.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-700 max-h-48 overflow-y-auto scrollbar-thin pr-1">
                  {selectedSubmission.answers.map((ans, i) => (
                    <li key={i} className="flex gap-2 p-2 rounded-xl bg-white border border-slate-200">
                      <span className="font-black text-[#1B2440]">Q{i + 1}:</span>
                      <span className="font-semibold text-slate-800">{String(ans)}</span>
                    </li>
                  ))}
                </ul>
              ) : typeof selectedSubmission.answers === 'object' && selectedSubmission.answers !== null ? (
                <div className="space-y-1 text-xs">
                  {Object.entries(selectedSubmission.answers).map(([k, v]) => (
                    <div key={k} className="p-2 rounded-xl bg-white border border-slate-200 flex gap-2">
                      <span className="font-bold text-[#1B2440]">{k}:</span>
                      <span className="font-semibold text-slate-800">{String(v)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No structured answers payload provided.</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#1B2440]">Quick Rubric Feedback Presets</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Outstanding mastery and deep conceptual understanding!',
                  'Great effort! Review the lesson material for full points.',
                  'Well done on the practical exercises, keep it up!',
                  'Good progress. Consider revisiting module challenges.'
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setGradeForm({ ...gradeForm, rubricFeedback: preset })}
                    className="text-[11px] font-medium bg-slate-100 hover:bg-[#D96B38]/15 hover:text-[#b85600] text-slate-600 px-2.5 py-1 rounded-xl transition cursor-pointer"
                  >
                    + {preset.slice(0, 36)}...
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveGrade} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[#1B2440]">Assessment Score (0 - 100%)</label>
                  <span className="text-base font-black text-[#2F6F48] bg-[#2F6F48]/12 px-3 py-0.5 rounded-full">
                    {gradeForm.score}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={gradeForm.score}
                  onChange={(e) => setGradeForm({ ...gradeForm, score: Number(e.target.value) })}
                  className="w-full accent-[#1B2440] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1.5">Teacher Feedback &amp; Comments</label>
                <textarea
                  rows="3"
                  value={gradeForm.rubricFeedback}
                  onChange={(e) => setGradeForm({ ...gradeForm, rubricFeedback: e.target.value })}
                  placeholder="Leave encouraging notes, areas of strength, and next steps..."
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38] transition"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-1/2 py-2.5 bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold rounded-2xl transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save size={15} /> {saving ? 'Recording Grade...' : 'Save & Submit Grade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
