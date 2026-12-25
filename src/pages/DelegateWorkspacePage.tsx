import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import {
  listVerificationQueueAdmin,
  listVerificationQueueDelegate,
  reviewVerificationRequest,
} from '../services/verificationService';
import type { VerificationRequest } from '../types/models';
import {
  dangerBtnCls,
  EmptyState,
  formatTimestamp,
  InlineAlert,
  inputCls,
  LoadingState,
  primaryBtnCls,
} from '../components/ui';

export function DelegateWorkspacePage() {
  const { t, lang } = useLanguage();
  const { profile, settings, isDelegate, isAdmin } = useAuth();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!profile || (!isDelegate && !isAdmin)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = isAdmin
        ? (await listVerificationQueueAdmin()).filter((r) => r.status === 'pending' && r.uid !== profile.uid)
        : await listVerificationQueueDelegate(profile);
      setRequests(list);
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isDelegate, lang, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isDelegate && !isAdmin) {
    return <EmptyState title={t.accessRestricted} description={t.accessRestrictedBody} />;
  }

  if (!isAdmin && settings && !settings.enableDelegateVerification) {
    return <EmptyState title={t.delegateTitle} description={t.delegateDisabled} />;
  }

  const handleDecision = async (req: VerificationRequest, decision: 'approved' | 'rejected') => {
    if (!profile) return;
    setError('');
    setNotice('');
    try {
      await reviewVerificationRequest({
        request: req,
        reviewer: profile,
        decision,
        reviewerNote: notes[req.id] || '',
      });
      setNotice(`${req.displayName}: ${decision}`);
      await load();
    } catch (err) {
      setError(formatReadableError(err, lang));
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t.delegateTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.delegateSubtitle}</p>
      </div>

      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {notice && <InlineAlert tone="success">{notice}</InlineAlert>}

      {loading ? (
        <LoadingState />
      ) : requests.length === 0 ? (
        <EmptyState title={t.noPendingRequests} />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{req.displayName}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {req.method} · {req.universityEmail} · {formatTimestamp(req.createdAt, lang)}
                  </p>
                  {req.studentRegistrationNumber && (
                    <p className="text-xs font-mono text-slate-700 mt-1">
                      ID: {req.studentRegistrationNumber}
                    </p>
                  )}
                  {req.note && <p className="text-sm text-slate-600 mt-2">{req.note}</p>}
                </div>
              </div>
              <input
                type="text"
                maxLength={500}
                placeholder={t.reviewerNotePlaceholder}
                value={notes[req.id] || ''}
                onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                className={inputCls}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleDecision(req, 'approved')}
                  className={primaryBtnCls}
                >
                  {t.approve}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecision(req, 'rejected')}
                  className={dangerBtnCls}
                >
                  {t.reject}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
