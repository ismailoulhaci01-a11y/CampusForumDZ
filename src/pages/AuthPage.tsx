import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { auth, FIREBASE_CONSOLE_AUTH_URL, formatReadableError } from '../lib/firebase';
import { displayNameSchema, emailSchema, passwordSchema } from '../lib/validation';
import { BrandMark, InlineAlert, inputCls, primaryBtnCls, secondaryBtnCls } from '../components/ui';

type AuthMode = 'signin' | 'register' | 'reset';

export function AuthPage() {
  const { t, lang, toggleLang, isRtl } = useLanguage();
  const { firebaseUser, signInEmail, registerEmail, signInGoogle, signInGoogleRedirect, requestPasswordReset } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (firebaseUser) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const emailCheck = emailSchema.safeParse(email);
    if (!emailCheck.success) {
      setError(lang === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(email);
        setNotice(t.resetSent);
      } else if (mode === 'signin') {
        await signInEmail(email, password);
        navigate('/dashboard');
      } else {
        const nameCheck = displayNameSchema.safeParse(displayName);
        if (!nameCheck.success) {
          setError(lang === 'ar' ? 'الاسم الكامل يجب أن يكون بين 2 و 80 حرفاً.' : 'Full name must be between 2 and 80 characters.');
          setSubmitting(false);
          return;
        }
        const passCheck = passwordSchema.safeParse(password);
        if (!passCheck.success) {
          setError(lang === 'ar' ? 'كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.' : 'Password must be at least 8 characters long.');
          setSubmitting(false);
          return;
        }
        await registerEmail(email, password, displayName, lang);
        navigate('/verification');
      }
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await signInGoogle(lang);
      if (auth.currentUser) {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRedirect = async () => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await signInGoogleRedirect(lang);
    } catch (err) {
      setError(formatReadableError(err, lang));
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t.backToLanding}</span>
        </Link>
        <button
          type="button"
          onClick={toggleLang}
          className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          {t.langSwitch}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="text-lg font-bold text-slate-900">{t.brand}</span>
          </div>

          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {mode === 'signin'
                ? t.authTitleSignIn
                : mode === 'register'
                  ? t.authTitleRegister
                  : t.authTitleReset}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {mode === 'signin'
                ? t.authSubtitleSignIn
                : mode === 'register'
                  ? t.authSubtitleRegister
                  : t.authSubtitleReset}
            </p>
          </div>

          {error && <InlineAlert tone="error">{error}</InlineAlert>}
          {notice && <InlineAlert tone="success">{notice}</InlineAlert>}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.displayNameLabel}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                {t.emailLabel}
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                dir="ltr"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.passwordLabel}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                  dir="ltr"
                />
              </div>
            )}

            <button type="submit" disabled={submitting} className={`${primaryBtnCls} w-full`}>
              {submitting
                ? t.loading
                : mode === 'signin'
                  ? t.signInBtn
                  : mode === 'register'
                    ? t.registerBtn
                    : t.resetBtn}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-2 text-slate-400">or</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogle()}
                className={`${secondaryBtnCls} w-full`}
              >
                {t.googleBtn}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleRedirect()}
                className="w-full text-center text-xs font-medium text-brand-700 hover:underline cursor-pointer disabled:opacity-50"
              >
                {t.googleRedirectBtn}
              </button>

              <p className="text-xs text-slate-500 leading-relaxed">{t.googleNote}</p>
            </>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            {mode === 'signin' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('register');
                  }}
                  className="font-medium text-brand-700 hover:underline cursor-pointer"
                >
                  {t.switchToRegister}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('reset');
                  }}
                  className="text-slate-600 hover:underline cursor-pointer"
                >
                  {t.forgotPassword}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setMode('signin');
                }}
                className="font-medium text-brand-700 hover:underline cursor-pointer"
              >
                {t.switchToSignIn}
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t.enableEmailProviderNote}{' '}
            <a
              href={FIREBASE_CONSOLE_AUTH_URL}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-600"
            >
              Firebase Console
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
