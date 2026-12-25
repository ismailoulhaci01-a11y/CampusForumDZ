import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Megaphone, MessageSquarePlus, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchAcademicTree } from '../services/academicService';
import { listPublishedAnnouncements } from '../services/announcementService';
import { listRecentQuestions } from '../services/qaService';
import type { AcademicModule, Announcement, Question } from '../types/models';
import {
  formatTimestamp,
  InlineAlert,
  LoadingState,
  primaryBtnCls,
  secondaryBtnCls,
} from '../components/ui';

export function DashboardPage() {
  const { t, lang, isRtl } = useLanguage();
  const { profile, isAdmin, isVerifiedActive, isSuspended } = useAuth();
  const [modules, setModules] = useState<AcademicModule[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const tree = await fetchAcademicTree(false);
        if (active) setModules(tree.modules.slice(0, 6));

        if (isVerifiedActive || isAdmin) {
          const [qs, anns] = await Promise.all([
            listRecentQuestions(6, isAdmin),
            listPublishedAnnouncements(4),
          ]);
          if (active) {
            setQuestions(qs);
            setAnnouncements(anns);
          }
        }
      } catch {
        // surfaced cleanly by UI empty states
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isAdmin, isVerifiedActive]);

  if (!profile) return <LoadingState />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {t.dashWelcome}, {profile.displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.tagline}</p>
        </div>
        {(isVerifiedActive || isAdmin) && (
          <div className="flex items-center gap-2.5">
            <Link to="/search" className={secondaryBtnCls}>
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{t.navSearch}</span>
            </Link>
            <Link to="/ask" className={primaryBtnCls}>
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>{t.navAsk}</span>
            </Link>
          </div>
        )}
      </div>

      {isSuspended && <InlineAlert tone="error">{t.verifSuspendedBanner}</InlineAlert>}

      {!isSuspended && !isVerifiedActive && !isAdmin && (
        <InlineAlert tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t.dashPendingNotice}</span>
            <Link to="/verification" className="font-semibold underline whitespace-nowrap">
              {t.navVerification}
            </Link>
          </div>
        </InlineAlert>
      )}

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Primary Column: Modules & Recent Questions */}
          <div className="lg:col-span-8 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">{t.dashModulesTitle}</h2>
                <Link to="/academic" className="text-xs font-medium text-brand-700 hover:underline">
                  {t.navAcademic}
                </Link>
              </div>
              {modules.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                  <p>{t.dashNoModules}</p>
                  {isAdmin && (
                    <p className="mt-2">
                      {t.dashAdminSeedHint}{' '}
                      <Link to="/admin" className="text-brand-700 font-medium underline">
                        {t.navAdmin}
                      </Link>
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {modules.map((mod) => (
                    <Link
                      key={mod.id}
                      to={`/modules/${mod.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-5 hover:border-brand-700/50 transition-colors flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="font-mono text-xs text-slate-500">{mod.code}</p>
                        <h3 className="mt-1 text-base font-semibold text-slate-900">
                          {lang === 'ar' ? mod.nameAr : mod.nameEn}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                          {lang === 'ar' ? mod.descriptionAr : mod.descriptionEn}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                        <span>{t.openModule}</span>
                        <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {(isVerifiedActive || isAdmin) && (
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">{t.dashRecentQuestions}</h2>
                {questions.length === 0 ? (
                  <p className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
                    {t.noQuestionsYet}
                  </p>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {questions.map((q) => (
                      <Link
                        key={q.id}
                        to={`/questions/${q.id}`}
                        className="block p-5 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">{q.moduleCode}</span>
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
                        <h3 className="mt-1.5 text-sm sm:text-base font-semibold text-slate-900">{q.title}</h3>
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          {q.answerCount} {t.answersHeading.toLowerCase()}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Secondary Column: Official Announcements */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">{t.dashRecentAnnouncements}</h2>
              <Link to="/announcements" className="text-xs font-medium text-brand-700 hover:underline">
                {t.navAnnouncements}
              </Link>
            </div>
            {announcements.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-500">
                {t.noAnnouncements}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {announcements.map((ann) => (
                  <div key={ann.id} className="p-5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                      <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.officialBadge}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{ann.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{ann.body}</p>
                    <p className="text-xs text-slate-400">
                      {ann.scopeLabel} · {formatTimestamp(ann.publishedAt || ann.createdAt, lang)}
                    </p>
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
