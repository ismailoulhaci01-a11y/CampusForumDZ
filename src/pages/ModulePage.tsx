import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Megaphone, MessageSquarePlus, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeText } from '../lib/search';
import { getModuleById } from '../services/academicService';
import { listPublishedAnnouncements } from '../services/announcementService';
import { listQuestionsByModule } from '../services/qaService';
import type { AcademicModule, Announcement, Question } from '../types/models';
import { EmptyState, formatTimestamp, InlineAlert, inputCls, LoadingState, primaryBtnCls } from '../components/ui';

type SortMode = 'newest' | 'answered' | 'accepted';

export function ModulePage() {
  const { moduleId = '' } = useParams();
  const { t, lang } = useLanguage();
  const { isAdmin, isVerifiedActive } = useAuth();

  const [moduleData, setModuleData] = useState<AcademicModule | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const mod = await getModuleById(moduleId);
        if (!active) return;
        setModuleData(mod);
        if (mod && (isVerifiedActive || isAdmin)) {
          const [qs, anns] = await Promise.all([
            listQuestionsByModule(mod.id, isAdmin),
            listPublishedAnnouncements(30),
          ]);
          if (active) {
            setQuestions(qs);
            setAnnouncements(anns.filter((a) => !a.moduleId || a.moduleId === mod.id));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAdmin, isVerifiedActive, moduleId]);

  const filtered = useMemo(() => {
    const norm = normalizeText(filterText);
    const list = questions.filter((q) => {
      if (q.status === 'deleted' && !isAdmin) return false;
      if (!norm) return true;
      return normalizeText(`${q.title} ${q.body} ${q.tags.join(' ')}`).includes(norm);
    });
    if (sortMode === 'answered') return [...list].sort((a, b) => b.answerCount - a.answerCount);
    if (sortMode === 'accepted') return [...list].sort((a, b) => Number(Boolean(b.acceptedAnswerId)) - Number(Boolean(a.acceptedAnswerId)));
    return list;
  }, [filterText, isAdmin, questions, sortMode]);

  if (loading) return <LoadingState />;
  if (!moduleData) return <EmptyState title={t.empty} />;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="font-mono text-xs text-slate-500">{moduleData.code}</p>
          <h1 className="text-2xl font-semibold text-slate-900">
            {lang === 'ar' ? moduleData.nameAr : moduleData.nameEn}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {lang === 'ar' ? moduleData.descriptionAr : moduleData.descriptionEn}
          </p>
        </div>
        {(isVerifiedActive || isAdmin) && (
          <Link to={`/ask?moduleId=${moduleData.id}`} className={primaryBtnCls}>
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
            <span>{t.askInModule}</span>
          </Link>
        )}
      </div>

      {!isVerifiedActive && !isAdmin ? (
        <InlineAlert tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t.dashPendingNotice}</span>
            <Link to="/verification" className="font-semibold underline whitespace-nowrap">
              {t.navVerification}
            </Link>
          </div>
        </InlineAlert>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" aria-hidden="true" />
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={t.searchInModule}
                  className={`${inputCls} ps-9`}
                />
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
                {(
                  [
                    ['newest', t.sortNewest],
                    ['answered', t.sortMostAnswered],
                    ['accepted', t.sortAccepted],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSortMode(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                      sortMode === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title={t.noQuestionsYet}
                action={
                  <Link to={`/ask?moduleId=${moduleData.id}`} className={primaryBtnCls}>
                    {t.beFirstToAsk}
                  </Link>
                }
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {filtered.map((q) => (
                  <Link
                    key={q.id}
                    to={`/questions/${q.id}`}
                    className="block p-5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{q.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(q.createdAt, lang)}</span>
                      {q.status !== 'published' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-700 font-medium">{q.status}</span>
                        </>
                      )}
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
                    <h2 className="mt-1.5 text-base font-semibold text-slate-900">{q.title}</h2>
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">{q.body}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="tabular-nums font-medium text-slate-700">
                        {q.answerCount} {t.answersHeading.toLowerCase()}
                      </span>
                      {q.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{q.tags.join(' · ')}</span>
                        </>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">{t.moduleAnnouncements}</h2>
            {announcements.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-500">
                {t.noAnnouncements}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {announcements.map((ann) => (
                  <div key={ann.id} className="p-5 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                      <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.officialBadge}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{ann.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{ann.body}</p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
