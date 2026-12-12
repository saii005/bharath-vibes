import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  PlayCircle,
  CheckCircle,
  BookOpen,
  Clock,
  Award,
  ArrowLeft,
  ArrowRight,
  Video,
  Sparkles,
  FileText,
  Upload,
  Paperclip,
  ExternalLink,
  Download
} from 'lucide-react';
import axiosClient, { resolveMediaUrl, uploadMediaFile } from '../../api/axiosClient';
import AshokaChakra from '../../components/AshokaChakra';

function toEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const ytMatch = rawUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
    const vimeoMatch = rawUrl.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  } catch {
    // Use raw URL
  }
  return rawUrl;
}

export default function Learn() {
  const { celebrate, refreshStats } = useOutletContext() || {};
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [lessonData, setLessonData] = useState(null);
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [submissionAttachment, setSubmissionAttachment] = useState(null);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const [attachmentProgress, setAttachmentProgress] = useState(0);
  const [attachmentError, setAttachmentError] = useState('');
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [lockoutError, setLockoutError] = useState('');
  const videoRef = useRef(null);
  const lastSavedSecRef = useRef(0);

  const fetchCourses = useCallback(async () => {
    try {
      const { data } = await axiosClient.get('/kids/courses');
      setCourses(data || []);
      if (data && data.length > 0 && !selectedCourse) {
        setSelectedCourse(data[0]);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setLockoutError(err.response.data?.message || 'Daily screen time limit reached or learning time is locked.');
      }
    }
  }, [selectedCourse]);

  useEffect(() => {
    let active = true;
    axiosClient.get('/kids/courses').then(({ data }) => {
      if (active) {
        setCourses(data || []);
        if (data && data.length > 0) {
          setSelectedCourse((prev) => prev || data[0]);
        }
        setLoading(false);
      }
    }).catch((err) => {
      if (active) {
        if (err.response?.status === 403) {
          setLockoutError(err.response.data?.message || 'Daily screen time limit reached or learning time is locked.');
        }
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  const loadLesson = async (courseId, lessonId) => {
    try {
      setLockoutError('');
      const { data } = await axiosClient.get(`/kids/courses/${courseId}/lessons/${lessonId}`);
      setLessonData(data);
      setActiveLesson(data.lesson);
      lastSavedSecRef.current = data.resumeAtSeconds || 0;
    } catch (err) {
      if (err.response?.status === 403) {
        setLockoutError(err.response.data?.message || 'Daily screen time limit reached.');
      }
    }
  };

  const saveVideoProgress = async (currentSeconds, minutesDelta = 0) => {
    if (!selectedCourse || !activeLesson) return;
    try {
      await axiosClient.post(`/kids/lessons/${activeLesson._id}/progress`, {
        courseId: selectedCourse._id,
        isComplete: !!lessonData?.isComplete,
        resumeAtSeconds: Math.floor(currentSeconds || 0),
        screenTimeMinutesDelta: minutesDelta
      });
    } catch {
      // Ignore background heartbeat failure
    }
  };

  const markLessonComplete = async () => {
    if (!selectedCourse || !activeLesson) return;
    try {
      await axiosClient.post(`/kids/lessons/${activeLesson._id}/progress`, {
        courseId: selectedCourse._id,
        isComplete: true,
        resumeAtSeconds: Math.floor(videoRef.current?.currentTime || 0),
        screenTimeMinutesDelta: 5
      });
      celebrate?.();
      refreshStats?.();
      fetchCourses();
      loadLesson(selectedCourse._id, activeLesson._id);
    } catch (err) {
      if (err.response?.status === 403) {
        setLockoutError(err.response.data?.message || 'Daily limit reached.');
      }
    }
  };

  const startQuiz = (assessment) => {
    setActiveQuiz(assessment);
    setQuizAnswers({});
    setAssignmentNotes('');
    setSubmissionAttachment(null);
    setAttachmentProgress(0);
    setAttachmentError('');
    setQuizResult(null);
    setQuizModalOpen(true);
  };

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentError('');
    setAttachmentProgress(0);
    setAttachmentUploading(true);
    try {
      const result = await uploadMediaFile('submission', file, setAttachmentProgress);
      setSubmissionAttachment({
        url: result.url,
        name: result.originalname || file.name
      });
    } catch (err) {
      setAttachmentError(err.response?.data?.message || 'Failed to upload assignment attachment.');
    } finally {
      setAttachmentUploading(false);
      e.target.value = '';
    }
  };

  const submitQuiz = async () => {
    if (!selectedCourse || !activeQuiz) return;
    try {
      setSubmittingQuiz(true);
      const isAssignment = activeQuiz.type === 'assignment' || !activeQuiz.questions?.length;
      const answersPayload = isAssignment
        ? (assignmentNotes ? [assignmentNotes] : [])
        : activeQuiz.questions.map((_, idx) => quizAnswers[idx] ?? '');

      const { data } = await axiosClient.post(
        `/kids/courses/${selectedCourse._id}/assessments/${activeQuiz._id}/submit`,
        {
          answers: answersPayload,
          attachmentUrl: submissionAttachment?.url || '',
          attachmentName: submissionAttachment?.name || ''
        }
      );
      setQuizResult(data);
      if (data.passed) {
        celebrate?.();
        refreshStats?.();
        markLessonComplete();
      } else if (data.pendingReview) {
        celebrate?.();
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setLockoutError(err.response.data?.message || 'Daily limit reached.');
      }
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!selectedCourse?._id || downloadingCert) return;
    setDownloadingCert(true);
    try {
      const res = await axiosClient.get(`/kids/courses/${selectedCourse._id}/certificate`, {
        responseType: 'blob'
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `Certificate_${selectedCourse.title.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      // Ignored if no lessons completed yet
    } finally {
      setDownloadingCert(false);
    }
  };

  const renderLessonPlayer = (lesson) => {
    const rawUrl = lesson?.videoUrl || '';
    const resolvedUrl = resolveMediaUrl(rawUrl);
    const lowerUrl = rawUrl.toLowerCase();
    const isEmbed = /youtube\.com|youtu\.be|vimeo\.com/i.test(rawUrl);
    const isPdf = lesson?.contentType === 'pdf' || lowerUrl.endsWith('.pdf');
    const isAudio = /\.(mp3|wav|ogg)(\?|$)/i.test(lowerUrl);
    const isImage = /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(lowerUrl);
    const isDirectVideo =
      /\.(mp4|webm|mov|m4v)(\?|$)/i.test(lowerUrl) ||
      (lesson?.contentType === 'video' && resolvedUrl && !isEmbed && !isPdf && !isAudio && !isImage);

    if (isEmbed) {
      return (
        <div className="aspect-video rounded-2xl overflow-hidden bg-[#000040] border-2 border-[#1B2440]/20 glow-navy">
          <iframe
            src={toEmbedUrl(rawUrl)}
            title={lesson.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }

    if (isDirectVideo && resolvedUrl) {
      return (
        <div className="aspect-video rounded-2xl overflow-hidden bg-black border-2 border-[#1B2440]/25 glow-navy">
          <video
            ref={videoRef}
            src={resolvedUrl}
            controls
            playsInline
            className="w-full h-full object-contain bg-black"
            onLoadedMetadata={() => {
              if (videoRef.current && lessonData?.resumeAtSeconds > 0) {
                videoRef.current.currentTime = lessonData.resumeAtSeconds;
              }
            }}
            onTimeUpdate={() => {
              const sec = Math.floor(videoRef.current?.currentTime || 0);
              if (Math.abs(sec - lastSavedSecRef.current) >= 15) {
                lastSavedSecRef.current = sec;
                saveVideoProgress(sec, 0);
              }
            }}
            onPause={() => saveVideoProgress(videoRef.current?.currentTime || 0, 0)}
            onEnded={() => markLessonComplete()}
          />
        </div>
      );
    }

    if (isPdf && resolvedUrl) {
      return (
        <div className="space-y-3">
          <div className="h-[460px] rounded-2xl overflow-hidden bg-white border-2 border-[#1B2440]/20">
            <iframe src={resolvedUrl} title={lesson.title} className="w-full h-full border-0" />
          </div>
          <div className="flex justify-end">
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B2440] hover:text-white hover:bg-[#1B2440] bg-white px-4 py-2 rounded-xl border border-[#1B2440]/20 transition"
            >
              Open PDF in Full Tab <ExternalLink size={13} />
            </a>
          </div>
        </div>
      );
    }

    if (isAudio && resolvedUrl) {
      return (
        <div className="rounded-2xl p-8 flex flex-col items-center justify-center gap-4 text-center tiranga-hero-bg text-white">
          <div className="text-5xl float">🎧</div>
          <h3 className="font-bold text-lg">{lesson.title}</h3>
          <audio src={resolvedUrl} controls className="w-full max-w-md" />
        </div>
      );
    }

    if (isImage && resolvedUrl) {
      return (
        <div className="rounded-2xl overflow-hidden bg-[#000040]/5 border border-[#1B2440]/15 flex items-center justify-center p-4">
          <img src={resolvedUrl} alt={lesson.title} className="max-h-[440px] rounded-xl object-contain" />
        </div>
      );
    }

    return (
      <div className="rounded-2xl p-8 flex flex-col items-center justify-center text-white relative overflow-hidden min-h-[240px] tiranga-hero-bg">
        <div className="text-center p-4 z-10 max-w-xl space-y-3">
          <div className="w-16 h-16 rounded-full bg-white text-[#1B2440] flex items-center justify-center mx-auto border-2 border-[#D96B38] shadow-lg">
            {lesson.contentType === 'text' ? <FileText size={30} /> : <PlayCircle size={32} />}
          </div>
          <h3 className="font-black text-lg text-white">{lesson.title}</h3>
          <p className="text-xs text-white/80 leading-relaxed">
            {lesson.textContent || 'Interactive Lesson Guide — explore the notes and complete the challenges below!'}
          </p>
        </div>
      </div>
    );
  };

  if (lockoutError) {
    return (
      <div className="py-12 flex items-center justify-center">
        <div className="tiranga-card rounded-3xl p-10 text-center max-w-md w-full border border-[#D96B38]/40">
          <div className="h-1.5 tiranga-ribbon rounded-full mb-6" />
          <div className="text-6xl mb-4 float inline-block">🌙</div>
          <h2 className="text-2xl font-black text-[#1B2440] mb-2">Rest Time, Explorer!</h2>
          <p className="text-slate-600 font-medium leading-relaxed text-sm">{lockoutError}</p>
          <p className="text-xs text-[#D96B38] font-bold mt-4">Ask your parent to adjust screen time or lock hours.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <AshokaChakra size={48} color="#1B2440" fast />
        <p className="text-[#1B2440] text-sm font-bold tracking-wider">Loading your adventures…</p>
      </div>
    );
  }

  if (activeLesson && selectedCourse) {
    const isAssignmentModal = activeQuiz && (activeQuiz.type === 'assignment' || !activeQuiz.questions?.length);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <button
            onClick={() => setActiveLesson(null)}
            className="tiranga-card flex items-center gap-2 font-bold text-[#1B2440] text-xs px-5 py-2.5 rounded-2xl hover:border-[#D96B38] transition cursor-pointer"
          >
            <ArrowLeft size={16} /> Back to Adventure Map
          </button>
          <span className="text-xs font-black uppercase tracking-wider bg-[#1B2440] text-white px-4 py-1.5 rounded-full">
            {selectedCourse.title}
          </span>
        </div>

        <div className="tiranga-card rounded-3xl p-6 space-y-6 overflow-hidden">
          <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-[#1B2440]/10">
            <div>
              <h1 className="text-2xl font-black text-[#1B2440]">{activeLesson.title}</h1>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 font-semibold">
                <Clock size={13} className="text-[#D96B38]" /> {activeLesson.durationMinutes || 10} minutes •{' '}
                <span className="uppercase text-[#2F6F48]">{activeLesson.contentType || 'video'}</span>
              </p>
            </div>
            {lessonData?.isComplete ? (
              <span className="flex items-center gap-1.5 text-xs font-black bg-[#2F6F48]/12 text-[#2F6F48] px-4 py-2 rounded-full border border-[#2F6F48]/30">
                <CheckCircle size={15} /> Completed!
              </span>
            ) : (
              <button
                onClick={markLessonComplete}
                className="flex items-center gap-2 text-xs font-bold bg-[#2F6F48] hover:bg-[#245A39] text-white px-5 py-2.5 rounded-2xl transition glow-green cursor-pointer"
              >
                <CheckCircle size={15} /> Mark as Done
              </button>
            )}
          </div>

          {renderLessonPlayer(activeLesson)}

          {activeLesson.textContent && activeLesson.videoUrl && (
            <div className="p-5 rounded-2xl bg-[#D96B38]/8 border border-[#D96B38]/30 text-sm text-[#1B2440] leading-relaxed">
              <p className="text-xs font-black uppercase tracking-wider text-[#b85600] mb-2 flex items-center gap-1.5">
                <FileText size={14} /> Lesson Notes
              </p>
              <p className="whitespace-pre-line">{activeLesson.textContent}</p>
            </div>
          )}

          {activeLesson.assessments && activeLesson.assessments.length > 0 && (
            <div className="mt-4 pt-6 border-t border-[#1B2440]/10">
              <h3 className="text-lg font-black text-[#1B2440] mb-4 flex items-center gap-2">
                <Award className="text-[#D96B38]" size={20} /> Lesson Quizzes &amp; Assignments
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeLesson.assessments.map((assessment) => {
                  const isAssignment = assessment.type === 'assignment' || !assessment.questions?.length;
                  return (
                    <div
                      key={assessment._id}
                      className="p-5 rounded-2xl bg-[#1B2440]/[0.03] border border-[#1B2440]/15 flex items-center justify-between gap-3"
                    >
                      <div>
                        <h4 className="font-bold text-[#1B2440]">{assessment.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {isAssignment
                            ? 'File Upload / Project Assignment'
                            : `${assessment.questions?.length || 0} Questions • Pass: ${assessment.passScore || 60}%`}
                        </p>
                      </div>
                      <button
                        onClick={() => startQuiz(assessment)}
                        className="px-4 py-2 font-bold rounded-xl text-xs text-white bg-[#1B2440] hover:bg-[#141A30] flex items-center gap-1.5 transition shrink-0 cursor-pointer"
                      >
                        {isAssignment ? <Upload size={13} /> : <Sparkles size={13} />}
                        {isAssignment ? 'Submit Work' : 'Start Quiz'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {quizModalOpen && activeQuiz && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2440]/40 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto scrollbar-thin shadow-2xl border border-[#1B2440]/15">
              <div className="h-1 tiranga-ribbon rounded-full mb-4" />
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
                <h3 className="text-xl font-black text-[#1B2440]">{activeQuiz.title}</h3>
                <button
                  onClick={() => setQuizModalOpen(false)}
                  className="text-slate-400 hover:text-[#1B2440] font-bold w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center transition"
                >
                  ✕
                </button>
              </div>

              {quizResult ? (
                <div className="text-center py-6">
                  <div className="text-7xl mb-4 float inline-block">
                    {quizResult.pendingReview ? '📝' : quizResult.passed ? '🎉' : '💪'}
                  </div>
                  <h4 className="text-2xl font-black text-[#1B2440] mt-2">
                    {quizResult.pendingReview
                      ? 'Submitted for Teacher Review!'
                      : quizResult.passed
                      ? 'Awesome! You Passed!'
                      : 'Great Effort! Try Again!'}
                  </h4>
                  {quizResult.pendingReview ? (
                    <p className="text-slate-600 mt-3 text-sm">
                      Your teacher will review your submission and send feedback soon.
                    </p>
                  ) : (
                    <p className="text-slate-600 mt-3">
                      Your Score:{' '}
                      <span className="font-black text-[#2F6F48] text-xl">{quizResult.score}%</span>{' '}
                      <span className="text-sm">(Pass: {activeQuiz.passScore}%)</span>
                    </p>
                  )}
                  {quizResult.passed && (
                    <div className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full font-bold text-sm text-[#2F6F48] bg-[#2F6F48]/10 border border-[#2F6F48]/30">
                      ⭐ +1 Star Earned &nbsp;•&nbsp; ⚡ +25 XP
                    </div>
                  )}
                  <button
                    onClick={() => { setQuizModalOpen(false); setQuizResult(null); }}
                    className="mt-7 px-8 py-3 font-bold rounded-2xl text-white bg-[#1B2440] hover:bg-[#141A30] transition block mx-auto cursor-pointer"
                  >
                    Continue Learning
                  </button>
                </div>
              ) : isAssignmentModal ? (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-[#1B2440]">Notes or Answer Summary</label>
                    <textarea
                      rows="3"
                      value={assignmentNotes}
                      onChange={(e) => setAssignmentNotes(e.target.value)}
                      placeholder="Write a short note about your project or homework..."
                      className="w-full px-4 py-3 rounded-2xl text-sm text-[#1B2440] placeholder-slate-400 bg-slate-50 border border-[#1B2440]/15 focus:outline-none focus:border-[#D96B38]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-[#1B2440]">
                      Attach Homework File (PDF, Word, ZIP, TXT, or Image — max 25 MB)
                    </label>
                    {submissionAttachment ? (
                      <div className="p-3.5 rounded-2xl bg-[#2F6F48]/10 border border-[#2F6F48]/30 flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 font-bold text-[#2F6F48] truncate">
                          <Paperclip size={14} /> {submissionAttachment.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSubmissionAttachment(null)}
                          className="text-[#b85600] hover:underline font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-[#D96B38]/50 bg-[#D96B38]/8 hover:bg-[#D96B38]/15 cursor-pointer transition text-center">
                        <Upload size={22} className="text-[#D96B38]" />
                        <span className="text-xs font-bold text-[#1B2440]">
                          {attachmentUploading ? `Uploading… ${attachmentProgress}%` : 'Choose file to attach'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.txt,.zip,image/*"
                          onChange={handleAttachmentUpload}
                          disabled={attachmentUploading}
                          className="hidden"
                        />
                      </label>
                    )}

                    {attachmentError && (
                      <p className="text-xs text-[#9a4600] bg-[#D96B38]/15 border border-[#D96B38]/40 px-3 py-2 rounded-xl">
                        {attachmentError}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={submitQuiz}
                    disabled={submittingQuiz || attachmentUploading || (!submissionAttachment && !assignmentNotes.trim())}
                    className="w-full py-3 font-bold rounded-2xl text-white bg-[#1B2440] hover:bg-[#141A30] transition disabled:opacity-40 cursor-pointer"
                  >
                    {submittingQuiz ? 'Sending…' : 'Submit Assignment'}
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {activeQuiz.questions.map((q, qIndex) => (
                    <div key={qIndex} className="p-4 rounded-2xl bg-slate-50 border border-[#1B2440]/10">
                      <p className="font-bold text-[#1B2440] text-sm mb-3">
                        {qIndex + 1}. {q.prompt}
                      </p>
                      <div className="space-y-2">
                        {(q.options || ['True', 'False']).map((opt, optIndex) => (
                          <label
                            key={optIndex}
                            className={`flex items-center gap-3 p-3 rounded-xl text-sm font-semibold cursor-pointer border transition-all ${
                              quizAnswers[qIndex] === opt
                                ? 'bg-[#1B2440]/10 border-[#1B2440] text-[#1B2440]'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-[#D96B38]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${qIndex}`}
                              value={opt}
                              checked={quizAnswers[qIndex] === opt}
                              onChange={() => setQuizAnswers({ ...quizAnswers, [qIndex]: opt })}
                              className="accent-[#1B2440]"
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={submitQuiz}
                    disabled={submittingQuiz || Object.keys(quizAnswers).length < activeQuiz.questions.length}
                    className="w-full py-3 font-bold rounded-2xl text-white bg-[#2F6F48] hover:bg-[#245A39] transition disabled:opacity-40 cursor-pointer"
                  >
                    {submittingQuiz ? 'Grading…' : 'Submit Answers'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {courses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-3">
            <h2 className="text-lg font-black text-[#1B2440] flex items-center gap-2 mb-4">
              <BookOpen size={20} className="text-[#D96B38]" /> My Adventures
            </h2>
            <div className="space-y-2.5">
              {courses.map((course) => {
                const isSelected = selectedCourse?._id === course._id;
                return (
                  <div
                    key={course._id}
                    onClick={() => setSelectedCourse(course)}
                    className={`tiranga-card p-4 rounded-3xl cursor-pointer transition-all card-hover border-l-4 ${
                      isSelected
                        ? 'border-l-[#D96B38] border-[#1B2440]/30 bg-white'
                        : 'border-l-transparent hover:border-l-[#2F6F48]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#D96B38]/15 text-[#b85600]">
                        {course.level || 'Beginner'}
                      </span>
                      <span className="text-xs font-black text-[#2F6F48]">{course.progressPercent}%</span>
                    </div>
                    <h3 className="font-bold text-[#1B2440] text-sm">{course.title}</h3>
                    <div className="w-full rounded-full mt-3 overflow-hidden bg-slate-100 h-2">
                      <div
                        className="h-full rounded-full tiranga-ribbon transition-all duration-500"
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            {selectedCourse ? (
              <div className="tiranga-card rounded-3xl p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <h2 className="text-2xl font-black text-[#1B2440]">{selectedCourse.title}</h2>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black px-3.5 py-1.5 rounded-2xl bg-[#2F6F48]/12 text-[#2F6F48] border border-[#2F6F48]/30">
                        {selectedCourse.completedLessons} / {selectedCourse.totalLessons} Done
                      </span>
                      {selectedCourse.completedLessons >= 1 && (
                        <button
                          onClick={handleDownloadCertificate}
                          disabled={downloadingCert}
                          className="text-xs font-bold px-3.5 py-1.5 rounded-2xl bg-[#D96B38] hover:bg-[#e88420] text-white flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                        >
                          <Download size={13} />
                          {downloadingCert ? 'Generating…' : 'Certificate PDF'}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    {selectedCourse.description || 'Explore interactive lessons and fun quizzes!'}
                  </p>
                </div>

                <div className="space-y-6">
                  {selectedCourse.modules && selectedCourse.modules.length > 0 ? (
                    selectedCourse.modules.map((mod, idx) => (
                      <div key={mod._id || idx} className="space-y-3">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 bg-[#1B2440] text-white">
                            {idx + 1}
                          </span>
                          <h4 className="font-bold text-[#1B2440] text-sm">{mod.title}</h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-10">
                          {mod.lessons && mod.lessons.map((lesson) => (
                            <div
                              key={lesson._id}
                              onClick={() => loadLesson(selectedCourse._id, lesson._id)}
                              className={`p-4 rounded-2xl cursor-pointer flex items-center justify-between transition-all hover:-translate-y-0.5 border ${
                                lesson.isComplete
                                  ? 'bg-[#2F6F48]/10 border-[#2F6F48]/35'
                                  : 'bg-white border-[#1B2440]/12 hover:border-[#D96B38]'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    lesson.isComplete
                                      ? 'bg-[#2F6F48] text-white'
                                      : 'bg-[#D96B38]/15 text-[#D96B38]'
                                  }`}
                                >
                                  {lesson.isComplete ? (
                                    <CheckCircle size={18} />
                                  ) : lesson.contentType === 'pdf' || lesson.contentType === 'text' ? (
                                    <FileText size={18} />
                                  ) : (
                                    <Video size={18} />
                                  )}
                                </div>
                                <div>
                                  <p className="font-bold text-[#1B2440] text-sm">{lesson.title}</p>
                                  <p className="text-[11px] text-slate-500">{lesson.durationMinutes || 10} mins</p>
                                </div>
                              </div>
                              <ArrowRight size={15} className="text-[#1B2440]/50 shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-slate-400">
                      No modules published yet in this course.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="tiranga-card rounded-3xl p-10 text-center">
                <p className="text-slate-500">Select a course to view lessons.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="tiranga-card rounded-3xl p-12 text-center max-w-lg mx-auto">
          <div className="text-6xl mb-4">🎨🚀</div>
          <h3 className="text-xl font-black text-[#1B2440] mb-2">No Adventures Found Yet</h3>
          <p className="text-sm text-slate-500">Ask your teacher to publish new course modules!</p>
        </div>
      )}
    </div>
  );
}
