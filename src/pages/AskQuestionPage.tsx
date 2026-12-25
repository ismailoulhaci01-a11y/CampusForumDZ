import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import { rankSimilarQuestions } from '../lib/search';
import { fetchAcademicTree } from '../services/academicService';
import { createQuestion, listQuestionsByModule } from '../services/qaService';
import type { AcademicModule, Question } from '../types/models';
import { EmptyState, InlineAlert, inputCls, LoadingState, primaryBtnCls } from '../components/ui';

export function AskQuestionPage() {
  const { t, lang } = useLanguage();
  const { profile, isAdmin, isVerifiedActive } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [modules, setModules] = useState<AcademicModule[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState(searchParams.get('moduleId') || '');
  const [existingQuestions, setExistingQuestions] = useState<Question[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const tree = await fetchAcademicTree(false);
        if (!active) return;
        setModules(tree.modules);
        if (!selectedModuleId && tree.modules.length > 0) {
          setSelectedModuleId(tree.modules[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [selectedModuleId]);

  useEffect(() => {
    if (!selectedModuleId || (!isVerifiedActive && !isAdmin)) return;
    let active = true;
    listQuestionsByModule(selectedModuleId, false)
      .then((qs) => {
        if (active) setExistingQuestions(qs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin, isVerifiedActive, selectedModuleId]);

  const similar = useMemo(
    () => rankSimilarQuestions(title, body, existingQuestions, 4),
    [body, existingQuestions, title]
  );

  if (!isVerifiedActive && !isAdmin) {
    return <EmptyState title={t.accessRestricted} description={t.dashPendingNotice} />;
  }
  if (loading) return <LoadingState />;
  if (modules.length === 0) {
    return <EmptyState title={t.dashNoModules} description={t.dashAdminSeedHint} />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError('');
    const mod = modules.find((m) => m.id === selectedModuleId);
    if (!mod) {
      setError(lang === 'ar' ? 'اختر مقياساً صحيحاً.' : 'Please select a valid module.');
      return;
    }
    if (title.trim().length < 10) {
      setError(
        lang === 'ar' ? 'عنوان السؤال يجب أن يكون 10 أحرف على الأقل.' : 'Question title must be at least 10 characters.'
      );
      return;
    }
    if (body.trim().length < 20) {
      setError(
        lang === 'ar' ? 'تفاصيل السؤال يجب أن تكون 20 حرفاً على الأقل.' : 'Question details must be at least 20 characters.'
      );
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 5);

    setSubmitting(true);
    try {
      const id = await createQuestion({
        author: profile,
        module: mod,
        title,
        body,
        tags,
      });
      navigate(`/questions/${id}`);
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.askInModule}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.searchSubtitle}</p>
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}

      <form onSubmit={(e) => void handleSubmit(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <label htmlFor="ask-mod" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.selectModuleLabel}
          </label>
          <select
            id="ask-mod"
            value={selectedModuleId}
            onChange={(e) => setSelectedModuleId(e.target.value)}
            className={inputCls}
            required
          >
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} — {lang === 'ar' ? m.nameAr : m.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ask-title" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.questionTitleLabel}
          </label>
          <input
            id="ask-title"
            type="text"
            required
            minLength={10}
            maxLength={180}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-slate-400 tabular-nums">{title.length}/180</p>
        </div>

        {similar.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-800">{t.similarTitle}</p>
            <p className="text-xs text-slate-500">{t.similarDisclaimer}</p>
            <ul className="divide-y divide-slate-200 pt-1">
              {similar.map(({ question, score }) => (
                <li key={question.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                  <Link to={`/questions/${question.id}`} className="text-brand-700 hover:underline font-medium">
                    {question.title}
                  </Link>
                  <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                    {Math.round(score * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <label htmlFor="ask-body" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.questionBodyLabel}
          </label>
          <textarea
            id="ask-body"
            rows={7}
            required
            minLength={20}
            maxLength={6000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-slate-400 tabular-nums">{body.length}/6000</p>
        </div>

        <div>
          <label htmlFor="ask-tags" className="block text-sm font-medium text-slate-700 mb-1.5">
            {t.questionTagsLabel}
          </label>
          <input
            id="ask-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="algorithms, recursion, complexity"
            className={inputCls}
          />
        </div>

        <button type="submit" disabled={submitting} className={primaryBtnCls}>
          {submitting ? t.loading : t.publishQuestionBtn}
        </button>
      </form>
    </div>
  );
}
