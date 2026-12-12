import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap, Users, Rocket, ArrowRight, ArrowLeft,
  Lock, Mail, User, ShieldCheck
} from 'lucide-react';
import AshokaChakra from '../components/AshokaChakra';

const MotionDiv = motion.div;

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('parent');
  const [error, setError] = useState('');

  // 2FA login challenge state
  const [twoFactorStep, setTwoFactorStep] = useState(null); // { tempToken, email }
  const [totpCode, setTotpCode] = useState('');

  const { login, verifyTwoFactorLogin, register, loading } = useAuth();
  const navigate = useNavigate();

  const handleAuthSuccess = (user) => {
    if (user?.role === 'kid') navigate('/kids/rewards');
    else if (user?.role === 'parent') navigate('/parents/dashboard');
    else if (user?.role === 'teacher') navigate('/teacher/curriculum');
    else if (user?.role === 'admin') navigate('/admin/overview');
    else navigate('/');
  };

  const handleLogin = async (userEmail, userPassword) => {
    setError('');
    try {
      const res = await login(userEmail, userPassword);
      if (res?.requires2FA) {
        setTwoFactorStep({ tempToken: res.tempToken, email: userEmail });
        setTotpCode('');
        return;
      }
      handleAuthSuccess(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid email or password');
    }
  };

  const handle2FASubmit = async (e) => {
    e.preventDefault();
    if (!twoFactorStep) return;
    setError('');
    try {
      const user = await verifyTwoFactorLogin(twoFactorStep.tempToken, totpCode);
      handleAuthSuccess(user);
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid 2FA verification code');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await register({ name, email, password, role });
      handleAuthSuccess(user);
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isRegister) {
      handleRegister(e);
    } else {
      handleLogin(email, password);
    }
  };

  const setDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    handleLogin(demoEmail, demoPassword);
  };

  return (
    <div className="min-h-screen w-full paper-grid-bg flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      <div className="fixed top-0 left-0 right-0 tiranga-ribbon z-30" />

      <div className="w-full max-w-5xl mb-3 flex items-center justify-between px-1">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B627A] hover:text-[#1B2440] transition"
        >
          <ArrowLeft size={14} />
          Back to Interactive Showcase
        </Link>
        <span className="font-hand text-lg text-[#3F8F5E] font-bold">
          20 minutes of calm daily mastery
        </span>
      </div>

      <MotionDiv
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-5xl rounded-[28px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[610px] editorial-card"
      >
        {/* Left Nocturnal Editorial Showcase Panel */}
        <div className="relative p-8 lg:p-11 lg:col-span-5 flex flex-col justify-between overflow-hidden tiranga-hero-bg text-[#FBF4E8]">
          <div className="absolute -right-24 -bottom-24 opacity-10 pointer-events-none">
            <AshokaChakra size={320} color="#FBF4E8" />
          </div>

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFFAF1] flex items-center justify-center shadow-md border border-[#E8946F]">
              <AshokaChakra size={26} color="#1B2440" />
            </div>
            <div>
              <span className="font-editorial text-xl font-black text-white tracking-tight flex items-center gap-2">
                Bharath Vibes
              </span>
              <p className="font-hand text-base text-[#F6B89A] -mt-0.5">
                Learn it. Teach it. Own it.
              </p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 text-[#FBF4E8] border border-white/15">
              Editorial Learning Workspace
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl font-black text-white leading-tight">
              Turn potential into{' '}
              <span className="italic text-[#F6B89A]">kinetic mastery</span>.
            </h1>
            <p className="text-xs sm:text-sm text-[#FBF4E8]/75 leading-relaxed">
              Connecting students, parents, teachers, and admins with daily 20-minute missions, live interactive whiteboards, and PDF milestones.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/12">
              <div className="w-9 h-9 rounded-xl bg-[#E8946F] text-[#141A30] flex items-center justify-center shrink-0">
                <GraduationCap size={17} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">Teacher Studio</p>
                <p className="text-[#FBF4E8]/70 text-[11px]">Curriculum builder, live cohorts &amp; rubric grading</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/12">
              <div className="w-9 h-9 rounded-xl bg-[#FFFAF1] text-[#1B2440] flex items-center justify-center shrink-0">
                <Users size={17} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">Parent Guardian Hub</p>
                <p className="text-[#FBF4E8]/70 text-[11px]">Screen-time curfew, report cards &amp; billing</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/12">
              <div className="w-9 h-9 rounded-xl bg-[#3F8F5E] text-[#FFFAF1] flex items-center justify-center shrink-0">
                <Rocket size={17} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">Student Learning Studio</p>
                <p className="text-[#FBF4E8]/70 text-[11px]">Video lessons, quizzes, XP &amp; certificates</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Warm Paper Auth Panel */}
        <div className="p-8 lg:p-12 lg:col-span-7 flex flex-col justify-center bg-[#FFFAF1] relative">
          <div className="max-w-md w-full mx-auto space-y-6">
            {twoFactorStep ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#1B2440] text-[#FBF4E8] flex items-center justify-center">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h2 className="font-editorial text-xl font-black text-[#1B2440]">
                      Two-Factor Verification
                    </h2>
                    <p className="text-xs text-[#5B627A]">Enter the 6-digit code for {twoFactorStep.email}</p>
                  </div>
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-[#E8946F]/20 border border-[#E8946F] text-[#1B2440] text-xs font-bold">
                    {error}
                  </div>
                )}

                <form onSubmit={handle2FASubmit} className="space-y-4">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000"
                    className="w-full px-4 py-3 bg-[#FBF4E8] border border-[#1B2440]/20 rounded-2xl text-center text-xl font-black tracking-[0.4em] text-[#1B2440] focus:outline-none focus:border-[#E8946F]"
                  />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => { setTwoFactorStep(null); setError(''); }}
                      className="w-1/3 py-3 rounded-2xl bg-[#F4EAD8] text-[#1B2440] text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading || totpCode.trim().length < 6}
                      className="w-2/3 py-3 bg-[#3F8F5E] hover:bg-[#2F6F48] text-white font-bold text-xs rounded-2xl transition cursor-pointer disabled:opacity-50"
                    >
                      {loading ? 'Verifying…' : 'Verify & Sign In'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div>
                    <h2 className="font-editorial text-3xl font-black text-[#1B2440] tracking-tight">
                      {isRegister ? 'Join Bharath Vibes' : 'Welcome Back'}
                    </h2>
                    <p className="text-xs text-[#5B627A] mt-1">
                      {isRegister
                        ? 'Create your account to begin structured daily mastery'
                        : 'Sign in to enter your warm editorial workspace'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FBF4E8] border border-[#1B2440]/10 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => { setIsRegister(false); setError(''); }}
                      className={`py-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
                        !isRegister ? 'bg-[#1B2440] text-[#FBF4E8] shadow-sm' : 'text-[#5B627A] hover:text-[#1B2440]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => { setIsRegister(true); setError(''); }}
                      className={`py-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
                        isRegister ? 'bg-[#1B2440] text-[#FBF4E8] shadow-sm' : 'text-[#5B627A] hover:text-[#1B2440]'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {error && (
                    <MotionDiv
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3.5 rounded-2xl bg-[#E8946F]/20 border border-[#E8946F] text-[#1B2440] text-xs font-bold flex items-center gap-2"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#E8946F] shrink-0" />
                      {error}
                    </MotionDiv>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="space-y-4 text-left">
                  {isRegister && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#1B2440]">Full Name</label>
                      <div className="relative">
                        <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B627A]" />
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                          placeholder="e.g. Aarav Sharma"
                          className="w-full pl-10 pr-4 py-2.5 bg-[#FBF4E8]/70 border border-[#1B2440]/15 rounded-2xl text-xs font-medium text-[#1B2440] placeholder-[#5B627A]/60 focus:outline-none focus:border-[#E8946F] focus:ring-2 focus:ring-[#E8946F]/25 transition"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#1B2440]">Email Address</label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B627A]" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="e.g. user@lumina.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#FBF4E8]/70 border border-[#1B2440]/15 rounded-2xl text-xs font-medium text-[#1B2440] placeholder-[#5B627A]/60 focus:outline-none focus:border-[#E8946F] focus:ring-2 focus:ring-[#E8946F]/25 transition"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#1B2440]">Password</label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B627A]" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#FBF4E8]/70 border border-[#1B2440]/15 rounded-2xl text-xs font-medium text-[#1B2440] placeholder-[#5B627A]/60 focus:outline-none focus:border-[#E8946F] focus:ring-2 focus:ring-[#E8946F]/25 transition"
                      />
                    </div>
                  </div>

                  {isRegister && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#1B2440]">Choose Your Role</label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setRole('parent')}
                          className={`p-3 rounded-2xl border-2 text-center transition flex flex-col items-center gap-1.5 cursor-pointer ${
                            role === 'parent'
                              ? 'border-[#E8946F] bg-[#E8946F]/15 text-[#1B2440]'
                              : 'border-[#1B2440]/12 text-[#5B627A] hover:border-[#E8946F]/50'
                          }`}
                        >
                          <Users size={16} className={role === 'parent' ? 'text-[#E8946F]' : ''} />
                          <span className="text-[11px] font-bold">Parent</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRole('teacher')}
                          className={`p-3 rounded-2xl border-2 text-center transition flex flex-col items-center gap-1.5 cursor-pointer ${
                            role === 'teacher'
                              ? 'border-[#1B2440] bg-[#1B2440]/10 text-[#1B2440]'
                              : 'border-[#1B2440]/12 text-[#5B627A] hover:border-[#1B2440]/50'
                          }`}
                        >
                          <GraduationCap size={16} className={role === 'teacher' ? 'text-[#1B2440]' : ''} />
                          <span className="text-[11px] font-bold">Teacher</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRole('kid')}
                          className={`p-3 rounded-2xl border-2 text-center transition flex flex-col items-center gap-1.5 cursor-pointer ${
                            role === 'kid'
                              ? 'border-[#3F8F5E] bg-[#3F8F5E]/12 text-[#2F6F48]'
                              : 'border-[#1B2440]/12 text-[#5B627A] hover:border-[#3F8F5E]/50'
                          }`}
                        >
                          <Rocket size={16} className={role === 'kid' ? 'text-[#3F8F5E]' : ''} />
                          <span className="text-[11px] font-bold">Student</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-[#1B2440] hover:bg-[#141A30] text-[#FBF4E8] font-bold text-xs rounded-2xl transition glow-navy disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{loading ? 'Authenticating...' : isRegister ? 'Complete Registration' : 'Sign In to Bharath Vibes'}</span>
                    <ArrowRight size={14} />
                  </button>
                </form>

                {!isRegister && (
                  <div className="pt-4 border-t border-[#1B2440]/10 space-y-2.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#5B627A] text-center">
                      1-Click Instant Demo Access
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => setDemoAccount('demoteacher@lumina.com', 'password123')}
                        className="py-2.5 px-2 rounded-xl border border-[#E8946F]/50 bg-[#E8946F]/15 hover:bg-[#E8946F] hover:text-[#141A30] text-[#1B2440] text-[11px] font-bold transition cursor-pointer"
                      >
                        👩‍🏫 Teacher
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoAccount('demoparent@lumina.com', 'password123')}
                        className="py-2.5 px-2 rounded-xl border border-[#1B2440]/20 bg-[#FBF4E8] hover:bg-[#1B2440] hover:text-[#FBF4E8] text-[#1B2440] text-[11px] font-bold transition cursor-pointer"
                      >
                        👨‍👩‍👧 Parent
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoAccount('demokid@lumina.com', 'password123')}
                        className="py-2.5 px-2 rounded-xl border border-[#3F8F5E]/40 bg-[#3F8F5E]/12 hover:bg-[#3F8F5E] hover:text-white text-[#2F6F48] text-[11px] font-bold transition cursor-pointer"
                      >
                        🚀 Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoAccount('demoadmin@lumina.com', 'password123')}
                        className="py-2.5 px-2 rounded-xl border border-[#D9A93A]/50 bg-[#D9A93A]/15 hover:bg-[#1B2440] hover:text-white text-[#1B2440] text-[11px] font-bold transition cursor-pointer"
                      >
                        🛡️ Admin
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </MotionDiv>
    </div>
  );
}
