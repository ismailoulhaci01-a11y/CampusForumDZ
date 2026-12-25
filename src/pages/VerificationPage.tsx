import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import { fetchAcademicTree, type AcademicTreeData } from '../services/academicService';
import { listMyVerificationRequests, submitVerificationRequest } from '../services/verificationService';
import type { VerificationMethod, VerificationRequest } from '../types/models';
import {
  formatTimestamp,
  InlineAlert,
  inputCls,
  LoadingState,
  primaryBtnCls,
  secondaryBtnCls,
  StatusText,
} from '../components/ui';

export function VerificationPage() {
  const { t, lang } = useLanguage();
  const { firebaseUser, profile, privateProfile, settings, sendVerification, refreshUserState } = useAuth();

  const [tree, setTree] = useState<AcademicTreeData | null>(null);
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<VerificationMethod>('student_id');
  const [universityEmail, setUniversityEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [yearId, setYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [acad, mine] = await Promise.all([
        fetchAcademicTree(false),
        listMyVerificationRequests(firebaseUser.uid),
      ]);
      setTree(acad);
      setRequests(mine);
      if (acad.universities.length > 0 && !universityId) {
        setUniversityId(profile?.universityId || acad.universities[0].id);
      }
      setUniversityEmail(firebaseUser.email || '');
      if (privateProfile?.studentRegistrationNumber && !studentId) {
        setStudentId(privateProfile.studentRegistrationNumber);
      }
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, lang, privateProfile?.studentRegistrationNumber, profile?.universityId, studentId, universityId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!profile || !firebaseUser) return <LoadingState />;

  const emailDomain = firebaseUser.email?.split('@')[1]?.toLowerCase() || '';
  const domainMatches =
    Boolean(settings?.allowedEmailDomains?.length) &&
    settings!.allowedEmailDomains.map((d) => d.toLowerCase()).includes(emailDomain);

  const handleSendEmail = async () => {
    setError('');
    setMessage('');
    try {
      await sendVerification();
      setMessage(t.verifEmailSentMsg);
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleRefresh = async () => {
    setError('');
    setMessage('');
    try {
      await refreshUserState();
      await loadData();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!universityId) {
      setError(lang === 'ar' ? 'يرجى اختيار جامعة.' : 'Please select a university.');
      return;
    }
    if (method === 'student_id' && settings?.studentIdPattern) {
      try {
        const regex = new RegExp(settings.studentIdPattern);
        if (!regex.test(studentId.trim())) {
          setError(
            lang === 'ar'
              ? 'صيغة رقم التسجيل الجامعي لا تطابق النمط المعتمد.'
              : 'Student registration number does not match the configured institution format.'
          );
          return;
        }
      } catch {
        // invalid regex configured by admin — ignore
      }
    }

    setSubmitting(true);
    try {
      await submitVerificationRequest({
        user: profile,
        email: firebaseUser.email || '',
        method,
        universityEmail,
        studentRegistrationNumber: studentId,
        universityId,
        facultyId,
        departmentId,
        academicYearId: yearId,
        semesterId,
        note,
      });
      setNote('');
      setMessage(
        lang === 'ar'
          ? 'تم إرسال طلب التوثيق للمراجعة.'
          : 'Verification request submitted for review.'
      );
      await loadData();
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFaculties = tree?.faculties.filter((f) => f.universityId === universityId) || [];
  const filteredDepts = tree?.departments.filter((d) => !facultyId || d.facultyId === facultyId) || [];
  const filteredYears = tree?.years.filter((y) => !departmentId || y.departmentId === departmentId) || [];
  const filteredSemesters = tree?.semesters.filter((s) => !yearId || s.academicYearId === yearId) || [];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.verifTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.verifSubtitle}</p>
      </div>

      {profile.accountStatus === 'suspended' && (
        <InlineAlert tone="error">
          {t.verifSuspendedBanner}
          {privateProfile?.suspensionReason && (
            <p className="mt-1 text-xs">{privateProfile.suspensionReason}</p>
          )}
        </InlineAlert>
      )}
      {profile.verificationStatus === 'verified' && profile.accountStatus === 'active' && (
        <InlineAlert tone="success">{t.verifVerifiedBanner}</InlineAlert>
      )}
      {profile.verificationStatus === 'rejected' && (
        <InlineAlert tone="error">
          {t.verifRejectedBanner}
          {privateProfile?.rejectionReason && (
            <p className="mt-1 text-xs">{privateProfile.rejectionReason}</p>
          )}
        </InlineAlert>
      )}

      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {message && <InlineAlert tone="success">{message}</InlineAlert>}

      {/* Step 1: Email Verification */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.verifEmailStepTitle}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {firebaseUser.emailVerified ? t.verifAlreadyEmail : t.verifNotYetEmail}
              {' · '}
              <span className="font-mono text-xs">{firebaseUser.email}</span>
            </p>
          </div>
          <StatusText status={profile.accountStatus === 'suspended' ? 'suspended' : profile.verificationStatus} />
        </div>

        <p className="text-xs text-slate-500">
          {domainMatches ? t.verifDomainMatched : t.verifDomainMissing}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!firebaseUser.emailVerified && (
            <button type="button" onClick={() => void handleSendEmail()} className={primaryBtnCls}>
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{t.verifSendEmailBtn}</span>
            </button>
          )}
          <button type="button" onClick={() => void handleRefresh()} className={secondaryBtnCls}>
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{t.verifRefreshBtn}</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">{t.verifSmtpNotice}</p>
      </section>

      {/* Step 2: Submit Manual Request */}
      {loading ? (
        <LoadingState />
      ) : (
        profile.verificationStatus !== 'verified' &&
        profile.accountStatus === 'active' && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">{t.verifRequestTitle}</h2>
            {(!tree || tree.universities.length === 0) ? (
              <InlineAlert tone="warning">
                {lang === 'ar'
                  ? 'لم يتم إضافة أي جامعة بعد في النظام. يرجى انتظار قيام المسؤول بإعداد الهيكل الأكاديمي.'
                  : 'No university has been configured yet. An administrator must add a university (or load pilot sample data) before verification requests can be linked to an institution.'}
              </InlineAlert>
            ) : (
              <form onSubmit={(e) => void handleSubmitRequest(e)} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="v-method" className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.verifMethodLabel}
                    </label>
                    <select
                      id="v-method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value as VerificationMethod)}
                      className={inputCls}
                    >
                      {settings?.enableStudentIdVerification !== false && (
                        <option value="student_id">{t.verifMethodStudentId}</option>
                      )}
                      {settings?.enableEmailDomainVerification !== false && (
                        <option value="university_email">{t.verifMethodEmail}</option>
                      )}
                      {settings?.enableDelegateVerification !== false && (
                        <option value="delegate_review">{t.verifMethodDelegate}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="v-uni" className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.allUniversities}
                    </label>
                    <select
                      id="v-uni"
                      required
                      value={universityId}
                      onChange={(e) => {
                        setUniversityId(e.target.value);
                        setFacultyId('');
                        setDepartmentId('');
                        setYearId('');
                        setSemesterId('');
                      }}
                      className={inputCls}
                    >
                      {tree.universities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {lang === 'ar' ? u.nameAr : u.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="v-fac" className="block text-xs font-medium text-slate-600 mb-1">
                      {t.allFaculties}
                    </label>
                    <select id="v-fac" value={facultyId} onChange={(e) => setFacultyId(e.target.value)} className={inputCls}>
                      <option value="">—</option>
                      {filteredFaculties.map((f) => (
                        <option key={f.id} value={f.id}>
                          {lang === 'ar' ? f.nameAr : f.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="v-dept" className="block text-xs font-medium text-slate-600 mb-1">
                      {t.allDepartments}
                    </label>
                    <select id="v-dept" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className={inputCls}>
                      <option value="">—</option>
                      {filteredDepts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {lang === 'ar' ? d.nameAr : d.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="v-yr" className="block text-xs font-medium text-slate-600 mb-1">
                      {t.allYears}
                    </label>
                    <select id="v-yr" value={yearId} onChange={(e) => setYearId(e.target.value)} className={inputCls}>
                      <option value="">—</option>
                      {filteredYears.map((y) => (
                        <option key={y.id} value={y.id}>
                          {lang === 'ar' ? y.nameAr : y.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="v-sem" className="block text-xs font-medium text-slate-600 mb-1">
                      {t.allSemesters}
                    </label>
                    <select id="v-sem" value={semesterId} onChange={(e) => setSemesterId(e.target.value)} className={inputCls}>
                      <option value="">—</option>
                      {filteredSemesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {lang === 'ar' ? s.nameAr : s.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="v-sid" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t.verifStudentIdLabel}
                  </label>
                  <input
                    id="v-sid"
                    type="text"
                    maxLength={64}
                    required={method === 'student_id'}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className={inputCls}
                    dir="ltr"
                  />
                  <p className="mt-1 text-xs text-slate-500">{t.verifStudentIdHint}</p>
                </div>

                <div>
                  <label htmlFor="v-note" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t.verifNoteLabel}
                  </label>
                  <textarea
                    id="v-note"
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <button type="submit" disabled={submitting} className={primaryBtnCls}>
                  {submitting ? t.loading : t.verifSubmitBtn}
                </button>
              </form>
            )}
          </section>
        )
      )}

      {/* Existing Requests */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t.verifMyRequests}</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">{t.empty}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-slate-900">
                    {r.method} · <span className="capitalize">{r.status}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatTimestamp(r.createdAt, lang)}
                    {r.reviewerNote ? ` · ${r.reviewerNote}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
