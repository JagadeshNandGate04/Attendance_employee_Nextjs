'use client';

import React, { useEffect, useRef, useState } from 'react';
import { forgotPassword, resetPassword, verifyResetOtp } from '@/app/store/auth/authSlice';
import { useAppDispatch } from '@/app/store/hooks';

type ResetStep = 'email' | 'otp' | 'password';

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
  initialEmail?: string;
}

export default function ForgotPasswordModal({ open, onClose, initialEmail = '' }: ForgotPasswordModalProps) {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordResetDone, setPasswordResetDone] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;

  const closeDialog = () => {
    if (loading) return;
    onClose();
  };

  const handleSendOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const normalizedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(normalizedEmail)) {
      setError('Please enter your registered work email.');
      return;
    }

    try {
      setLoading(true);
      const result = await dispatch(forgotPassword({ email: normalizedEmail }));
      if (!result.success) {
        setError(result.message || 'Unable to send OTP.');
        return;
      }

      setSuccess(result.message || 'If an account exists with this email, a password reset OTP has been sent.');
      setStep('otp');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    try {
      setLoading(true);
      const result = await dispatch(
        verifyResetOtp({
          email: email.trim().toLowerCase(),
          otp,
        })
      );

      if (!result.success || !result.data?.reset_token) {
        setError(result.message || 'OTP verification failed.');
        return;
      }

      setResetToken(result.data.reset_token);
      setSuccess(result.message || 'OTP verified successfully.');
      setPasswordResetDone(false);
      setStep('password');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setPasswordResetDone(false);

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }
    if (newPassword.length > 128) {
      setError('Password cannot exceed 128 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const result = await dispatch(
        resetPassword({
          email: email.trim().toLowerCase(),
          reset_token: resetToken,
          new_password: newPassword,
        })
      );

      if (!result.success) {
        setError(result.message || 'Unable to reset password.');
        return;
      }

      setSuccess(result.message || 'Your password has been reset successfully.');
      setPasswordResetDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="forgot-password-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(560px,calc(100vw-2rem))] overflow-y-auto rounded-[32px] border border-[#ECE3D3] bg-[#FCFAF7] p-0 font-sans text-stone-800 antialiased shadow-[0_28px_80px_rgba(72,60,45,0.22)] backdrop:bg-stone-900/45 backdrop:backdrop-blur-xs"
    >
      <div className="h-2 w-full bg-gradient-to-r from-[#4E5A45] via-[#68775C] to-[#C87961]" />

      <div className="border-b border-[#E5DDCE] bg-gradient-to-r from-[#F7F3EB] to-[#F2EEE5] px-6 py-6 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#5D6953] text-white shadow-sm ring-1 ring-black/5">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0v4" />
              </svg>
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#5D6953]">ACCOUNT RECOVERY</span>
              <h2 id="forgot-password-title" className="mt-0.5 text-2xl font-black text-stone-900 sm:text-3xl">
                {step === 'email' && 'Forgot password'}
                {step === 'otp' && 'Verify your OTP'}
                {step === 'password' && 'Create new password'}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-600 sm:text-base">
                {step === 'email' && 'Enter your registered work email. We will send you a password reset OTP.'}
                {step === 'otp' && `Enter the 6-digit code sent to ${email || 'your email'}.`}
                {step === 'password' && 'Your email is verified. Set your new password below.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            disabled={loading}
            aria-label="Close forgot password"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg text-stone-400 transition hover:bg-[#EFE9DF] hover:text-stone-800 disabled:opacity-50"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-2">
          {(['email', 'otp', 'password'] as ResetStep[]).map((item, index) => {
            const activeIndex = ['email', 'otp', 'password'].indexOf(step);
            const completed = index < activeIndex;
            const active = index === activeIndex;
            return (
              <div key={item} className="flex flex-1 items-center gap-2">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    completed || active ? 'bg-[#5D6953] text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {completed ? '✓' : index + 1}
                </div>
                <div className={`h-1 flex-1 rounded-full ${index < activeIndex ? 'bg-[#5D6953]' : 'bg-slate-100'}`} />
              </div>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-3 rounded-2xl border-2 border-[#F3D7CB] bg-[#FAEEE5] px-4 py-3.5 text-sm font-bold text-[#B24832] sm:text-base">
            <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C85D44] text-sm text-white">!</span>
            <span>{error}</span>
          </p>
        )}
        {success && (
          <p role="status" className="rounded-2xl border-2 border-[#D9E2D2] bg-[#F6F8F3] px-4 py-3.5 text-sm font-bold text-[#46513F] sm:text-base">
            {success}
          </p>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendOtp} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-stone-800">Registered Work Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                disabled={loading}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder="you@company.com"
                className="h-14 w-full rounded-xl border border-[#E5DDCE] px-4 text-sm text-stone-900 outline-none transition focus:border-[#5D6953] focus:ring-4 focus:ring-[#5D6953]/15 disabled:bg-slate-50"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#C87961] px-7 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#B86A54] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Sending OTP...' : 'Send verification OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-stone-800">6-digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                disabled={loading}
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
                placeholder="Enter 6-digit OTP"
                className="h-14 w-full rounded-xl border border-[#E5DDCE] px-4 text-center text-xl font-bold tracking-[0.3em] text-stone-900 outline-none transition focus:border-[#5D6953] focus:ring-4 focus:ring-[#5D6953]/15 disabled:bg-slate-50"
              />
              <p className="mt-2 text-xs text-stone-500">The OTP is valid for 5 minutes.</p>
            </div>
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full rounded-xl bg-[#C87961] px-7 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#B86A54] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setStep('email');
                setOtp('');
                setError('');
                setSuccess('');
              }}
              className="w-full text-sm font-semibold text-[#5D6953] hover:underline"
            >
              Change email address
            </button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div>
              <label htmlFor="new-password" className="mb-2 block text-sm font-bold text-stone-800">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={loading}
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setError('');
                  }}
                  placeholder="Enter new password"
                  className="h-14 w-full rounded-xl border border-[#E5DDCE] px-4 pr-14 text-sm text-stone-900 outline-none transition focus:border-[#5D6953] focus:ring-4 focus:ring-[#5D6953]/15 disabled:bg-slate-50"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowNewPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-stone-500 hover:text-stone-700 disabled:opacity-50"
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-bold text-stone-800">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  disabled={loading}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setError('');
                  }}
                  placeholder="Confirm new password"
                  className="h-14 w-full rounded-xl border border-[#E5DDCE] px-4 pr-14 text-sm text-stone-900 outline-none transition focus:border-[#5D6953] focus:ring-4 focus:ring-[#5D6953]/15 disabled:bg-slate-50"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-stone-500 hover:text-stone-700 disabled:opacity-50"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            {passwordResetDone && success && !loading && (
              <button
                type="button"
                onClick={closeDialog}
                className="w-full rounded-xl border border-[#E5DDCE] bg-white px-7 py-3 text-sm font-bold uppercase tracking-wider text-stone-700 transition hover:border-[#707C65] hover:bg-[#F6F8F3] hover:text-[#5D6953]"
              >
                Back to login
              </button>
            )}
            <button
              type="submit"
              disabled={loading || passwordResetDone}
              className="w-full rounded-xl bg-[#C87961] px-7 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#B86A54] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
