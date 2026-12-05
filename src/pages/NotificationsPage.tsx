import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoLabel, EmptyState } from '../components/CommonUI';

export const NotificationsPage: React.FC = () => {
  const {
    state,
    t,
    toggleNotifRead,
    markAllNotifsRead,
    clearAllNotifs,
    restoreNotifs,
    unreadNotificationsCount,
  } = useApp();

  const [viewMode, setViewMode] = useState<'all' | 'unread'>('all');
  const [audience, setAudience] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');

  const activeNotifs = useMemo(
    () => state.notificationsList.filter((n) => n.published !== false),
    [state.notificationsList]
  );

  const audiences = useMemo(
    () => ['All', ...Array.from(new Set(activeNotifs.map((n) => n.audience)))],
    [activeNotifs]
  );
  const types = useMemo(
    () => ['All', ...Array.from(new Set(activeNotifs.map((n) => n.type)))],
    [activeNotifs]
  );

  const visibleList = activeNotifs.filter((item) => {
    if (state.notifications.clearedIds.includes(item.id)) return false;
    const isRead = state.notifications.readIds.includes(item.id);
    if (viewMode === 'unread' && isRead) return false;
    if (audience !== 'All' && item.audience !== audience) return false;
    if (typeFilter !== 'All' && item.type !== typeFilter) return false;
    return true;
  });

  const allCleared =
    activeNotifs.length > 0 &&
    activeNotifs.every((n) => state.notifications.clearedIds.includes(n.id));

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Bell className="h-5 w-5 text-[var(--yellow)]" />
            <DemoLabel text={t.common.sample} />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {t.notifications.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--hero-muted)]">
            {t.notifications.unreadCount.replace('{count}', String(unreadNotificationsCount))}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={markAllNotifsRead}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            <CheckCheck className="h-4 w-4" />
            <span>{t.notifications.markAllRead}</span>
          </button>

          {allCleared ? (
            <button
              type="button"
              onClick={restoreNotifs}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs sm:text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.notifications.restoreCleared}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={clearAllNotifs}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 text-xs sm:text-sm font-semibold text-red-200 transition-colors hover:bg-red-500/25"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t.notifications.clearAll}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[var(--light-line)] p-1 dark:border-[var(--dark-line)]">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                viewMode === 'all'
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'text-[var(--light-muted)] dark:text-[var(--dark-muted)]'
              }`}
            >
              {t.notifications.all}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('unread')}
              className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                viewMode === 'unread'
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'text-[var(--light-muted)] dark:text-[var(--dark-muted)]'
              }`}
            >
              {t.notifications.unread}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {t.notifications.forAudience}:
            </span>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="h-9 rounded-xl border border-[var(--light-line)] bg-white px-3 text-xs sm:text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              {audiences.map((aud) => (
                <option key={aud} value={aud}>
                  {aud === 'All' ? t.common.all : aud}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {types.map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTypeFilter(tp)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === tp
                  ? 'border-[var(--navy)] bg-[var(--navy)] text-white dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
              }`}
            >
              {tp === 'All' ? t.common.all : tp}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {allCleared ? (
        <EmptyState
          title={t.notifications.emptyCleared}
          onReset={restoreNotifs}
          resetLabel={t.notifications.restoreCleared}
        />
      ) : visibleList.length === 0 ? (
        <EmptyState
          title={t.notifications.emptyFiltered}
          onReset={() => {
            setViewMode('all');
            setAudience('All');
            setTypeFilter('All');
          }}
        />
      ) : (
        <div className="space-y-3">
          {visibleList.map((item) => {
            const isRead = state.notifications.readIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  isRead
                    ? 'border-[var(--light-line)] bg-white/85 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]/70'
                    : 'border-[var(--navy)]/35 bg-white shadow-xs dark:border-[var(--yellow)]/40 dark:bg-[var(--dark-surface)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {!isRead && (
                      <span className="rounded bg-[var(--yellow)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-ink)]">
                        New
                      </span>
                    )}
                    <span className="font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {item.type}
                    </span>
                    <span className="text-[var(--light-muted)]">·</span>
                    <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{item.audience}</span>
                    <span className="text-[var(--light-muted)]">·</span>
                    <span className="font-mono-num text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {item.date}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {item.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleNotifRead(item.id)}
                  className="shrink-0 rounded-xl border border-[var(--light-line)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                >
                  {isRead ? t.notifications.unread : t.common.saved.replace('d', '') === 'Save' ? 'Mark read' : '✓'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
