import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight, ArrowRight, Sparkles, RotateCcw, Eraser,
  CheckCircle2, XCircle, Play, GraduationCap, Users, Rocket, ShieldCheck,
  PenTool, Clock, Award
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AshokaChakra from '../components/AshokaChakra';

const MotionDiv = motion.div;

const ENGINE_STAGES = [
  {
    num: '01',
    key: 'plan',
    title: 'Potential -> Plan',
    subtitle: 'Chapters sliced into 20-minute missions.',
    body: 'Instead of overwhelming 3-hour marathons, every chapter breaks into calm daily micro-lessons built for consistent momentum.',
    accent: '#E8946F',
    badge: 'Auto-Scheduled Daily Focus',
    angle: 0
  },
  {
    num: '02',
    key: 'teach',
    title: 'Plan -> Teach',
    subtitle: 'True mastery begins when you explain it aloud.',
    body: 'Learners sketch ideas on interactive chalkboards, engage with live educators, and uncover hidden knowledge gaps immediately.',
    accent: '#D9A93A',
    badge: 'Protégé Effect in Motion',
    angle: 90
  },
  {
    num: '03',
    key: 'prove',
    title: 'Teach -> Prove',
    subtitle: 'Short daily quizzes that cement recall.',
    body: 'Every 20-minute session ends with a crisp retrieval quiz, step-by-step rubric explanations, and instant XP feedback.',
    accent: '#3F8F5E',
    badge: 'Instant Retrieval Practice',
    angle: 180
  },
  {
    num: '04',
    key: 'certify',
    title: 'Prove -> Certify',
    subtitle: 'Parents see proof. Kids earn real milestones.',
    body: 'Verified PDF completion certificates, report cards, bedtime screen limits, and unified teacher-parent insights.',
    accent: '#1B2440',
    badge: 'Certified PDF Milestones',
    angle: 270
  }
];

const SANDBOX_LESSONS = [
  {
    id: 'photo',
    day: 'Mon',
    topic: 'Photosynthesis',
    duration: '20 min · Active',
    note: 'light reaction -> splits H2O -> makes ATP energy -> dark reaction fixes CO2 into glucose!',
    question: 'Which stage of photosynthesis does not directly require sunlight?',
    options: ['Splitting of water molecules', 'Fixing CO2 into glucose', 'Exciting chlorophyll electrons'],
    correctIndex: 1,
    explanation: 'The Calvin cycle ("dark reaction") uses stored ATP and NADPH made earlier, so it can fix CO2 into glucose without direct photons.'
  },
  {
    id: 'solar',
    day: 'Wed',
    topic: 'Orbital Gravity',
    duration: '20 min · Teach Back',
    note: 'Why does Earth stay in orbit? Forward speed balances inward pull -> perpetual freefall!',
    question: 'What keeps a satellite moving cleanly in orbit around Earth?',
    options: ['Zero gravity in space', 'Tangential velocity balancing gravity', 'Magnetic solar winds'],
    correctIndex: 1,
    explanation: 'Gravity pulls continuously inward while orbital sideways velocity keeps the path curving smoothly around the planet.'
  },
  {
    id: 'newton',
    day: 'Fri',
    topic: 'Kinetic Momentum',
    duration: '20 min · Prove Quiz',
    note: 'Kinetic energy = 1/2 m v^2 -> double your study speed, quadruple recall momentum!',
    question: 'A body at rest remains at rest unless compelled by what?',
    options: ['Balanced internal temperature', 'An unbalanced external force', 'Equilibrium inertia'],
    correctIndex: 1,
    explanation: 'Newton’s First Law: inertia resists changes in motion until a net unbalanced external force nudges the system.'
  }
];

const PORTALS = [
  {
    num: '01',
    role: 'kid',
    title: 'Student Studio',
    email: 'demokid@lumina.com',
    tagline: 'Video lessons, interactive quizzes, stars, XP & PDF certificates',
    accent: '#3F8F5E',
    icon: Rocket,
    note: 'Kids love earning badges'
  },
  {
    num: '02',
    role: 'parent',
    title: 'Parent Guardian',
    email: 'demoparent@lumina.com',
    tagline: 'Daily screen-time limits, curfew lock, gradebook & report card PDFs',
    accent: '#E8946F',
    icon: Users,
    note: 'Transparent home insights'
  },
  {
    num: '03',
    role: 'teacher',
    title: 'Educator Console',
    email: 'demoteacher@lumina.com',
    tagline: 'Curriculum builder, media uploads, live cohorts & rubric grading',
    accent: '#1B2440',
    icon: GraduationCap,
    note: 'Built for teaching speed'
  },
  {
    num: '04',
    role: 'admin',
    title: 'Admin Governance',
    email: 'demoadmin@lumina.com',
    tagline: 'User moderation, role controls, 2FA posture, courses & revenue ledger',
    accent: '#D9A93A',
    icon: ShieldCheck,
    note: 'Full platform command'
  }
];

export default function Landing() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [penColor, setPenColor] = useState('#F6B89A');
  const [busyRole, setBusyRole] = useState('');
  const [authError, setAuthError] = useState('');

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  const stage = ENGINE_STAGES[activeStageIdx];
  const lesson = SANDBOX_LESSONS[selectedLessonIdx];

  const drawStarterDiagram = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(246, 184, 154, 0.9)';
    ctx.lineWidth = 2.5;

    // Sketched loop arrows
    ctx.beginPath();
    ctx.arc(w * 0.28, h * 0.48, 34, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 244, 232, 0.85)';
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.46);
    ctx.quadraticCurveTo(w * 0.5, h * 0.25, w * 0.62, h * 0.46);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(116, 198, 157, 0.9)';
    ctx.strokeRect(w * 0.64, h * 0.34, 86, 56);

    ctx.fillStyle = 'rgba(251, 244, 232, 0.85)';
    ctx.font = '600 15px Caveat, cursive';
    ctx.fillText('1. Idea', w * 0.22, h * 0.51);
    ctx.fillText('explain aloud!', w * 0.42, h * 0.31);
    ctx.fillText('2. Prove ✓', w * 0.68, h * 0.51);
    ctx.fillStyle = 'rgba(246, 184, 154, 0.85)';
    ctx.fillText('Try sketching below with your mouse...', 20, h - 18);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 440;
    canvas.height = 220;
    drawStarterDiagram();
  }, [selectedLessonIdx]);

  const getPointerCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const { x, y } = getPointerCoords(e);
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerCoords(e);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleQuickDemo = async (portal) => {
    setAuthError('');
    setBusyRole(portal.role);
    try {
      const user = await login(portal.email, 'password123');
      if (user?.requires2FA) {
        navigate('/login');
        return;
      }
      if (user?.role === 'kid') navigate('/kids/rewards');
      else if (user?.role === 'parent') navigate('/parents/dashboard');
      else if (user?.role === 'teacher') navigate('/teacher/curriculum');
      else if (user?.role === 'admin') navigate('/admin/overview');
      else navigate('/login');
    } catch (err) {
      setAuthError(err?.response?.data?.message || 'Unable to launch demo right now.');
    } finally {
      setBusyRole('');
    }
  };

  return (
    <div className="min-h-screen paper-grid-bg text-[#1B2440] selection:bg-[#F6B89A]/45 selection:text-[#141A30] overflow-x-hidden">
      <div className="tiranga-ribbon sticky top-0 z-50 w-full" />

      {/* ── MINIMAL FLOATING EDITORIAL NAV ── */}
      <header className="sticky top-[4px] z-40 tiranga-glass border-b border-[#1B2440]/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-[#FFFAF1] border border-[#1B2440]/15 shadow-xs flex items-center justify-center group-hover:rotate-12 transition-transform duration-300">
              <AshokaChakra size={24} color="#1B2440" />
            </div>
            <div className="leading-none">
              <span className="font-editorial font-black text-xl tracking-tight text-[#1B2440]">
                Bharath Vibes
              </span>
              <span className="block font-hand text-sm text-[#E8946F] font-semibold -mt-0.5">
                Learn it. Teach it. Own it.
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#5B627A]">
            <a href="#engine" className="hover:text-[#1B2440] transition-colors">
              The Engine
            </a>
            <a href="#sandbox" className="hover:text-[#1B2440] transition-colors">
              Interactive Sandbox
            </a>
            <a href="#portals" className="hover:text-[#1B2440] transition-colors">
              4 Live Portals
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold text-[#1B2440] border border-[#1B2440]/15 bg-[#FFFAF1] hover:border-[#1B2440]/35 transition"
            >
              Sign In
            </Link>
            <a
              href="#portals"
              className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-[#1B2440] text-[#FBF4E8] hover:bg-[#141A30] shadow-sm flex items-center gap-1.5 transition"
            >
              <span>Launch Demo</span>
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </header>

      {/* ── HERO SECTION: KINETIC METHOD SHOWCASE ── */}
      <section id="top" className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Typography Statement */}
          <MotionDiv
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFAF1] border border-[#1B2440]/12 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#E8946F] animate-pulse" />
              <span className="text-xs font-bold tracking-wide text-[#5B627A]">
                Kinetic Learning Ecosystem · K–10 Platform
              </span>
            </div>

            <div className="space-y-3">
              <p className="font-hand text-2xl sm:text-3xl text-[#2F6F48] font-bold -rotate-1 inline-block">
                “Potential energy moves nothing until you push it.”
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-black text-[#1B2440] leading-[1.08] tracking-tight">
                Stop cramming the night before. Learn in{' '}
                <span className="italic text-[#E8946F] hand-underline">20 calm minutes.</span>
              </h1>
            </div>

            <p className="text-base sm:text-lg text-[#5B627A] leading-relaxed max-w-xl">
              Bharath Vibes blends a structured study loop, live educator whiteboards, parental visibility, and certified progress — turning passive watching into unforgettable mastery.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#sandbox"
                className="px-6 py-3.5 rounded-full bg-[#1B2440] text-[#FBF4E8] font-bold text-sm hover:bg-[#141A30] shadow-md flex items-center gap-2 transition"
              >
                <PenTool size={16} className="text-[#F6B89A]" />
                Try Interactive Sandbox
              </a>
              <a
                href="#portals"
                className="px-6 py-3.5 rounded-full bg-[#FFFAF1] text-[#1B2440] border border-[#1B2440]/20 hover:border-[#E8946F] font-bold text-sm flex items-center gap-2 transition"
              >
                <Play size={15} className="fill-[#3F8F5E] text-[#3F8F5E]" />
                Explore All 4 Portals
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#1B2440]/10 max-w-lg">
              <div>
                <p className="font-editorial text-2xl font-black text-[#1B2440]">20m</p>
                <p className="text-xs font-semibold text-[#5B627A]">Daily Focused Loop</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-black text-[#3F8F5E]">4 Roles</p>
                <p className="text-xs font-semibold text-[#5B627A]">Kid, Parent, Teacher, Admin</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-black text-[#E8946F]">100%</p>
                <p className="text-xs font-semibold text-[#5B627A]">PDF Report &amp; Certs</p>
              </div>
            </div>
          </MotionDiv>

          {/* Right Interactive Kinetic Learning Machine */}
          <MotionDiv
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
            id="engine"
          >
            <div className="tiranga-hero-bg text-[#FBF4E8] rounded-[28px] p-6 sm:p-8 shadow-2xl border border-[#1B2440]/20 relative overflow-hidden">
              <div className="flex items-center justify-between mb-6 relative z-10">
                <div>
                  <span className="font-hand text-xl text-[#F6B89A] block">Interactive Physics Engine</span>
                  <h2 className="font-editorial text-xl font-bold text-white">
                    Click a stage to give it a push
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStageIdx((prev) => (prev + 1) % ENGINE_STAGES.length)}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-[#FBF4E8] flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Sparkles size={14} className="text-[#F6B89A]" />
                  Give a Push →
                </button>
              </div>

              {/* Animated Kinetic Pendulum / Orbit SVG */}
              <div className="relative h-56 flex items-center justify-center my-2">
                <svg viewBox="0 0 360 200" className="w-full h-full max-w-[360px]">
                  {/* Dashed kinetic orbit track */}
                  <circle
                    cx="180"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke="rgba(251,244,232,0.16)"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                  />
                  {/* Sweeping active arc */}
                  <motion.circle
                    cx="180"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke={stage.accent === '#1B2440' ? '#FBF4E8' : stage.accent}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray="120 400"
                    animate={{ rotate: stage.angle }}
                    transition={{ type: 'spring', stiffness: 90, damping: 16 }}
                    style={{ originX: '180px', originY: '100px' }}
                  />

                  {/* Kinetic rotating flywheel pointer */}
                  <motion.g
                    animate={{ rotate: stage.angle }}
                    transition={{ type: 'spring', stiffness: 100, damping: 14 }}
                    style={{ originX: '180px', originY: '100px' }}
                  >
                    <line
                      x1="180"
                      y1="100"
                      x2="180"
                      y2="24"
                      stroke="#F6B89A"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="180" cy="24" r="9" fill="#E8946F" stroke="#FBF4E8" strokeWidth="2.5" />
                  </motion.g>

                  {/* Center Kinetic Core */}
                  <circle cx="180" cy="100" r="34" fill="#1B2440" stroke="rgba(246,184,154,0.45)" strokeWidth="2" />
                  <text
                    x="180"
                    y="97"
                    textAnchor="middle"
                    fill="#F6B89A"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="DM Sans, sans-serif"
                  >
                    STAGE {stage.num}
                  </text>
                  <text
                    x="180"
                    y="114"
                    textAnchor="middle"
                    fill="#FBF4E8"
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="Playfair Display, serif"
                  >
                    {stage.key.toUpperCase()}
                  </text>

                  {/* Orbit Node Dots */}
                  {ENGINE_STAGES.map((st, idx) => {
                    const coords = [
                      { x: 180, y: 24 },
                      { x: 256, y: 100 },
                      { x: 180, y: 176 },
                      { x: 104, y: 100 }
                    ][idx];
                    const active = idx === activeStageIdx;
                    return (
                      <g
                        key={st.key}
                        onClick={() => setActiveStageIdx(idx)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={active ? 13 : 9}
                          fill={active ? '#FBF4E8' : '#1B2440'}
                          stroke={active ? '#E8946F' : 'rgba(251,244,232,0.4)'}
                          strokeWidth="2"
                        />
                        <text
                          x={coords.x}
                          y={coords.y + 3.5}
                          textAnchor="middle"
                          fill={active ? '#1B2440' : '#FBF4E8'}
                          fontSize="9"
                          fontWeight="800"
                        >
                          {st.num}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Interactive Stage Pills */}
              <div className="grid grid-cols-4 gap-2 mb-5">
                {ENGINE_STAGES.map((st, idx) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                      idx === activeStageIdx
                        ? 'bg-[#FFFAF1] text-[#1B2440] border-[#FFFAF1] shadow-sm'
                        : 'bg-white/5 text-[#FBF4E8]/75 border-white/10 hover:bg-white/12'
                    }`}
                  >
                    <span className="opacity-65 mr-1">{st.num}</span>
                    <span className="capitalize">{st.key}</span>
                  </button>
                ))}
              </div>

              {/* Active Stage Readout */}
              <AnimatePresence mode="wait">
                <MotionDiv
                  key={stage.key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="p-4 sm:p-5 rounded-2xl bg-white/8 border border-white/12 backdrop-blur-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-lg sm:text-xl font-bold text-white">
                      {stage.title}
                    </h3>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8946F]/25 text-[#F6B89A] border border-[#E8946F]/40">
                      {stage.badge}
                    </span>
                  </div>
                  <p className="font-hand text-lg text-[#74C69D]">{stage.subtitle}</p>
                  <p className="text-xs sm:text-sm text-[#FBF4E8]/80 leading-relaxed">{stage.body}</p>
                </MotionDiv>
              </AnimatePresence>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* ── INTERACTIVE 3-SYSTEM LEARNING SANDBOX (PLAN · TEACH BOARD · PROVE QUIZ) ── */}
      <section id="sandbox" className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="font-hand text-2xl text-[#E8946F] font-bold">
            Try the workflow live right here ↓
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-black text-[#1B2440]">
            Three systems. One calm daily loop.
          </h2>
          <p className="text-sm sm:text-base text-[#5B627A]">
            Pick a sub-topic on the left, sketch on the chalkboard in the middle, and prove it on the right.
          </p>
        </div>

        <div className="editorial-card p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 1. PLAN COLUMN */}
          <div className="lg:col-span-3 flex flex-col justify-between bg-[#FBF4E8] rounded-2xl p-4 border border-[#1B2440]/10 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5B627A]">
                  01 · Smart Plan
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3F8F5E]">
                  <Clock size={12} /> 20:00
                </span>
              </div>
              <div className="space-y-2">
                {SANDBOX_LESSONS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedLessonIdx(idx);
                      setSelectedOption(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      idx === selectedLessonIdx
                        ? 'bg-[#1B2440] text-[#FBF4E8] border-[#1B2440] shadow-sm'
                        : 'bg-[#FFFAF1] text-[#1B2440] border-[#1B2440]/10 hover:border-[#E8946F]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold opacity-75">
                      <span>{item.day}</span>
                      <span>{item.duration}</span>
                    </div>
                    <p className="font-bold text-sm mt-0.5">{item.topic}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#FFFAF1] border border-dashed border-[#1B2440]/20">
              <p className="font-hand text-base text-[#1B2440] leading-snug">
                “{lesson.note}”
              </p>
            </div>
          </div>

          {/* 2. TEACH CHALKBOARD COLUMN */}
          <div className="lg:col-span-5 flex flex-col rounded-2xl tiranga-hero-bg text-[#FBF4E8] p-4 border border-[#1B2440]/20">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F6B89A]">
                  02 · Shared Feynboard
                </span>
                <p className="font-hand text-lg text-white leading-tight">
                  Sketch "{lesson.topic}" with chalk
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { color: '#F6B89A', label: 'Peach Chalk' },
                  { color: '#FBF4E8', label: 'Cream Chalk' },
                  { color: '#74C69D', label: 'Sage Chalk' }
                ].map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    title={c.label}
                    onClick={() => setPenColor(c.color)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                      penColor === c.color ? 'scale-115 border-white' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c.color }}
                  />
                ))}
                <button
                  type="button"
                  onClick={drawStarterDiagram}
                  title="Reset Sketch"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  title="Clear Board"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
                >
                  <Eraser size={13} />
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-xl bg-[#0F1426] border border-white/10 overflow-hidden relative min-h-[220px]">
              <canvas
                ref={canvasRef}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                className="w-full h-[220px] block cursor-crosshair touch-none"
              />
            </div>
          </div>

          {/* 3. PROVE MICRO-QUIZ COLUMN */}
          <div className="lg:col-span-4 flex flex-col justify-between bg-[#FBF4E8] rounded-2xl p-4 border border-[#1B2440]/10 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3F8F5E]">
                  03 · Daily Proof Quiz
                </span>
                <Award size={15} className="text-[#D9A93A]" />
              </div>

              <h3 className="font-editorial text-lg font-bold text-[#1B2440] leading-snug">
                {lesson.question}
              </h3>

              <div className="space-y-2">
                {lesson.options.map((opt, idx) => {
                  const chosen = selectedOption === idx;
                  const isCorrect = idx === lesson.correctIndex;
                  let style = 'bg-[#FFFAF1] border-[#1B2440]/12 text-[#1B2440] hover:border-[#1B2440]/35';
                  if (selectedOption !== null) {
                    if (isCorrect) {
                      style = 'bg-[#3F8F5E]/15 border-[#3F8F5E] text-[#1B2440] font-bold';
                    } else if (chosen) {
                      style = 'bg-[#E8946F]/20 border-[#E8946F] text-[#1B2440]';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${style}`}
                    >
                      <span>{opt}</span>
                      {selectedOption !== null && isCorrect && (
                        <CheckCircle2 size={15} className="text-[#3F8F5E] shrink-0" />
                      )}
                      {selectedOption !== null && chosen && !isCorrect && (
                        <XCircle size={15} className="text-[#E8946F] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="min-h-[78px] p-3 rounded-xl bg-[#FFFAF1] border border-[#1B2440]/10">
              {selectedOption === null ? (
                <p className="font-hand text-lg text-[#5B627A]">
                  Select an option above to verify your concept clarity...
                </p>
              ) : (
                <div className="space-y-1">
                  <p className="font-hand text-lg font-bold text-[#3F8F5E]">
                    {selectedOption === lesson.correctIndex
                      ? 'Spot on! +25 XP Concept Mastery ✓'
                      : 'Aha! Look closely at the solution:'}
                  </p>
                  <p className="text-xs text-[#5B627A] leading-relaxed">{lesson.explanation}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 4 LIVE PORTAL WORKSPACES LAUNCHER ── */}
      <section id="portals" className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-hand text-2xl text-[#3F8F5E] font-bold">
              Step straight inside any workspace
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-black text-[#1B2440]">
              Four Unified Portals. One Aesthetic.
            </h2>
          </div>
          <Link
            to="/login"
            className="text-sm font-bold text-[#1B2440] underline decoration-[#E8946F] decoration-2 underline-offset-4 hover:text-[#E8946F] transition"
          >
            Or open standard Sign In / Register screen →
          </Link>
        </div>

        {authError && (
          <div className="mb-6 p-3.5 rounded-2xl bg-[#E8946F]/20 border border-[#E8946F] text-sm font-bold text-[#1B2440]">
            {authError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            const isBusy = busyRole === portal.role;
            return (
              <div
                key={portal.role}
                className="editorial-card p-6 flex flex-col justify-between card-hover relative overflow-hidden"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: portal.accent }}
                />
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-2xl font-black text-[#1B2440]/25">
                      {portal.num}
                    </span>
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-[#FFFAF1] shadow-sm"
                      style={{ backgroundColor: portal.accent }}
                    >
                      <Icon size={18} />
                    </div>
                  </div>
                  <div>
                    <p className="font-hand text-lg font-bold" style={{ color: portal.accent }}>
                      {portal.note}
                    </p>
                    <h3 className="font-editorial text-xl font-black text-[#1B2440]">
                      {portal.title}
                    </h3>
                    <p className="text-xs text-[#5B627A] leading-relaxed mt-2">
                      {portal.tagline}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(busyRole)}
                  onClick={() => handleQuickDemo(portal)}
                  className="mt-6 w-full py-2.5 px-4 rounded-xl bg-[#1B2440] hover:bg-[#141A30] text-[#FBF4E8] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <span>{isBusy ? 'Opening Workspace...' : 'Enter Live Demo'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[#1B2440]/10 bg-[#FFFAF1]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5B627A]">
          <p className="font-semibold">
            © {new Date().getFullYear()} <span className="font-editorial font-bold text-[#1B2440]">Bharath Vibes</span> — Kinetic Editorial Learning Platform
          </p>
          <p className="font-hand text-base text-[#3F8F5E]">
            Plan 20 min · Teach clearly · Prove with calm focus
          </p>
        </div>
      </footer>
    </div>
  );
}
