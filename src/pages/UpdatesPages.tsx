import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Bookmark,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ExternalLink,
  Flame,
  LogIn,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  getLocalDateKey,
  getLocalMonthKey,
  getLocalWeekKey,
  type LeaderboardEntry,
  useApp,
} from '../context/AppContext';
import { DemoLabel, EmptyState } from '../components/CommonUI';
import { EXAM_CATEGORIES, LOGO_URL } from '../data/demoData';

/* -------------------------------------------------------------------------- */
/* 1. CURRENT AFFAIRS PAGE                                                    */
/* -------------------------------------------------------------------------- */
export const CurrentAffairsPage: React.FC = () => {
  const { state, t, toggleSaveAffair, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const [period, setPeriod] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [category, setCategory] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [query, setQuery] = useState(() => searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(state.affairs.map((a) => a.category)));
    return ['All', ...unique];
  }, [state.affairs]);

  const savedAffairCount = useMemo(
    () => state.affairs.filter((a) => a.published && (state.savedAffairIds || []).includes(a.id)).length,
    [state.affairs, state.savedAffairIds]
  );

  const filtered = state.affairs.filter((item) => {
    if (!item.published) return false;
    if (savedOnly && !(state.savedAffairIds || []).includes(item.id)) return false;
    const matchPeriod = savedOnly || Boolean(query.trim()) ? true : item.period === period;
    const matchCat = category === 'All' || item.category === category;
    const matchQ =
      !query.trim() ||
      item.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      item.summary.toLowerCase().includes(query.trim().toLowerCase()) ||
      item.category.toLowerCase().includes(query.trim().toLowerCase());
    return matchPeriod && matchCat && matchQ;
  });

  const periodLabels: Array<{ key: 'Daily' | 'Weekly' | 'Monthly'; label: string }> = [
    { key: 'Daily', label: t.updates.tabsPeriod[0] || 'Daily' },
    { key: 'Weekly', label: t.updates.tabsPeriod[1] || 'Weekly' },
    { key: 'Monthly', label: t.updates.tabsPeriod[2] || 'Monthly' },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-[var(--yellow)]" />
            <DemoLabel text={t.common.sample} />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {t.updates.affairsTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--hero-muted)]">{t.updates.affairsSub}</p>
        </div>

        {/* Period Tabs */}
        <div
          role="tablist"
          aria-label={t.updates.affairsTitle}
          className="inline-flex rounded-xl border border-white/20 bg-[var(--dark-bg)]/60 p-1"
        >
          {periodLabels.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={period === p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-lg px-4 py-1.5 text-sm font-bold transition-colors ${
                period === p.key
                  ? 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                  : 'text-[var(--hero-muted)] hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                category === cat
                  ? 'border-[var(--navy)] bg-[var(--navy)] text-white dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
              }`}
            >
              {cat === 'All' ? t.common.all : cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              savedOnly
                ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            <span>Saved</span>
            <span className="font-mono-num">({savedAffairCount})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--light-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.updates.searchAffairs}
            className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-white pl-9 pr-3 text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:focus:border-[var(--yellow)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          onReset={() => {
            setCategory('All');
            setSavedOnly(false);
            setQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((item) => {
            const isSaved = (state.savedAffairIds || []).includes(item.id);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs transition-colors hover:border-[var(--navy)]/40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/40"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {item.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <DemoLabel text={t.common.sample} />
                      <span className="font-mono-num text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        {item.date}
                      </span>
                    </div>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    aria-pressed={isSaved}
                    onClick={() => {
                      toggleSaveAffair(item.id);
                      showToast(isSaved ? 'Removed from saved current affairs.' : 'Saved to My Bookmarks.');
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                      isSaved
                        ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                        : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. GOVERNMENT JOB UPDATES PAGE                                             */
/* -------------------------------------------------------------------------- */
export const JobsPage: React.FC = () => {
  const { state, t, toggleSaveJob, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const jobTabs: Array<'Vacancies' | 'Admit Cards' | 'Results' | 'Answer Keys' | 'Exam Dates'> = [
    'Vacancies',
    'Admit Cards',
    'Results',
    'Answer Keys',
    'Exam Dates',
  ];
  const [activeTab, setActiveTab] = useState<(typeof jobTabs)[number]>('Vacancies');
  const [savedOnly, setSavedOnly] = useState(false);
  const [jobQuery, setJobQuery] = useState(() => searchParams.get('q') || '');
  const [expandedId, setExpandedId] = useState<string | null>('j1');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setJobQuery(q);
    }
  }, [searchParams]);

  const savedJobCount = useMemo(
    () => state.jobs.filter((j) => j.published && (state.savedJobIds || []).includes(j.id)).length,
    [state.jobs, state.savedJobIds]
  );

  const items = state.jobs.filter((j) => {
    if (!j.published) return false;
    if (savedOnly && !(state.savedJobIds || []).includes(j.id)) return false;
    const q = jobQuery.trim().toLowerCase();
    if (q) {
      return (
        j.title.toLowerCase().includes(q) ||
        j.organization.toLowerCase().includes(q) ||
        j.tab.toLowerCase().includes(q) ||
        j.eligibility.toLowerCase().includes(q)
      );
    }
    if (savedOnly) return true;
    return j.tab === activeTab;
  });

  useEffect(() => {
    if (jobQuery.trim() && items.length > 0 && !items.some((j) => j.id === expandedId)) {
      setExpandedId(items[0].id);
    }
  }, [jobQuery, items, expandedId]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="mb-1 flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-[var(--yellow)]" />
          <DemoLabel text={t.common.sampleNotReal} />
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {t.updates.jobsTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--hero-muted)]">{t.updates.jobsSub}</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
        {jobTabs.map((tab, idx) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setSavedOnly(false);
              setActiveTab(tab);
              setExpandedId(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              !savedOnly && activeTab === tab
                ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                : 'border border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
            }`}
          >
            {t.updates.jobTabs[idx] || tab}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setSavedOnly((prev) => !prev);
            setExpandedId(null);
          }}
          aria-pressed={savedOnly}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            savedOnly
              ? 'bg-[var(--navy)] text-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
              : 'border border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
          <span>Saved</span>
          <span className="font-mono-num">({savedJobCount})</span>
        </button>

        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--light-muted)]" />
          <input
            type="search"
            value={jobQuery}
            onChange={(e) => setJobQuery(e.target.value)}
            placeholder={t.common.search}
            aria-label={t.common.search}
            className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-white pl-9 pr-3 text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:focus:border-[var(--yellow)]"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          onReset={() => {
            setSavedOnly(false);
            setJobQuery('');
            setActiveTab('Vacancies');
          }}
          resetLabel={t.updates.jobTabs[0]}
        />
      ) : (
        <div className="space-y-4">
          {items.map((job) => {
            const isOpen = expandedId === job.id;
            const isSaved = (state.savedJobIds || []).includes(job.id);
            return (
              <div
                key={job.id}
                className="overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <DemoLabel text={t.common.sampleNotReal} />
                      <span className="text-[var(--light-muted)]">·</span>
                      <span className="font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        {job.organization}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-[var(--navy)] dark:text-white">
                      {job.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      <span>
                        {t.updates.publishedOn}:{' '}
                        <strong className="font-mono-num text-[var(--navy)] dark:text-white">
                          {job.publishedDate}
                        </strong>
                      </span>
                      <span>
                        {t.updates.deadline}:{' '}
                        <strong className="font-mono-num text-[var(--navy)] dark:text-[var(--yellow)]">
                          {job.deadline}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => {
                        toggleSaveJob(job.id);
                        showToast(isSaved ? 'Removed from saved jobs.' : 'Job alert saved to My Bookmarks.');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
                        isSaved
                          ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                          : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : job.id)}
                      aria-expanded={isOpen}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-4 py-2 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                    >
                      <span>{isOpen ? t.common.hide : t.common.details}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[var(--light-line)] bg-[var(--light-bg)]/80 px-5 py-4 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]/70">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <div className="text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          {t.updates.appStart}
                        </div>
                        <div className="mt-0.5 font-mono-num font-semibold text-[var(--navy)] dark:text-white">
                          {job.startDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          {t.updates.deadline}
                        </div>
                        <div className="mt-0.5 font-mono-num font-semibold text-[var(--navy)] dark:text-white">
                          {job.deadline}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          {t.updates.eligibility}
                        </div>
                        <div className="mt-0.5 font-medium text-[var(--light-text)] dark:text-[var(--dark-text)]">
                          {job.eligibility}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => showToast(t.updates.officialNoticeToast)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                      >
                        <span>{t.updates.officialNotice}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. LEADERBOARD PAGE (100% REAL FIREBASE RANKINGS)                          */
/* -------------------------------------------------------------------------- */
export const LeaderboardPage: React.FC = () => {
  const {
    state,
    t,
    firebaseUser,
    isAdmin,
    leaderboardEntries,
    leaderboardLoading,
    leaderboardRulePending,
    myLeaderboardEntry,
    syncAllStudentsToLeaderboard,
    showToast,
  } = useApp();
  const [period, setPeriod] = useState<'Overall' | 'Daily' | 'Weekly' | 'Monthly'>('Overall');
  const [syncingUsers, setSyncingUsers] = useState(false);

  const todayKey = getLocalDateKey();
  const weekKey = getLocalWeekKey();
  const monthKey = getLocalMonthKey();

  const getEntryPoints = (entry: LeaderboardEntry, targetPeriod: typeof period): number => {
    if (targetPeriod === 'Daily') return entry.dailyKey === todayKey ? entry.dailyPoints : 0;
    if (targetPeriod === 'Weekly') return entry.weeklyKey === weekKey ? entry.weeklyPoints : 0;
    if (targetPeriod === 'Monthly') return entry.monthlyKey === monthKey ? entry.monthlyPoints : 0;
    return entry.points;
  };

  const rankedRows = useMemo(() => {
    const withScore = leaderboardEntries.map((entry) => ({
      entry,
      periodPoints: getEntryPoints(entry, period),
    }));
    const filtered =
      period === 'Overall' ? withScore : withScore.filter((item) => item.periodPoints > 0);
    return filtered.sort((a, b) => {
      if (b.periodPoints !== a.periodPoints) return b.periodPoints - a.periodPoints;
      if (b.entry.testsCompleted !== a.entry.testsCompleted) {
        return b.entry.testsCompleted - a.entry.testsCompleted;
      }
      if (b.entry.avgAccuracy !== a.entry.avgAccuracy) {
        return b.entry.avgAccuracy - a.entry.avgAccuracy;
      }
      return a.entry.displayName.localeCompare(b.entry.displayName);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaderboardEntries, period, todayKey, weekKey, monthKey]);

  const myLiveRank = useMemo(() => {
    if (!firebaseUser) return null;
    const idx = rankedRows.findIndex((item) => item.entry.uid === firebaseUser.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [firebaseUser, rankedRows]);

  const myPeriodPoints = myLeaderboardEntry ? getEntryPoints(myLeaderboardEntry, period) : 0;

  const achievementBadges = useMemo(() => {
    const totalQuestions = state.testHistory.reduce((acc, item) => acc + (item.total || 0), 0);
    const totalTests = Math.max(
      state.testHistory.length,
      myLeaderboardEntry?.testsCompleted ?? 0
    );
    const avgAcc =
      state.testHistory.length > 0
        ? Math.round(
            state.testHistory.reduce((acc, item) => acc + (item.accuracy || 0), 0) /
              state.testHistory.length
          )
        : myLeaderboardEntry?.avgAccuracy ?? 0;
    const streakDays = Math.max(
      state.streak.currentStreak || 0,
      myLeaderboardEntry?.streakCount ?? 0
    );

    return [
      {
        label: 'Verified Learner',
        hint: 'Signed-in Firebase account',
        unlocked: Boolean(firebaseUser),
      },
      {
        label: 'First Test Done',
        hint: 'Complete 1 quiz or mock',
        unlocked: totalTests >= 1,
      },
      {
        label: '100+ Questions',
        hint: 'Attempt 100+ questions',
        unlocked: totalQuestions >= 100,
      },
      {
        label: '7-Day Streak',
        hint: 'Study 7 days in a row',
        unlocked: streakDays >= 7,
      },
      {
        label: '80%+ Accuracy',
        hint: 'Maintain 80%+ avg accuracy',
        unlocked: totalTests > 0 && avgAcc >= 80,
      },
      {
        label: 'Top 10 Rank',
        hint: 'Reach Top 10 on leaderboard',
        unlocked: myLiveRank !== null && myLiveRank <= 10,
      },
    ];
  }, [firebaseUser, state.testHistory, state.streak.currentStreak, myLeaderboardEntry, myLiveRank]);

  const handleAdminSyncUsers = async () => {
    setSyncingUsers(true);
    try {
      const count = await syncAllStudentsToLeaderboard();
      showToast(
        count > 0
          ? `Synced ${count} student account${count === 1 ? '' : 's'} to live leaderboard.`
          : 'All active student accounts are already synced.'
      );
    } finally {
      setSyncingUsers(false);
    }
  };

  const periodTabs: Array<{ key: 'Overall' | 'Daily' | 'Weekly' | 'Monthly'; label: string }> = [
    { key: 'Overall', label: t.common.all || 'All-Time' },
    { key: 'Daily', label: t.updates.tabsPeriod[0] || 'Daily' },
    { key: 'Weekly', label: t.updates.tabsPeriod[1] || 'Weekly' },
    { key: 'Monthly', label: t.updates.tabsPeriod[2] || 'Monthly' },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[var(--yellow)]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--yellow)]">
              {rankedRows.length} {rankedRows.length === 1 ? 'Learner' : 'Learners'}
            </span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {t.updates.leaderboardTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--hero-muted)]">{t.updates.leaderboardSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              disabled={syncingUsers}
              onClick={handleAdminSyncUsers}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingUsers ? 'animate-spin' : ''}`} />
              <span>{syncingUsers ? 'Syncing…' : 'Sync Users'}</span>
            </button>
          )}

          <div
            role="tablist"
            aria-label={t.updates.leaderboardTitle}
            className="inline-flex flex-wrap rounded-xl border border-white/20 bg-[var(--dark-bg)]/60 p-1"
          >
            {periodTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={period === tab.key}
                onClick={() => setPeriod(tab.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors ${
                  period === tab.key
                    ? 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                    : 'text-[var(--hero-muted)] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isAdmin && leaderboardRulePending && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
          <strong>Firebase Rules update required:</strong> Publish the updated{' '}
          <code className="font-mono">firestore.rules</code> in your Firebase Console so public
          visitors and students can read <code className="font-mono">usersPublic</code> rankings.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            {leaderboardLoading && rankedRows.length === 0 ? (
              <div className="divide-y divide-[var(--light-line)] p-4 dark:divide-[var(--dark-line)]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="flex items-center justify-between py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 animate-pulse rounded-xl bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                      <div className="space-y-1.5">
                        <div className="h-4 w-36 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                        <div className="h-3 w-24 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                      </div>
                    </div>
                    <div className="h-4 w-16 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                  </div>
                ))}
              </div>
            ) : rankedRows.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Trophy className="mx-auto h-10 w-10 text-[var(--yellow-hover)]" />
                <h2 className="mt-3 font-display text-lg font-bold text-[var(--navy)] dark:text-white">
                  {period === 'Overall'
                    ? leaderboardRulePending && !isAdmin
                      ? 'Live leaderboard rules are being updated'
                      : 'No rankings recorded yet'
                    : `No points earned yet for ${period}`}
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {period === 'Overall'
                    ? 'Complete a mock test, quiz, typing test, or 1v1 battle while signed in to appear on the live leaderboard.'
                    : 'Be the first to claim #1 in this timeframe by finishing a mock test or quiz today.'}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/tests"
                    className="rounded-xl bg-[var(--yellow)] px-4 py-2 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                  >
                    {t.home.exploreMocks}
                  </Link>
                  {period !== 'Overall' && (
                    <button
                      type="button"
                      onClick={() => setPeriod('Overall')}
                      className="rounded-xl border border-[var(--light-line)] px-4 py-2 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                    >
                      View All-Time
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--light-line)] bg-[var(--light-bg)] text-xs font-bold uppercase tracking-wider text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
                  <tr>
                    <th className="px-4 py-3 sm:px-5">#</th>
                    <th className="px-4 py-3 sm:px-5">{t.account.displayName}</th>
                    <th className="px-4 py-3 text-right sm:px-5">{t.common.pts}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--light-line)] dark:divide-[var(--dark-line)]">
                  {rankedRows.map(({ entry, periodPoints }, idx) => {
                    const rank = idx + 1;
                    const isMe = Boolean(firebaseUser && entry.uid === firebaseUser.uid);
                    return (
                      <tr
                        key={entry.uid}
                        className={
                          isMe
                            ? 'bg-[var(--yellow)]/15 dark:bg-[var(--yellow)]/10'
                            : 'hover:bg-[var(--light-bg)]/60 dark:hover:bg-[var(--dark-bg)]/50'
                        }
                      >
                        <td className="px-4 py-3.5 sm:px-5">
                          <span
                            className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl px-2 font-mono-num text-xs font-extrabold sm:text-sm ${
                              rank === 1
                                ? 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                                : rank === 2
                                  ? 'bg-[var(--navy)] text-white dark:bg-slate-200 dark:text-slate-900'
                                  : rank === 3
                                    ? 'bg-amber-700/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                    : 'text-[var(--navy)] dark:text-[var(--dark-muted)]'
                            }`}
                          >
                            #{rank}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 sm:px-5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[var(--light-text)] dark:text-white">
                              {entry.displayName}
                            </span>
                            {isMe && (
                              <span className="rounded-md bg-[var(--navy)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--yellow)]">
                                You
                              </span>
                            )}
                            {rank === 1 && <Trophy className="h-3.5 w-3.5 text-[var(--yellow-hover)]" />}
                            {rank === 2 && (
                              <Award className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            <span>{entry.targetExam || 'SSC'}</span>
                            {entry.testsCompleted > 0 && (
                              <span className="font-mono-num">
                                · {entry.testsCompleted} tests · {entry.avgAccuracy}% acc
                              </span>
                            )}
                            {entry.streakCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-mono-num text-amber-600 dark:text-amber-400">
                                <Flame className="h-3 w-3" />
                                {entry.streakCount}d
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-num font-bold text-[var(--navy)] dark:text-[var(--yellow)] sm:px-5">
                          {periodPoints.toLocaleString('en-IN')} {t.common.pts}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              {t.updates.yourRankTitle}
            </h2>

            {firebaseUser && myLeaderboardEntry ? (
              <>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[var(--light-text)] dark:text-white">
                      {myLeaderboardEntry.displayName}
                    </div>
                    <div className="text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {myLiveRank
                        ? `Rank #${myLiveRank} of ${rankedRows.length}`
                        : `Not yet ranked in ${period}`}
                    </div>
                  </div>
                  <span className="font-mono-num text-xl font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                    {myPeriodPoints.toLocaleString('en-IN')} {t.common.pts}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <div>
                    <div className="font-mono-num text-sm font-extrabold text-[var(--navy)] dark:text-white">
                      {myLeaderboardEntry.testsCompleted}
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      Tests
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-extrabold text-[var(--navy)] dark:text-white">
                      {myLeaderboardEntry.avgAccuracy}%
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      Accuracy
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-num text-sm font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {myLeaderboardEntry.streakCount}d
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      Streak
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-3">
                <p className="text-sm font-medium text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  Sign in to record your live rank and points.
                </p>
                <Link
                  to="/account?redirect=/leaderboard"
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--yellow)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{t.nav.login}</span>
                </Link>
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {t.updates.yourRankNote}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[var(--yellow)]" />
              <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
                {t.updates.badgesTitle}
              </h2>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {achievementBadges.map((badge) => (
                <div
                  key={badge.label}
                  className={`rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                    badge.unlocked
                      ? 'border-[#16A36A]/40 bg-[#16A36A]/10 text-[#15803D] dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] opacity-75 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-bold">
                    <span>{badge.label}</span>
                    {badge.unlocked && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-85">{badge.hint}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. STUDY PLANNER PAGE                                                      */
/* -------------------------------------------------------------------------- */
export const PlannerPage: React.FC = () => {
  const { state, t, updatePlanner, showToast } = useApp();
  const [newTask, setNewTask] = useState('');

  const daysLeftInfo = useMemo(() => {
    if (!state.planner.date) return { status: 'empty' as const, days: 0 };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${state.planner.date}T00:00:00`);
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return { status: 'past' as const, days: 0 };
    return { status: 'ok' as const, days: diff };
  }, [state.planner.date]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed) {
      showToast(t.updates.typeTargetFirst);
      return;
    }
    updatePlanner((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { id: `task_${Date.now()}`, text: trimmed, done: false }],
    }));
    setNewTask('');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="mb-1 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[var(--yellow)]" />
          <DemoLabel text={t.common.demo} />
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {t.updates.plannerTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--hero-muted)]">{t.updates.plannerSub}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Countdown + Subject Sliders */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              {t.updates.examCountdown}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.account.targetExam}
                </label>
                <select
                  value={state.planner.exam}
                  onChange={(e) =>
                    updatePlanner((prev) => ({ ...prev, exam: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-white px-3 text-sm text-[var(--light-text)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[var(--yellow)]"
                >
                  {EXAM_CATEGORIES.map((ex) => (
                    <option key={ex.id} value={ex.name}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.updates.examCountdown}
                </label>
                <input
                  type="date"
                  value={state.planner.date}
                  onChange={(e) =>
                    updatePlanner((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-white px-3 text-sm text-[var(--light-text)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[var(--yellow)]"
                />
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              {daysLeftInfo.status === 'empty' && (
                <p className="text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.updates.pickExamDate}
                </p>
              )}
              {daysLeftInfo.status === 'past' && (
                <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                  {t.updates.datePassed}
                </p>
              )}
              {daysLeftInfo.status === 'ok' && (
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-3xl font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                    {daysLeftInfo.days}
                  </span>
                  <span className="text-sm font-medium text-[var(--light-text)] dark:text-[var(--dark-text)]">
                    {t.updates.daysLeftFor.replace('{exam}', state.planner.exam)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              {t.updates.prepProgressTitle}
            </h2>
            <div className="mt-4 space-y-4">
              {Object.entries(state.planner.subjectProgress).map(([subj, pct]) => (
                <div key={subj}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-[var(--light-text)] dark:text-[var(--dark-text)]">{subj}</span>
                    <span className="font-mono-num font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {pct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updatePlanner((prev) => ({
                        ...prev,
                        subjectProgress: { ...prev.subjectProgress, [subj]: val },
                      }));
                    }}
                    className="h-2 w-full cursor-pointer accent-[var(--navy)]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Today's Targets */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              {t.updates.todaysTargets}
            </h2>

            <form onSubmit={handleAddTask} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder={t.updates.newTargetPlaceholder}
                className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--light-line)] bg-white px-3 text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[var(--yellow)]"
              />
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
              >
                <Plus className="h-4 w-4" />
                <span>{t.updates.addTarget}</span>
              </button>
            </form>

            {state.planner.tasks.length === 0 ? (
              <p className="mt-6 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.updates.noTargets}
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-[var(--light-line)] dark:divide-[var(--dark-line)]">
                {state.planner.tasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        updatePlanner((prev) => ({
                          ...prev,
                          tasks: prev.tasks.map((item) =>
                            item.id === task.id ? { ...item, done: !item.done } : item
                          ),
                        }))
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          task.done
                            ? 'border-[#16A36A] bg-[#16A36A] text-white'
                            : 'border-[var(--light-line)] dark:border-[var(--dark-line)]'
                        }`}
                      >
                        {task.done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`text-sm ${
                          task.done
                            ? 'text-[var(--light-muted)] line-through dark:text-[var(--dark-muted)]/60'
                            : 'font-medium text-[var(--light-text)] dark:text-[var(--dark-text)]'
                        }`}
                      >
                        {task.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePlanner((prev) => ({
                          ...prev,
                          tasks: prev.tasks.filter((item) => item.id !== task.id),
                        }))
                      }
                      aria-label={t.updates.remove}
                      className="rounded-lg p-1.5 text-[var(--light-muted)] hover:bg-red-50 hover:text-[#E5484D] dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. ABOUT PAGE                                                              */
/* -------------------------------------------------------------------------- */
export const AboutPage: React.FC = () => {
  const { t } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="border-b border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white sm:p-10">
          <div className="flex items-center gap-4">
            <img
              src={LOGO_URL}
              alt={t.brand.logoAlt}
              className="h-16 w-16 rounded-full border-2 border-[var(--yellow)] object-cover"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight">
                {t.updates.aboutTitle}
              </h1>
              <p className="text-sm font-bold text-[var(--yellow)]">
                {t.brand.tagline}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="space-y-4 text-base leading-relaxed text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <p>{t.updates.aboutMission}</p>
            <p>{t.updates.aboutPromise}</p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {t.home.whyItems.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]"
              >
                <div className="flex items-center gap-2 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[var(--yellow)]" />
                  <span>{item.title}</span>
                </div>
                <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/exams"
              className="rounded-xl bg-[var(--yellow)] px-5 py-2.5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
            >
              {t.nav.exams}
            </Link>
            <Link
              to="/tests"
              className="rounded-xl border border-[var(--light-line)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
            >
              {t.nav.mockTests}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
