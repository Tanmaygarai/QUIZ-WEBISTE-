import React from 'react';
import { BarChart3, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aggregateTestStatsMap, computeTestStatsSummary } from '../utils/testStats';

export const OverallQuizActivityStrip: React.FC = () => {
  const { testStatsMap, t } = useApp();
  const summary = React.useMemo(() => aggregateTestStatsMap(testStatsMap), [testStatsMap]);

  const blocks = [
    {
      label: t.tests.todayLabel,
      learners: summary.todayLearners,
      attempts: summary.todayAttempts,
      accent: 'text-[var(--navy)] dark:text-[var(--yellow)]',
    },
    {
      label: t.tests.sevenDaysLabel,
      learners: summary.last7DaysLearners,
      attempts: summary.last7DaysAttempts,
      accent: 'text-[var(--light-text)] dark:text-white',
    },
    {
      label: t.tests.monthLabel,
      learners: summary.last30DaysLearners,
      attempts: summary.last30DaysAttempts,
      accent: 'text-[var(--light-text)] dark:text-white',
    },
    {
      label: t.tests.totalLabel,
      learners: summary.uniqueLearners,
      attempts: summary.totalAttempts,
      accent: 'text-[#16A36A] dark:text-emerald-400',
    },
  ];

  return (
    <section
      aria-label={t.tests.practiceHeading}
      className="mt-5 rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--light-line)]/80 dark:border-[var(--dark-line)]/80">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
          <BarChart3 className="h-4 w-4 shrink-0" />
          <span>{t.tests.practiceHeading}</span>
        </div>
        <span className="font-mono-num text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
          {summary.totalAttempts.toLocaleString()} {t.tests.timesShort} · {summary.uniqueLearners.toLocaleString()}{' '}
          {t.tests.learnersShort}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {blocks.map((item) => (
          <div key={item.label} className="min-w-0">
            <div className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {item.label}
            </div>
            <div className={`mt-0.5 font-mono-num text-base font-extrabold sm:text-lg ${item.accent}`}>
              {item.learners.toLocaleString()}{' '}
              <span className="text-xs font-semibold">{t.tests.learnersShort}</span>
            </div>
            <div className="font-mono-num text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {item.attempts.toLocaleString()} {t.tests.timesShort}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

interface TestCardPracticeRowProps {
  testId: string;
  compact?: boolean;
}

export const TestCardPracticeRow: React.FC<TestCardPracticeRowProps> = ({ testId, compact = false }) => {
  const { testStatsMap, t } = useApp();
  const cleanKey = testId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const rawStats = testStatsMap[testId] || testStatsMap[cleanKey];
  const summary = React.useMemo(() => computeTestStatsSummary(rawStats), [rawStats]);

  return (
    <div className="mt-3 border-t border-[var(--light-line)]/70 pt-2.5 dark:border-[var(--dark-line)]/70">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[11px] leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
        <Users className="h-3.5 w-3.5 shrink-0 text-[var(--navy)] dark:text-[var(--yellow)]" />
        <span>
          {t.tests.todayLabel}:{' '}
          <strong className="text-[var(--navy)] dark:text-[var(--yellow)]">
            {summary.todayLearners} {t.tests.learnersShort}
          </strong>
          {!compact && ` (${summary.todayAttempts} ${t.tests.timesShort})`}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.sevenDaysLabel}:{' '}
          <strong className="text-[var(--light-text)] dark:text-white">
            {summary.last7DaysLearners}
          </strong>{' '}
          ({summary.last7DaysAttempts} {t.tests.timesShort})
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.monthLabel}:{' '}
          <strong className="text-[var(--light-text)] dark:text-white">
            {summary.last30DaysLearners}
          </strong>{' '}
          ({summary.last30DaysAttempts} {t.tests.timesShort})
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.totalLabel}:{' '}
          <strong className="text-[#16A36A] dark:text-emerald-400">
            {summary.totalAttempts} {t.tests.timesShort}
          </strong>
        </span>
      </div>
    </div>
  );
};
