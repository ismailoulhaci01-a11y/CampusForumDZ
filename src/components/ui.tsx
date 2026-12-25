import React from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import type { UserRole, VerificationStatus } from '../types/models';
import { useLanguage } from '../context/LanguageContext';

export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0F5C4D" />
      <path d="M16 24L32 16L48 24L32 32L16 24Z" fill="#FFFFFF" />
      <path d="M21 29V38C21 38 26 42.5 32 42.5C38 42.5 43 38 43 38V29L32 34.5L21 29Z" fill="#D1EBE5" />
      <rect x="44.5" y="25.5" width="2.2" height="12" rx="1.1" fill="#FFFFFF" />
      <path d="M24 47.5H40" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function formatTimestamp(ts?: Timestamp | null, lang: 'en' | 'ar' = 'en'): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(ts.toDate());
  } catch {
    return '—';
  }
}

export function roleLabel(role: UserRole, t: ReturnType<typeof useLanguage>['t']): string {
  switch (role) {
    case 'admin':
      return t.roleAdmin;
    case 'teacher':
      return t.roleTeacher;
    case 'delegate':
      return t.roleDelegate;
    default:
      return t.roleStudent;
  }
}

export function StatusText({ status }: { status: VerificationStatus }) {
  const { t } = useLanguage();
  const map: Record<VerificationStatus, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
    verified: { label: t.statusVerified, cls: 'text-emerald-800', Icon: ShieldCheck },
    email_verified: { label: t.statusEmailVerified, cls: 'text-sky-800', Icon: CheckCircle2 },
    pending_manual_review: { label: t.statusPendingReview, cls: 'text-amber-800', Icon: Clock },
    pending: { label: t.statusPending, cls: 'text-amber-800', Icon: Clock },
    rejected: { label: t.statusRejected, cls: 'text-red-800', Icon: AlertCircle },
    suspended: { label: t.statusSuspended, cls: 'text-red-800', Icon: ShieldAlert },
  };
  const info = map[status] ?? map.pending;
  const Icon = info.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${info.cls}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{info.label}</span>
    </span>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <div className="py-12 text-center text-sm text-slate-500" role="status" aria-live="polite">
      <div className="mx-auto mb-3 h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-700" />
      <span>{label || t.loading}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center bg-white border border-slate-200 rounded-xl">
      <p className="text-base font-medium text-slate-900">{title}</p>
      {description && <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InlineAlert({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'error' | 'success';
  children: React.ReactNode;
}) {
  const styles = {
    info: 'bg-slate-50 border-slate-200 text-slate-800',
    warning: 'bg-amber-50/70 border-amber-200 text-amber-900',
    error: 'bg-red-50/80 border-red-200 text-red-900',
    success: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
  };
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm leading-relaxed ${styles[tone]}`} role="alert">
      {children}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <h2 id="modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/15 transition-colors';

export const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export const secondaryBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export const dangerBtnCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer';
