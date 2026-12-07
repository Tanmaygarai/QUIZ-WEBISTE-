import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Printer,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHEATSHEET_CATEGORIES,
  CHEATSHEET_ITEMS,
  type CheatSheetCategory,
  type CheatSheetItem,
} from '../data/cheatsheetsData';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/CommonUI';
import { useWheelScrollRef } from '../utils/useHorizontalWheelScroll';

function detectSpeechLang(text: string): string {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  return 'en-IN';
}

export const CheatSheetsPage: React.FC = () => {
  const { showToast, recordStudyActivity } = useApp();
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CheatSheetCategory>('All');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const catScroll = useWheelScrollRef<HTMLDivElement>();

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEET_ITEMS.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.formulaOrFact.toLowerCase().includes(q) ||
        item.exampleOrNote.toLowerCase().includes(q) ||
        item.examTags.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, query]);

  const handleCopy = async (item: CheatSheetItem) => {
    const text = `${item.title}\n${item.formulaOrFact}\nNote: ${item.exampleOrNote}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      showToast('Formula / shortcut copied!');
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      showToast('Copy is blocked in this browser.');
    }
  };

  const handleSpeak = (item: CheatSheetItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Audio voice mode is not supported in this browser.');
      return;
    }

    if (speakingId === item.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const fullText = `${item.title}. ${item.formulaOrFact}. ${item.exampleOrNote}`;
    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.lang = detectSpeechLang(fullText);
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingId((prev) => (prev === item.id ? null : prev));
    utterance.onerror = () => setSpeakingId((prev) => (prev === item.id ? null : prev));

    setSpeakingId(item.id);
    recordStudyActivity();
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--yellow)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>One-Glance Pocket Revision · Formula &amp; Trick Sheets</span>
            </div>
            <h1 className="mt-1.5 font-editorial text-2xl font-bold tracking-tight sm:text-3xl">
              Formula &amp; Shortcut Cheat-Sheets
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--hero-muted)]">
              Fast revision formulas for Maths, Reasoning tricks, Indian History years, Polity Articles, Computer shortcuts, and West Bengal Static GK.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <Printer className="h-4 w-4" />
              <span>Print Sheet</span>
            </button>
            <Link
              to="/flashcards"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
            >
              <BookOpen className="h-4 w-4" />
              <span>Audio Flashcards</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Category Slide Bar & Search */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] print:hidden">
        <div
          ref={catScroll.setRef}
          className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          {(['All', ...CHEATSHEET_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[36px] ${
                selectedCategory === cat
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full shrink-0 sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--light-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search formula, Article, Ctrl+..."
            aria-label="Search cheat sheets"
            className="h-10 w-full rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] pl-9 pr-3 text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:focus:border-[var(--yellow)]"
          />
        </div>
      </div>

      {/* Cheat-Sheet Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No matching shortcuts found"
            subtitle="Try another keyword or clear the category filter to view all revision sheets."
            onReset={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const isCopied = copiedId === item.id;
            const isSpeaking = speakingId === item.id;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs transition-colors hover:border-[var(--navy)]/40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/50"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      {item.category} · <span className="font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{item.examTags}</span>
                    </span>
                    <div className="flex items-center gap-1.5 print:hidden">
                      <button
                        type="button"
                        onClick={() => handleSpeak(item)}
                        aria-label={isSpeaking ? 'Stop audio' : `Listen to ${item.title}`}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          isSpeaking
                            ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                            : 'border-[var(--light-line)] bg-[var(--light-bg)] text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]'
                        }`}
                      >
                        {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item)}
                        aria-label={`Copy ${item.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 text-xs font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5 text-[#16A36A]" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-extrabold text-[var(--light-text)] dark:text-white">
                    {item.title}
                  </h2>

                  <div className="mt-3 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-4 py-3 font-mono-num text-xs font-bold leading-relaxed text-[var(--navy)] sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)]">
                    {item.formulaOrFact}
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[var(--light-muted)] sm:text-sm dark:text-[var(--dark-muted)]">
                  <strong className="text-[var(--light-text)] dark:text-white">Quick Tip:</strong>{' '}
                  {item.exampleOrNote}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
