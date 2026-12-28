import React from 'react';
import { ClipboardCheck, Timer, Users } from 'lucide-react';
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
      accent: 'text-[#0B63F6] dark:text-[#60A5FA]',
    },
    {
      label: t.tests.sevenDaysLabel,
      learners: summary.last7DaysLearners,
      attempts: summary.last7DaysAttempts,
      accent: 'text-[#0B63F6] dark:text-[#60A5FA]',
    },
    {
      label: t.tests.monthLabel,
      learners: summary.last30DaysLearners,
      attempts: summary.last30DaysAttempts,
      accent: 'text-[#06285C] dark:text-white',
    },
    {
      label: t.tests.totalLabel,
      learners: summary.uniqueLearners,
      attempts: summary.totalAttempts,
      accent: 'text-[#15803D] dark:text-emerald-400',
    },
  ];

  return (
    <section
      aria-label={t.tests.practiceHeading}
      className="relative overflow-hidden rounded-[18px] border border-[#D4E4FC] bg-[linear-gradient(108deg,#F2F7FF_0%,#DCEBFE_100%)] p-5 shadow-[0_8px_24px_rgba(6,40,92,0.07)] sm:p-6 dark:border-[var(--dark-line)] dark:bg-[linear-gradient(108deg,#0D1F3C_0%,#122B54_100%)]"
    >
      {/* Subtle diagonal wave backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute right-0 top-0 h-full w-2/3 opacity-60 dark:opacity-20"
      >
        <path
          d="M120,180 C240,120 340,150 470,60 C520,25 565,12 600,0 L600,180 Z"
          className="fill-[#9DC5FC]/45 dark:fill-[#0B5ED7]/45"
        />
        <path
          d="M250,180 C340,130 450,118 600,46 L600,180 Z"
          className="fill-[#6FA6FA]/35 dark:fill-[#0B63F6]/35"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B63F6] text-white shadow-[0_6px_14px_rgba(11,99,246,0.28)] sm:h-12 sm:w-12"
            >
              <ClipboardCheck className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <h2 className="font-editorial text-xl font-bold tracking-tight text-[#06285C] sm:text-[1.5rem] dark:text-white">
              {t.tests.practiceHeading}
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-y-3 sm:mt-4 sm:grid-cols-4 sm:divide-x sm:divide-[#BCD4F5] dark:sm:divide-white/15">
            {blocks.map((item, idx) => (
              <div
                key={item.label}
                className={`min-w-0 ${idx === 0 ? 'sm:pr-4' : 'sm:px-4'} ${idx === blocks.length - 1 ? 'sm:pr-0' : ''}`}
              >
                <div className="text-[11px] font-bold text-[#06285C]/80 sm:text-xs dark:text-[#D8E4F8]">
                  {item.label}
                </div>
                <div
                  className={`mt-0.5 font-mono-num text-[15px] font-extrabold sm:text-[17px] ${item.accent}`}
                >
                  {item.learners.toLocaleString()}{' '}
                  <span className="text-xs font-bold sm:text-[13px]">{t.tests.learnersShort}</span>
                </div>
                <div className="font-mono-num text-[11px] font-bold text-[#06285C] dark:text-[#D8E4F8]">
                  {item.attempts.toLocaleString()} {t.tests.timesShort}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Decorative clipboard + stopwatch visual motif */}
        <div
          aria-hidden="true"
          className="relative hidden shrink-0 items-center justify-center pr-2 md:flex"
        >
          <div className="relative flex h-24 w-20 -rotate-12 flex-col items-center justify-center rounded-2xl border-2 border-[#7EB4FA] bg-white/90 shadow-[0_10px_22px_rgba(11,99,246,0.16)] dark:border-[#2C5696] dark:bg-[#0B1E3C]">
            <span className="absolute -top-2 h-3.5 w-8 rounded-full bg-[#3B82F6]" />
            <ClipboardCheck className="h-9 w-9 text-[#0B63F6] dark:text-[#60A5FA]" />
          </div>
          <div className="relative -ml-6 mt-8 flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#0B63F6] bg-white shadow-[0_8px_18px_rgba(6,40,92,0.18)] dark:border-[#FFC928] dark:bg-[#0D1F3C]">
            <Timer className="h-8 w-8 text-[#06285C] dark:text-[#FFC928]" />
          </div>
        </div>
      </div>
    </section>
  );
};

interface TestCardPracticeRowProps {
  testId: string;
  compact?: boolean;
}

export const TestCardPracticeRow: React.FC<TestCardPracticeRowProps> = ({
  testId,
  compact = false,
}) => {
  const { testStatsMap, t } = useApp();
  const cleanKey = testId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const rawStats = testStatsMap[testId] || testStatsMap[cleanKey];
  const summary = React.useMemo(() => computeTestStatsSummary(rawStats), [rawStats]);

  return (
    <div className="mt-3 border-t border-[#DCE8FA] pt-2.5 dark:border-[var(--dark-line)]/70">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[11px] leading-relaxed text-[#4A628A] dark:text-[var(--dark-muted)]">
        <Users className="h-3.5 w-3.5 shrink-0 text-[#0B63F6] dark:text-[#FFC928]" />
        <span>
          {t.tests.todayLabel}:{' '}
          <strong className="text-[#06285C] dark:text-[#FFC928]">
            {summary.todayLearners} {t.tests.learnersShort}
          </strong>
          {!compact && ` (${summary.todayAttempts} ${t.tests.timesShort})`}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.sevenDaysLabel}:{' '}
          <strong className="text-[#06285C] dark:text-white">
            {summary.last7DaysLearners}
          </strong>{' '}
          ({summary.last7DaysAttempts} {t.tests.timesShort})
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.monthLabel}:{' '}
          <strong className="text-[#06285C] dark:text-white">
            {summary.last30DaysLearners}
          </strong>{' '}
          ({summary.last30DaysAttempts} {t.tests.timesShort})
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {t.tests.totalLabel}:{' '}
          <strong className="text-[#15803D] dark:text-emerald-400">
            {summary.totalAttempts} {t.tests.timesShort}
          </strong>
        </span>
      </div>
    </div>
  );
};
