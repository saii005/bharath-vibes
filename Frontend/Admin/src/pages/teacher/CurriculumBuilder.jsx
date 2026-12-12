import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  BookOpen,
  Layers,
  Video,
  Award,
  Eye,
  EyeOff,
  Trash2,
  ChevronRight,
  X,
  FileText,
  Zap,
  Upload,
  CheckCircle2,
  File,
  Sparkles
} from 'lucide-react';
import axiosClient, { uploadMediaFile, resolveMediaUrl } from '../../api/axiosClient';

function Modal({ onClose, children, wide }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B2440]/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className={`bg-white rounded-t-3xl sm:rounded-3xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} p-6 shadow-2xl border border-[#1B2440]/15 space-y-5 max-h-[92vh] overflow-y-auto`}
      >
        <div className="h-1 tiranga-ribbon rounded-full" />
        {children}
      </div>
    </div>
  );
}

function FieldInput({ label, ...props }) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#1B2440] mb-1.5">{label}</label>
      <input
        {...props}
        className="w-full px-3.5 py-2.5 border border-[#1B2440]/15 rounded-xl text-sm text-[#1B2440] placeholder-slate-400 focus:outline-none focus:border-[#D96B38] focus:ring-2 focus:ring-[#D96B38]/20 transition bg-white"
      />
    </div>
  );
}

function FieldTextarea({ label, ...props }) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#1B2440] mb-1.5">{label}</label>
      <textarea
        {...props}
        className="w-full px-3.5 py-2.5 border border-[#1B2440]/15 rounded-xl text-sm text-[#1B2440] placeholder-slate-400 focus:outline-none focus:border-[#D96B38] focus:ring-2 focus:ring-[#D96B38]/20 transition resize-none bg-white"
      />
    </div>
  );
}

function ModalActions({ onCancel, submitLabel, disabled }) {
  return (
    <div className="flex gap-3 pt-1">
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl transition cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={disabled}
        className="flex-1 py-2.5 bg-[#1B2440] hover:bg-[#141A30] text-white text-sm font-bold rounded-xl shadow-sm transition disabled:opacity-60 cursor-pointer"
      >
        {submitLabel}
      </button>
    </div>
  );
}

function LevelBadge({ level }) {
  const map = {
    beginner: 'bg-[#2F6F48]/12 text-[#2F6F48] border-[#2F6F48]/30',
    intermediate: 'bg-[#D96B38]/15 text-[#b85600] border-[#D96B38]/40',
    advanced: 'bg-[#1B2440]/10 text-[#1B2440] border-[#1B2440]/25'
  };
  const cls = map[level] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${cls}`}>
      {level || 'Beginner'}
    </span>
  );
}

export default function CurriculumBuilder() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [expandedModules, setExpandedModules] = useState({});

  const [createCourseOpen, setCreateCourseOpen] = useState(false);
  const [newCourse, setNewCourse] = useState({ title: '', program: 'Science & Math', description: '', level: 'beginner' });

  const [createModuleOpen, setCreateModuleOpen] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState('');

  const [createLessonOpen, setCreateLessonOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState(null);
  const [newLesson, setNewLesson] = useState({ title: '', contentType: 'video', durationMinutes: 10, videoUrl: '', textContent: '', attachmentUrl: '' });
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [mediaUploadError, setMediaUploadError] = useState('');
  const [uploadedMediaMeta, setUploadedMediaMeta] = useState(null);

  const [createQuizOpen, setCreateQuizOpen] = useState(false);
  const [targetLessonId, setTargetLessonId] = useState(null);
  const [newQuiz, setNewQuiz] = useState({
    title: 'Lesson Quiz',
    type: 'quiz',
    passScore: 60,
    questions: [
      { prompt: 'What is the main topic of this lesson?', options: ['Option A', 'Option B', 'Option C'], correctAnswer: 'Option A', type: 'mcq' }
    ]
  });

  const loadCourseDetail = useCallback(async (courseId) => {
    try {
      const { data } = await axiosClient.get(`/teacher/courses/${courseId}`);
      setSelectedCourse(data);
    } catch { /* Fallback */ }
  }, []);

  const fetchCourses = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/teacher/courses');
      setCourses(data || []);
      if (data && data.length > 0 && !selectedCourse) {
        loadCourseDetail(data[0]._id);
      }
    } catch { /* Fallback */ }
  }, [selectedCourse, loadCourseDetail]);

  useEffect(() => {
    let active = true;
    axiosClient.get('/teacher/courses').then(({ data }) => {
      if (active && data) {
        setCourses(data);
        if (data.length > 0) {
          axiosClient.get(`/teacher/courses/${data[0]._id}`).then((res) => {
            if (active) setSelectedCourse(res.data);
          }).catch(() => {});
        }
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const { data } = await axiosClient.post('/teacher/courses', newCourse);
      setCreateCourseOpen(false);
      setNewCourse({ title: '', program: 'Science & Math', description: '', level: 'beginner' });
      fetchCourses();
      loadCourseDetail(data._id);
    } catch { /* Handle error */ }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    try {
      const { data } = await axiosClient.post(`/teacher/courses/${selectedCourse._id}/modules`, {
        title: newModuleTitle,
        order: (selectedCourse.modules?.length || 0) + 1
      });
      setSelectedCourse(data);
      setCreateModuleOpen(false);
      setNewModuleTitle('');
    } catch { /* Handle error */ }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !targetModuleId) return;
    try {
      const { data } = await axiosClient.post(
        `/teacher/courses/${selectedCourse._id}/modules/${targetModuleId}/lessons`,
        newLesson
      );
      setSelectedCourse(data);
      setCreateLessonOpen(false);
      setNewLesson({ title: '', contentType: 'video', durationMinutes: 10, videoUrl: '', textContent: '', attachmentUrl: '' });
      setUploadedMediaMeta(null);
      setMediaProgress(0);
      setMediaUploadError('');
    } catch { /* Handle error */ }
  };

  const handleLessonMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaUploadError('');
    setMediaProgress(0);
    setMediaUploading(true);
    try {
      const result = await uploadMediaFile('lesson-media', file, setMediaProgress);
      setUploadedMediaMeta({
        url: result.url,
        originalname: result.originalname || file.name,
        mimetype: result.mimetype || file.type,
        size: result.size || file.size
      });
      const detectedType =
        (result.mimetype || file.type).includes('pdf')
          ? 'pdf'
          : (result.mimetype || file.type).startsWith('video/') || (result.mimetype || file.type).startsWith('audio/')
          ? 'video'
          : newLesson.contentType;
      setNewLesson((prev) => ({
        ...prev,
        contentType: detectedType,
        videoUrl: result.url
      }));
    } catch (err) {
      setMediaUploadError(err.response?.data?.message || 'Failed to upload media file.');
    } finally {
      setMediaUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveUploadedMedia = async () => {
    if (!uploadedMediaMeta?.url) return;
    try {
      await axiosClient.delete('/upload', { data: { url: uploadedMediaMeta.url } });
    } catch {
      // Ignore cleanup errors
    }
    setUploadedMediaMeta(null);
    setMediaProgress(0);
    setNewLesson((prev) => ({ ...prev, videoUrl: '' }));
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!selectedCourse || !targetModuleId || !targetLessonId) return;
    try {
      const payload = newQuiz.type === 'assignment' ? { ...newQuiz, questions: [] } : newQuiz;
      const { data } = await axiosClient.post(
        `/teacher/courses/${selectedCourse._id}/modules/${targetModuleId}/lessons/${targetLessonId}/assessments`,
        payload
      );
      setSelectedCourse(data);
      setCreateQuizOpen(false);
    } catch { /* Handle error */ }
  };

  const toggleLessonPublish = async (moduleId, lessonId, currentStatus) => {
    if (!selectedCourse) return;
    try {
      const { data } = await axiosClient.patch(
        `/teacher/courses/${selectedCourse._id}/modules/${moduleId}/lessons/${lessonId}/publish`,
        { isPublished: !currentStatus }
      );
      setSelectedCourse(data);
    } catch { /* Handle error */ }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await axiosClient.delete(`/teacher/courses/${courseId}`);
      setSelectedCourse(null);
      fetchCourses();
    } catch { /* Handle error */ }
  };

  const addQuestion = () => {
    setNewQuiz(prev => ({
      ...prev,
      questions: [...prev.questions, { prompt: '', options: ['', '', ''], correctAnswer: '', type: 'mcq' }]
    }));
  };

  const removeQuestion = (idx) => {
    if (newQuiz.questions.length <= 1) return;
    setNewQuiz(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== idx) }));
  };

  const updateQuestion = (idx, field, value) => {
    const q = [...newQuiz.questions];
    q[idx] = { ...q[idx], [field]: value };
    if (field === 'correctAnswer') q[idx].options = [value, ...q[idx].options.slice(1)];
    setNewQuiz(prev => ({ ...prev, questions: q }));
  };

  const toggleModule = (id) => setExpandedModules(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="tiranga-card rounded-3xl overflow-hidden">
      {/* Page Header */}
      <div className="bg-white border-b border-[#1B2440]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="text-lg font-black text-[#1B2440] leading-tight">Curriculum Builder</h1>
            <p className="text-xs text-slate-500">Courses · Modules · Lessons · Media &amp; Quizzes</p>
          </div>
        </div>
        <button
          onClick={() => setCreateCourseOpen(true)}
          className="px-4 py-2 bg-[#1B2440] hover:bg-[#141A30] text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Plus size={14} /> New Course
        </button>
      </div>

      {/* Split Layout */}
      <div className="flex flex-col md:flex-row min-h-[600px]">
        {/* Left Sidebar */}
        <div className="w-full md:w-68 shrink-0 border-b md:border-b-0 md:border-r border-[#1B2440]/10 bg-white flex flex-col">
          <div className="px-4 pt-4 pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1B2440]/50">My Courses</span>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-4 space-y-1">
            {courses.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No courses yet.</p>
            )}
            {courses.map((course) => {
              const active = selectedCourse?._id === course._id;
              return (
                <button
                  key={course._id}
                  onClick={() => loadCourseDetail(course._id)}
                  className={`w-full text-left px-3 py-3 rounded-xl transition flex items-center gap-3 cursor-pointer ${
                    active
                      ? 'bg-[#D96B38]/12 border-l-4 border-[#D96B38] pl-2.5'
                      : 'hover:bg-slate-50 border-l-4 border-transparent'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${active ? 'bg-[#1B2440] text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <BookOpen size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate ${active ? 'text-[#1B2440]' : 'text-slate-700'}`}>
                      {course.title}
                    </p>
                    <p className="text-[10px] text-slate-400">{course.modules?.length || 0} modules</p>
                  </div>
                  <ChevronRight size={12} className={`ml-auto shrink-0 ${active ? 'text-[#D96B38]' : 'text-slate-300'}`} />
                </button>
              );
            })}
          </div>
          <div className="p-3 border-t border-slate-100">
            <button
              onClick={() => setCreateCourseOpen(true)}
              className="w-full py-2.5 bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={12} /> New Course
            </button>
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex-1 overflow-y-auto scrollbar-thin bg-[#FFFCF8] p-6">
          {!selectedCourse ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4 py-20">
              <div className="w-16 h-16 rounded-3xl bg-[#D96B38]/12 flex items-center justify-center">
                <BookOpen size={28} className="text-[#D96B38]" />
              </div>
              <p className="text-sm font-semibold text-[#1B2440]">Select a course to begin authoring</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Course Header */}
              <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#1B2440]/10">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black text-[#2F6F48] uppercase tracking-wider mb-1">
                      Curriculum Builder &rsaquo; {selectedCourse.program || 'Course'}
                    </p>
                    <h2 className="text-xl font-black text-[#1B2440] leading-tight">{selectedCourse.title}</h2>
                    <p className="text-xs text-slate-500 mt-1 max-w-xl">{selectedCourse.description || 'No description added yet.'}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <LevelBadge level={selectedCourse.level} />
                      <span className="text-xs text-slate-500 font-medium">{selectedCourse.modules?.length || 0} modules</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setCreateModuleOpen(true)}
                      className="px-4 py-2 bg-[#1B2440] hover:bg-[#141A30] text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Plus size={13} /> Add Module
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(selectedCourse._id)}
                      className="p-2 text-slate-400 hover:text-[#D96B38] hover:bg-[#D96B38]/10 rounded-xl transition cursor-pointer"
                      title="Delete Course"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Modules Tree */}
              {(!selectedCourse.modules || selectedCourse.modules.length === 0) ? (
                <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-[#1B2440]/20">
                  <Layers size={28} className="mx-auto text-[#D96B38] mb-3" />
                  <p className="text-sm font-semibold text-[#1B2440]">No modules yet</p>
                  <p className="text-xs text-slate-400 mt-1">Click &ldquo;Add Module&rdquo; to structure your course</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedCourse.modules.map((mod, modIndex) => {
                    const isOpen = expandedModules[mod._id] !== false;
                    return (
                      <div key={mod._id || modIndex} className="bg-white rounded-2xl border border-[#1B2440]/12 shadow-xs overflow-hidden">
                        <button
                          onClick={() => toggleModule(mod._id)}
                          className="w-full flex items-center gap-3 px-5 py-4 hover:bg-[#D96B38]/5 transition text-left cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center shrink-0">
                            <Layers size={14} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-black text-[#1B2440]">
                              Module {modIndex + 1}: {mod.title}
                            </span>
                            <span className="text-[10px] text-slate-400 ml-2">{mod.lessons?.length || 0} lessons</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); setTargetModuleId(mod._id); setCreateLessonOpen(true); }}
                              className="px-3 py-1 bg-[#2F6F48]/12 text-[#2F6F48] font-bold text-[11px] rounded-lg hover:bg-[#2F6F48] hover:text-white transition flex items-center gap-1 border border-[#2F6F48]/30 cursor-pointer"
                            >
                              <Plus size={11} /> Add Lesson
                            </button>
                            <ChevronRight size={15} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="border-t border-slate-100">
                            {(!mod.lessons || mod.lessons.length === 0) ? (
                              <p className="text-xs text-slate-400 px-5 py-4">No lessons added yet.</p>
                            ) : (
                              <div className="divide-y divide-slate-100">
                                {mod.lessons.map((lesson) => (
                                  <div key={lesson._id} className="px-5 py-3.5 flex items-center gap-4 hover:bg-slate-50/70 transition">
                                    <div className="w-7 h-7 rounded-lg bg-[#1B2440]/8 flex items-center justify-center shrink-0">
                                      {lesson.contentType === 'video' ? (
                                        <Video size={13} className="text-[#1B2440]" />
                                      ) : lesson.contentType === 'pdf' ? (
                                        <File size={13} className="text-[#D96B38]" />
                                      ) : lesson.contentType === 'interactive' ? (
                                        <Sparkles size={13} className="text-[#2F6F48]" />
                                      ) : (
                                        <FileText size={13} className="text-slate-600" />
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-bold text-[#1B2440] truncate">{lesson.title}</p>
                                      <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                                        <span>{lesson.durationMinutes || 10}m</span>
                                        <span className="uppercase font-bold text-slate-500">• {lesson.contentType || 'video'}</span>
                                        {lesson.videoUrl && (
                                          <a
                                            href={resolveMediaUrl(lesson.videoUrl)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-[#2F6F48] hover:underline font-semibold truncate max-w-[180px]"
                                          >
                                            • Media Attached
                                          </a>
                                        )}
                                      </p>
                                    </div>

                                    {lesson.assessments?.length > 0 && (
                                      <span className="text-[10px] font-bold bg-[#D96B38]/15 text-[#b85600] border border-[#D96B38]/40 px-2 py-0.5 rounded-md">
                                        {lesson.assessments.length} Task
                                      </span>
                                    )}

                                    <button
                                      onClick={() => { setTargetModuleId(mod._id); setTargetLessonId(lesson._id); setCreateQuizOpen(true); }}
                                      className="p-1.5 text-[#D96B38] hover:bg-[#D96B38]/12 rounded-lg transition cursor-pointer"
                                      title="Add Quiz or Assignment"
                                    >
                                      <Award size={14} />
                                    </button>

                                    <button
                                      onClick={() => toggleLessonPublish(mod._id, lesson._id, lesson.isPublished)}
                                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                        lesson.isPublished
                                          ? 'bg-[#2F6F48]/12 text-[#2F6F48] border border-[#2F6F48]/30'
                                          : 'bg-slate-100 text-slate-500'
                                      }`}
                                    >
                                      {lesson.isPublished ? <Eye size={11} /> : <EyeOff size={11} />}
                                      {lesson.isPublished ? 'Live' : 'Draft'}
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Course Modal */}
      {createCourseOpen && (
        <Modal onClose={() => setCreateCourseOpen(false)}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-[#1B2440]">Create New Course</h3>
            <button onClick={() => setCreateCourseOpen(false)} className="p-1.5 text-slate-400 hover:text-[#1B2440] rounded-lg">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreateCourse} className="space-y-4">
            <FieldInput label="Course Title" type="text" required placeholder="e.g. Intro to Solar Science"
              value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} />
            <FieldInput label="Program / Subject" type="text" required
              value={newCourse.program} onChange={(e) => setNewCourse({ ...newCourse, program: e.target.value })} />

            <div>
              <label className="block text-xs font-bold text-[#1B2440] mb-2">Difficulty Level</label>
              <div className="grid grid-cols-3 gap-2">
                {['beginner', 'intermediate', 'advanced'].map((lvl) => {
                  const selected = newCourse.level === lvl;
                  const icon = lvl === 'beginner' ? '🌱' : lvl === 'intermediate' ? '⚡' : '🔥';
                  return (
                    <button key={lvl} type="button"
                      onClick={() => setNewCourse({ ...newCourse, level: lvl })}
                      className={`py-3 rounded-xl border-2 text-center transition cursor-pointer ${
                        selected ? 'border-[#1B2440] bg-[#1B2440]/8 text-[#1B2440]' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <div className="text-lg">{icon}</div>
                      <p className="text-[11px] font-black capitalize mt-1">{lvl}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <FieldTextarea label="Description" rows="2" placeholder="Brief course overview..."
              value={newCourse.description} onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} />
            <ModalActions onCancel={() => setCreateCourseOpen(false)} submitLabel="Save Course" />
          </form>
        </Modal>
      )}

      {/* Add Module Modal */}
      {createModuleOpen && (
        <Modal onClose={() => setCreateModuleOpen(false)}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-[#1B2440]">Add Module</h3>
            <button onClick={() => setCreateModuleOpen(false)} className="p-1.5 text-slate-400 hover:text-[#1B2440] rounded-lg">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleAddModule} className="space-y-4">
            <FieldInput label="Module Title" type="text" required placeholder="e.g. Unit 1: Planetary Motion"
              value={newModuleTitle} onChange={(e) => setNewModuleTitle(e.target.value)} />
            <ModalActions onCancel={() => setCreateModuleOpen(false)} submitLabel="Save Module" />
          </form>
        </Modal>
      )}

      {/* Add Lesson Modal */}
      {createLessonOpen && (
        <Modal onClose={() => setCreateLessonOpen(false)} wide>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-[#1B2440]">Add Lesson &amp; Media</h3>
            <button onClick={() => setCreateLessonOpen(false)} className="p-1.5 text-slate-400 hover:text-[#1B2440] rounded-lg">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleAddLesson} className="space-y-4">
            <FieldInput label="Lesson Title" type="text" required placeholder="e.g. Gravitational Pull & Orbits"
              value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} />

            <div>
              <label className="block text-xs font-bold text-[#1B2440] mb-2">Content Type</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { val: 'video', icon: <Video size={14} />, label: 'Video' },
                  { val: 'pdf', icon: <File size={14} />, label: 'PDF' },
                  { val: 'text', icon: <FileText size={14} />, label: 'Text' },
                  { val: 'interactive', icon: <Sparkles size={14} />, label: 'Interactive' }
                ].map(({ val, icon, label }) => (
                  <button key={val} type="button"
                    onClick={() => setNewLesson({ ...newLesson, contentType: val })}
                    className={`py-2.5 rounded-xl border-2 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer ${
                      newLesson.contentType === val
                        ? 'border-[#1B2440] bg-[#1B2440]/8 text-[#1B2440]'
                        : 'border-slate-200 text-slate-500 hover:border-[#D96B38]'
                    }`}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#1B2440]">
                Upload Lesson File (Video, Audio, PDF, or Image — max 100 MB)
              </label>

              {uploadedMediaMeta ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#2F6F48]/10 border border-[#2F6F48]/30 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 size={16} className="text-[#2F6F48] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#2F6F48] truncate">{uploadedMediaMeta.originalname}</p>
                      <p className="text-[10px] text-slate-600">
                        {(uploadedMediaMeta.size / (1024 * 1024)).toFixed(2)} MB • Ready to stream
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveUploadedMedia}
                    className="px-2.5 py-1 rounded-lg bg-white text-[#b85600] border border-[#D96B38]/40 hover:bg-[#D96B38]/10 font-bold text-[11px] shrink-0 transition"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border-2 border-dashed border-[#D96B38]/50 bg-[#D96B38]/8 hover:bg-[#D96B38]/12 cursor-pointer transition text-center">
                  <Upload size={20} className="text-[#D96B38]" />
                  <span className="text-xs font-bold text-[#1B2440]">
                    {mediaUploading ? `Uploading media… ${mediaProgress}%` : 'Click to choose MP4, WebM, MP3, PDF, or Image'}
                  </span>
                  <span className="text-[10px] text-slate-500">Stored via /api/upload/lesson-media</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime,audio/mpeg,audio/wav,application/pdf,image/*"
                    onChange={handleLessonMediaUpload}
                    disabled={mediaUploading}
                    className="hidden"
                  />
                </label>
              )}

              {mediaUploading && (
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-[#2F6F48] transition-all duration-200" style={{ width: `${mediaProgress}%` }} />
                </div>
              )}

              {mediaUploadError && (
                <p className="text-xs font-semibold text-[#9a4600] bg-[#D96B38]/15 border border-[#D96B38]/40 px-3 py-2 rounded-xl">
                  {mediaUploadError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FieldInput label="Duration (Minutes)" type="number" min="1" max="120"
                value={newLesson.durationMinutes} onChange={(e) => setNewLesson({ ...newLesson, durationMinutes: e.target.value })} />
              <div className="sm:col-span-2">
                <FieldInput label="Or Paste Media / YouTube URL" type="text" placeholder="https://youtube.com/embed/... or /uploads/..."
                  value={newLesson.videoUrl} onChange={(e) => setNewLesson({ ...newLesson, videoUrl: e.target.value })} />
              </div>
            </div>

            <FieldTextarea label="Lesson Notes / Reading Content (Optional)" rows="2" placeholder="Add study summary, instructions, or reading material..."
              value={newLesson.textContent} onChange={(e) => setNewLesson({ ...newLesson, textContent: e.target.value })} />

            <ModalActions onCancel={() => setCreateLessonOpen(false)} submitLabel="Save Lesson" disabled={mediaUploading} />
          </form>
        </Modal>
      )}

      {/* Add Quiz / Assignment Modal */}
      {createQuizOpen && (
        <Modal onClose={() => setCreateQuizOpen(false)} wide>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#D96B38]/15 text-[#D96B38] flex items-center justify-center">
                <Zap size={16} />
              </div>
              <h3 className="text-lg font-black text-[#1B2440]">Add Quiz or Assignment</h3>
            </div>
            <button onClick={() => setCreateQuizOpen(false)} className="p-1.5 text-slate-400 hover:text-[#1B2440] rounded-lg">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleAddQuiz} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: 'quiz', label: 'Auto-Graded Quiz' },
                { val: 'assignment', label: 'File Upload Assignment' }
              ].map(({ val, label }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setNewQuiz({ ...newQuiz, type: val, title: val === 'assignment' ? 'Homework Project Upload' : 'Lesson Quiz' })}
                  className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition cursor-pointer ${
                    newQuiz.type === val
                      ? 'border-[#1B2440] bg-[#1B2440]/8 text-[#1B2440]'
                      : 'border-slate-200 text-slate-500 hover:border-[#D96B38]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FieldInput label="Title" type="text" required value={newQuiz.title}
                onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })} />
              <FieldInput label="Passing Score (%)" type="number" min="0" max="100" value={newQuiz.passScore}
                onChange={(e) => setNewQuiz({ ...newQuiz, passScore: Number(e.target.value) })} />
            </div>

            {newQuiz.type === 'assignment' ? (
              <div className="p-4 rounded-xl bg-[#2F6F48]/10 border border-[#2F6F48]/30 text-xs text-[#1B2440]">
                Students will be able to upload PDF, Word, ZIP, or image homework attachments directly to this assignment for your rubric review in the Grading Queue.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#1B2440] uppercase tracking-wider">Questions</span>
                  <button type="button" onClick={addQuestion}
                    className="text-[11px] font-bold text-[#2F6F48] hover:bg-[#2F6F48]/10 px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer">
                    <Plus size={11} /> Add Question
                  </button>
                </div>

                {newQuiz.questions.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-[#1B2440]/12 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-[#1B2440] uppercase">Q{idx + 1}</span>
                      {newQuiz.questions.length > 1 && (
                        <button type="button" onClick={() => removeQuestion(idx)}
                          className="p-1 text-slate-400 hover:text-[#D96B38] rounded-md transition">
                          <X size={12} />
                        </button>
                      )}
                    </div>
                    <input type="text" required placeholder="Question prompt..."
                      value={q.prompt} onChange={(e) => updateQuestion(idx, 'prompt', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:border-[#D96B38]" />
                    <input type="text" required placeholder="Correct answer..."
                      value={q.correctAnswer} onChange={(e) => updateQuestion(idx, 'correctAnswer', e.target.value)}
                      className="w-full px-3 py-2 border border-[#2F6F48]/40 bg-[#2F6F48]/8 rounded-lg text-xs focus:outline-none focus:border-[#2F6F48] placeholder-[#2F6F48]/60" />
                  </div>
                ))}
              </div>
            )}

            <ModalActions onCancel={() => setCreateQuizOpen(false)} submitLabel={newQuiz.type === 'assignment' ? 'Save Assignment' : 'Save Quiz'} />
          </form>
        </Modal>
      )}
    </div>
  );
}
