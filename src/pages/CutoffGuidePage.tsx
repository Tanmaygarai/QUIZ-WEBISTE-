import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  CheckCircle2,
  ChevronRight,
  Info,
  Target,
  TrendingUp,
} from 'lucide-react';
import { EXAM_CUTOFF_PRESETS } from '../data/demoData';
import { useApp } from '../context/AppContext';

type CategoryCode = 'UR' | 'OBC' | 'SC' | 'ST';

export const CutoffGuidePage: React.FC = () => {
  const { state } = useApp();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(EXAM_CUTOFF_PRESETS[0].id);
  const [selectedCategory, setSelectedCategory] = useState<CategoryCode>('UR');
  const [totalMarks, setTotalMarks] = useState<number>(100);
  const [correctCount, setCorrectCount] = useState<number>(68);
  const [wrongCount, setWrongCount] = useState<number>(12);
  const [negMark, setNegMark] = useState<number>(0.25);

  const activePreset = useMemo(
    () => EXAM_CUTOFF_PRESETS.find((p) => p.id === selectedPresetId) || EXAM_CUTOFF_PRESETS[0],
    [selectedPresetId]
  );

  const safeTotal = Math.max(10, totalMarks);
  const safeCorrect = Math.max(0, Math.min(safeTotal, correctCount));
  const safeWrong = Math.max(0, Math.min(safeTotal - safeCorrect, wrongCount));
  const netScore = Number((safeCorrect - safeWrong * negMark).toFixed(2));
  const userPct = Number(((Math.max(0, netScore) / safeTotal) * 100).toFixed(1));
  const attempted = safeCorrect + safeWrong;
  const accuracyPct = attempted > 0 ? Math.round((safeCorrect / attempted) * 100) : 0;

  const cutoffPct = activePreset.cutoffsPct[selectedCategory];
  const cutoffMarks = Number(((cutoffPct / 100) * safeTotal).toFixed(1));
  const safePct = Math.min(95, cutoffPct + 6);
  const safeMarks = Number(((safePct / 100) * safeTotal).toFixed(1));

  const statusText =
    netScore >= safeMarks
      ? 'Safe Zone (Strong Selection Chance)'
      : netScore >= cutoffMarks
        ? 'Above Previous Cutoff (Borderline Safe)'
        : `Need +${(cutoffMarks - netScore).toFixed(1)} more marks to cross ${selectedCategory} cutoff`;

  const statusBadgeClass =
    netScore >= safeMarks
      ? 'text-[#16A36A] dark:text-emerald-400'
      : netScore >= cutoffMarks
        ? 'text-[var(--navy)] dark:text-[var(--yellow)]'
        : 'text-[#E5484D] dark:text-rose-400';

  const recentAttempts = useMemo(() => state.testHistory.slice(0, 4), [state.testHistory]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--yellow)]">
              <Target className="h-3.5 w-3.5" />
              <span>Previous-Year Benchmarks &amp; Safe Score Planner</span>
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-bold tracking-tight sm:text-3xl">
              Exam Cutoff &amp; Safe Score Guide
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--hero-muted)]">
              Check category-wise UR, OBC, SC &amp; ST reference cutoffs for WBCS, WBP, WBPSC Clerkship, SSC, Railway &amp; Banking and simulate your net score after negative marking.
            </p>
          </div>

          <Link
            to="/tests"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
          >
            <span>Practice Mock Tests</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Interactive Calculator Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Inputs & Controls */}
        <div className="rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs sm:p-6 lg:col-span-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
            <Calculator className="h-4 w-4" />
            <span>Safe Score Simulator</span>
          </div>

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                Target Exam
              </span>
              <select
                value={selectedPresetId}
                onChange={(e) => setSelectedPresetId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-sm font-semibold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
              >
                {EXAM_CUTOFF_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label} ({preset.yearLabel})
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                Reservation Category
              </span>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {(['UR', 'OBC', 'SC', 'ST'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-10 rounded-xl text-xs font-bold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                        : 'border border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  Total Paper Marks
                </span>
                <select
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm font-semibold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                >
                  {[50, 100, 150, 200].map((m) => (
                    <option key={m} value={m}>
                      {m} Marks
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  Negative Marking
                </span>
                <select
                  value={negMark}
                  onChange={(e) => setNegMark(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm font-semibold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                >
                  <option value={0}>No Negative (0)</option>
                  <option value={0.25}>-0.25 (1/4th)</option>
                  <option value={0.33}>-0.33 (1/3rd)</option>
                  <option value={0.5}>-0.50 (1/2)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  Correct Answers
                </span>
                <input
                  type="number"
                  min={0}
                  max={safeTotal}
                  value={correctCount}
                  onChange={(e) => setCorrectCount(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm font-bold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  Wrong Answers
                </span>
                <input
                  type="number"
                  min={0}
                  max={safeTotal}
                  value={wrongCount}
                  onChange={(e) => setWrongCount(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 font-mono-num text-sm font-bold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                />
              </label>
            </div>

            {recentAttempts.length > 0 && (
              <div className="border-t border-[var(--light-line)] pt-3 dark:border-[var(--dark-line)]">
                <div className="text-[11px] font-bold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Auto-fill from your recent mock test:
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {recentAttempts.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      onClick={() => {
                        setTotalMarks(Math.max(10, att.total));
                        setCorrectCount(att.correct);
                        setWrongCount(att.incorrect);
                      }}
                      className="rounded-lg border border-[var(--light-line)] bg-[var(--light-soft)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--navy)] hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)]"
                    >
                      {att.testName.slice(0, 22)} ({att.score}/{att.total})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Result Analysis & Visual Target Meter */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs sm:p-6 lg:col-span-7 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                <TrendingUp className="h-4 w-4" />
                <span>{activePreset.label} · {selectedCategory} Target Breakdown</span>
              </div>
              <span className={`text-xs font-extrabold ${statusBadgeClass}`}>{statusText}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Your Net Score
                </div>
                <div className="mt-1 font-mono-num text-2xl font-extrabold text-[var(--navy)] dark:text-white">
                  {netScore}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {userPct}% of {safeTotal}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {selectedCategory} Cutoff
                </div>
                <div className="mt-1 font-mono-num text-2xl font-extrabold text-[var(--light-text)] dark:text-white">
                  {cutoffMarks}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {cutoffPct}% benchmark
                </div>
              </div>

              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Safe Target (+6%)
                </div>
                <div className="mt-1 font-mono-num text-2xl font-extrabold text-[#16A36A] dark:text-emerald-400">
                  {safeMarks}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {safePct}% recommended
                </div>
              </div>

              <div className="rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-3.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  Accuracy Rate
                </div>
                <div className="mt-1 font-mono-num text-2xl font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                  {accuracyPct}%
                </div>
                <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {safeCorrect} right · {safeWrong} wrong
                </div>
              </div>
            </div>

            {/* Visual Meter */}
            <div className="mt-6 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--light-text)] dark:text-white">
                <span>Score Progress vs Cutoff ({cutoffPct}%) &amp; Safe Score ({safePct}%)</span>
                <span className="font-mono-num">{userPct}%</span>
              </div>
              <div className="relative mt-3 h-4 w-full overflow-hidden rounded-full bg-[var(--light-line)] dark:bg-[var(--dark-soft)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    netScore >= safeMarks
                      ? 'bg-[#16A36A]'
                      : netScore >= cutoffMarks
                        ? 'bg-[var(--yellow)]'
                        : 'bg-[#E5484D]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, userPct))}%` }}
                />
                <div
                  title={`${selectedCategory} Cutoff (${cutoffPct}%)`}
                  className="absolute inset-y-0 w-1 bg-[var(--navy)] dark:bg-white"
                  style={{ left: `${Math.min(99, cutoffPct)}%` }}
                />
                <div
                  title={`Safe Target (${safePct}%)`}
                  className="absolute inset-y-0 w-1 bg-[#16A36A]"
                  style={{ left: `${Math.min(99, safePct)}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--navy)] dark:bg-white" />
                  Cutoff Marker ({cutoffMarks} marks)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#16A36A]" />
                  Safe Zone ({safeMarks} marks)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] p-3.5 text-xs text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--navy)] dark:text-[var(--yellow)]" />
            <span>{activePreset.note} Aim for 85%+ accuracy to minimize negative-marking losses.</span>
          </div>
        </div>
      </div>

      {/* Complete Category-Wise Cutoff Table */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="border-b border-[var(--light-line)] px-5 py-4 dark:border-[var(--dark-line)]">
          <h2 className="font-display text-lg font-extrabold text-[var(--navy)] dark:text-white">
            All-Exam Category Cutoff Reference Table (% of Total Marks)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
            Click any row to load that exam into the Safe Score Simulator above.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[var(--light-soft)] text-xs font-bold text-[var(--navy)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)]">
              <tr>
                <th className="px-5 py-3">Exam Track</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">UR</th>
                <th className="px-4 py-3">OBC</th>
                <th className="px-4 py-3">SC</th>
                <th className="px-4 py-3">ST</th>
                <th className="px-4 py-3">Safe Target (UR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--light-line)] dark:divide-[var(--dark-line)]">
              {EXAM_CUTOFF_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                return (
                  <tr
                    key={preset.id}
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--light-soft)]/80 dark:bg-[var(--dark-soft)]'
                        : 'hover:bg-[var(--light-bg)] dark:hover:bg-[var(--dark-bg)]'
                    }`}
                  >
                    <td className="px-5 py-3.5 font-bold text-[var(--light-text)] dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        {active && <CheckCircle2 className="h-4 w-4 text-[#16A36A]" />}
                        <span>{preset.label}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {preset.yearLabel}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {preset.cutoffsPct.UR}%
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-[var(--light-text)] dark:text-white">
                      {preset.cutoffsPct.OBC}%
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-[var(--light-text)] dark:text-white">
                      {preset.cutoffsPct.SC}%
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-[var(--light-text)] dark:text-white">
                      {preset.cutoffsPct.ST}%
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-extrabold text-[#16A36A] dark:text-emerald-400">
                      {Math.min(95, preset.cutoffsPct.UR + 6)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
