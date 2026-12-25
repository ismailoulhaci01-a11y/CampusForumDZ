import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUp, CheckCircle2, Flag, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import {
  createAnswer,
  getQuestionById,
  listAnswersForQuestion,
  listUserVotesForQuestion,
  setAcceptedAnswer,
  softDeleteAnswer,
  softDeleteQuestion,
  toggleAnswerVote,
  updateAnswerBody,
  updateQuestionContent,
} from '../services/qaService';
import type { Answer, Question, ReportTargetType } from '../types/models';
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
} from '../components/ui';
import { ReportModal } from '../components/ReportModal';

export function QuestionDetailPage() {
  const { questionId = '' } = useParams();
  const { t, lang } = useLanguage();
  const { profile, isAdmin, isVerifiedActive } = useAuth();

  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingQ, setEditingQ] = useState(false);
  const [qTitleDraft, setQTitleDraft] = useState('');
  const [qBodyDraft, setQBodyDraft] = useState('');
  const [qTagsDraft, setQTagsDraft] = useState('');

  const [editingAnsId, setEditingAnsId] = useState<string | null>(null);
  const [ansDraft, setAnsDraft] = useState('');

  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    title: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = await getQuestionById(questionId);
      setQuestion(q);
      if (q) {
        setQTitleDraft(q.title);
        setQBodyDraft(q.body);
        setQTagsDraft(q.tags.join(', '));
        const ans = await listAnswersForQuestion(q.id, isAdmin);
        setAnswers(ans);
        if (profile) {
          const votes = await listUserVotesForQuestion(profile.uid, q.id);
          setVotedIds(votes);
        }
      }
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, lang, profile, questionId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (!question) return <EmptyState title={t.empty} />;
  if (question.status === 'deleted' && !isAdmin) {
    return <EmptyState title={t.questionDeleted} />;
  }

  const isQuestionOwner = Boolean(profile && profile.uid === question.authorId);
  const canPost = Boolean(profile && (isVerifiedActive || isAdmin) && question.status === 'published');

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await updateQuestionContent({
        questionId: question.id,
        moduleCode: question.moduleCode,
        title: qTitleDraft,
        body: qBodyDraft,
        tags: qTagsDraft
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditingQ(false);
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleDeleteQuestion = async () => {
    if (!window.confirm(t.confirmDelete)) return;
    setError('');
    try {
      await softDeleteQuestion(question.id);
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handlePostAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (newAnswer.trim().length < 5) {
      setError(lang === 'ar' ? 'يجب أن تكون الإجابة 5 أحرف على الأقل.' : 'Answer must be at least 5 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await createAnswer({ author: profile, question, body: newAnswer });
      setNewAnswer('');
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (ans: Answer) => {
    if (!profile || (!isVerifiedActive && !isAdmin)) return;
    setError('');
    try {
      const result = await toggleAnswerVote({
        answerId: ans.id,
        questionId: question.id,
        userId: profile.uid,
      });
      setVotedIds((prev) => {
        const next = new Set(prev);
        if (result.voted) next.add(ans.id);
        else next.delete(ans.id);
        return next;
      });
      setAnswers((prev) =>
        prev.map((a) => (a.id === ans.id ? { ...a, voteCount: result.voteCount } : a))
      );
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleAccept = async (answerId: string) => {
    setError('');
    const nextId = question.acceptedAnswerId === answerId ? '' : answerId;
    try {
      await setAcceptedAnswer(question.id, nextId);
      setQuestion({ ...question, acceptedAnswerId: nextId });
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleSaveAnswerEdit = async (answerId: string) => {
    setError('');
    try {
      await updateAnswerBody(answerId, ansDraft);
      setEditingAnsId(null);
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!window.confirm(t.confirmDelete)) return;
    setError('');
    try {
      await softDeleteAnswer(question.id, answerId);
      if (question.acceptedAnswerId === answerId) {
        await setAcceptedAnswer(question.id, '');
      }
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  const sortedAnswers = [...answers].sort((a, b) => {
    const aAcc = a.id === question.acceptedAnswerId ? 1 : 0;
    const bAcc = b.id === question.acceptedAnswerId ? 1 : 0;
    if (aAcc !== bAcc) return bAcc - aAcc;
    return b.voteCount - a.voteCount;
  });

  return (
    <div className="max-w-4xl space-y-6">
      <div className="text-xs text-slate-500 flex items-center gap-2">
        <Link to="/academic" className="hover:underline">
          {t.navAcademic}
        </Link>
        <span>/</span>
        <Link to={`/modules/${question.moduleId}`} className="font-mono hover:underline text-slate-700">
          {question.moduleCode}
        </Link>
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}

      {/* Question Card */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        {editingQ ? (
          <form onSubmit={(e) => void handleSaveQuestion(e)} className="space-y-4">
            <input
              type="text"
              minLength={10}
              maxLength={180}
              value={qTitleDraft}
              onChange={(e) => setQTitleDraft(e.target.value)}
              className={inputCls}
              required
            />
            <textarea
              rows={6}
              minLength={20}
              maxLength={6000}
              value={qBodyDraft}
              onChange={(e) => setQBodyDraft(e.target.value)}
              className={inputCls}
              required
            />
            <input
              type="text"
              value={qTagsDraft}
              onChange={(e) => setQTagsDraft(e.target.value)}
              className={inputCls}
            />
            <div className="flex gap-2">
              <button type="submit" className={primaryBtnCls}>
                {t.save}
              </button>
              <button type="button" onClick={() => setEditingQ(false)} className={secondaryBtnCls}>
                {t.cancel}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700">{question.moduleCode}</span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'ar' ? question.moduleNameAr : question.moduleNameEn}</span>
              <span aria-hidden="true">·</span>
              <span>{question.authorName}</span>
              <span>({roleLabel(question.authorRole, t)})</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatTimestamp(question.createdAt, lang)}</span>
              {question.status !== 'published' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 font-medium">{question.status}</span>
                </>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">{question.title}</h1>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-wrap">{question.body}</p>

            {question.tags.length > 0 && (
              <p className="text-xs text-slate-500">{question.tags.join(' · ')}</p>
            )}

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              {(isQuestionOwner || isAdmin) && question.status === 'published' && (
                <>
                  <button type="button" onClick={() => setEditingQ(true)} className={secondaryBtnCls}>
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.edit}</span>
                  </button>
                  <button type="button" onClick={() => void handleDeleteQuestion()} className={dangerBtnCls}>
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.delete}</span>
                  </button>
                </>
              )}
              {canPost && (
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({ type: 'question', id: question.id, title: question.title })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 ms-auto cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.report}</span>
                </button>
              )}
            </div>
          </>
        )}
      </article>

      {/* Answers */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 tabular-nums">
          {answers.length} {t.answersHeading}
        </h2>

        {sortedAnswers.length === 0 ? (
          <p className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            {t.noAnswersYet}
          </p>
        ) : (
          <div className="space-y-3">
            {sortedAnswers.map((ans) => {
              const isAccepted = question.acceptedAnswerId === ans.id;
              const isOwner = Boolean(profile && profile.uid === ans.authorId);
              const hasVoted = votedIds.has(ans.id);

              return (
                <div
                  key={ans.id}
                  className={`bg-white border rounded-xl p-5 flex gap-4 ${
                    isAccepted ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                  }`}
                >
                  {/* Upvote column */}
                  <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                    <button
                      type="button"
                      disabled={!canPost || ans.status !== 'published'}
                      onClick={() => void handleVote(ans)}
                      aria-pressed={hasVoted}
                      aria-label={hasVoted ? t.upvoted : t.upvote}
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
                        hasVoted
                          ? 'bg-brand-700 border-brand-700 text-white'
                          : 'bg-white border-slate-300 text-slate-600 hover:border-brand-700 hover:text-brand-700'
                      }`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                      {ans.voteCount}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-800">{ans.authorName}</span>
                      <span>({roleLabel(ans.authorRole, t)})</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(ans.createdAt, lang)}</span>
                      {isAccepted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.acceptedAnswerLabel}
                          </span>
                        </>
                      )}
                      {ans.status !== 'published' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-red-700 font-medium">{ans.status}</span>
                        </>
                      )}
                    </div>

                    {editingAnsId === ans.id ? (
                      <div className="space-y-3">
                        <textarea
                          rows={4}
                          minLength={5}
                          maxLength={6000}
                          value={ansDraft}
                          onChange={(e) => setAnsDraft(e.target.value)}
                          className={inputCls}
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveAnswerEdit(ans.id)}
                            className={primaryBtnCls}
                          >
                            {t.save}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingAnsId(null)}
                            className={secondaryBtnCls}
                          >
                            {t.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{ans.body}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      {(isQuestionOwner || isAdmin) && ans.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => void handleAccept(ans.id)}
                          className="font-medium text-emerald-800 hover:underline cursor-pointer"
                        >
                          {isAccepted ? t.removeAccepted : t.acceptAnswer}
                        </button>
                      )}
                      {(isOwner || isAdmin) && ans.status === 'published' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAnsId(ans.id);
                              setAnsDraft(ans.body);
                            }}
                            className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                          >
                            {t.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteAnswer(ans.id)}
                            className="text-red-700 hover:underline cursor-pointer"
                          >
                            {t.delete}
                          </button>
                        </>
                      )}
                      {canPost && (
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              type: 'answer',
                              id: ans.id,
                              title: ans.body.slice(0, 80),
                            })
                          }
                          className="text-slate-500 hover:text-red-700 ms-auto cursor-pointer inline-flex items-center gap-1"
                        >
                          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.report}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Answer */}
      {canPost && (
        <form onSubmit={(e) => void handlePostAnswer(e)} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <label htmlFor="new-ans" className="block text-sm font-semibold text-slate-900">
            {t.writeAnswerLabel}
          </label>
          <textarea
            id="new-ans"
            rows={5}
            required
            minLength={5}
            maxLength={6000}
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            className={inputCls}
          />
          <button type="submit" disabled={submitting} className={primaryBtnCls}>
            {submitting ? t.loading : t.postAnswerBtn}
          </button>
        </form>
      )}

      {reportTarget && (
        <ReportModal
          open={true}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
