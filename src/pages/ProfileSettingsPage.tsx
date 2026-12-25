import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db, formatReadableError, handleFirestoreError, OperationType } from '../lib/firebase';
import type { LanguageCode } from '../types/models';
import {
  InlineAlert,
  inputCls,
  LoadingState,
  primaryBtnCls,
  roleLabel,
  StatusText,
} from '../components/ui';

export function ProfileSettingsPage() {
  const { t, lang, setLang } = useLanguage();
  const { profile, privateProfile, firebaseUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('en');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setBio(profile.bio || '');
      setPreferredLanguage(profile.preferredLanguage || lang);
    }
  }, [lang, profile]);

  if (!profile || !firebaseUser) return <LoadingState />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (displayName.trim().length < 2) {
      setError(lang === 'ar' ? 'الاسم يجب أن يكون حرفين على الأقل.' : 'Display name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: displayName.trim().slice(0, 80),
        bio: bio.trim().slice(0, 300),
        preferredLanguage,
        updatedAt: serverTimestamp(),
      });
      setLang(preferredLanguage);
      setSuccess(t.profileSaved);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      } catch (wrapped) {
        setError(formatReadableError(wrapped, lang));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.profileTitle}</h1>
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {success && <InlineAlert tone="success">{success}</InlineAlert>}

      <form onSubmit={(e) => void handleSave(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{roleLabel(profile.role, t)}</span>
            {profile.assignedModuleIds.length > 0 && (
              <span> · {profile.assignedModuleIds.length} assigned modules</span>
            )}
          </div>
          <StatusText status={profile.accountStatus === 'suspended' ? 'suspended' : profile.verificationStatus} />
        </div>

        <div>
          <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.displayNameLabel}
          </label>
          <input
            id="prof-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.bioLabel}
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-slate-400 tabular-nums">{bio.length}/300</p>
        </div>

        <div>
          <label htmlFor="prof-lang" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.preferredLanguageLabel}
          </label>
          <select
            id="prof-lang"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
            className={inputCls}
          >
            <option value="en">English (LTR)</option>
            <option value="ar">العربية (RTL)</option>
          </select>
        </div>

        <button type="submit" disabled={saving || profile.accountStatus === 'suspended'} className={primaryBtnCls}>
          {saving ? t.loading : t.saveProfileBtn}
        </button>
      </form>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">{t.privateSectionTitle}</h2>
        <p className="text-xs text-slate-500">{t.privateSectionNote}</p>
        <dl className="divide-y divide-slate-100 text-sm">
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">{t.emailLabel}</dt>
            <dd className="font-mono text-xs text-slate-800">{privateProfile?.email || firebaseUser.email}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">{t.verifStudentIdLabel}</dt>
            <dd className="font-mono text-xs text-slate-800">
              {privateProfile?.studentRegistrationNumber || '—'}
            </dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">UID</dt>
            <dd className="font-mono text-xs text-slate-500 truncate max-w-[240px]">{profile.uid}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
