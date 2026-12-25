import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import { fetchAcademicTree } from '../services/academicService';
import { searchQuestions } from '../services/qaService';
import type { AcademicModule, Question } from '../types/models';
import { EmptyState, formatTimestamp, InlineAlert, inputCls, LoadingState, primaryBtnCls } from '../components/ui';

export function SearchPage() {
  const { t, lang } = useLanguage();
  const { isAdmin, isVerifiedActive } = useAuth();

  const [modules, setModules] = useState<AcademicModule[]>([]);
  const [keyword, setKeyword] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [results, setResults] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [tree, qs] = await Promise.all([
          fetchAcademicTree(false),
          isVerifiedActive || isAdmin ? searchQuestions({ keyword: '', includeAll: isAdmin }) : Promise.resolve([]),
        ]);
        if (!active) return;
        setModules(tree.modules);
        setResults(qs);
      } catch (err) {
        if (active) setError(formatReadableError(err, lang));
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [isAdmin, isVerifiedActive, lang]);

  if (!isVerifiedActive && !isAdmin) {
    return <EmptyState title={t.accessRestricted} description={t.dashPendingNotice} />;
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const qs = await searchQuestions({
        keyword,
        moduleId: moduleId || undefined,
        includeAll: isAdmin,
      });
      setResults(qs);
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.searchTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.searchSubtitle}</p>
      </div>

      <form
        onSubmit={(e) => void handleSearch(e)}
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" aria-hidden="true" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={`${inputCls} ps-9`}
          />
        </div>
        <select
          value={moduleId}
          onChange={(e) => setModuleId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-52"
          aria-label={t.filterByModule}
        >
          <option value="">{t.allModulesFilter}</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.code} — {lang === 'ar' ? m.nameAr : m.nameEn}
            </option>
          ))}
        </select>
        <button type="submit" className={primaryBtnCls}>
          {t.searchBtn}
        </button>
      </form>

      <p className="text-xs text-slate-500 leading-relaxed">{t.searchLimitNote}</p>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}

      {loading ? (
        <LoadingState />
      ) : results.length === 0 ? (
        <EmptyState title={t.noSearchResults} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {results.map((q) => (
            <Link
              key={q.id}
              to={`/questions/${q.id}`}
              className="block p-5 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">{q.moduleCode}</span>
                <span aria-hidden="true">·</span>
                <span>{q.authorName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimestamp(q.createdAt, lang)}</span>
                {q.acceptedAnswerId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.acceptedAnswerLabel}
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1 text-base font-semibold text-slate-900">{q.title}</h2>
              <p className="mt-1 text-sm text-slate-600 line-clamp-2">{q.body}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
