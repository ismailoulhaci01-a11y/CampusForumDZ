import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatReadableError } from '../lib/firebase';
import { createReport } from '../services/moderationService';
import type { ReportReasonCategory, ReportTargetType } from '../types/models';
import { InlineAlert, inputCls, Modal, primaryBtnCls, secondaryBtnCls } from './ui';

export function ReportModal({
  open,
  targetType,
  targetId,
  targetTitle,
  onClose,
}: {
  open: boolean;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  onClose: () => void;
}) {
  const { t, lang } = useLanguage();
  const { profile } = useAuth();
  const [reasonCategory, setReasonCategory] = useState<ReportReasonCategory>('off_topic');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError('');
    setSubmitting(true);
    try {
      await createReport({
        reporter: profile,
        targetType,
        targetId,
        targetTitle: targetTitle.slice(0, 180),
        reasonCategory,
        details,
      });
      setSuccess(true);
      setDetails('');
    } catch (err) {
      setError(formatReadableError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title={t.reportTitle} onClose={onClose}>
      {success ? (
        <div className="space-y-4">
          <InlineAlert tone="success">{t.reportSubmitted}</InlineAlert>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSuccess(false);
                onClose();
              }}
              className={primaryBtnCls}
            >
              {t.close}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {error && <InlineAlert tone="error">{error}</InlineAlert>}
          <p className="text-xs text-slate-500 truncate">{targetTitle}</p>
          <div>
            <label htmlFor="rep-cat" className="block text-sm font-medium text-slate-700 mb-1.5">
              {t.reportCategoryLabel}
            </label>
            <select
              id="rep-cat"
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value as ReportReasonCategory)}
              className={inputCls}
            >
              <option value="spam">{t.catSpam}</option>
              <option value="harassment">{t.catHarassment}</option>
              <option value="misinformation">{t.catMisinformation}</option>
              <option value="off_topic">{t.catOffTopic}</option>
              <option value="impersonation">{t.catImpersonation}</option>
              <option value="other">{t.catOther}</option>
            </select>
          </div>
          <div>
            <label htmlFor="rep-details" className="block text-sm font-medium text-slate-700 mb-1.5">
              {t.reportDetailsLabel}
            </label>
            <textarea
              id="rep-details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtnCls}>
              {t.cancel}
            </button>
            <button type="submit" disabled={submitting} className={primaryBtnCls}>
              {submitting ? t.loading : t.reportSubmitBtn}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
