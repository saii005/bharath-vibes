import React, { useState, useEffect, useCallback } from 'react';
import { Video, Plus, Calendar, Users, ExternalLink, UserPlus, X, Check, Search, Sparkles, Radio } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function LiveSessions() {
  const [cohorts, setCohorts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [createCohortOpen, setCreateCohortOpen] = useState(false);
  const [newCohort, setNewCohort] = useState({ name: '', courseId: '', startDate: '' });

  const [createSessionOpen, setCreateSessionOpen] = useState(false);
  const [targetCohortId, setTargetCohortId] = useState('');
  const [newSession, setNewSession] = useState({
    title: 'Live Interactive Q&A',
    platform: 'meet',
    joinUrl: 'https://meet.google.com/new',
    scheduledAt: ''
  });

  const [rosterOpen, setRosterOpen] = useState(false);
  const [selectedCohortForRoster, setSelectedCohortForRoster] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [assigningStudentId, setAssigningStudentId] = useState(null);
  const [rosterActionMsg, setRosterActionMsg] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [cohortRes, courseRes, studentRes] = await Promise.all([
        axiosClient.get('/teacher/cohorts'),
        axiosClient.get('/teacher/courses'),
        axiosClient.get('/teacher/students')
      ]);
      setCohorts(Array.isArray(cohortRes.data) ? cohortRes.data : []);
      setCourses(Array.isArray(courseRes.data) ? courseRes.data : []);
      setStudents(Array.isArray(studentRes.data) ? studentRes.data : []);
      if (cohortRes.data && cohortRes.data.length > 0 && !targetCohortId) {
        setTargetCohortId(cohortRes.data[0]._id);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [targetCohortId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosClient.get('/teacher/cohorts'),
      axiosClient.get('/teacher/courses'),
      axiosClient.get('/teacher/students')
    ]).then(([cohortRes, courseRes, studentRes]) => {
      if (active) {
        setCohorts(Array.isArray(cohortRes.data) ? cohortRes.data : []);
        setCourses(Array.isArray(courseRes.data) ? courseRes.data : []);
        setStudents(Array.isArray(studentRes.data) ? studentRes.data : []);
        if (cohortRes.data && cohortRes.data.length > 0) {
          setTargetCohortId((prev) => prev || cohortRes.data[0]._id);
        }
        setLoading(false);
      }
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const handleCreateCohort = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/teacher/cohorts', newCohort);
      setCreateCohortOpen(false);
      setNewCohort({ name: '', courseId: '', startDate: '' });
      fetchData();
    } catch {
      // Handle error
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    if (!targetCohortId) return;
    try {
      await axiosClient.post(`/teacher/cohorts/${targetCohortId}/sessions`, newSession);
      setCreateSessionOpen(false);
      setNewSession({
        title: 'Live Interactive Q&A',
        platform: 'meet',
        joinUrl: 'https://meet.google.com/new',
        scheduledAt: ''
      });
      fetchData();
    } catch {
      // Handle error
    }
  };

  const handleAssignStudent = async (cohortId, studentId) => {
    if (!cohortId || !studentId) return;
    setAssigningStudentId(studentId);
    setRosterActionMsg('');
    try {
      await axiosClient.post(`/teacher/cohorts/${cohortId}/students`, { studentId });
      setRosterActionMsg('Student assigned to cohort successfully!');
      await fetchData();
      setTimeout(() => setRosterActionMsg(''), 2500);
    } catch {
      // Handle error
    } finally {
      setAssigningStudentId(null);
    }
  };

  const allSessions = [];
  cohorts.forEach((c) => {
    (c.liveSessions || []).forEach((s) => {
      allSessions.push({
        ...s,
        cohortName: c.name,
        courseTitle: c.course?.title || 'General Course',
        cohortId: c._id
      });
    });
  });

  const filteredStudents = students.filter((s) =>
    s.name?.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.email?.toLowerCase().includes(studentSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl tiranga-hero-bg p-8 text-white shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 tiranga-ribbon" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#D96B38] text-white">
              <Sparkles size={13} /> Virtual Classroom
            </span>
            <h1 className="text-3xl font-black tracking-tight text-white">Live Virtual Classrooms &amp; Batches</h1>
            <p className="text-xs text-white/80 max-w-xl">
              Schedule interactive video workshops, manage student cohort rosters, and broadcast join links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setSelectedCohortForRoster(cohorts[0] || null);
                setRosterOpen(true);
              }}
              className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs rounded-2xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus size={15} /> Student Directory ({students.length})
            </button>
            <button
              onClick={() => setCreateCohortOpen(true)}
              className="px-4 py-2.5 bg-[#2F6F48] hover:bg-[#245A39] text-white font-bold text-xs rounded-2xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Users size={15} /> New Batch
            </button>
            <button
              onClick={() => {
                if (cohorts.length > 0 && !targetCohortId) setTargetCohortId(cohorts[0]._id);
                setCreateSessionOpen(true);
              }}
              className="px-5 py-2.5 bg-[#D96B38] hover:bg-[#e88420] text-white font-bold text-xs rounded-2xl transition flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus size={16} /> Schedule Live Session
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
              <Video size={20} className="text-[#D96B38]" /> Scheduled Video Sessions
            </h2>
            <span className="text-xs font-bold text-[#1B2440] bg-[#1B2440]/8 px-3 py-1 rounded-full">
              {allSessions.length} sessions active
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center tiranga-card rounded-3xl">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1B2440] border-t-transparent mb-2" />
              <p className="text-xs text-slate-400 font-bold">Loading live sessions...</p>
            </div>
          ) : allSessions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {allSessions.map((session, idx) => (
                <div
                  key={session._id || idx}
                  className="tiranga-card rounded-3xl p-6 flex flex-col justify-between space-y-4 card-hover border-t-4 border-t-[#D96B38]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#1B2440] bg-[#1B2440]/8 px-2.5 py-1 rounded-full">
                        {session.cohortName}
                      </span>
                      <span
                        className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                          session.platform === 'meet'
                            ? 'bg-[#2F6F48]/12 text-[#2F6F48] border border-[#2F6F48]/30'
                            : 'bg-[#D96B38]/15 text-[#b85600] border border-[#D96B38]/40'
                        }`}
                      >
                        {session.platform === 'meet' ? 'Google Meet' : 'Zoom Class'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#1B2440]">{session.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{session.courseTitle}</p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                      <Calendar size={14} className="text-[#D96B38] shrink-0" />
                      <span>{session.scheduledAt ? new Date(session.scheduledAt).toLocaleString() : 'Open Session'}</span>
                    </div>
                  </div>

                  <a
                    href={session.joinUrl || 'https://meet.google.com/new'}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 bg-[#1B2440] hover:bg-[#141A30] text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Radio size={14} className="text-[#D96B38] animate-pulse" />
                    Enter Virtual Room
                    <ExternalLink size={13} />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-20 text-center tiranga-card rounded-3xl space-y-3">
              <div className="w-14 h-14 mx-auto rounded-3xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center">
                <Video size={28} />
              </div>
              <p className="text-base font-bold text-[#1B2440]">No scheduled sessions</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Click "Schedule Live Session" above to set up a virtual classroom with Google Meet or Zoom.
              </p>
            </div>
          )}
        </div>

        {/* Cohorts Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2">
              <Users size={20} className="text-[#2F6F48]" /> Active Student Batches
            </h2>
            <button
              onClick={() => setCreateCohortOpen(true)}
              className="text-xs font-bold text-[#2F6F48] hover:underline cursor-pointer"
            >
              + Add
            </button>
          </div>

          <div className="space-y-3">
            {cohorts.length > 0 ? (
              cohorts.map((cohort) => (
                <div key={cohort._id} className="tiranga-card rounded-3xl p-5 space-y-3 border-l-4 border-l-[#2F6F48]">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#1B2440] text-sm">{cohort.name}</h3>
                    <span className="text-xs font-bold text-[#2F6F48] bg-[#2F6F48]/12 px-2.5 py-0.5 rounded-full">
                      {cohort.students?.length || 0} Learners
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-medium">
                    Course: <strong className="text-[#1B2440]">{cohort.course?.title || 'General'}</strong>
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Started: {new Date(cohort.startDate || cohort.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => {
                        setSelectedCohortForRoster(cohort);
                        setRosterOpen(true);
                      }}
                      className="text-xs font-bold text-[#1B2440] hover:text-[#D96B38] flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus size={13} /> Manage Roster
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center tiranga-card rounded-3xl text-xs text-slate-400">
                No cohorts created yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Live Session Modal */}
      {createSessionOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B2440]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5">
            <div className="h-1 tiranga-ribbon rounded-full" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-[#1B2440]">Schedule Live Virtual Session</h3>
                <p className="text-xs text-slate-400">Broadcast a new workshop link to cohort learners</p>
              </div>
              <button onClick={() => setCreateSessionOpen(false)} className="p-1 rounded-xl text-slate-400 hover:text-[#1B2440]">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Target Student Cohort</label>
                <select
                  value={targetCohortId}
                  onChange={(e) => setTargetCohortId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-bold text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
                >
                  {cohorts.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.course?.title || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Session Title</label>
                <input
                  type="text"
                  required
                  value={newSession.title}
                  onChange={(e) => setNewSession({ ...newSession, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Platform</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewSession({ ...newSession, platform: 'meet', joinUrl: 'https://meet.google.com/new' })}
                    className={`py-2 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      newSession.platform === 'meet'
                        ? 'border-[#2F6F48] bg-[#2F6F48]/12 text-[#2F6F48]'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Google Meet
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSession({ ...newSession, platform: 'zoom', joinUrl: 'https://zoom.us/join' })}
                    className={`py-2 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      newSession.platform === 'zoom'
                        ? 'border-[#1B2440] bg-[#1B2440]/10 text-[#1B2440]'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Zoom
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Meeting Join URL</label>
                <input
                  type="url"
                  required
                  value={newSession.joinUrl}
                  onChange={(e) => setNewSession({ ...newSession, joinUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Scheduled Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={newSession.scheduledAt}
                  onChange={(e) => setNewSession({ ...newSession, scheduledAt: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateSessionOpen(false)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-[#1B2440] hover:bg-[#141A30] text-white text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Confirm &amp; Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Cohort Modal */}
      {createCohortOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B2440]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5">
            <div className="h-1 tiranga-ribbon rounded-full" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-[#1B2440]">Create New Student Batch</h3>
                <p className="text-xs text-slate-400">Establish a running student cohort for your course</p>
              </div>
              <button onClick={() => setCreateCohortOpen(false)} className="p-1 rounded-xl text-slate-400 hover:text-[#1B2440]">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCohort} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Batch / Cohort Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cosmic Explorers Batch A"
                  value={newCohort.name}
                  onChange={(e) => setNewCohort({ ...newCohort, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Assigned Course</label>
                <select
                  required
                  value={newCohort.courseId}
                  onChange={(e) => setNewCohort({ ...newCohort, courseId: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-bold text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
                >
                  <option value="">Select a Course...</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title} ({c.level || 'Beginner'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1B2440] mb-1">Start Date</label>
                <input
                  type="date"
                  value={newCohort.startDate}
                  onChange={(e) => setNewCohort({ ...newCohort, startDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 border rounded-2xl border-[#1B2440]/15 text-xs font-medium focus:outline-none focus:border-[#D96B38]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateCohortOpen(false)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                  Create Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Directory Modal */}
      {rosterOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B2440]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="h-1 tiranga-ribbon rounded-full" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-[#1B2440]">Student Directory &amp; Cohort Allocation</h3>
                <p className="text-xs text-slate-500">
                  Target Cohort: <strong className="text-[#D96B38]">{selectedCohortForRoster?.name || 'Batch'}</strong>
                </p>
              </div>
              <button onClick={() => setRosterOpen(false)} className="p-1 rounded-xl text-slate-400 hover:text-[#1B2440]">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1B2440] mb-1">Assigning to Cohort:</label>
              <select
                value={selectedCohortForRoster?._id || ''}
                onChange={(e) => {
                  const target = cohorts.find((c) => c._id === e.target.value);
                  setSelectedCohortForRoster(target);
                }}
                className="w-full px-3 py-2 border rounded-xl border-[#1B2440]/15 text-xs font-bold text-[#1B2440]"
              >
                {cohorts.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.students?.length || 0} students enrolled)
                  </option>
                ))}
              </select>
            </div>

            {rosterActionMsg && (
              <div className="p-3 bg-[#2F6F48]/12 border border-[#2F6F48]/30 text-[#2F6F48] text-xs font-bold rounded-2xl flex items-center gap-2">
                <Check size={16} /> {rosterActionMsg}
              </div>
            )}

            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search students by name or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-[#1B2440]/15 rounded-2xl text-xs font-medium focus:outline-none focus:border-[#D96B38]"
              />
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin pr-1">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((st) => {
                  const alreadyEnrolled = selectedCohortForRoster?.students?.some(
                    (s) => (s._id || s).toString() === st._id.toString()
                  );
                  return (
                    <div
                      key={st._id}
                      className="p-3 rounded-2xl border border-[#1B2440]/10 bg-slate-50 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center"
                          style={{ background: 'linear-gradient(135deg, #D96B38, #1B2440, #2F6F48)' }}
                        >
                          {st.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#1B2440]">{st.name}</p>
                          <p className="text-[10px] text-slate-400">{st.email}</p>
                        </div>
                      </div>

                      {alreadyEnrolled ? (
                        <span className="text-[10px] font-black uppercase text-[#2F6F48] bg-[#2F6F48]/12 px-2.5 py-1 rounded-xl flex items-center gap-1">
                          <Check size={12} /> Assigned
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAssignStudent(selectedCohortForRoster?._id, st._id)}
                          disabled={assigningStudentId === st._id || !selectedCohortForRoster?._id}
                          className="px-3 py-1.5 bg-[#1B2440] hover:bg-[#141A30] text-white text-[11px] font-bold rounded-xl transition disabled:opacity-50 cursor-pointer"
                        >
                          {assigningStudentId === st._id ? 'Assigning...' : 'Assign to Batch'}
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">No students found matching search.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
