import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import { fetchAcademicTree } from '../services/academicService';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAllAnnouncementsAdmin,
  listMyAnnouncements,
  listPublishedAnnouncements,
  updateAnnouncementStatus,
} from '../services/announcementService';
import type { AcademicModule, Announcement, AnnouncementStatus } from '../types/models';
import {
  dangerBtnCls,
  EmptyState,
  formatTimestamp,
  InlineAlert,
  inputCls,
  LoadingState,
  primaryBtnCls,
  secondaryBtnCls,
} from '../components/ui';

export function AnnouncementsPage() {
  const { t, lang } = useLanguage();
  const { profile, isAdmin, isTeacher, isVerifiedActive } = useAuth();

  const [items, setItems] = useState<Announcement[]>([]);
  const [modules, setModules] = useState<AcademicModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [status, setStatus] = useState<AnnouncementStatus>('published');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canPublish = Boolean(isAdmin || (isTeacher && (profile?.assignedModuleIds?.length || 0) > 0));

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const tree = await fetchAcademicTree(false);
      setModules(tree.modules);

      if (isAdmin) {
        setItems(await listAllAnnouncementsAdmin(50));
      } else if (isVerifiedActive) {
        const pub = await listPublishedAnnouncements(40);
        if (isTeacher && profile) {
          const mine = await listMyAnnouncements(profile.uid);
          const merged = new Map<string, Announcement>();
          for (const a of [...mine, ...pub]) merged.set(a.id, a);
          setItems(Array.from(merged.values()));
        } else {
          setItems(pub);
        }
      } else {
        setItems([]);
      }
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isTeacher, isVerifiedActive, lang, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  const availableModules = isAdmin
    ? modules
    : modules.filter((m) => profile?.assignedModuleIds.includes(m.id));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError('');
    const mod = modules.find((m) => m.id === moduleId);
    if (!isAdmin && !mod) {
      setError(lang === 'ar' ? 'يجب اختيار مقياس معيّن لك.' : 'Teachers must target an assigned module.');
      return;
    }

    setSubmitting(true);
    try {
      await createAnnouncement({
        author: profile,
        title,
        body,
        universityId: mod?.universityId || profile.universityId || '',
        facultyId: mod?.facultyId || profile.facultyId || '',
        departmentId: mod?.departmentId || profile.departmentId || '',
        academicYearId: mod?.academicYearId || profile.academicYearId || '',
        semesterId: mod?.semesterId || profile.semesterId || '',
        moduleId: mod?.id || '',
        scopeLabel: mod ? `${mod.code} · ${lang === 'ar' ? mod.nameAr : mod.nameEn}` : 'Institution-wide',
        status,
        startsAt,
        endsAt,
      });
      setTitle('');
      setBody('');
      setStartsAt('');
      setEndsAt('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isVerifiedActive && !isAdmin) {
    return <EmptyState title={t.announcementsTitle} description={t.dashPendingNotice} />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t.announcementsTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.announcementsSubtitle}</p>
        </div>
        {canPublish && (
          <button type="button" onClick={() => setShowForm((s) => !s)} className={primaryBtnCls}>
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? t.cancel : t.newAnnouncement}</span>
          </button>
        )}
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}

      {showForm && canPublish && (
        <form onSubmit={(e) => void handleCreate(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <label htmlFor="ann-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              {t.announcementTitleLabel}
            </label>
            <input
              id="ann-title"
              type="text"
              required
              minLength={5}
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-scope" className="block text-sm font-medium text-slate-700 mb-1.5">
                {t.announcementScopeLabel}
              </label>
              <select
                id="ann-scope"
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                required={!isAdmin}
                className={inputCls}
              >
                {isAdmin && <option value="">Institution-wide</option>}
                {availableModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {lang === 'ar' ? m.nameAr : m.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ann-status" className="block text-sm font-medium text-slate-700 mb-1.5">
                {t.announcementStatusLabel}
              </label>
              <select
                id="ann-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AnnouncementStatus)}
                className={inputCls}
              >
                <option value="published">{t.published}</option>
                <option value="draft">{t.draft}</option>
                <option value="archived">{t.archived}</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-start" className="block text-xs font-medium text-slate-600 mb-1">
                {t.announcementStartLabel}
              </label>
              <input id="ann-start" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="ann-end" className="block text-xs font-medium text-slate-600 mb-1">
                {t.announcementEndLabel}
              </label>
              <input id="ann-end" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor="ann-body" className="block text-sm font-medium text-slate-700 mb-1.5">
              {t.announcementBodyLabel}
            </label>
            <textarea
              id="ann-body"
              rows={5}
              required
              minLength={10}
              maxLength={6000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={inputCls}
            />
          </div>
          <button type="submit" disabled={submitting} className={primaryBtnCls}>
            {submitting ? t.loading : t.save}
          </button>
        </form>
      )}

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title={t.noAnnouncements} />
      ) : (
        <div className="space-y-4">
          {items.map((ann) => {
            const canManage = isAdmin || (profile && ann.authorId === profile.uid);
            return (
              <article key={ann.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.officialBadge}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ann.scopeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ann.authorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTimestamp(ann.publishedAt || ann.createdAt, lang)}</span>
                  {ann.status !== 'published' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700 capitalize">{ann.status}</span>
                    </>
                  )}
                </div>

                <h2 className="text-lg font-semibold text-slate-900">{ann.title}</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{ann.body}</p>

                {canManage && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    {ann.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() =>
                          void updateAnnouncementStatus(ann.id, 'published', isAdmin ? 'admin' : 'teacher').then(load)
                        }
                        className={secondaryBtnCls}
                      >
                        {t.published}
                      </button>
                    )}
                    {ann.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() =>
                          void updateAnnouncementStatus(ann.id, 'archived', isAdmin ? 'admin' : 'teacher').then(load)
                        }
                        className={secondaryBtnCls}
                      >
                        {t.archived}
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void deleteAnnouncement(ann.id).then(load)}
                        className={dangerBtnCls}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.delete}</span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
