export interface TestPracticeStats {
  testId: string;
  published: boolean;
  totalAttempts: number;
  uniqueLearners: number;
  dailyAttempts: Record<string, number>;
  dailyLearners: Record<string, number>;
  monthlyLearners: Record<string, number>;
  updatedAtMs?: number;
}

export interface TestStatsSummary {
  todayAttempts: number;
  todayLearners: number;
  last7DaysAttempts: number;
  last7DaysLearners: number;
  last30DaysAttempts: number;
  last30DaysLearners: number;
  totalAttempts: number;
  uniqueLearners: number;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_RE = /^\d{4}-\d{2}$/;

export const formatLocalDateKey = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const formatLocalMonthKey = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const getRollingDateKeys = (days: number, now = new Date()): string[] => {
  const count = Math.max(1, Math.floor(days));
  const anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const keys: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(anchor.getTime() - i * 86_400_000);
    keys.push(formatLocalDateKey(d));
  }
  return keys;
};

export const sanitizeIntMap = (
  raw: unknown,
  keyPattern: RegExp,
  maxEntries: number,
  alwaysKeepKey?: string
): Record<string, number> => {
  const cleaned: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!keyPattern.test(k)) continue;
      const num = Math.floor(Number(v));
      if (!Number.isFinite(num) || num <= 0) continue;
      cleaned[k] = Math.min(1_000_000_000, num);
    }
  }
  const keys = Object.keys(cleaned).sort();
  if (keys.length <= maxEntries) return cleaned;

  const trimmedKeys = keys.slice(-maxEntries);
  const result: Record<string, number> = {};
  for (const k of trimmedKeys) {
    result[k] = cleaned[k];
  }
  if (alwaysKeepKey && cleaned[alwaysKeepKey] !== undefined && result[alwaysKeepKey] === undefined) {
    const oldestKey = Object.keys(result).sort()[0];
    if (oldestKey) delete result[oldestKey];
    result[alwaysKeepKey] = cleaned[alwaysKeepKey];
  }
  return result;
};

export const pruneDailyStatsMap = (
  raw: unknown,
  alwaysKeepKey?: string,
  maxEntries = 40
): Record<string, number> => sanitizeIntMap(raw, DATE_KEY_RE, maxEntries, alwaysKeepKey);

export const pruneMonthlyStatsMap = (
  raw: unknown,
  alwaysKeepKey?: string,
  maxEntries = 10
): Record<string, number> => sanitizeIntMap(raw, MONTH_KEY_RE, maxEntries, alwaysKeepKey);

export const normalizeTestPracticeStats = (
  raw: Record<string, unknown> | undefined | null,
  fallbackId = ''
): TestPracticeStats | null => {
  if (!raw || typeof raw !== 'object') return null;
  const testId = String(raw.testId || fallbackId || '').trim();
  if (!testId) return null;

  const dailyAttempts = pruneDailyStatsMap(raw.dailyAttempts);
  const dailyLearners = pruneDailyStatsMap(raw.dailyLearners);
  const monthlyLearners = pruneMonthlyStatsMap(raw.monthlyLearners);

  const sumDailyAtt = Object.values(dailyAttempts).reduce((acc, n) => acc + n, 0);
  const maxDailyLr = Object.values(dailyLearners).reduce((acc, n) => Math.max(acc, n), 0);
  const maxMonthlyLr = Object.values(monthlyLearners).reduce((acc, n) => Math.max(acc, n), 0);

  const totalAttempts = Math.max(sumDailyAtt, Math.max(0, Math.floor(Number(raw.totalAttempts) || 0)));
  const uniqueLearners = Math.min(
    totalAttempts,
    Math.max(maxDailyLr, maxMonthlyLr, Math.max(0, Math.floor(Number(raw.uniqueLearners) || 0)))
  );

  return {
    testId,
    published: raw.published !== false,
    totalAttempts,
    uniqueLearners,
    dailyAttempts,
    dailyLearners,
    monthlyLearners,
    updatedAtMs: typeof raw.updatedAtMs === 'number' ? raw.updatedAtMs : undefined,
  };
};

export const EMPTY_TEST_STATS_SUMMARY: TestStatsSummary = {
  todayAttempts: 0,
  todayLearners: 0,
  last7DaysAttempts: 0,
  last7DaysLearners: 0,
  last30DaysAttempts: 0,
  last30DaysLearners: 0,
  totalAttempts: 0,
  uniqueLearners: 0,
};

export const computeTestStatsSummary = (
  stats: TestPracticeStats | undefined | null,
  now = new Date()
): TestStatsSummary => {
  if (!stats) return EMPTY_TEST_STATS_SUMMARY;

  const todayKey = formatLocalDateKey(now);
  const monthKey = formatLocalMonthKey(now);
  const keys7 = getRollingDateKeys(7, now);
  const keys30 = getRollingDateKeys(30, now);

  const todayAttempts = Math.max(0, stats.dailyAttempts[todayKey] || 0);
  const last7DaysAttempts = Math.max(
    todayAttempts,
    keys7.reduce((sum, k) => sum + (stats.dailyAttempts[k] || 0), 0)
  );
  const last30DaysAttempts = Math.max(
    last7DaysAttempts,
    keys30.reduce((sum, k) => sum + (stats.dailyAttempts[k] || 0), 0)
  );
  const totalAttempts = Math.max(last30DaysAttempts, stats.totalAttempts || 0);

  const uniqueLearners = Math.min(
    totalAttempts,
    Math.max(
      stats.uniqueLearners || 0,
      stats.dailyLearners[todayKey] || 0,
      stats.monthlyLearners[monthKey] || 0
    )
  );

  const rawTodayLearners = stats.dailyLearners[todayKey] || (todayAttempts > 0 ? 1 : 0);
  const todayLearners = Math.min(todayAttempts, uniqueLearners, Math.max(0, rawTodayLearners));

  const raw7Learners = keys7.reduce((sum, k) => sum + (stats.dailyLearners[k] || 0), 0);
  const last7DaysLearners = Math.min(
    last7DaysAttempts,
    uniqueLearners,
    Math.max(todayLearners, raw7Learners)
  );

  const raw30DailyLearners = keys30.reduce((sum, k) => sum + (stats.dailyLearners[k] || 0), 0);
  const curMonthLearners = stats.monthlyLearners[monthKey] || 0;
  const last30DaysLearners = Math.min(
    last30DaysAttempts,
    uniqueLearners,
    Math.max(last7DaysLearners, curMonthLearners, raw30DailyLearners)
  );

  return {
    todayAttempts,
    todayLearners,
    last7DaysAttempts,
    last7DaysLearners,
    last30DaysAttempts,
    last30DaysLearners,
    totalAttempts,
    uniqueLearners,
  };
};

export const aggregateTestStatsMap = (
  statsMap: Record<string, TestPracticeStats>,
  now = new Date()
): TestStatsSummary => {
  let todayAttempts = 0;
  let todayLearners = 0;
  let last7DaysAttempts = 0;
  let last7DaysLearners = 0;
  let last30DaysAttempts = 0;
  let last30DaysLearners = 0;
  let totalAttempts = 0;
  let uniqueLearners = 0;

  for (const stat of Object.values(statsMap)) {
    if (!stat || stat.published === false) continue;
    const summary = computeTestStatsSummary(stat, now);
    todayAttempts += summary.todayAttempts;
    todayLearners += summary.todayLearners;
    last7DaysAttempts += summary.last7DaysAttempts;
    last7DaysLearners += summary.last7DaysLearners;
    last30DaysAttempts += summary.last30DaysAttempts;
    last30DaysLearners += summary.last30DaysLearners;
    totalAttempts += summary.totalAttempts;
    uniqueLearners += summary.uniqueLearners;
  }

  return {
    todayAttempts,
    todayLearners,
    last7DaysAttempts,
    last7DaysLearners,
    last30DaysAttempts,
    last30DaysLearners,
    totalAttempts,
    uniqueLearners,
  };
};
