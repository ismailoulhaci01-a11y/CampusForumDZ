import React, { useCallback, useEffect, useState } from 'react';
import { Database, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import {
  createAcademicYear,
  createDepartment,
  createFaculty,
  createModule,
  createSemester,
  createUniversity,
  deleteAcademicEntity,
  fetchAcademicTree,
  toggleAcademicActive,
  type AcademicTreeData,
} from '../services/academicService';
import { listAuditLogs } from '../services/auditService';
import {
  listAllReportsAdmin,
  listAllUsersAdmin,
  listModerationActionsAdmin,
  moderateContentStatus,
  resolveReportAdmin,
  savePlatformSettingsAdmin,
  setUserSuspensionAdmin,
  updateUserRoleAndScopeAdmin,
} from '../services/moderationService';
import { listRecentQuestions } from '../services/qaService';
import { seedFictionalPilotData } from '../services/seedService';
import { listVerificationQueueAdmin, reviewVerificationRequest } from '../services/verificationService';
import type {
  AuditLog,
  ModerationAction,
  Question,
  Report,
  UserProfile,
  UserRole,
  VerificationRequest,
  VerificationStatus,
} from '../types/models';
import {
  dangerBtnCls,
  EmptyState,
  formatTimestamp,
  InlineAlert,
  inputCls,
  LoadingState,
  primaryBtnCls,
  roleLabel,
  secondaryBtnCls,
  StatusText,
} from '../components/ui';

type AdminTab = 'overview' | 'users' | 'structure' | 'verification' | 'moderation' | 'audit' | 'settings';

export function AdminDashboardPage() {
  const { t, lang } = useLanguage();
  const { profile, isAdmin, settings, refreshSettings } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [tree, setTree] = useState<AcademicTreeData | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [verifQueue, setVerifQueue] = useState<VerificationRequest[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [modActions, setModActions] = useState<ModerationAction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);

  // Settings draft
  const [uniNameEn, setUniNameEn] = useState('');
  const [uniNameAr, setUniNameAr] = useState('');
  const [domainsText, setDomainsText] = useState('');
  const [studentIdPattern, setStudentIdPattern] = useState('');
  const [enableEmailVerif, setEnableEmailVerif] = useState(true);
  const [enableStudentIdVerif, setEnableStudentIdVerif] = useState(true);
  const [enableDelegateVerif, setEnableDelegateVerif] = useState(true);

  // Academic creation drafts
  const [entityType, setEntityType] = useState<'university' | 'faculty' | 'department' | 'year' | 'semester' | 'module'>('university');
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameAr, setNewNameAr] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCity, setNewCity] = useState('');
  const [parentUniId, setParentUniId] = useState('');
  const [parentFacId, setParentFacId] = useState('');
  const [parentDeptId, setParentDeptId] = useState('');
  const [parentYearId, setParentYearId] = useState('');
  const [parentSemId, setParentSemId] = useState('');
  const [newDescEn, setNewDescEn] = useState('');
  const [newDescAr, setNewDescAr] = useState('');

  // Per-row decision notes
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>('student');
  const [draftVerif, setDraftVerif] = useState<VerificationStatus>('pending');
  const [draftModulesCsv, setDraftModulesCsv] = useState('');
  const [draftDeptId, setDraftDeptId] = useState('');
  const [draftYearId, setDraftYearId] = useState('');

  const loadAll = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [acad, usr, vq, rep, ma, al, qs] = await Promise.all([
        fetchAcademicTree(true),
        listAllUsersAdmin(100),
        listVerificationQueueAdmin(),
        listAllReportsAdmin(50),
        listModerationActionsAdmin(50),
        listAuditLogs(100),
        listRecentQuestions(40, true),
      ]);
      setTree(acad);
      setUsers(usr);
      setVerifQueue(vq);
      setReports(rep);
      setModActions(ma);
      setAuditLogs(al);
      setQuestions(qs);
      if (acad.universities[0] && !parentUniId) setParentUniId(acad.universities[0].id);
      if (acad.faculties[0] && !parentFacId) setParentFacId(acad.faculties[0].id);
      if (acad.departments[0] && !parentDeptId) setParentDeptId(acad.departments[0].id);
      if (acad.years[0] && !parentYearId) setParentYearId(acad.years[0].id);
      if (acad.semesters[0] && !parentSemId) setParentSemId(acad.semesters[0].id);
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, lang, parentDeptId, parentFacId, parentSemId, parentUniId, parentYearId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (settings) {
      setUniNameEn(settings.universityNameEn);
      setUniNameAr(settings.universityNameAr);
      setDomainsText((settings.allowedEmailDomains || []).join(', '));
      setStudentIdPattern(settings.studentIdPattern || '');
      setEnableEmailVerif(settings.enableEmailDomainVerification);
      setEnableStudentIdVerif(settings.enableStudentIdVerification);
      setEnableDelegateVerif(settings.enableDelegateVerification);
    }
  }, [settings]);

  if (!isAdmin || !profile) {
    return <EmptyState title={t.accessRestricted} description={t.accessRestrictedBody} />;
  }

  const tabs: Array<[AdminTab, string]> = [
    ['overview', t.tabOverview],
    ['users', t.tabUsers],
    ['structure', t.tabStructure],
    ['verification', t.tabVerification],
    ['moderation', t.tabModeration],
    ['audit', t.tabAudit],
    ['settings', t.tabSettings],
  ];

  const handleSeed = async () => {
    setError('');
    setNotice('');
    try {
      const res = await seedFictionalPilotData(profile);
      setNotice(res.alreadySeeded ? 'Pilot demo data already exists.' : t.seedSuccess);
      await loadAll();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleCreateAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (entityType === 'university') {
        await createUniversity({ nameEn: newNameEn, nameAr: newNameAr, code: newCode, city: newCity, active: true });
      } else if (entityType === 'faculty') {
        await createFaculty({ universityId: parentUniId, nameEn: newNameEn, nameAr: newNameAr, code: newCode, active: true });
      } else if (entityType === 'department') {
        await createDepartment({ universityId: parentUniId, facultyId: parentFacId, nameEn: newNameEn, nameAr: newNameAr, code: newCode, active: true });
      } else if (entityType === 'year') {
        await createAcademicYear({ universityId: parentUniId, facultyId: parentFacId, departmentId: parentDeptId, nameEn: newNameEn, nameAr: newNameAr, code: newCode, active: true });
      } else if (entityType === 'semester') {
        await createSemester({ universityId: parentUniId, facultyId: parentFacId, departmentId: parentDeptId, academicYearId: parentYearId, nameEn: newNameEn, nameAr: newNameAr, code: newCode, active: true });
      } else {
        await createModule({
          universityId: parentUniId,
          facultyId: parentFacId,
          departmentId: parentDeptId,
          academicYearId: parentYearId,
          semesterId: parentSemId,
          nameEn: newNameEn,
          nameAr: newNameAr,
          code: newCode,
          descriptionEn: newDescEn,
          descriptionAr: newDescAr,
          active: true,
        });
      }
      setNewNameEn('');
      setNewNameAr('');
      setNewCode('');
      setNewCity('');
      setNewDescEn('');
      setNewDescAr('');
      setNotice(`Created ${entityType}.`);
      await loadAll();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await savePlatformSettingsAdmin(profile.uid, {
        universityNameEn: uniNameEn || 'CampusForum DZ Pilot',
        universityNameAr: uniNameAr || 'CampusForum DZ',
        allowedEmailDomains: domainsText
          .split(',')
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean),
        enableEmailDomainVerification: enableEmailVerif,
        enableStudentIdVerification: enableStudentIdVerif,
        enableDelegateVerification: enableDelegateVerif,
        studentIdPattern: studentIdPattern.trim(),
        pilotMode: true,
        smtpConfigured: false,
      });
      await refreshSettings();
      setNotice(t.settingsSaved);
      await loadAll();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.adminTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.adminSubtitle}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              tab === id ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {notice && <InlineAlert tone="success">{notice}</InlineAlert>}

      {loading ? (
        <LoadingState />
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Users', users.length],
                  ['Modules', tree?.modules.length || 0],
                  ['Questions', questions.length],
                  ['Pending Verifications', verifQueue.filter((v) => v.status === 'pending').length],
                  ['Open Reports', reports.filter((r) => r.status === 'open').length],
                  ['Audit Events', auditLogs.length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
                  <Database className="w-4 h-4 text-brand-700" aria-hidden="true" />
                  <span>{t.loadSeedBtn}</span>
                </div>
                <p className="text-sm text-slate-600 max-w-2xl">{t.loadSeedDesc}</p>
                <button type="button" onClick={() => void handleSeed()} className={primaryBtnCls}>
                  {t.loadSeedBtn}
                </button>
              </div>
            </div>
          )}

          {/* USERS & ROLES */}
          {tab === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-start">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-4 text-start font-medium">Name / UID</th>
                    <th className="py-3 px-4 text-start font-medium">Role</th>
                    <th className="py-3 px-4 text-start font-medium">Status</th>
                    <th className="py-3 px-4 text-start font-medium">Scope</th>
                    <th className="py-3 px-4 text-end font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const editing = editingUserId === u.uid;
                    return (
                      <tr key={u.uid} className="align-top">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{u.displayName}</p>
                          <p className="font-mono text-[11px] text-slate-400 truncate max-w-[180px]">{u.uid}</p>
                        </td>
                        <td className="py-3 px-4">
                          {editing ? (
                            <select
                              value={draftRole}
                              onChange={(e) => setDraftRole(e.target.value as UserRole)}
                              className="rounded border border-slate-300 px-2 py-1 text-xs"
                            >
                              <option value="student">{t.roleStudent}</option>
                              <option value="teacher">{t.roleTeacher}</option>
                              <option value="delegate">{t.roleDelegate}</option>
                              <option value="admin">{t.roleAdmin}</option>
                            </select>
                          ) : (
                            roleLabel(u.role, t)
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {editing ? (
                            <select
                              value={draftVerif}
                              onChange={(e) => setDraftVerif(e.target.value as VerificationStatus)}
                              className="rounded border border-slate-300 px-2 py-1 text-xs"
                            >
                              <option value="pending">pending</option>
                              <option value="email_verified">email_verified</option>
                              <option value="pending_manual_review">pending_manual_review</option>
                              <option value="verified">verified</option>
                              <option value="rejected">rejected</option>
                            </select>
                          ) : (
                            <StatusText status={u.accountStatus === 'suspended' ? 'suspended' : u.verificationStatus} />
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {editing ? (
                            <div className="space-y-1.5 min-w-[200px]">
                              <input
                                type="text"
                                placeholder="Module IDs (comma-sep)"
                                value={draftModulesCsv}
                                onChange={(e) => setDraftModulesCsv(e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Department ID"
                                value={draftDeptId}
                                onChange={(e) => setDraftDeptId(e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Academic Year ID"
                                value={draftYearId}
                                onChange={(e) => setDraftYearId(e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </div>
                          ) : (
                            <span>
                              {u.assignedModuleIds.length > 0 ? `${u.assignedModuleIds.length} mod` : '—'}
                              {u.departmentId ? ` · ${u.departmentId}` : ''}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="inline-flex items-center gap-2">
                            {editing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateUserRoleAndScopeAdmin({
                                      admin: profile,
                                      targetUser: u,
                                      role: draftRole,
                                      verificationStatus: draftVerif,
                                      universityId: u.universityId || tree?.universities[0]?.id || '',
                                      facultyId: u.facultyId,
                                      departmentId: draftDeptId,
                                      academicYearId: draftYearId,
                                      semesterId: u.semesterId,
                                      assignedModuleIds: draftModulesCsv
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    }).then(() => {
                                      setEditingUserId(null);
                                      void loadAll();
                                    })
                                  }
                                  className="text-xs font-medium text-brand-700 hover:underline cursor-pointer"
                                >
                                  {t.save}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingUserId(null)}
                                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                                >
                                  {t.cancel}
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingUserId(u.uid);
                                    setDraftRole(u.role);
                                    setDraftVerif(u.verificationStatus);
                                    setDraftModulesCsv(u.assignedModuleIds.join(', '));
                                    setDraftDeptId(u.departmentId);
                                    setDraftYearId(u.academicYearId);
                                  }}
                                  className="text-xs font-medium text-brand-700 hover:underline cursor-pointer"
                                >
                                  {t.edit}
                                </button>
                                {u.uid !== profile.uid && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void setUserSuspensionAdmin({
                                        admin: profile,
                                        targetUser: u,
                                        suspend: u.accountStatus !== 'suspended',
                                        reason: 'Admin action from Admin Console',
                                      }).then(loadAll)
                                    }
                                    className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                                  >
                                    {u.accountStatus === 'suspended' ? t.reactivate : t.suspend}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ACADEMIC STRUCTURE */}
          {tab === 'structure' && (
            <div className="space-y-6">
              <form onSubmit={(e) => void handleCreateAcademic(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <select
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value as typeof entityType)}
                    className={inputCls}
                  >
                    <option value="university">University</option>
                    <option value="faculty">Faculty</option>
                    <option value="department">Department</option>
                    <option value="year">Academic Year</option>
                    <option value="semester">Semester</option>
                    <option value="module">Module</option>
                  </select>
                  <input type="text" required placeholder="Code (e.g. ALGO3)" value={newCode} onChange={(e) => setNewCode(e.target.value)} className={inputCls} />
                  {entityType === 'university' && (
                    <input type="text" placeholder="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} className={inputCls} />
                  )}
                </div>

                {entityType !== 'university' && (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <select value={parentUniId} onChange={(e) => setParentUniId(e.target.value)} className={inputCls} required>
                      <option value="">University</option>
                      {tree?.universities.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
                    </select>
                    {['department', 'year', 'semester', 'module'].includes(entityType) && (
                      <select value={parentFacId} onChange={(e) => setParentFacId(e.target.value)} className={inputCls} required>
                        <option value="">Faculty</option>
                        {tree?.faculties.map((f) => <option key={f.id} value={f.id}>{f.code}</option>)}
                      </select>
                    )}
                    {['year', 'semester', 'module'].includes(entityType) && (
                      <select value={parentDeptId} onChange={(e) => setParentDeptId(e.target.value)} className={inputCls} required>
                        <option value="">Department</option>
                        {tree?.departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
                      </select>
                    )}
                    {['semester', 'module'].includes(entityType) && (
                      <select value={parentYearId} onChange={(e) => setParentYearId(e.target.value)} className={inputCls} required>
                        <option value="">Year</option>
                        {tree?.years.map((y) => <option key={y.id} value={y.id}>{y.code}</option>)}
                      </select>
                    )}
                    {entityType === 'module' && (
                      <select value={parentSemId} onChange={(e) => setParentSemId(e.target.value)} className={inputCls} required>
                        <option value="">Semester</option>
                        {tree?.semesters.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
                      </select>
                    )}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <input type="text" required placeholder="English Name" value={newNameEn} onChange={(e) => setNewNameEn(e.target.value)} className={inputCls} />
                  <input type="text" required placeholder="الاسم بالعربية" dir="rtl" value={newNameAr} onChange={(e) => setNewNameAr(e.target.value)} className={inputCls} />
                </div>

                {entityType === 'module' && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input type="text" placeholder="English Description" value={newDescEn} onChange={(e) => setNewDescEn(e.target.value)} className={inputCls} />
                    <input type="text" placeholder="الوصف بالعربية" dir="rtl" value={newDescAr} onChange={(e) => setNewDescAr(e.target.value)} className={inputCls} />
                  </div>
                )}

                <button type="submit" className={primaryBtnCls}>
                  Add {entityType}
                </button>
              </form>

              {tree && (
                <div className="grid md:grid-cols-2 gap-4">
                  {(
                    [
                      ['universities', 'Universities', tree.universities],
                      ['faculties', 'Faculties', tree.faculties],
                      ['departments', 'Departments', tree.departments],
                      ['academicYears', 'Academic Years', tree.years],
                      ['semesters', 'Semesters', tree.semesters],
                      ['modules', 'Modules', tree.modules],
                    ] as const
                  ).map(([col, title, list]) => (
                    <div key={col} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {title} <span className="font-mono text-xs text-slate-400">({list.length})</span>
                      </h3>
                      {list.length === 0 ? (
                        <p className="text-xs text-slate-400">{t.empty}</p>
                      ) : (
                        <ul className="divide-y divide-slate-100 text-xs">
                          {list.map((item) => (
                            <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-mono text-slate-700">{item.code}</span> ·{' '}
                                <span className="text-slate-900">{lang === 'ar' ? item.nameAr : item.nameEn}</span>
                                <span className="block font-mono text-[10px] text-slate-400">{item.id}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void toggleAcademicActive(col, item.id, !item.active).then(loadAll)}
                                  className="text-slate-600 hover:underline cursor-pointer"
                                >
                                  {item.active ? 'Disable' : 'Enable'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteAcademicEntity(col, item.id).then(loadAll)}
                                  className="text-red-700 hover:opacity-80 cursor-pointer"
                                  aria-label="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VERIFICATION QUEUE */}
          {tab === 'verification' && (
            <div className="space-y-4">
              {verifQueue.length === 0 ? (
                <EmptyState title={t.noPendingRequests} />
              ) : (
                verifQueue.map((req) => (
                  <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900">{req.displayName}</h3>
                        <p className="text-xs text-slate-500">
                          {req.method} · {req.universityEmail} · <span className="font-medium capitalize">{req.status}</span> · {formatTimestamp(req.createdAt, lang)}
                        </p>
                        {req.studentRegistrationNumber && (
                          <p className="text-xs font-mono text-slate-700 mt-1">
                            Registration ID (Private): {req.studentRegistrationNumber}
                          </p>
                        )}
                        {req.note && <p className="text-sm text-slate-600 mt-1">{req.note}</p>}
                      </div>
                    </div>
                    {req.status === 'pending' && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          placeholder={t.reviewerNotePlaceholder}
                          value={reviewNotes[req.id] || ''}
                          onChange={(e) => setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                          className={inputCls}
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void reviewVerificationRequest({
                                request: req,
                                reviewer: profile,
                                decision: 'approved',
                                reviewerNote: reviewNotes[req.id] || '',
                              }).then(loadAll)
                            }
                            className={primaryBtnCls}
                          >
                            {t.approve}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void reviewVerificationRequest({
                                request: req,
                                reviewer: profile,
                                decision: 'rejected',
                                reviewerNote: reviewNotes[req.id] || '',
                              }).then(loadAll)
                            }
                            className={dangerBtnCls}
                          >
                            {t.reject}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* MODERATION */}
          {tab === 'moderation' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Reports Queue</h2>
                {reports.length === 0 ? (
                  <EmptyState title={t.empty} />
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span className="font-medium text-slate-800">{rep.targetType}</span>
                        <span>·</span>
                        <span>{rep.reasonCategory}</span>
                        <span>·</span>
                        <span className="capitalize">{rep.status}</span>
                        <span>·</span>
                        <span>{formatTimestamp(rep.createdAt, lang)}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">{rep.targetTitle}</p>
                      {rep.details && <p className="text-xs text-slate-600">{rep.details}</p>}
                      {rep.status === 'open' && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                          {(rep.targetType === 'question' || rep.targetType === 'answer') && (
                            <button
                              type="button"
                              onClick={() =>
                                void moderateContentStatus({
                                  admin: profile,
                                  targetType: rep.targetType as 'question' | 'answer',
                                  targetId: rep.targetId,
                                  previousStatus: 'published',
                                  newStatus: 'hidden',
                                  reason: rep.reasonCategory,
                                }).then(() =>
                                  resolveReportAdmin({
                                    report: rep,
                                    admin: profile,
                                    status: 'resolved',
                                    resolutionNote: 'Content hidden',
                                  })
                                ).then(loadAll)
                              }
                              className={dangerBtnCls}
                            >
                              {t.hide} &amp; {t.resolve}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void resolveReportAdmin({
                                report: rep,
                                admin: profile,
                                status: 'resolved',
                                resolutionNote: 'Reviewed and resolved',
                              }).then(loadAll)
                            }
                            className={secondaryBtnCls}
                          >
                            {t.resolve}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void resolveReportAdmin({
                                report: rep,
                                admin: profile,
                                status: 'dismissed',
                                resolutionNote: 'No violation found',
                              }).then(loadAll)
                            }
                            className={secondaryBtnCls}
                          >
                            {t.dismiss}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Moderation History</h2>
                {modActions.length === 0 ? (
                  <p className="text-xs text-slate-400">{t.empty}</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {modActions.map((m) => (
                      <li key={m.id} className="py-2 flex flex-wrap justify-between gap-2">
                        <span>
                          <strong>{m.actionType}</strong> · {m.targetType}/{m.targetId} · {m.reason}
                        </span>
                        <span className="text-slate-400">{formatTimestamp(m.createdAt, lang)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 text-start font-medium">Action</th>
                    <th className="py-3 px-4 text-start font-medium">Actor</th>
                    <th className="py-3 px-4 text-start font-medium">Target</th>
                    <th className="py-3 px-4 text-start font-medium">Summary</th>
                    <th className="py-3 px-4 text-end font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-mono text-slate-800">{log.action}</td>
                      <td className="py-2.5 px-4 text-slate-600">{log.actorRole}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">{log.targetType}/{log.targetId}</td>
                      <td className="py-2.5 px-4 text-slate-700">{log.summary}</td>
                      <td className="py-2.5 px-4 text-end text-slate-400 tabular-nums">
                        {formatTimestamp(log.createdAt, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* POLICY SETTINGS */}
          {tab === 'settings' && (
            <form onSubmit={(e) => void handleSaveSettings(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-2xl">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">University Name (EN)</label>
                  <input type="text" required value={uniNameEn} onChange={(e) => setUniNameEn(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">اسم الجامعة (AR)</label>
                  <input type="text" required dir="rtl" value={uniNameAr} onChange={(e) => setUniNameAr(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.allowedDomainsLabel}</label>
                <input
                  type="text"
                  value={domainsText}
                  onChange={(e) => setDomainsText(e.target.value)}
                  placeholder="univ-example.dz, esi-example.dz"
                  className={inputCls}
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.studentIdPatternLabel}</label>
                <input
                  type="text"
                  value={studentIdPattern}
                  onChange={(e) => setStudentIdPattern(e.target.value)}
                  placeholder="^[0-9]{8,12}$"
                  className={inputCls}
                  dir="ltr"
                />
              </div>

              <div className="space-y-2.5 text-sm text-slate-700">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={enableEmailVerif} onChange={(e) => setEnableEmailVerif(e.target.checked)} />
                  <span>{t.enableEmailDomainToggle}</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={enableStudentIdVerif} onChange={(e) => setEnableStudentIdVerif(e.target.checked)} />
                  <span>{t.enableStudentIdToggle}</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={enableDelegateVerif} onChange={(e) => setEnableDelegateVerif(e.target.checked)} />
                  <span>{t.enableDelegateToggle}</span>
                </label>
              </div>

              <InlineAlert tone="info">{t.verifSmtpNotice}</InlineAlert>

              <button type="submit" className={primaryBtnCls}>
                {t.saveSettingsBtn}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
