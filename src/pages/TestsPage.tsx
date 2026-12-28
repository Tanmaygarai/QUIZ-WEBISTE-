import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Flag,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Share2,
  Star,
  Swords,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { DemoLabel, EmptyState } from '../components/CommonUI';
import { OmrPracticeSheet } from '../components/OmrPracticeSheet';
import { OverallQuizActivityStrip, TestCardPracticeRow } from '../components/QuizPracticeStats';
import {
  formatCountdownParts,
  formatScheduledDateLabel,
  getScheduledTargetMs,
  isTestLockedBySchedule,
} from '../components/MegaMockBanner';
import {
  EXAM_CUTOFF_PRESETS,
  LOGO_URL,
  type QuestionItem,
  type QuestionLanguage,
  type TestDefinition,
} from '../data/demoData';

type ViewMode = 'list' | 'notebook' | 'instructions' | 'exam' | 'omr_blank' | 'result' | 'review';

const shuffleQuestions = (items: QuestionItem[]): QuestionItem[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

interface FriendChallengePayload {
  n: string;
  s?: number;
  t?: number;
  a?: number;
  m?: number;
}

function encodeChallengePayload(payload: FriendChallengePayload): string {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeChallengePayload(raw: string | null): FriendChallengePayload | null {
  if (!raw) return null;
  try {
    const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
    const json = decodeURIComponent(escape(atob(padded)));
    const parsed = JSON.parse(json) as FriendChallengePayload;
    if (!parsed || typeof parsed.n !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractTestYear(test: TestDefinition): number | undefined {
  if (typeof test.examYear === 'number' && test.examYear > 1990) return test.examYear;
  const match = test.name.match(/\b(20\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}

export const TestsPage: React.FC = () => {
  const {
    state,
    t,
    showToast,
    addTestAttempt,
    toggleBookmarkQuestion,
    removeMistakeQuestion,
    clearMistakeBank,
    examCategories,
    subjectOptions,
    getSubjectLabel,
  } = useApp();
  const [searchParams] = useSearchParams();

  const typeParam = searchParams.get('type') || 'All';
  const examParam = searchParams.get('exam') || 'All';
  const startParam = searchParams.get('start');
  const tabParam = searchParams.get('tab');
  const challengeParam = searchParams.get('challenge');
  const incomingChallenge = useMemo(
    () => decodeChallengePayload(challengeParam),
    [challengeParam]
  );

  const [typeFilter, setTypeFilter] = useState<string>(typeParam);
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [examFilter, setExamFilter] = useState<string>(examParam);
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [langFilter, setLangFilter] = useState<'All' | QuestionLanguage>('All');
  const qParam = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(qParam);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>(() =>
    tabParam === 'mistakes' || tabParam === 'bookmarks' ? 'notebook' : 'list'
  );
  const [notebookTab, setNotebookTab] = useState<'mistakes' | 'bookmarks'>(() =>
    tabParam === 'bookmarks' ? 'bookmarks' : 'mistakes'
  );
  const [notebookSearch, setNotebookSearch] = useState('');
  const [notebookSubject, setNotebookSubject] = useState<string>('All');
  const [examMode, setExamMode] = useState<'CBT' | 'OMR'>('CBT');
  const [activeTest, setActiveTest] = useState<TestDefinition | null>(null);
  const [examQuestions, setExamQuestions] = useState<QuestionItem[]>([]);
  const [cutoffPresetId, setCutoffPresetId] = useState<string>('ssc');
  const [cutoffCategory, setCutoffCategory] = useState<'UR' | 'OBC' | 'SC' | 'ST'>('UR');

  // Custom Practice Test state
  const [customSubjects, setCustomSubjects] = useState<string[]>(['gk', 'cs']);
  const [customLang, setCustomLang] = useState<'All' | QuestionLanguage>('All');
  const [customCount, setCustomCount] = useState(10);
  const [customMins, setCustomMins] = useState(10);
  const [customNeg, setCustomNeg] = useState<number>(0.25);
  const [customMode, setCustomMode] = useState<'CBT' | 'OMR'>('CBT');
  const [customShuffle, setCustomShuffle] = useState(true);
  const [customErr, setCustomErr] = useState('');

  // Standalone Blank OMR Sheet state
  const [blankOmrCount, setBlankOmrCount] = useState<number>(50);
  const [blankOmrOptions, setBlankOmrOptions] = useState<4 | 5>(4);
  const [blankOmrMins, setBlankOmrMins] = useState<number>(30);
  const [blankOmrNeg, setBlankOmrNeg] = useState<number>(0.25);

  // Active Exam state
  const [curIdx, setCurIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [visited, setVisited] = useState<Record<number, boolean>>({ 0: true });
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timeUsed, setTimeUsed] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showPostSubmitModal, setShowPostSubmitModal] = useState(false);
  const [paletteDrawerOpen, setPaletteDrawerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'All' | 'Correct' | 'Incorrect' | 'Unanswered'>('All');

  useEffect(() => {
    setTypeFilter(typeParam);
  }, [typeParam]);

  useEffect(() => {
    setExamFilter(examParam);
  }, [examParam]);

  useEffect(() => {
    if (qParam) {
      setSearchQuery(qParam);
      setView('list');
    }
  }, [qParam]);

  useEffect(() => {
    if (tabParam === 'mistakes' || tabParam === 'bookmarks') {
      setNotebookTab(tabParam);
      setView('notebook');
    }
  }, [tabParam]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen is unavailable in this browser view.');
    }
  };

  const availableTests = useMemo(
    () => state.tests.filter((x) => x.published !== false),
    [state.tests]
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const hasFutureScheduledTest = useMemo(
    () => availableTests.some((tst) => isTestLockedBySchedule(tst, nowMs)),
    [availableTests, nowMs]
  );

  useEffect(() => {
    if (!hasFutureScheduledTest) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasFutureScheduledTest]);

  useEffect(() => {
    if (startParam) {
      const found = availableTests.find((x) => x.id === startParam);
      if (found) {
        setActiveTest(found);
        setView('instructions');
      }
    }
  }, [startParam, availableTests]);

  const publishedQuestions = useMemo(
    () => state.questions.filter((q) => q.published),
    [state.questions]
  );

  const pyqYears = useMemo(() => {
    const years = new Set<number>();
    availableTests.forEach((tst) => {
      if (tst.type === 'Previous-Year Paper') {
        const y = extractTestYear(tst);
        if (y) years.add(y);
      }
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [availableTests]);

  const customAvailableCount = useMemo(() => {
    if (!customSubjects.length) return 0;
    return publishedQuestions.filter(
      (q) =>
        customSubjects.includes(q.subjectKey) &&
        (customLang === 'All' || (q.language || 'English') === customLang)
    ).length;
  }, [customSubjects, customLang, publishedQuestions]);

  const getStoredQuestionCount = (test: TestDefinition) =>
    test.questionCount ??
    test.questionLimit ??
    (test.questionIds && test.questionIds.length > 0
      ? test.questionIds.length
      : test.type === 'Daily Quiz'
      ? 10
      : test.type === 'Mock Test'
      ? 50
      : 20);

  const getQuestionsForTest = (
    test: TestDefinition,
    overrideLang?: 'All' | QuestionLanguage
  ) => {
    const activeLang = overrideLang ?? langFilter;
    let list =
      test.questionIds && test.questionIds.length > 0
        ? publishedQuestions.filter((q) => test.questionIds?.includes(q.id))
        : publishedQuestions.filter((q) => test.subjectKeys.includes(q.subjectKey));
    if (activeLang !== 'All') {
      list = list.filter((q) => (q.language || 'English') === activeLang);
    }
    if (test.shuffle || test.type === 'Daily Quiz') {
      list = shuffleQuestions(list);
    }
    const limit = test.questionLimit ?? test.questionCount;
    if (limit && limit > 0) {
      list = list.slice(0, limit);
    }
    return list;
  };

  const formatTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const handleDownloadTestPdf = async (
    test: TestDefinition,
    qsOverride?: QuestionItem[],
    includeAnswers = true
  ) => {
    const qs = qsOverride && qsOverride.length > 0 ? qsOverride : getQuestionsForTest(test);
    if (!qs.length) {
      showToast('No published questions found for this test.');
      return;
    }
    setPdfBusyId(test.id);
    try {
      const { exportQuizToPdf } = await import('../utils/quizPdfExport');
      await exportQuizToPdf({
        testName: test.name,
        testType: test.type,
        minutes: test.minutes,
        questions: qs,
        branding: state.pdfBranding,
        includeAnswers,
      });
      showToast(
        includeAnswers
          ? 'Quiz Q&A PDF downloaded!'
          : 'Practice Question Paper PDF downloaded!'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setPdfBusyId(null);
    }
  };

  const mistakeQuestions = useMemo(() => {
    const qMap = new Map(state.questions.map((q) => [q.id, q]));
    return (state.mistakeQuestionIds || [])
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionItem => Boolean(q));
  }, [state.mistakeQuestionIds, state.questions]);

  const bookmarkedQuestions = useMemo(() => {
    const qMap = new Map(state.questions.map((q) => [q.id, q]));
    return (state.bookmarkedQuestionIds || [])
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionItem => Boolean(q));
  }, [state.bookmarkedQuestionIds, state.questions]);

  const handleToggleBookmarkWithToast = (qid: string) => {
    const already = (state.bookmarkedQuestionIds || []).includes(qid);
    toggleBookmarkQuestion(qid);
    showToast(already ? 'Removed from Bookmarked Questions' : 'Saved to Bookmarked Questions ⭐');
  };

  const handleShareChallenge = async (
    test: TestDefinition,
    resultStats?: { score: number; total: number; accuracy: number; timeUsedSec: number }
  ) => {
    const senderName = (state.profile.name || 'A Friend').trim() || 'A Friend';
    const payload: FriendChallengePayload = resultStats
      ? {
          n: senderName,
          s: resultStats.score,
          t: resultStats.total,
          a: resultStats.accuracy,
          m: resultStats.timeUsedSec,
        }
      : { n: senderName };
    const encoded = encodeChallengePayload(payload);
    const challengeUrl = `${window.location.origin}/tests?start=${encodeURIComponent(test.id)}&challenge=${encoded}`;
    const shareMsg = resultStats
      ? `${senderName} scored ${resultStats.score}/${resultStats.total} (${resultStats.accuracy}%) in "${test.name}" on LEARN WITH TG! Can you beat this score?`
      : `${senderName} challenged you to attempt "${test.name}" on LEARN WITH TG!`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Friend Challenge · ${test.name}`,
          text: shareMsg,
          url: challengeUrl,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareMsg}\n${challengeUrl}`);
      showToast(
        resultStats
          ? 'Challenge link with your score copied! Send it to friends.'
          : 'Friend challenge link copied!'
      );
    } catch {
      showToast('Copy is blocked in this browser.');
    }
  };

  const beginDirectQuestionsExam = (
    opts: {
      id: string;
      name: string;
      questions: QuestionItem[];
      mode?: 'CBT' | 'OMR';
      negativeMarking?: number;
    }
  ) => {
    if (!opts.questions.length) {
      showToast('No questions available for revision.');
      return;
    }
    const mins = Math.max(5, Math.min(120, opts.questions.length));
    const subjects = Array.from(new Set(opts.questions.map((q) => q.subjectKey)));
    const synthTest: TestDefinition = {
      id: opts.id,
      type: 'Custom Practice',
      name: opts.name,
      subjectKeys: subjects.length > 0 ? subjects : ['gk'],
      questionIds: opts.questions.map((q) => q.id),
      questionCount: opts.questions.length,
      minutes: mins,
      negativeMarking: opts.negativeMarking ?? 0,
      shuffle: true,
    };
    setExamMode(opts.mode || 'CBT');
    setActiveTest(synthTest);
    setExamQuestions(opts.questions);
    setCurIdx(0);
    setAnswers({});
    setMarked({});
    setVisited({ 0: true });
    setSecondsLeft(mins * 60);
    setTimeUsed(0);
    setShowSubmitModal(false);
    setShowPostSubmitModal(false);
    setPaletteDrawerOpen(false);
    setView('exam');
  };

  const beginExam = (test: TestDefinition) => {
    if (isTestLockedBySchedule(test, Date.now())) {
      const label = formatScheduledDateLabel(test.scheduledAt);
      showToast(`This Mega Mock unlocks at ${label}.`);
      return;
    }
    const qs = getQuestionsForTest(test);
    if (!qs.length) {
      showToast('No published questions match the selected test or language.');
      return;
    }
    const preferredExamId = (test.examIds || [])[0] || '';
    const matchedPreset =
      EXAM_CUTOFF_PRESETS.find((p) => p.examIds.includes(preferredExamId)) ||
      EXAM_CUTOFF_PRESETS.find((p) =>
        state.planner.exam.toLowerCase().includes(p.id) ||
        p.label.toLowerCase().includes(state.planner.exam.toLowerCase())
      ) ||
      EXAM_CUTOFF_PRESETS[0];
    setCutoffPresetId(matchedPreset.id);
    setActiveTest(test);
    setExamQuestions(qs);
    setCurIdx(0);
    setAnswers({});
    setMarked({});
    setVisited({ 0: true });
    setSecondsLeft(test.minutes * 60);
    setTimeUsed(0);
    setShowSubmitModal(false);
    setShowPostSubmitModal(false);
    setPaletteDrawerOpen(false);
    setView('exam');
  };

  const finalizeSubmit = () => {
    if (!activeTest) return;
    setShowSubmitModal(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    const used = Math.max(activeTest.minutes * 60 - Math.max(secondsLeft, 0), 1);
    setTimeUsed(used);

    let correct = 0;
    let incorrect = 0;
    const wrongQuestionIds: string[] = [];
    const attemptedQuestionIds: string[] = [];
    examQuestions.forEach((q, idx) => {
      const chosen = answers[idx];
      if (chosen === undefined) return;
      attemptedQuestionIds.push(q.id);
      if (chosen === q.correctIndex) {
        correct += 1;
      } else {
        incorrect += 1;
        wrongQuestionIds.push(q.id);
      }
    });

    const unanswered = examQuestions.length - correct - incorrect;
    const score = Number((correct - incorrect * activeTest.negativeMarking).toFixed(2));
    const accuracy = correct + incorrect > 0 ? Math.round((correct / (correct + incorrect)) * 100) : 0;

    addTestAttempt({
      id: `${activeTest.id}_${Date.now()}`,
      testId: activeTest.id,
      testName: activeTest.name,
      mode: examMode,
      score,
      total: examQuestions.length,
      correct,
      incorrect,
      unanswered,
      accuracy,
      timeUsedSec: used,
      date: new Date().toISOString(),
      wrongQuestionIds,
      attemptedQuestionIds,
    });

    setShowPostSubmitModal(true);
    setView('result');
  };

  useEffect(() => {
    if (view !== 'exam') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view]);

  useEffect(() => {
    if (view === 'exam' && secondsLeft === 0) {
      finalizeSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, view]);

  const filterTypes: Array<{ key: string; label: string }> = [
    { key: 'All', label: t.tests.filters[0] },
    { key: 'Daily Quiz', label: t.tests.filters[1] },
    { key: 'Mock Test', label: t.tests.filters[2] },
    { key: 'Sectional Test', label: t.tests.filters[3] },
    { key: 'Previous-Year Paper', label: t.tests.filters[4] },
  ];

  if (view === 'instructions' && activeTest) {
    const availCount = getQuestionsForTest(activeTest).length;
    const qCount = activeTest.id === 'custom' ? availCount : getStoredQuestionCount(activeTest);
    const activeTargetMs = getScheduledTargetMs(activeTest.scheduledAt);
    const activeLocked = activeTargetMs !== null && nowMs < activeTargetMs;
    const activeParts = activeTargetMs !== null ? formatCountdownParts(activeTargetMs, nowMs) : null;
    const activeScheduleLabel = formatScheduledDateLabel(activeTest.scheduledAt);

    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="overflow-hidden rounded-[20px] border border-[#E1E8F5] bg-white shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="bg-[linear-gradient(108deg,#031F52_0%,#06327A_52%,#0B5ED7_100%)] px-6 py-6 text-white">
            <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFC928]">
              {activeTest.type} · {t.common.demo}
            </div>
            <h1 className="mt-2.5 font-editorial text-2xl font-bold tracking-tight sm:text-3xl">
              {activeTest.name}
            </h1>
            {activeTest.note && (
              <p className="mt-1.5 text-sm text-[#D8E4F8]">{activeTest.note}</p>
            )}
          </div>

          <div className="p-6 sm:p-8">
            {incomingChallenge && (
              <div className="mb-5 rounded-[14px] border border-[#FFC928]/60 bg-[#FEF9C3]/75 p-4 dark:border-[#FFC928]/40 dark:bg-[var(--dark-soft)]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#06285C] dark:text-[#FFC928]">
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="h-4 w-4" />
                    <span>Friend Group Challenge · {incomingChallenge.n} invited you!</span>
                  </span>
                  {incomingChallenge.s !== undefined && incomingChallenge.t !== undefined && (
                    <span className="font-mono-num">
                      Target: {incomingChallenge.s}/{incomingChallenge.t} ({incomingChallenge.a ?? 0}% ·{' '}
                      {formatTime(incomingChallenge.m ?? 0)})
                    </span>
                  )}
                </div>
              </div>
            )}

            {activeLocked && activeParts && (
              <div className="mb-5 rounded-[14px] border border-[#FFC928]/50 bg-[#FEF9C3]/65 p-4 dark:border-[#FFC928]/30 dark:bg-[var(--dark-soft)]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#06285C] dark:text-[#FFC928]">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-4 w-4" />
                    <span>Scheduled Mega Mock — Opens at {activeScheduleLabel}</span>
                  </span>
                  <span className="font-mono-num">
                    Starts in {activeParts.days}d {String(activeParts.hours).padStart(2, '0')}h{' '}
                    {String(activeParts.minutes).padStart(2, '0')}m{' '}
                    {String(activeParts.seconds).padStart(2, '0')}s
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 rounded-[14px] border border-[#E1E8F5] bg-[#F7F9FE] p-4 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <div>
                <div className="font-mono-num text-xl font-extrabold text-[#06285C] dark:text-white">
                  {qCount}
                </div>
                <div className="text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                  {t.common.questionsCount}
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-extrabold text-[#0B5ED7] dark:text-[#FFC928]">
                  {activeTest.minutes}
                </div>
                <div className="text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                  {t.common.minutes}
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-extrabold text-[#06285C] dark:text-white">
                  {activeTest.negativeMarking > 0 ? `−${activeTest.negativeMarking}` : '0'}
                </div>
                <div className="text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                  Neg. Marking
                </div>
              </div>
            </div>

            <h2 className="mt-6 font-editorial text-lg font-bold text-[#06285C] dark:text-white">
              {t.tests.instructionsTitle}
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#06285C] dark:text-[#D8E4F8]">
              {t.tests.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>
                {activeTest.negativeMarking > 0
                  ? t.tests.ruleNeg.replace('{neg}', String(activeTest.negativeMarking))
                  : t.tests.ruleNoNeg}
              </li>
            </ul>

            <div className="mt-6 rounded-[14px] border border-[#E1E8F5] bg-[#F7F9FE] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                    Practice Interface Mode
                  </div>
                  <p className="mt-0.5 text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                    {examMode === 'CBT'
                      ? 'Standard computer-based test with question palette.'
                      : 'Question paper + interactive A/B/C/D OMR bubble sheet.'}
                  </p>
                </div>
                <div className="inline-flex rounded-full border border-[#E1E8F5] bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                  <button
                    type="button"
                    onClick={() => setExamMode('CBT')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      examMode === 'CBT'
                        ? 'bg-[#06285C] text-white dark:bg-[#FFC928] dark:text-[#06285C]'
                        : 'text-[#4A628A] hover:text-[#06285C] dark:text-[var(--dark-muted)] dark:hover:text-white'
                    }`}
                  >
                    CBT Online Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamMode('OMR')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      examMode === 'OMR'
                        ? 'bg-[#06285C] text-white dark:bg-[#FFC928] dark:text-[#06285C]'
                        : 'text-[#4A628A] hover:text-[#06285C] dark:text-[var(--dark-muted)] dark:hover:text-white'
                    }`}
                  >
                    OMR Sheet Mode
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setView('list')}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-5 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
              >
                {t.common.back}
              </button>
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id || availCount === 0 || activeLocked}
                onClick={() => void handleDownloadTestPdf(activeTest)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#E1E8F5] bg-white px-5 text-sm font-semibold text-[#06285C] transition-colors hover:bg-[#EAF1FD] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
              >
                <Download className="h-4 w-4" />
                <span>{pdfBusyId === activeTest.id ? 'Generating PDF…' : 'Download Q&A PDF'}</span>
              </button>
              <button
                type="button"
                disabled={availCount === 0 || activeLocked}
                onClick={() => beginExam(activeTest)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#FFC928] px-6 text-sm font-bold text-[#06285C] shadow-[0_4px_14px_rgba(255,201,40,0.3)] transition-colors hover:bg-[#eab308] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {activeLocked && <Lock className="h-4 w-4" />}
                <span>
                  {activeLocked
                    ? 'Locked Until Schedule'
                    : examMode === 'OMR'
                    ? 'Start in OMR Mode'
                    : t.home.startTest}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'omr_blank') {
    return (
      <OmrPracticeSheet
        mode="blank"
        title={`Offline OMR Practice (${blankOmrCount} Questions)`}
        candidateName={state.profile.name || 'Aspirant'}
        totalQuestions={blankOmrCount}
        optionCount={blankOmrOptions}
        minutes={blankOmrMins}
        negativeMarking={blankOmrNeg}
        onSaveResult={(summary) => {
          addTestAttempt({
            id: `omr_blank_${Date.now()}`,
            testId: 'omr_blank',
            testName: `Blank OMR Sheet (${blankOmrCount} Qs)`,
            mode: 'OMR',
            score: summary.score,
            total: summary.total,
            correct: summary.correct,
            incorrect: summary.incorrect,
            unanswered: summary.unanswered,
            accuracy: summary.accuracy,
            timeUsedSec: summary.timeUsedSec,
            date: new Date().toISOString(),
            wrongQuestionIds: [],
            attemptedQuestionIds: [],
          });
          showToast('OMR score saved to your test history!');
        }}
        onExit={() => setView('list')}
      />
    );
  }

  if (view === 'exam' && activeTest && examQuestions[curIdx]) {
    const answeredCount = Object.keys(answers).length;
    const markedCount = Object.values(marked).filter(Boolean).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const notVisitedCount = examQuestions.filter((_, i) => !visited[i]).length;

    if (examMode === 'OMR') {
      return (
        <>
          <OmrPracticeSheet
            mode="exam"
            title={activeTest.name}
            subtitle={activeTest.type}
            candidateName={state.profile.name || 'Aspirant'}
            questions={examQuestions}
            answers={answers}
            onSelectAnswer={(qIdx, oIdx) => {
              setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
              setVisited((prev) => ({ ...prev, [qIdx]: true }));
            }}
            onClearAnswer={(qIdx) =>
              setAnswers((prev) => {
                const copy = { ...prev };
                delete copy[qIdx];
                return copy;
              })
            }
            secondsLeft={secondsLeft}
            negativeMarking={activeTest.negativeMarking}
            pdfBusy={pdfBusyId === activeTest.id}
            bookmarkedIds={state.bookmarkedQuestionIds}
            onToggleBookmark={handleToggleBookmarkWithToast}
            onDownloadPdf={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
            onRequestSubmit={() => setShowSubmitModal(true)}
          />

          {showSubmitModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--dark-bg)]/75 p-4 backdrop-blur-xs">
              <div
                role="dialog"
                aria-modal="true"
                className="w-full max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-2xl sm:max-w-md sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <h2 className="font-display text-lg font-bold text-[var(--navy)] sm:text-xl dark:text-white">
                  {t.tests.submitConfirmTitle}
                </h2>
                <p className="mt-2 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Bubbled: <strong className="font-mono-num text-[#16A36A]">{answeredCount}</strong> ·{' '}
                  Blank: <strong className="font-mono-num text-[#E5484D]">{unansweredCount}</strong>
                </p>
                <p className="mt-2 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.submitConfirmNote}</p>
                <div className="mt-5 flex flex-wrap justify-end gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(false)}
                    className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-4 text-sm font-semibold text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
                  >
                    {t.tests.keepWorking}
                  </button>
                  <button
                    type="button"
                    onClick={finalizeSubmit}
                    className="h-10 rounded-xl bg-[var(--yellow)] px-5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                  >
                    {t.tests.submitNow}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      );
    }

    const q = examQuestions[curIdx];

    const goToQuestion = (idx: number) => {
      setCurIdx(idx);
      setVisited((prev) => ({ ...prev, [idx]: true }));
      setPaletteDrawerOpen(false);
    };

    // Exact CBT Palette Spec:
    // Yellow (#F3B73F): Current Question
    // Green (#16A36A): Answered
    // Red (#E5484D): Not Answered (visited)
    // Purple (#7C3AED): Marked for Review
    // Grey: Not Visited
    const paletteStyle = (idx: number) => {
      const isCurrent = idx === curIdx;
      const isAns = answers[idx] !== undefined;
      const isMk = Boolean(marked[idx]);
      const isVis = Boolean(visited[idx]);
      if (isCurrent) {
        return 'bg-[var(--yellow)] text-[var(--accent-ink)] ring-2 ring-[var(--navy)] ring-offset-2 dark:ring-[var(--yellow)] dark:ring-offset-[var(--dark-surface)]';
      }
      if (isMk && isAns) return 'bg-[#7C3AED] text-white ring-2 ring-[#16A36A]';
      if (isMk) return 'bg-[#7C3AED] text-white';
      if (isAns) return 'bg-[#16A36A] text-white';
      if (isVis) return 'bg-[#E5484D] text-white';
      return 'bg-[var(--light-line)] text-[var(--light-text)] dark:bg-[var(--dark-soft-hover)] dark:text-[var(--hero-muted)]';
    };

    return (
      <div className="mx-auto max-w-[1280px] px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:pb-8">
        {/* Top Navy CBT Exam Header */}
        <div className="mb-4 flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] px-3.5 py-3 text-white shadow-sm sm:mb-5 sm:px-5 sm:py-3.5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-semibold text-[var(--yellow)] sm:text-xs">
              {activeTest.type} · Q {curIdx + 1} / {examQuestions.length}
            </div>
            <div className="truncate font-display text-sm font-bold sm:text-lg">
              {activeTest.name}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--dark-line)] bg-[var(--dark-bg)] px-2.5 py-2 font-mono-num text-xs sm:px-3.5 sm:text-sm">
              <Clock className="h-3.5 w-3.5 text-[var(--yellow)] sm:h-4 sm:w-4" />
              <span className="hidden text-[var(--hero-muted)] sm:inline">{t.home.timeLeft}:</span>
              <strong className={secondsLeft <= 60 ? 'text-[#E5484D]' : 'text-[var(--yellow)]'}>
                {formatTime(secondsLeft)}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--yellow)] px-3 text-xs font-extrabold text-[var(--accent-ink)] active:scale-[0.97] lg:hidden"
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen mode'}
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-[var(--dark-line)] bg-[var(--dark-soft)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--navy-soft)] sm:inline-flex"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              <span className="hidden md:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        {/* Section Tabs (Horizontal Swipe on Mobile) */}
        <div className="no-scrollbar mb-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:mb-5 lg:flex-wrap lg:overflow-visible lg:pb-0">
          {activeTest.subjectKeys.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => {
                const idx = examQuestions.findIndex((item) => item.subjectKey === sk);
                if (idx >= 0) goToQuestion(idx);
              }}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
                q.subjectKey === sk
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border border-[var(--light-line)] bg-white text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--hero-muted)] dark:hover:bg-[var(--dark-soft)]'
              }`}
            >
              {getSubjectLabel(sk)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Question Stage */}
          <div className="min-w-0 rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs sm:p-6 lg:col-span-8 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--light-line)] pb-3 text-xs font-semibold text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)]">
              <span>
                {t.tests.questionOf
                  .replace('{cur}', String(curIdx + 1))
                  .replace('{total}', String(examQuestions.length))}{' '}
                · <span className="text-[var(--navy)] dark:text-[var(--yellow)]">{q.subjectName}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleBookmarkWithToast(q.id)}
                  aria-label={
                    (state.bookmarkedQuestionIds || []).includes(q.id)
                      ? 'Remove question bookmark'
                      : 'Bookmark question'
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    (state.bookmarkedQuestionIds || []).includes(q.id)
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-[var(--yellow)]'
                      : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${(state.bookmarkedQuestionIds || []).includes(q.id) ? 'fill-current' : ''}`}
                  />
                  <span>{(state.bookmarkedQuestionIds || []).includes(q.id) ? 'Saved' : 'Save Q'}</span>
                </button>
                <span className="font-mono-num">
                  +1 / {activeTest.negativeMarking > 0 ? `−${activeTest.negativeMarking}` : '0'}
                </span>
                {answers[curIdx] !== undefined && (
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[curIdx];
                        return copy;
                      })
                    }
                    className="rounded-lg bg-[var(--light-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--navy)] lg:hidden dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
                  >
                    {t.tests.clearResponse}
                  </button>
                )}
              </div>
            </div>

            <h2 className="mt-4 text-base font-bold leading-relaxed text-[var(--light-text)] sm:text-xl dark:text-white">
              {q.question}
            </h2>

            <div className="mt-5 space-y-3">
              {q.options.map((opt, oIdx) => {
                const selected = answers[curIdx] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [curIdx]: oIdx }))}
                    className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm transition-all active:scale-[0.99] sm:rounded-xl sm:text-base ${
                      selected
                        ? 'border-[var(--navy)] bg-[var(--light-soft)] font-semibold dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                        : 'border-[var(--light-line)] bg-white hover:border-[var(--navy)]/50 hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:hover:border-[var(--yellow)]/50'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl font-mono-num text-xs font-bold sm:h-7 sm:w-7 sm:rounded-lg ${
                        selected
                          ? 'bg-[var(--navy)] text-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                          : 'bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--hero-muted)]'
                      }`}
                    >
                      {'ABCD'[oIdx]}
                    </span>
                    <span className="text-[var(--light-text)] dark:text-[var(--dark-text)]">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Inline Question Controls */}
            <div className="mt-6 hidden flex-wrap gap-2.5 border-t border-[var(--light-line)] pt-5 lg:flex dark:border-[var(--dark-line)]">
              <button
                type="button"
                disabled={curIdx === 0}
                onClick={() => goToQuestion(curIdx - 1)}
                className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-4 text-sm font-semibold text-[var(--light-text)] hover:bg-[var(--light-bg)] disabled:opacity-40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
              >
                {t.common.previous}
              </button>
              <button
                type="button"
                onClick={() => setMarked((prev) => ({ ...prev, [curIdx]: !prev[curIdx] }))}
                className={`h-10 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                  marked[curIdx]
                    ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                    : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
                }`}
              >
                {marked[curIdx] ? t.tests.unmarkReview : t.tests.markReview}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[curIdx];
                    return copy;
                  })
                }
                className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-4 text-sm font-semibold text-[var(--light-muted)] hover:bg-[var(--light-bg)] hover:text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white"
              >
                {t.tests.clearResponse}
              </button>
              <button
                type="button"
                disabled={curIdx >= examQuestions.length - 1}
                onClick={() => goToQuestion(curIdx + 1)}
                className="ml-auto h-10 rounded-xl bg-[var(--yellow)] px-5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)] disabled:opacity-40"
              >
                {t.tests.saveAndNext}
              </button>
            </div>
          </div>

          {/* Desktop Question Palette Sidebar */}
          <aside className="hidden flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs lg:col-span-4 lg:flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--navy)] dark:text-white">
                {t.tests.questionPalette}
              </h3>

              {/* 4 Status Counters */}
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 py-1.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <span className="flex items-center gap-1.5 text-[var(--light-text)] dark:text-[var(--hero-muted)]">
                    <span className="h-3 w-3 rounded bg-[#16A36A]" />
                    <span>{t.tests.answered}</span>
                  </span>
                  <strong className="font-mono-num text-[var(--navy)] dark:text-white">{answeredCount}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 py-1.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <span className="flex items-center gap-1.5 text-[var(--light-text)] dark:text-[var(--hero-muted)]">
                    <span className="h-3 w-3 rounded bg-[#E5484D]" />
                    <span>{t.tests.notAnswered}</span>
                  </span>
                  <strong className="font-mono-num text-[var(--navy)] dark:text-white">
                    {Math.max(0, unansweredCount - notVisitedCount)}
                  </strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 py-1.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <span className="flex items-center gap-1.5 text-[var(--light-text)] dark:text-[var(--hero-muted)]">
                    <span className="h-3 w-3 rounded bg-[#7C3AED]" />
                    <span>{t.tests.marked}</span>
                  </span>
                  <strong className="font-mono-num text-[var(--navy)] dark:text-white">{markedCount}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 py-1.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <span className="flex items-center gap-1.5 text-[var(--light-text)] dark:text-[var(--hero-muted)]">
                    <span className="h-3 w-3 rounded bg-[var(--light-line)] dark:bg-[var(--dark-soft-hover)]" />
                    <span>{t.tests.notVisited}</span>
                  </span>
                  <strong className="font-mono-num text-[var(--navy)] dark:text-white">{notVisitedCount}</strong>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {examQuestions.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    aria-label={`Question ${idx + 1}`}
                    className={`grid h-9 w-9 place-items-center rounded-xl font-mono-num text-xs font-bold transition-transform hover:scale-105 ${paletteStyle(
                      idx
                    )}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                <span className="h-3 w-3 rounded bg-[var(--yellow)]" />
                <span>Yellow = Current Question</span>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="h-11 w-full rounded-xl bg-[var(--navy)] text-sm font-bold text-white transition-colors hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
              >
                {t.tests.submitTest}
              </button>
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id}
                onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-3 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {pdfBusyId === activeTest.id
                    ? 'Generating PDF…'
                    : 'Download Question Paper PDF'}
                </span>
              </button>
            </div>
          </aside>
        </div>

        {/* Fixed Mobile Thumb-Zone Exam Dock (Replaces Global Bottom Nav During Exam) */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--light-line)] bg-white/95 px-3 py-2.5 shadow-2xl backdrop-blur-md lg:hidden dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]/95">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={curIdx === 0}
              onClick={() => goToQuestion(curIdx - 1)}
              aria-label={t.common.previous}
              className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 text-xs font-bold text-[var(--navy)] active:scale-[0.96] disabled:opacity-40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setMarked((prev) => ({ ...prev, [curIdx]: !prev[curIdx] }))}
              aria-label={marked[curIdx] ? t.tests.unmarkReview : t.tests.markReview}
              className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-3 text-xs font-bold transition-colors active:scale-[0.96] ${
                marked[curIdx]
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-[var(--light-line)] bg-white text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)]'
              }`}
            >
              <Flag className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Mark</span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteDrawerOpen(true)}
              aria-label="Open Question Palette"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-3 text-xs font-bold text-[var(--navy)] active:scale-[0.96] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span className="font-mono-num">
                {answeredCount}/{examQuestions.length}
              </span>
            </button>

            {curIdx >= examQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A36A] px-4 text-sm font-bold text-white shadow-xs active:scale-[0.98]"
              >
                <span>{t.tests.submitTest}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToQuestion(curIdx + 1)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-[var(--yellow)] px-4 text-sm font-bold text-[var(--accent-ink)] shadow-xs active:scale-[0.98]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Bottom Drawer Question Palette */}
        {paletteDrawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t.tests.questionPalette}
          >
            <div
              className="fixed inset-0 bg-[var(--dark-bg)]/70 backdrop-blur-xs"
              onClick={() => setPaletteDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="pb-safe fixed inset-x-0 bottom-0 z-10 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-[var(--light-line)] bg-white p-5 shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--hero-muted)] dark:bg-[var(--dark-line)]" />
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[var(--navy)] dark:text-white">
                  {t.tests.questionPalette}
                </h3>
                <button
                  type="button"
                  onClick={() => setPaletteDrawerOpen(false)}
                  aria-label="Close palette"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--light-muted)] hover:bg-[var(--light-soft)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8">
                {examQuestions.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    aria-label={`Question ${idx + 1}`}
                    className={`grid h-11 w-full place-items-center rounded-xl font-mono-num text-xs font-bold ${paletteStyle(
                      idx
                    )}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded bg-[#16A36A]" />
                  <span>{t.tests.answered} ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded bg-[#E5484D]" />
                  <span>{t.tests.notAnswered}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded bg-[#7C3AED]" />
                  <span>{t.tests.marked} ({markedCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded bg-[var(--yellow)]" />
                  <span>Current Question</span>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPaletteDrawerOpen(false);
                    setShowSubmitModal(true);
                  }}
                  className="h-11 w-full rounded-xl bg-[var(--yellow)] text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                >
                  {t.tests.submitTest}
                </button>
                <button
                  type="button"
                  disabled={pdfBusyId === activeTest.id}
                  onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-3 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {pdfBusyId === activeTest.id
                      ? 'Generating PDF…'
                      : 'Download Question Paper PDF'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Submit Confirmation Modal */}
        {showSubmitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--dark-bg)]/75 p-4 backdrop-blur-xs">
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-2xl sm:max-w-md sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
            >
              <h2 className="font-display text-lg font-bold text-[var(--navy)] sm:text-xl dark:text-white">
                {t.tests.submitConfirmTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.tests.answered}: <strong className="font-mono-num text-[#16A36A]">{answeredCount}</strong> ·{' '}
                {t.tests.unanswered}: <strong className="font-mono-num text-[#E5484D]">{unansweredCount}</strong> ·{' '}
                {t.tests.marked}: <strong className="font-mono-num text-[#7C3AED]">{markedCount}</strong>
              </p>
              <p className="mt-2 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.submitConfirmNote}</p>
              <div className="mt-5 flex flex-wrap justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-4 text-sm font-semibold text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
                >
                  {t.tests.keepWorking}
                </button>
                <button
                  type="button"
                  onClick={finalizeSubmit}
                  className="h-10 rounded-xl bg-[var(--yellow)] px-5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                >
                  {t.tests.submitNow}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'result' && activeTest) {
    let correct = 0;
    let incorrect = 0;
    const bySection: Record<string, { total: number; correct: number; incorrect: number }> = {};

    examQuestions.forEach((q, idx) => {
      bySection[q.subjectKey] = bySection[q.subjectKey] || { total: 0, correct: 0, incorrect: 0 };
      bySection[q.subjectKey].total += 1;
      const ans = answers[idx];
      if (ans === undefined) return;
      if (ans === q.correctIndex) {
        correct += 1;
        bySection[q.subjectKey].correct += 1;
      } else {
        incorrect += 1;
        bySection[q.subjectKey].incorrect += 1;
      }
    });

    const unanswered = examQuestions.length - correct - incorrect;
    const score = Number((correct - incorrect * activeTest.negativeMarking).toFixed(2));
    const percentage =
      examQuestions.length > 0
        ? Math.max(0, Math.round((score / examQuestions.length) * 100))
        : 0;
    const accuracy = correct + incorrect > 0 ? Math.round((correct / (correct + incorrect)) * 100) : 0;

    const sectionChartData = Object.entries(bySection).map(([key, val]) => ({
      section: getSubjectLabel(key),
      accuracy: val.total > 0 ? Math.round((val.correct / val.total) * 100) : 0,
      correct: val.correct,
      total: val.total,
    }));

    return (
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm">
          <div className="text-xs font-bold text-[var(--yellow)]">
            {t.tests.resultTitle} · {activeTest.type}
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight break-words sm:text-3xl">
            {activeTest.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--hero-muted)]">{t.tests.resultDemoNote}</p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: t.tests.score, value: `${score} / ${examQuestions.length}`, tone: 'text-[var(--navy)] dark:text-[var(--yellow)]' },
            { label: 'Percentage', value: `${percentage}%`, tone: 'text-[var(--navy)] dark:text-white' },
            { label: t.tests.correct, value: String(correct), tone: 'text-[#16A36A]' },
            { label: t.tests.incorrect, value: String(incorrect), tone: 'text-[#E5484D]' },
            { label: t.tests.unanswered, value: String(unanswered), tone: 'text-[var(--light-muted)] dark:text-[var(--dark-muted)]' },
            { label: `${t.tests.accuracy} · ${t.tests.timeTaken}`, value: `${accuracy}% · ${formatTime(timeUsed)}`, tone: 'text-[var(--navy)] dark:text-white' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
            >
              <div className={`font-mono-num text-xl font-extrabold sm:text-2xl ${stat.tone}`}>
                {stat.value}
              </div>
              <div className="mt-1 text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {incomingChallenge && incomingChallenge.s !== undefined && incomingChallenge.t !== undefined && (
          <div className="mt-6 rounded-2xl border-2 border-[var(--yellow)] bg-[var(--light-surface)] p-5 shadow-xs sm:p-6 dark:bg-[var(--dark-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--navy)] text-[var(--yellow)]">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                    Friends Challenge Comparison
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-[var(--light-text)] dark:text-white">
                    You vs {incomingChallenge.n}
                  </h2>
                </div>
              </div>

              <span
                className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                  score > incomingChallenge.s
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : score === incomingChallenge.s
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {score > incomingChallenge.s
                  ? `You Won by +${(score - incomingChallenge.s).toFixed(2)} marks!`
                  : score === incomingChallenge.s
                    ? 'Exact Tie! Try a Rematch'
                    : `${incomingChallenge.n} leads by +${(incomingChallenge.s - score).toFixed(2)} marks`}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                  Your Performance
                </div>
                <div className="mt-1.5 font-mono-num text-xl font-extrabold text-[var(--light-text)] dark:text-white">
                  {score} / {examQuestions.length} ({accuracy}%)
                </div>
                <div className="mt-0.5 font-mono-num text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Time: {formatTime(timeUsed)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-xs font-bold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {incomingChallenge.n}&apos;s Target
                </div>
                <div className="mt-1.5 font-mono-num text-xl font-extrabold text-[var(--light-text)] dark:text-white">
                  {incomingChallenge.s} / {incomingChallenge.t} ({incomingChallenge.a ?? 0}%)
                </div>
                <div className="mt-0.5 font-mono-num text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Time: {formatTime(incomingChallenge.m ?? 0)}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Section Breakdown Table */}
          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs lg:col-span-7 sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              {t.tests.sectionAnalysis}
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--light-line)] text-xs text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)]">
                    <th className="py-2 pr-2 sm:pr-4">{t.tests.section}</th>
                    <th className="py-2 pr-2 sm:pr-4">{t.tests.correct}</th>
                    <th className="py-2 pr-2 sm:pr-4">{t.tests.incorrect}</th>
                    <th className="py-2">{t.tests.progress}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--light-line)] dark:divide-[var(--dark-line)]">
                  {Object.entries(bySection).map(([key, val]) => (
                    <tr key={key}>
                      <td className="py-3 pr-2 font-semibold text-[var(--light-text)] sm:pr-4 dark:text-white">
                        {getSubjectLabel(key)}
                      </td>
                      <td className="py-3 pr-2 whitespace-nowrap font-mono-num text-[#16A36A] sm:pr-4">
                        {val.correct} / {val.total}
                      </td>
                      <td className="py-3 pr-2 font-mono-num text-[#E5484D] sm:pr-4">{val.incorrect}</td>
                      <td className="py-3">
                        <div className="h-2.5 w-16 overflow-hidden rounded-full bg-[var(--light-soft)] sm:w-32 dark:bg-[var(--dark-soft)]">
                          <div
                            className="h-full bg-[#16A36A]"
                            style={{ width: `${Math.round((val.correct / val.total) * 100)}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section Accuracy Chart */}
          <div className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs lg:col-span-5 sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <h2 className="font-display text-lg font-bold text-[var(--navy)] dark:text-white">
              Section Accuracy (%)
            </h2>
            <div className="mt-4 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectionChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="section" tick={{ fontSize: 12 }} stroke="var(--muted)" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="var(--muted)" />
                  <Tooltip />
                  <Bar dataKey="accuracy" fill="var(--navy)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Previous-Year Cutoff Comparison Card */}
        {(() => {
          const preset =
            EXAM_CUTOFF_PRESETS.find((p) => p.id === cutoffPresetId) || EXAM_CUTOFF_PRESETS[0];
          const cutoffPct = preset.cutoffsPct[cutoffCategory];
          const totalMarks = Math.max(1, examQuestions.length);
          const cutoffMarks = Number(((cutoffPct / 100) * totalMarks).toFixed(1));
          const delta = Number((score - cutoffMarks).toFixed(2));
          const qualified = score >= cutoffMarks;
          const userPctBar = Math.max(0, Math.min(100, Math.round((Math.max(0, score) / totalMarks) * 100)));
          const wrongQsFromRun = examQuestions.filter(
            (item, idx) => answers[idx] !== undefined && answers[idx] !== item.correctIndex
          );

          return (
            <>
              <div className="mt-6 rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      <Target className="h-4 w-4" />
                      <span>Previous-Year Cutoff Comparison · {preset.yearLabel}</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-extrabold text-[var(--navy)] dark:text-white">
                      How Your Score Compares ({preset.label})
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Select exam cutoff benchmark"
                      value={preset.id}
                      onChange={(e) => setCutoffPresetId(e.target.value)}
                      className="h-9 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-xs font-bold text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                    >
                      {EXAM_CUTOFF_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <div className="inline-flex rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-0.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                      {(['UR', 'OBC', 'SC', 'ST'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCutoffCategory(cat)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                            cutoffCategory === cat
                              ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                              : 'text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                  <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 md:col-span-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        Your Score vs {cutoffCategory} Cutoff
                      </span>
                      <span
                        className={`font-mono-num text-xs font-extrabold ${
                          qualified
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {delta >= 0 ? `+${delta} Qualified` : `${delta} Below Cutoff`}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2 font-mono-num">
                      <span className="text-2xl font-extrabold text-[var(--navy)] dark:text-white">
                        {score}
                      </span>
                      <span className="text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        / {cutoffMarks} needed ({cutoffPct}%)
                      </span>
                    </div>
                    {/* Bar with target line */}
                    <div className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-[var(--light-line)] dark:bg-[var(--dark-soft-hover)]">
                      <div
                        className={`h-full transition-all ${
                          qualified ? 'bg-[#16A36A]' : 'bg-[var(--yellow)]'
                        }`}
                        style={{ width: `${userPctBar}%` }}
                      />
                      <div
                        title={`${cutoffCategory} Cutoff (${cutoffPct}%)`}
                        className="absolute inset-y-0 w-0.5 bg-[#E5484D]"
                        style={{ left: `${Math.min(99, cutoffPct)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {qualified
                        ? `Great job! You cleared the ${preset.label} (${cutoffCategory}) reference benchmark.`
                        : `You need about ${Math.ceil(Math.abs(delta))} more marks to reach the ${cutoffCategory} cutoff.`}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-7">
                    {(['UR', 'OBC', 'SC', 'ST'] as const).map((cat) => {
                      const pct = preset.cutoffsPct[cat];
                      const req = Number(((pct / 100) * totalMarks).toFixed(1));
                      const cleared = score >= req;
                      return (
                        <div
                          key={cat}
                          className={`rounded-xl border p-3 ${
                            cutoffCategory === cat
                              ? 'border-[var(--navy)] bg-[var(--light-soft)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                              : 'border-[var(--light-line)] bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            <span>{cat}</span>
                            <span
                              className={
                                cleared
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {cleared ? 'Pass' : 'Short'}
                            </span>
                          </div>
                          <div className="mt-1 font-mono-num text-lg font-extrabold text-[var(--navy)] dark:text-white">
                            {req}
                          </div>
                          <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            {pct}% cutoff
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {preset.note}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setReviewFilter('All');
                    setView('review');
                  }}
                  className="h-10 rounded-xl bg-[var(--yellow)] px-5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
                >
                  {t.tests.reviewAnswers}
                </button>
                {wrongQsFromRun.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      beginDirectQuestionsExam({
                        id: 'mistake_revision',
                        name: `Mistake Revision · ${activeTest.name}`,
                        questions: wrongQsFromRun,
                        mode: 'CBT',
                        negativeMarking: 0,
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-bold text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/60"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Revise Wrong Qs ({wrongQsFromRun.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void handleShareChallenge(activeTest, {
                      score,
                      total: examQuestions.length,
                      accuracy,
                      timeUsedSec: timeUsed,
                    })
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--navy)] bg-white px-4 text-sm font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--yellow)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Challenge Friends With My Score</span>
                </button>
                <button
                  type="button"
                  onClick={() => beginExam(activeTest)}
                  className="h-10 rounded-xl bg-[var(--navy)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--navy-soft)]"
                >
                  {t.tests.retakeTest}
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-5 text-sm font-semibold text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                >
                  {t.tests.allTests}
                </button>
                <Link
                  to="/dashboard"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--light-line)] bg-white px-5 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                >
                  Back to Dashboard
                </Link>
              </div>
            </>
          );
        })()}

        {/* Dedicated Bottom Download PDF Card */}
        <div className="mt-8 rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-3">
              <img
                src={state.pdfBranding.logoDataUrl || state.pdfBranding.logoUrl || LOGO_URL}
                alt={state.pdfBranding.brandName}
                className="h-11 w-11 shrink-0 rounded-full border border-[var(--light-line)] bg-white object-cover dark:border-[var(--dark-line)]"
              />
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--navy)] sm:text-lg dark:text-white">
                  Download This Quiz as PDF ({state.pdfBranding.brandName})
                </h2>
                <p className="mt-0.5 text-xs text-[var(--light-muted)] sm:text-sm dark:text-[var(--dark-muted)]">
                  Save all {examQuestions.length} questions with answers &amp; explanations or download a clean practice paper for offline revision.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id}
                onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, true)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)] disabled:opacity-50 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>
                  {pdfBusyId === activeTest.id ? 'Generating PDF…' : 'Download Q&A PDF (With Answers)'}
                </span>
              </button>
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id}
                onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-4 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-50 sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
              >
                <FileText className="h-4 w-4" />
                <span>Questions Only PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Post-Submit Automatic PDF Download Popup */}
        {showPostSubmitModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-submit-pdf-title"
          >
            <div
              className="fixed inset-0 bg-[var(--dark-bg)]/75 backdrop-blur-xs"
              onClick={() => setShowPostSubmitModal(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
              <div className="relative border-b border-[var(--navy-soft)] bg-[var(--navy)] px-5 py-4 text-white">
                <button
                  type="button"
                  onClick={() => setShowPostSubmitModal(false)}
                  aria-label="Close"
                  className="absolute right-3.5 top-3.5 rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2.5 pr-8">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--yellow)]" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--yellow)]">
                      Test Submitted Successfully
                    </div>
                    <h2 id="post-submit-pdf-title" className="font-display text-lg font-extrabold">
                      {activeTest.name}
                    </h2>
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-[var(--navy)] dark:text-white">
                      {score}/{examQuestions.length}
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.score}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-[#16A36A]">
                      {correct}
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.correct}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-base font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {accuracy}%
                    </div>
                    <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.accuracy}</div>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={state.pdfBranding.logoDataUrl || state.pdfBranding.logoUrl || LOGO_URL}
                      alt={state.pdfBranding.brandName}
                      className="h-9 w-9 shrink-0 rounded-full border border-[var(--light-line)] bg-white object-cover dark:border-[var(--dark-line)]"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-[var(--navy)] dark:text-white">
                        Download Q&amp;A PDF ({state.pdfBranding.brandName})
                      </div>
                      <p className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        Get all questions, answers &amp; explanations in one PDF for revision.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <button
                      type="button"
                      disabled={pdfBusyId === activeTest.id}
                      onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, true)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--yellow)] px-4 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)] disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {pdfBusyId === activeTest.id
                          ? 'Generating PDF…'
                          : 'Download Q&A PDF (With Answers)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={pdfBusyId === activeTest.id}
                      onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-4 text-xs font-semibold text-[var(--light-text)] hover:bg-[var(--light-soft)] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Download Questions Only PDF</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPostSubmitModal(false);
                      setReviewFilter('All');
                      setView('review');
                    }}
                    className="h-9 rounded-xl border border-[var(--light-line)] bg-white px-3.5 text-xs font-semibold text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                  >
                    {t.tests.reviewAnswers}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPostSubmitModal(false)}
                    className="h-9 rounded-xl bg-[var(--navy)] px-4 text-xs font-bold text-white transition-colors hover:bg-[var(--navy-soft)]"
                  >
                    View Score Card
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view === 'review' && activeTest) {
    const revButtons: Array<{ key: 'All' | 'Correct' | 'Incorrect' | 'Unanswered'; label: string }> = [
      { key: 'All', label: t.tests.reviewFilters[0] },
      { key: 'Correct', label: t.tests.reviewFilters[1] },
      { key: 'Incorrect', label: t.tests.reviewFilters[2] },
      { key: 'Unanswered', label: t.tests.reviewFilters[3] },
    ];

    const items = examQuestions
      .map((q, idx) => ({ q, idx, userAns: answers[idx] }))
      .filter((item) => {
        if (reviewFilter === 'All') return true;
        if (reviewFilter === 'Correct') return item.userAns === item.q.correctIndex;
        if (reviewFilter === 'Incorrect')
          return item.userAns !== undefined && item.userAns !== item.q.correctIndex;
        return item.userAns === undefined;
      });

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white">
          <div className="text-xs font-bold text-[var(--yellow)]">{activeTest.name}</div>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t.tests.answerReview}
          </h1>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {revButtons.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => setReviewFilter(b.key)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                reviewFilter === b.key
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border border-[var(--light-line)] bg-white text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--hero-muted)] dark:hover:bg-[var(--dark-soft)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          {items.length === 0 ? (
            <EmptyState onReset={() => setReviewFilter('All')} />
          ) : (
            items.map(({ q, idx, userAns }) => {
              const isSaved = (state.bookmarkedQuestionIds || []).includes(q.id);
              const isInMistakes = (state.mistakeQuestionIds || []).includes(q.id);
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    <span>
                      {t.tests.questionOf
                        .replace('{cur}', String(idx + 1))
                        .replace('{total}', String(examQuestions.length))}{' '}
                      · <span className="text-[var(--navy)] dark:text-[var(--yellow)]">{q.subjectName}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleBookmarkWithToast(q.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          isSaved
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-[var(--yellow)]'
                            : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'Bookmarked' : 'Bookmark'}</span>
                      </button>
                      {isInMistakes && (
                        <button
                          type="button"
                          onClick={() => {
                            removeMistakeQuestion(q.id);
                            showToast('Removed from Mistake Bank');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mark Learned</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-[var(--light-text)] dark:text-white">
                    {q.question}
                  </h3>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = oIdx === q.correctIndex;
                    const isUser = oIdx === userAns;
                    let cls =
                      'border-[var(--light-line)] bg-white text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--hero-muted)]';
                    if (isCorrect) {
                      cls = 'border-[#16A36A] bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200';
                    } else if (isUser) {
                      cls = 'border-[#E5484D] bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-200';
                    }
                    return (
                      <div key={opt} className={`rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}>
                        <span className="font-mono-num font-bold">{'ABCD'[oIdx]}.</span> {opt}{' '}
                        {isCorrect && <strong className="ml-1 text-[#16A36A]">{t.tests.correctLabel}</strong>}
                        {!isCorrect && isUser && <strong className="ml-1 text-[#E5484D]">{t.tests.yourAnswerLabel}</strong>}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] p-3.5 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--hero-muted)]">
                  <strong className="text-[var(--navy)] dark:text-[var(--yellow)]">{t.tests.explanation}:</strong>{' '}
                  {q.explanation}
                </div>
              </div>
              );
            })
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setView('result')}
            className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-5 text-sm font-semibold text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
          >
            {t.tests.backToResult}
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className="h-10 rounded-xl bg-[var(--yellow)] px-5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
          >
            {t.tests.allTests}
          </button>
        </div>

        {/* Dedicated Bottom Download PDF Card on Answer Review */}
        <div className="mt-8 rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs sm:p-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-3">
              <img
                src={state.pdfBranding.logoDataUrl || state.pdfBranding.logoUrl || LOGO_URL}
                alt={state.pdfBranding.brandName}
                className="h-11 w-11 shrink-0 rounded-full border border-[var(--light-line)] bg-white object-cover dark:border-[var(--dark-line)]"
              />
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--navy)] sm:text-lg dark:text-white">
                  Save Answers &amp; Explanations as PDF ({state.pdfBranding.brandName})
                </h2>
                <p className="mt-0.5 text-xs text-[var(--light-muted)] sm:text-sm dark:text-[var(--dark-muted)]">
                  Download this complete quiz with correct answers &amp; explanations or questions-only format.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id}
                onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, true)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)] disabled:opacity-50 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>
                  {pdfBusyId === activeTest.id ? 'Generating PDF…' : 'Download Q&A PDF (With Answers)'}
                </span>
              </button>
              <button
                type="button"
                disabled={pdfBusyId === activeTest.id}
                onClick={() => void handleDownloadTestPdf(activeTest, examQuestions, false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-4 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-50 sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
              >
                <FileText className="h-4 w-4" />
                <span>Questions Only PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default List View + Year-wise PYQ Archive + Custom Practice Builder
  const visibleTests = availableTests.filter((test) => {
    const matchesType = typeFilter === 'All' || test.type === typeFilter;
    const testYear = extractTestYear(test);
    const matchesYear =
      yearFilter === 'All' ||
      (testYear !== undefined && String(testYear) === yearFilter);
    const matchesExam =
      examFilter === 'All' || (test.examIds || []).includes(examFilter);
    const matchesSubject =
      subjectFilter === 'All' || test.subjectKeys.includes(subjectFilter);
    const matchesLang =
      langFilter === 'All' || getQuestionsForTest(test, langFilter).length > 0;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      test.name.toLowerCase().includes(q) ||
      test.type.toLowerCase().includes(q) ||
      (test.examShift || '').toLowerCase().includes(q) ||
      (test.note || '').toLowerCase().includes(q);
    return matchesType && matchesYear && matchesExam && matchesSubject && matchesLang && matchesSearch;
  });

  const handleCreateCustom = () => {
    const secs = customSubjects.filter(Boolean);
    if (!secs.length) {
      setCustomErr(t.tests.chooseOneSubject);
      return;
    }
    if (customAvailableCount === 0) {
      setCustomErr('No published questions match the selected subject and language.');
      return;
    }
    setCustomErr('');
    const matchedIds = publishedQuestions
      .filter(
        (q) =>
          secs.includes(q.subjectKey) &&
          (customLang === 'All' || (q.language || 'English') === customLang)
      )
      .map((q) => q.id);
    const count = Math.min(customCount, matchedIds.length);
    const customTest: TestDefinition = {
      id: 'custom',
      type: 'Custom Practice',
      name: `${t.tests.customTitle} (${count} Qs · ${customLang === 'All' ? 'Mixed' : customLang})`,
      subjectKeys: secs,
      questionIds: matchedIds,
      minutes: customMins,
      negativeMarking: customNeg,
      questionCount: count,
      questionLimit: count,
      shuffle: customShuffle,
    };
    setExamMode(customMode);
    setActiveTest(customTest);
    setView('instructions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'notebook') {
    const sourceList = notebookTab === 'mistakes' ? mistakeQuestions : bookmarkedQuestions;
    const nq = notebookSearch.trim().toLowerCase();
    const filteredNotebook = sourceList.filter((item) => {
      const matchSub = notebookSubject === 'All' || item.subjectKey === notebookSubject;
      const matchQ =
        !nq ||
        item.question.toLowerCase().includes(nq) ||
        item.subjectName.toLowerCase().includes(nq) ||
        item.explanation.toLowerCase().includes(nq);
      return matchSub && matchQ;
    });

    const notebookTitle =
      notebookTab === 'mistakes' ? 'Mistake Bank Revision' : 'Bookmarked Questions Revision';

    return (
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div>
            <div className="text-xs font-bold text-[var(--yellow)]">
              Smart Revision Notebook · Mistake Bank &amp; Saved Questions
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {notebookTab === 'mistakes'
                ? 'Mistake Bank (ভুল প্রশ্নের নোটবুক)'
                : 'Bookmarked Questions (⭐ সংরক্ষিত)'}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--hero-muted)]">
              {notebookTab === 'mistakes'
                ? 'Every wrong MCQ from your mock tests and quizzes is collected here automatically. Practice them again to clear your weak spots.'
                : 'Questions you starred during tests or answer review are saved here for fast last-minute revision.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setView('list')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 sm:text-sm"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>All Mock Tests</span>
            </button>
          </div>
        </div>

        {/* Tabs & Controls */}
        <div className="mt-6 space-y-3 rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <button
                type="button"
                onClick={() => setNotebookTab('mistakes')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  notebookTab === 'mistakes'
                    ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                    : 'text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Mistake Bank ({mistakeQuestions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setNotebookTab('bookmarks')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  notebookTab === 'bookmarks'
                    ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                    : 'text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                }`}
              >
                <Star className="h-3.5 w-3.5" />
                <span>Bookmarked ({bookmarkedQuestions.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={filteredNotebook.length === 0}
                onClick={() =>
                  beginDirectQuestionsExam({
                    id: notebookTab === 'mistakes' ? 'mistake_revision' : 'bookmark_revision',
                    name: notebookTitle,
                    questions: filteredNotebook.slice(0, 50),
                    mode: 'CBT',
                    negativeMarking: 0,
                  })
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs font-extrabold text-[var(--accent-ink)] hover:bg-[var(--yellow-hover)] disabled:opacity-45 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Start Revision Test ({Math.min(50, filteredNotebook.length)})</span>
              </button>
              <button
                type="button"
                disabled={filteredNotebook.length === 0}
                onClick={() =>
                  beginDirectQuestionsExam({
                    id: notebookTab === 'mistakes' ? 'mistake_revision' : 'bookmark_revision',
                    name: `${notebookTitle} (OMR)`,
                    questions: filteredNotebook.slice(0, 50),
                    mode: 'OMR',
                    negativeMarking: 0,
                  })
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-45 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>OMR Mode</span>
              </button>
              <button
                type="button"
                disabled={filteredNotebook.length === 0 || pdfBusyId === 'notebook_pdf'}
                onClick={async () => {
                  setPdfBusyId('notebook_pdf');
                  try {
                    const { exportQuizToPdf } = await import('../utils/quizPdfExport');
                    await exportQuizToPdf({
                      testName: notebookTitle,
                      testType: 'Custom Practice',
                      minutes: Math.max(10, filteredNotebook.length),
                      questions: filteredNotebook,
                      branding: state.pdfBranding,
                      includeAnswers: true,
                    });
                    showToast('Revision PDF downloaded!');
                  } finally {
                    setPdfBusyId(null);
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-bg)] disabled:opacity-45 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
              >
                <Download className="h-4 w-4" />
                <span>{pdfBusyId === 'notebook_pdf' ? 'PDF…' : 'Download PDF'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="relative flex items-center sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--light-muted)]" />
              <input
                type="search"
                value={notebookSearch}
                onChange={(e) => setNotebookSearch(e.target.value)}
                placeholder="Search saved questions or explanations…"
                className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] pl-9 pr-3 text-sm text-[var(--light-text)] outline-hidden focus:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[var(--yellow)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter notebook by subject"
                value={notebookSubject}
                onChange={(e) => setNotebookSubject(e.target.value)}
                className="h-10 flex-1 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm font-medium text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
              >
                <option value="All">All Subjects</option>
                {subjectOptions.map((sub) => (
                  <option key={sub.key} value={sub.key}>
                    {sub.name}
                  </option>
                ))}
              </select>
              {notebookTab === 'mistakes' && mistakeQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearMistakeBank();
                    showToast('Mistake Bank cleared.');
                  }}
                  title="Clear all mistakes"
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Questions List */}
        {filteredNotebook.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={
                notebookTab === 'mistakes'
                  ? 'No questions in Mistake Bank yet'
                  : 'No bookmarked questions yet'
              }
              subtitle={
                notebookTab === 'mistakes'
                  ? 'Any question you get wrong in a mock test or quiz will automatically appear here for easy revision.'
                  : 'Tap the Save ⭐ button during any test or answer review to bookmark tricky questions.'
              }
              onReset={() => {
                setNotebookSearch('');
                setNotebookSubject('All');
              }}
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {filteredNotebook.map((item, idx) => {
              const isSaved = (state.bookmarkedQuestionIds || []).includes(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    <span>
                      #{idx + 1} · <strong className="text-[var(--navy)] dark:text-[var(--yellow)]">{item.subjectName}</strong>
                      {item.language ? ` · ${item.language}` : ''}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleBookmarkWithToast(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          isSaved
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-[var(--yellow)]'
                            : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'Saved' : 'Save ⭐'}</span>
                      </button>
                      {notebookTab === 'mistakes' && (
                        <button
                          type="button"
                          onClick={() => {
                            removeMistakeQuestion(item.id);
                            showToast('Marked as learned!');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Got It (Remove)</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[var(--light-text)] dark:text-white">
                    {item.question}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {item.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === item.correctIndex;
                      return (
                        <div
                          key={`${item.id}-${oIdx}`}
                          className={`rounded-xl border px-3.5 py-2 text-sm ${
                            isCorrect
                              ? 'border-[#16A36A] bg-emerald-50 font-semibold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200'
                              : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]'
                          }`}
                        >
                          <span className="font-mono-num font-bold">{'ABCD'[oIdx]}.</span> {opt}
                        </div>
                      );
                    })}
                  </div>
                  {item.explanation && (
                    <div className="mt-3 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] p-3 text-xs leading-relaxed text-[var(--light-text)] sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--hero-muted)]">
                      <strong className="text-[var(--navy)] dark:text-[var(--yellow)]">Explanation:</strong>{' '}
                      {item.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1220px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      {/* Atmospheric Hero Header */}
      <header className="flex flex-col justify-between gap-5 pb-4 sm:flex-row sm:items-end sm:pb-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0B63F6] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(11,99,246,0.28)] sm:text-[13px]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FFC928]" />
            <span>CBT Mock Tests &amp; Daily Quizzes</span>
          </div>
          <h1 className="mt-4 font-editorial text-[2.3rem] font-bold leading-[1.06] tracking-tight text-[#06285C] sm:text-[3.1rem] dark:text-white">
            {t.tests.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] font-semibold text-[#06285C]/90 sm:text-[17px] dark:text-[#D8E4F8]">
            {t.tests.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setNotebookTab('mistakes');
              setView('notebook');
            }}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[#D4E4FC] bg-white/95 px-4 text-xs font-bold text-[#06285C] shadow-[0_4px_12px_rgba(6,40,92,0.08)] backdrop-blur-xs transition-colors hover:border-[#0B63F6]/50 hover:bg-white sm:text-sm dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:text-white"
          >
            <Bookmark className="h-4 w-4 text-[#0B63F6] dark:text-[#FFC928]" />
            <span>
              Mistake Bank ({mistakeQuestions.length}) · ({bookmarkedQuestions.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setView('omr_blank')}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[#D4E4FC] bg-white/95 px-4 text-xs font-bold text-[#06285C] shadow-[0_4px_12px_rgba(6,40,92,0.08)] backdrop-blur-xs transition-colors hover:border-[#0B63F6]/50 hover:bg-white sm:text-sm dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:text-white"
          >
            <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400" />
            <span>Blank OMR Sheet</span>
          </button>
          <Link
            to="/battle"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#FFC928] px-5 text-xs font-bold text-[#06285C] shadow-[0_6px_16px_rgba(255,201,40,0.34)] transition-colors hover:bg-[#eab308] sm:text-sm"
          >
            <Swords className="h-4 w-4" />
            <span>Live Quiz Battle (1v1)</span>
          </Link>
        </div>
      </header>

      {/* Public Live Practice Activity Strip (Today · 7 Days · Month · Total) */}
      <OverallQuizActivityStrip />

      {/* Filters Bar */}
      <div className="mt-6 space-y-3 rounded-[16px] border border-[#E1E8F5] bg-white p-4 shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {filterTypes.map((ft) => (
            <button
              key={ft.key}
              type="button"
              onClick={() => {
                setTypeFilter(ft.key);
                if (ft.key !== 'Previous-Year Paper') setYearFilter('All');
              }}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-all sm:min-h-[38px] sm:text-sm ${
                typeFilter === ft.key
                  ? 'bg-[#06285C] text-white shadow-[0_4px_12px_rgba(6,40,92,0.18)] dark:bg-[#FFC928] dark:text-[#06285C]'
                  : 'border border-[#E1E8F5] bg-[#F7F9FE] text-[#4A628A] hover:border-[#0B5ED7]/40 hover:text-[#06285C] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
              }`}
            >
              {ft.label}
            </button>
          ))}
        </div>

        {(typeFilter === 'Previous-Year Paper' || yearFilter !== 'All') && pyqYears.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-[#E1E8F5] bg-[#EAF1FD] px-3.5 py-2.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
            <span className="text-xs font-bold text-[#06285C] dark:text-[#FFC928]">
              PYQ Archive Year:
            </span>
            {['All', ...pyqYears.map(String)].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearFilter(yr)}
                className={`rounded-full px-3 py-1 font-mono-num text-xs font-bold transition-colors ${
                  yearFilter === yr
                    ? 'bg-[#06285C] text-white dark:bg-[#FFC928] dark:text-[#06285C]'
                    : 'bg-white text-[#4A628A] hover:text-[#06285C] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-muted)]'
                }`}
              >
                {yr === 'All' ? 'All Years' : yr}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#4A628A] dark:text-[var(--dark-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mock tests or quizzes..."
              aria-label="Search mock tests or quizzes"
              className="h-11 w-full rounded-full border border-[#E1E8F5] bg-[#F7F9FE] pl-10 pr-4 text-sm text-[#06285C] outline-hidden focus:border-[#0B5ED7] sm:h-10 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[#FFC928]"
            />
          </div>

          <select
            aria-label="Filter by exam"
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm font-medium text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]"
          >
            <option value="All">All Exam Categories</option>
            {examCategories.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm font-medium text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]"
          >
            <option value="All">All Subjects</option>
            {subjectOptions.map((sub) => (
              <option key={sub.key} value={sub.key}>
                {sub.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'All' | QuestionLanguage)}
            className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm font-medium text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]"
          >
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Bengali">Bengali</option>
            <option value="Hindi">Hindi</option>
          </select>
        </div>
      </div>

      {visibleTests.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            onReset={() => {
              setTypeFilter('All');
              setYearFilter('All');
              setExamFilter('All');
              setSubjectFilter('All');
              setLangFilter('All');
              setSearchQuery('');
            }}
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleTests.map((test) => {
            const availCount = getQuestionsForTest(test).length;
            const count = getStoredQuestionCount(test);
            const examNames = (test.examIds || [])
              .map((eid) => examCategories.find((e) => e.id === eid)?.name)
              .filter(Boolean) as string[];
            const targetMs = getScheduledTargetMs(test.scheduledAt);
            const isLocked = targetMs !== null && nowMs < targetMs;
            const countdownParts = targetMs !== null && isLocked ? formatCountdownParts(targetMs, nowMs) : null;
            return (
              <div
                key={test.id}
                className="group flex flex-col justify-between rounded-[16px] border border-[#E1E8F5] bg-white p-5 shadow-[0_6px_18px_rgba(6,40,92,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 hover:shadow-[0_12px_28px_rgba(6,40,92,0.12)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[#FFC928]/50"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EAF1FD] px-3 py-1 text-[11px] font-bold text-[#0B5ED7] dark:bg-[#132C52] dark:text-[#FFC928]">
                      {extractTestYear(test)
                        ? `${test.type} · ${extractTestYear(test)}${test.examShift ? ` · ${test.examShift}` : ''}`
                        : `${test.type}`}
                    </span>
                    {test.isMegaMock && !isLocked && (
                      <span className="rounded-full bg-[#15803D] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        MEGA MOCK · LIVE
                      </span>
                    )}
                    {isLocked && countdownParts && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#06285C]">
                        <Lock className="h-3 w-3" />
                        <span>
                          {countdownParts.days}d {String(countdownParts.hours).padStart(2, '0')}h{' '}
                          {String(countdownParts.minutes).padStart(2, '0')}m
                        </span>
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold text-[#06285C] group-hover:text-[#0B5ED7] dark:text-white dark:group-hover:text-[#FFC928]">
                    {test.name}
                  </h2>
                  {examNames.length > 0 && (
                    <p className="mt-1 text-xs font-semibold text-[#4A628A] dark:text-[var(--dark-muted)]">
                      {examNames.join(' · ')}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                    <span>
                      <strong className="text-[#06285C] dark:text-white">{count}</strong>{' '}
                      {t.common.questionsCount}
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#06285C] dark:text-white">{test.minutes}</strong>{' '}
                      {t.common.minutes}
                    </span>
                    <span>·</span>
                    <span>
                      {test.negativeMarking > 0
                        ? t.tests.negativeMark.replace('{neg}', String(test.negativeMarking))
                        : t.tests.noNegative}
                    </span>
                  </div>
                  {isLocked && (
                    <p className="mt-2 text-xs font-semibold text-[#0B5ED7] dark:text-[#FFC928]">
                      Unlocks: {formatScheduledDateLabel(test.scheduledAt)}
                    </p>
                  )}
                  <TestCardPracticeRow testId={test.id} />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTest(test);
                      setView('instructions');
                    }}
                    className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-[#FFC928] px-4 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
                  >
                    {isLocked ? 'View Countdown' : t.home.startTest}
                  </button>
                  <button
                    type="button"
                    disabled={pdfBusyId === test.id || availCount === 0 || isLocked}
                    onClick={() => void handleDownloadTestPdf(test)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-3.5 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{pdfBusyId === test.id ? 'PDF…' : 'PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => void handleShareChallenge(test)}
                    aria-label={`Challenge friends on ${test.name}`}
                    title="Share challenge link with friends"
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[#E1E8F5] bg-white px-3.5 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#EAF1FD] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[#FFC928] dark:hover:bg-[var(--dark-soft)]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Practice Test Builder */}
      <div className="mt-8 rounded-[18px] border border-[#E1E8F5] bg-white p-6 shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0B5ED7] dark:text-[#FFC928]">
              Custom Test Generator · Build Your Own Practice Paper
            </div>
            <h2 className="mt-1 font-editorial text-2xl font-bold text-[#06285C] dark:text-white">
              {t.tests.customTitle}
            </h2>
            <p className="mt-1 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
              Pick subjects, language, question count, timer, negative marking &amp; CBT or OMR mode.
            </p>
          </div>
          <span className="rounded-full bg-[#DCFCE7] px-3 py-1 font-mono-num text-xs font-bold text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-300">
            {customAvailableCount} Matching Questions Ready
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="flex flex-col justify-center gap-2 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3.5 py-2.5 text-xs font-bold text-[var(--light-text)] lg:col-span-2 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
            <span className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              Subjects
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {subjectOptions
                .filter(
                  (sub) =>
                    sub.key === 'gk' ||
                    sub.key === 'cs' ||
                    publishedQuestions.some((q) => q.subjectKey === sub.key)
                )
                .map((sub) => {
                  const checked = customSubjects.includes(sub.key);
                  return (
                    <label key={sub.key} className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setCustomSubjects((prev) =>
                            e.target.checked
                              ? Array.from(new Set([...prev, sub.key]))
                              : prev.filter((k) => k !== sub.key)
                          )
                        }
                        className="h-4 w-4 accent-[var(--navy)]"
                      />
                      <span>{sub.name}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">Language</span>
            <select
              value={customLang}
              onChange={(e) => setCustomLang(e.target.value as 'All' | QuestionLanguage)}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value="All">All Languages</option>
              <option value="English">English</option>
              <option value="Bengali">Bengali</option>
              <option value="Hindi">Hindi</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.questionsLabel}</span>
            <select
              value={customCount}
              onChange={(e) => setCustomCount(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              {[5, 10, 15, 25, 50].map((n) => (
                <option key={n} value={n}>{n} Qs</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.tests.minutesLabel}</span>
            <select
              value={customMins}
              onChange={(e) => setCustomMins(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              {[5, 10, 15, 30, 60].map((n) => (
                <option key={n} value={n}>{n} Min</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">Neg. Marking</span>
            <select
              value={customNeg}
              onChange={(e) => setCustomNeg(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value={0}>No Neg. (0)</option>
              <option value={0.25}>-0.25</option>
              <option value={0.33}>-0.33</option>
              <option value={0.5}>-0.50</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--light-line)] pt-4 dark:border-[var(--dark-line)]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              {(['CBT', 'OMR'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCustomMode(m)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    customMode === m
                      ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                      : 'text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)]'
                  }`}
                >
                  {m === 'CBT' ? 'CBT Online' : 'OMR Sheet'}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
              <input
                type="checkbox"
                checked={customShuffle}
                onChange={(e) => setCustomShuffle(e.target.checked)}
                className="h-4 w-4 accent-[var(--navy)]"
              />
              <span>Shuffle Questions</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleCreateCustom}
            className="h-10 rounded-full bg-[#06285C] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0B5ED7] dark:bg-[#FFC928] dark:text-[#06285C] dark:hover:bg-[#eab308]"
          >
            {t.tests.createCustom}
          </button>
        </div>

        {customErr && <p className="mt-2 text-sm font-medium text-[#C81E1E]">{customErr}</p>}
      </div>

      {/* Standalone Digital OMR Sheet Practice Builder */}
      <div className="mt-6 rounded-[18px] border border-[#E1E8F5] bg-white p-6 shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="text-xs font-bold uppercase tracking-wider text-[#15803D] dark:text-emerald-400">
          Offline Paper Practice · WBP / PSC / WBCS / SSC
        </div>
        <h2 className="mt-1 font-editorial text-2xl font-bold text-[#06285C] dark:text-white">
          Digital OMR Bubble Sheet Mode
        </h2>
        <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
          Practicing from a printed book or downloaded PDF? Use this timed OMR sheet with Pen Lock and instant answer-key scoring.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span>Questions</span>
            <select
              value={blankOmrCount}
              onChange={(e) => setBlankOmrCount(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              {[20, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span>Options</span>
            <select
              value={blankOmrOptions}
              onChange={(e) => setBlankOmrOptions(Number(e.target.value) === 5 ? 5 : 4)}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value={4}>4 (A–D)</option>
              <option value={5}>5 (A–E)</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span>Minutes</span>
            <select
              value={blankOmrMins}
              onChange={(e) => setBlankOmrMins(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              {[15, 30, 60, 90].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            <span>Neg. Marking</span>
            <select
              value={blankOmrNeg}
              onChange={(e) => setBlankOmrNeg(Number(e.target.value))}
              className="h-10 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value={0}>0 (None)</option>
              <option value={0.25}>−0.25</option>
              <option value={0.33}>−0.33</option>
              <option value={0.5}>−0.50</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setView('omr_blank')}
            className="h-10 rounded-full bg-[#FFC928] px-6 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
          >
            Open Blank OMR Sheet
          </button>
        </div>
      </div>
    </div>
  );
};
