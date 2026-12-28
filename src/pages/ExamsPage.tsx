import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Download, Play, Search, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/CommonUI';
import { ExamLogoBadge } from '../components/ExamLogoBadge';
import { OverallQuizActivityStrip, TestCardPracticeRow } from '../components/QuizPracticeStats';
import {
  EXAM_ROADMAP,
  SUBJECT_SYLLABI,
  type TestDefinition,
} from '../data/demoData';

const CARD_SURFACE =
  'rounded-[16px] border border-[#E1E8F5] bg-white shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.3)]';

export const ExamsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [groupFilter, setGroupFilter] = useState<'All' | 'All India' | 'State & WB' | 'Computer'>(
    'All'
  );
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const { state, t, showToast, toggleSyllabusKey, examCategories } = useApp();

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);

  const handleBack = (fallbackPath: string) => {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIdx === 'number' && historyIdx > 0) {
      navigate(-1);
      return;
    }
    navigate(fallbackPath);
  };

  const publishedTests = useMemo(
    () => state.tests.filter((tst) => tst.published !== false),
    [state.tests]
  );

  const publishedQuestions = useMemo(
    () => state.questions.filter((q) => q.published),
    [state.questions]
  );

  const getQuestionsForTest = (test: TestDefinition) => {
    let list =
      test.questionIds && test.questionIds.length > 0
        ? publishedQuestions.filter((q) => test.questionIds?.includes(q.id))
        : publishedQuestions.filter((q) => test.subjectKeys.includes(q.subjectKey));
    if (test.shuffle || test.type === 'Daily Quiz') {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      list = copy;
    }
    const limit = test.questionLimit ?? test.questionCount;
    if (limit && limit > 0) list = list.slice(0, limit);
    return list;
  };

  const handleDownloadPdf = async (test: TestDefinition) => {
    const qs = getQuestionsForTest(test);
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
        includeAnswers: true,
      });
      showToast('Quiz Q&A PDF downloaded!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setPdfBusyId(null);
    }
  };

  const getExamKeys = (examId: string) => {
    const exam = examCategories.find((e) => e.id === examId);
    if (!exam) return [];
    const topicKeys = exam.subjectKeys.flatMap((sk) =>
      (SUBJECT_SYLLABI[sk]?.topics || []).map((topic) => `${examId}|${sk}|${topic}`)
    );
    const roadKeys = EXAM_ROADMAP.map((step) => `${examId}|road|${step}`);
    return [...topicKeys, ...roadKeys];
  };

  const getProgressPct = (examId: string) => {
    const keys = getExamKeys(examId);
    if (!keys.length) return 0;
    const done = keys.filter((k) => state.syllabusChecked.includes(k)).length;
    return Math.round((done / keys.length) * 100);
  };

  const selectedExam = id ? examCategories.find((e) => e.id === id) : null;

  if (selectedExam) {
    const pct = getProgressPct(selectedExam.id);
    const examTests = publishedTests.filter((tst) =>
      (tst.examIds || []).includes(selectedExam.id)
    );
    return (
      <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleBack('/exams')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E1E8F5] bg-white px-4 py-2 text-sm font-semibold text-[#06285C] shadow-xs transition-colors hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <Link
            to="/exams"
            className="inline-flex min-h-[40px] items-center rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-4 py-2 text-xs font-bold text-[#0B5ED7] transition-colors hover:bg-[#0B5ED7] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[#FFC928]"
          >
            {t.exams.allExams}
          </Link>
        </div>

        <div className="mt-4 rounded-[20px] bg-[linear-gradient(108deg,#031F52_0%,#06327A_52%,#0B5ED7_100%)] p-6 text-white shadow-[0_12px_28px_rgba(6,40,92,0.18)] sm:p-8">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <ExamLogoBadge
              id={selectedExam.id}
              name={selectedExam.name}
              sizeClass="h-14 w-14 sm:h-16 sm:w-16"
            />
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFC928]">
                {t.exams.sampleOutline}
              </span>
              <h1 className="mt-2 font-editorial text-3xl font-bold tracking-tight sm:text-4xl">
                {selectedExam.name}
              </h1>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-[#D8E4F8] sm:text-base">
            {selectedExam.description}
          </p>
          <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#FFC928] transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 font-mono-num text-xs font-bold text-[#FFC928]">
            {t.exams.prepProgress}: {pct}%
          </p>
        </div>

        {/* Linked Quizzes & Mock Tests for this Exam */}
        <div className={`${CARD_SURFACE} mt-6 p-5 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#06285C] sm:text-2xl dark:text-white">
                {selectedExam.name} — Quizzes &amp; Mock Tests
              </h2>
              <p className="mt-0.5 text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                Practice live tests assigned to this exam or download Q&amp;A PDF sheets.
              </p>
            </div>
            <Link
              to={`/tests?exam=${selectedExam.id}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5ED7] hover:underline dark:text-[#FFC928]"
            >
              <span>View in Test Center</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {examTests.length === 0 ? (
            <p className="mt-4 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
              No tests assigned specifically to {selectedExam.name} yet. Browse all{' '}
              <Link
                to="/tests"
                className="font-bold text-[#0B5ED7] underline dark:text-[#FFC928]"
              >
                Quizzes &amp; Mock Tests
              </Link>
              .
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {examTests.map((tst) => {
                const availCount = getQuestionsForTest(tst).length;
                const qCount =
                  tst.questionCount ??
                  tst.questionLimit ??
                  (tst.type === 'Daily Quiz' ? 10 : tst.type === 'Mock Test' ? 50 : availCount);
                return (
                  <div
                    key={tst.id}
                    className="flex flex-col justify-between rounded-[14px] border border-[#E1E8F5] bg-[#F7F9FE] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]"
                  >
                    <div>
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0B5ED7] dark:text-[#FFC928]">
                        {tst.type}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-[#06285C] dark:text-white">
                        {tst.name}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-2 font-mono-num text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                        <span>{qCount} Qs</span>
                        <span>·</span>
                        <span>{tst.minutes} min</span>
                        <span>·</span>
                        <span>
                          {tst.negativeMarking > 0 ? `-${tst.negativeMarking}` : 'No neg.'}
                        </span>
                      </div>
                      <TestCardPracticeRow testId={tst.id} compact />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Link
                        to={`/tests?start=${tst.id}`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FFC928] px-4 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Start</span>
                      </Link>
                      <button
                        type="button"
                        disabled={pdfBusyId === tst.id || availCount === 0}
                        onClick={() => void handleDownloadPdf(tst)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-[#E1E8F5] bg-white px-3.5 text-xs font-semibold text-[#06285C] transition-colors hover:bg-[#EAF1FD] disabled:opacity-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{pdfBusyId === tst.id ? 'PDF…' : 'Q&A PDF'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`${CARD_SURFACE} p-6 lg:col-span-7`}>
            <h2 className="font-editorial text-xl font-bold text-[#06285C] dark:text-white">
              {t.exams.syllabusChecklist}
            </h2>
            <p className="mt-1 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
              {t.exams.syllabusNote}
            </p>

            <div className="mt-5 space-y-5">
              {selectedExam.subjectKeys.map((sk) => {
                const sub = SUBJECT_SYLLABI[sk];
                if (!sub) return null;
                return (
                  <div key={sk}>
                    <h3 className="font-semibold text-[#0B5ED7] dark:text-[#FFC928]">{sub.name}</h3>
                    <div className="mt-2 space-y-2">
                      {sub.topics.map((topic) => {
                        const key = `${selectedExam.id}|${sk}|${topic}`;
                        const checked = state.syllabusChecked.includes(key);
                        return (
                          <label key={key} className="flex cursor-pointer items-center gap-3 text-sm">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSyllabusKey(key)}
                              className="h-4 w-4 rounded accent-[#0B5ED7]"
                            />
                            <span
                              className={
                                checked
                                  ? 'text-[#4A628A] line-through dark:text-[var(--dark-muted)]/60'
                                  : 'text-[#06285C] dark:text-[var(--dark-text)]'
                              }
                            >
                              {topic}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className={`${CARD_SURFACE} p-6`}>
              <h2 className="font-editorial text-xl font-bold text-[#06285C] dark:text-white">
                {t.exams.roadmapTitle}
              </h2>
              <div className="mt-3 space-y-2.5">
                {EXAM_ROADMAP.map((step) => {
                  const key = `${selectedExam.id}|road|${step}`;
                  const checked = state.syllabusChecked.includes(key);
                  return (
                    <label key={key} className="flex cursor-pointer items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSyllabusKey(key)}
                        className="h-4 w-4 rounded accent-[#0B5ED7]"
                      />
                      <span
                        className={
                          checked
                            ? 'text-[#4A628A] line-through dark:text-[var(--dark-muted)]/60'
                            : 'text-[#06285C] dark:text-[var(--dark-text)]'
                        }
                      >
                        {step}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className={`${CARD_SURFACE} p-6`}>
              <h2 className="font-editorial text-xl font-bold text-[#06285C] dark:text-white">
                {t.exams.stagesTitle}
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#06285C] dark:text-[#D8E4F8]">
                {selectedExam.stages.map((stage) => (
                  <li key={stage}>{stage}</li>
                ))}
              </ul>
            </div>

            <div className={`${CARD_SURFACE} p-6`}>
              <h2 className="font-editorial text-xl font-bold text-[#06285C] dark:text-white">
                {t.exams.freeResourcesTitle}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/tests"
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#FFC928] px-5 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
                >
                  {t.exams.quizzesAndMocks}
                </Link>
                <Link
                  to="/materials"
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-5 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[#FFC928] dark:hover:text-[#06285C]"
                >
                  {t.exams.studyMaterials}
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-5 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[#FFC928] dark:hover:text-[#06285C]"
                >
                  {t.exams.courses}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filtered = examCategories.filter((e) => {
    const matchesGroup = groupFilter === 'All' || e.group === groupFilter;
    const matchesQuery =
      !query.trim() ||
      e.name.toLowerCase().includes(query.toLowerCase()) ||
      e.description.toLowerCase().includes(query.toLowerCase());
    return matchesGroup && matchesQuery;
  });

  return (
    <div>
      {/* Main Content Container */}
      <div className="relative z-10 mx-auto max-w-[1220px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        {/* Atmospheric Hero Header */}
        <header className="max-w-2xl pb-6 sm:pb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0B63F6] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(11,99,246,0.28)] sm:text-[13px]">
            <Trophy className="h-3.5 w-3.5 fill-[#FFC928] text-[#FFC928]" />
            <span>Your Target. Our Support</span>
          </div>

          <h1 className="mt-4 font-editorial text-[2.35rem] font-bold leading-[1.06] tracking-tight text-[#06285C] sm:text-[3.3rem] dark:text-white">
            Explore <em className="italic text-[#0B63F6] dark:text-[#FFC928]">Exam</em> Categories
          </h1>

          <p className="mt-2.5 text-[15px] font-semibold text-[#06285C]/90 sm:text-[18px] dark:text-[#D8E4F8]">
            Choose your target exam and start your preparation journey
          </p>

          {/* Compact Search & Filter Row */}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A628A]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.home.searchExamPlaceholder}
                aria-label={t.home.searchExamPlaceholder}
                className="h-10 w-full rounded-full border border-[#D4E4FC] bg-white/95 pl-10 pr-4 text-sm text-[#06285C] placeholder:text-[#4A628A] shadow-[0_4px_12px_rgba(6,40,92,0.06)] backdrop-blur-xs focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:text-white dark:placeholder:text-[var(--dark-muted)]"
              />
            </div>

            <div className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
              {[
                { id: 'All' as const, label: 'All' },
                { id: 'All India' as const, label: 'All India' },
                { id: 'State & WB' as const, label: 'State & WB' },
                { id: 'Computer' as const, label: 'Computer' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setGroupFilter(chip.id)}
                  className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition-all ${
                    groupFilter === chip.id
                      ? 'bg-[#06285C] text-white shadow-[0_4px_10px_rgba(6,40,92,0.2)] dark:bg-[#FFC928] dark:text-[#06285C]'
                      : 'border border-[#D4E4FC] bg-white/90 text-[#06285C] hover:border-[#0B63F6]/50 hover:bg-white dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/90 dark:text-[#D8E4F8] dark:hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Exam Cards Grid */}
        <div className="mt-1">
          {filtered.length === 0 ? (
            <EmptyState
              onReset={() => {
                setQuery('');
                setGroupFilter('All');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((exam) => {
                const linkedCount = publishedTests.filter((tst) =>
                  (tst.examIds || []).includes(exam.id)
                ).length;
                return (
                  <div
                    key={exam.id}
                    className="group flex flex-col justify-between rounded-[18px] border border-[#DCE8FA] bg-white/95 p-5 shadow-[0_8px_24px_rgba(6,40,92,0.08)] backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B63F6]/45 hover:shadow-[0_14px_30px_rgba(6,40,92,0.12)] dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:shadow-[0_8px_24px_rgba(0,0,0,0.32)] dark:hover:border-[#FFC928]/50"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <ExamLogoBadge id={exam.id} name={exam.name} sizeClass="h-14 w-14" />
                        <span className="rounded-full border border-[#D4E4FC] bg-[#EAF3FF] px-3 py-1 text-[11px] font-bold text-[#0B63F6] dark:border-[#1E3B6E] dark:bg-[#132C52] dark:text-[#FFC928]">
                          {linkedCount} Live Sets
                        </span>
                      </div>

                      <div className="mt-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0B63F6] dark:text-[#FFC928]">
                        {exam.group === 'State & WB' ? 'West Bengal & State' : exam.group}
                      </div>
                      <h2 className="mt-1 font-display text-[1.22rem] font-bold text-[#06285C] transition-colors group-hover:text-[#0B63F6] dark:text-white dark:group-hover:text-[#FFC928]">
                        {exam.name}
                      </h2>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4A628A] dark:text-[var(--dark-muted)]">
                        {exam.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num text-[12px] text-[#4A628A] dark:text-[var(--dark-muted)]">
                        <Play className="h-3.5 w-3.5 shrink-0 text-[#06285C] dark:text-[#FFC928]" />
                        <span>
                          <strong className="text-[#06285C] dark:text-white">{linkedCount}</strong>{' '}
                          Live Tests
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="text-[#06285C] dark:text-white">
                            {exam.quizzesCount}
                          </strong>{' '}
                          {t.common.questionsCount}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="text-[#06285C] dark:text-white">
                            {exam.pdfsCount}
                          </strong>{' '}
                          PDFs
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/exams/${exam.id}`}
                      className="mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#06285C] px-4 text-xs font-bold text-white shadow-[0_4px_12px_rgba(6,40,92,0.18)] transition-colors hover:bg-[#0B5ED7] sm:text-sm dark:bg-[#FFC928] dark:text-[#06285C] dark:hover:bg-[#eab308]"
                    >
                      <span>{t.exams.openExam}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Quiz Practice Stats Banner */}
        <div className="mt-8">
          <OverallQuizActivityStrip />
        </div>
      </div>
    </div>
  );
};
