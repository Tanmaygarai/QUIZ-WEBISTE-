import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DemoLabel: React.FC<{ text?: string; className?: string }> = ({ text, className = '' }) => {
  const { t } = useApp();
  return (
    <span
      className={`inline-block text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)] ${className}`}
    >
      {text || t.common.demo}
    </span>
  );
};

export const EmptyState: React.FC<{
  title?: string;
  subtitle?: string;
  onReset?: () => void;
  resetLabel?: string;
  onAction?: () => void;
  actionLabel?: string;
}> = ({ title, subtitle, onReset, resetLabel, onAction, actionLabel }) => {
  const { t } = useApp();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--light-line)] bg-white px-6 py-12 text-center shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-bold text-[var(--light-text)] dark:text-white">
        {title || t.common.emptyTitle}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
        {subtitle || t.common.emptySubtitle}
      </p>
      {(onAction || onReset) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onAction && actionLabel && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--navy)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
            >
              {actionLabel}
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-4 text-sm font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--light-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-slate-100 dark:hover:bg-[#1D355E]"
            >
              {resetLabel || t.common.resetFilters}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const LoadingState: React.FC<{ message?: string }> = ({ message }) => {
  const { t } = useApp();
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border border-[var(--light-line)] bg-white px-6 py-12 text-[var(--light-muted)] shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-muted)]">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--navy)] dark:text-[var(--yellow)]" />
      <span className="text-sm font-medium">{message || t.common.loading}</span>
    </div>
  );
};

export const ErrorState: React.FC<{ message?: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => {
  const { t } = useApp();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5484D]/30 bg-white px-6 py-12 text-center shadow-xs dark:border-[#E5484D]/40 dark:bg-[var(--dark-surface)]">
      <AlertCircle className="mb-3 h-9 w-9 text-[#E5484D]" />
      <h3 className="font-display text-lg font-bold text-[var(--light-text)] dark:text-white">
        {t.common.errorTitle}
      </h3>
      <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
        {message || t.common.errorSubtitle}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 h-10 rounded-xl bg-[var(--navy)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
        >
          {t.common.retry}
        </button>
      )}
    </div>
  );
};
