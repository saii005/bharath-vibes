import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, X, QrCode, Lock } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function TwoFactorModal({ onClose }) {
  const { user, updateTwoFactorStatus } = useAuth();
  const isEnabled = Boolean(user?.twoFactorEnabled);

  const [step, setStep] = useState('idle'); // 'idle' | 'setup' | 'disable'
  const [qrUrl, setQrUrl] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleStartSetup = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await axiosClient.post('/auth/2fa/setup');
      setQrUrl(data.qrCodeDataUrl);
      setManualKey(data.manualEntryKey);
      setStep('setup');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initiate 2FA setup.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axiosClient.post('/auth/2fa/verify', { code });
      updateTwoFactorStatus(true);
      setMessage('Two-Factor Authentication is now active on your account!');
      setStep('idle');
      setCode('');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axiosClient.post('/auth/2fa/disable', { code });
      updateTwoFactorStatus(false);
      setMessage('Two-Factor Authentication has been disabled.');
      setStep('idle');
      setCode('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not disable 2FA.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1B2440]/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#1B2440]/15 space-y-5">
        <div className="h-1 tiranga-ribbon rounded-full" />
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1B2440] text-white flex items-center justify-center">
              <QrCode size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-[#1B2440]">Two-Factor Security (2FA)</h3>
              <p className="text-[11px] text-slate-500">Authenticator app protection (TOTP)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-[#1B2440] hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-2xl bg-[#2F6F48]/12 border border-[#2F6F48]/30 text-[#2F6F48] text-xs font-bold flex items-center gap-2">
            <ShieldCheck size={16} /> {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-2xl bg-[#D96B38]/15 border border-[#D96B38]/40 text-[#9a4600] text-xs font-bold flex items-center gap-2">
            <ShieldAlert size={16} /> {error}
          </div>
        )}

        {step === 'idle' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-[#1B2440]/10 flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-[#1B2440]">Current Status</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isEnabled ? 'Protected by 6-digit authenticator code' : 'Only password is required at login'}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-black uppercase ${
                  isEnabled ? 'bg-[#2F6F48] text-white' : 'bg-[#D96B38]/20 text-[#b85600]'
                }`}
              >
                {isEnabled ? 'Enabled' : 'Off'}
              </span>
            </div>

            {isEnabled ? (
              <button
                type="button"
                onClick={() => { setError(''); setMessage(''); setStep('disable'); }}
                className="w-full py-3 rounded-2xl border border-[#D96B38] text-[#b85600] hover:bg-[#D96B38]/10 text-xs font-bold transition cursor-pointer"
              >
                Disable Two-Factor Authentication
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartSetup}
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-[#1B2440] hover:bg-[#141A30] text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Generating QR Code…' : 'Enable 2FA with Authenticator App'}
              </button>
            )}
          </div>
        )}

        {step === 'setup' && (
          <form onSubmit={handleVerifySetup} className="space-y-4">
            <div className="text-center space-y-2">
              <p className="text-xs text-slate-600 font-medium">
                Scan this QR code in Google Authenticator, Authy, or Microsoft Authenticator:
              </p>
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt="2FA QR Code"
                  className="w-44 h-44 mx-auto rounded-2xl border-2 border-[#1B2440]/20 p-1 bg-white"
                />
              )}
              {manualKey && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-[#1B2440] break-all">
                  Key: {manualKey}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1B2440] mb-1">Enter 6-Digit Code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#1B2440]/20 text-center text-base font-black tracking-[0.35em] text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('idle')}
                className="w-1/2 py-2.5 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || code.trim().length < 6}
                className="w-1/2 py-2.5 rounded-2xl bg-[#2F6F48] hover:bg-[#245A39] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Verifying…' : 'Verify & Enable'}
              </button>
            </div>
          </form>
        )}

        {step === 'disable' && (
          <form onSubmit={handleDisable} className="space-y-4">
            <p className="text-xs text-slate-600 flex items-center gap-2">
              <Lock size={14} className="text-[#D96B38]" /> Enter your current 6-digit authenticator code to disable 2FA:
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="w-full px-4 py-2.5 rounded-2xl border border-[#1B2440]/20 text-center text-base font-black tracking-[0.35em] text-[#1B2440] focus:outline-none focus:border-[#D96B38]"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('idle')}
                className="w-1/2 py-2.5 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || code.trim().length < 6}
                className="w-1/2 py-2.5 rounded-2xl bg-[#D96B38] hover:bg-[#e88420] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Disabling…' : 'Confirm Disable'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
