import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/CommonUI';
import type { FlashcardItem } from '../data/demoData';

function detectFlashcardSpeechLang(text: string): string {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  return 'en-IN';
}

export const FlashcardsPage: React.FC = () => {
  const {
    state,
    toggleMasteredFlashcard,
    resetMasteredFlashcards,
    recordStudyActivity,
    showToast,
  } = useApp();

  const publishedCards = useMemo(
    () => state.flashcards.filter((fc) => fc.published !== false),
    [state.flashcards]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    publishedCards.forEach((c) => {
      if (c.category.trim()) set.add(c.category.trim());
    });
    return ['All', ...Array.from(set)];
  }, [publishedCards]);

  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);
  const [onlyNeedReview, setOnlyNeedReview] = useState(false);
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [viewMode, setViewMode] = useState<'deck' | 'list'>('deck');

  // Audio Listening Mode state
  const [audioAutoPlay, setAudioAutoPlay] = useState(false);
  const [audioSpeakingPhase, setAudioSpeakingPhase] = useState<'idle' | 'question' | 'answer'>('idle');
  const [audioRate, setAudioRate] = useState<number>(1);
  const audioTimerRef = useRef<number | null>(null);
  const audioSessionRef = useRef(0);

  const filteredCards = useMemo(() => {
    const list = publishedCards.filter((card) => {
      const matchCat = selectedCategory === 'All' || card.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        card.front.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        card.back.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        card.category.toLowerCase().includes(searchQuery.trim().toLowerCase());
      const matchReview = !onlyNeedReview || !state.masteredFlashcards.includes(card.id);
      return matchCat && matchSearch && matchReview;
    });

    if (!shuffledIds) return list;
    const byId = new Map<string, FlashcardItem>();
    list.forEach((c) => byId.set(c.id, c));
    const ordered: FlashcardItem[] = [];
    shuffledIds.forEach((id) => {
      const found = byId.get(id);
      if (found) {
        ordered.push(found);
        byId.delete(id);
      }
    });
    byId.forEach((remaining) => ordered.push(remaining));
    return ordered;
  }, [publishedCards, selectedCategory, searchQuery, onlyNeedReview, state.masteredFlashcards, shuffledIds]);

  const safeIdx = filteredCards.length > 0 ? Math.min(currentIdx, filteredCards.length - 1) : 0;
  const currentCard = filteredCards[safeIdx] || null;
  const isMastered = currentCard ? state.masteredFlashcards.includes(currentCard.id) : false;

  const masteredInAll = useMemo(
    () => publishedCards.filter((c) => state.masteredFlashcards.includes(c.id)).length,
    [publishedCards, state.masteredFlashcards]
  );

  const progressPct =
    publishedCards.length > 0 ? Math.round((masteredInAll / publishedCards.length) * 100) : 0;

  const goToIndex = useCallback(
    (next: number) => {
      if (filteredCards.length === 0) return;
      const clamped = (next + filteredCards.length) % filteredCards.length;
      setCurrentIdx(clamped);
      setIsFlipped(false);
      setShowHint(false);
    },
    [filteredCards.length]
  );

  useEffect(() => {
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [selectedCategory, onlyNeedReview]);

  useEffect(() => {
    if (viewMode !== 'deck' || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        goToIndex(safeIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        goToIndex(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, currentCard, safeIdx, goToIndex]);

  const stopAudio = useCallback(() => {
    audioSessionRef.current += 1;
    if (audioTimerRef.current !== null) {
      window.clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioAutoPlay(false);
    setAudioSpeakingPhase('idle');
  }, []);

  const speakFlashcard = useCallback(
    (card: FlashcardItem, autoAdvance: boolean, idxForAdvance: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        showToast('Audio listening is not supported in this browser.');
        setAudioAutoPlay(false);
        setAudioSpeakingPhase('idle');
        return;
      }

      audioSessionRef.current += 1;
      const sessionId = audioSessionRef.current;

      if (audioTimerRef.current !== null) {
        window.clearTimeout(audioTimerRef.current);
        audioTimerRef.current = null;
      }
      window.speechSynthesis.cancel();
      recordStudyActivity();

      const qUtterance = new SpeechSynthesisUtterance(card.front);
      qUtterance.lang = detectFlashcardSpeechLang(card.front);
      qUtterance.rate = audioRate;

      setAudioSpeakingPhase('question');
      setIsFlipped(false);

      qUtterance.onend = () => {
        if (audioSessionRef.current !== sessionId) return;
        audioTimerRef.current = window.setTimeout(() => {
          if (audioSessionRef.current !== sessionId) return;
          setIsFlipped(true);
          setAudioSpeakingPhase('answer');

          const answerText = card.hint ? `${card.back}. Exam Tip: ${card.hint}` : card.back;
          const aUtterance = new SpeechSynthesisUtterance(answerText);
          aUtterance.lang = detectFlashcardSpeechLang(answerText);
          aUtterance.rate = audioRate;

          aUtterance.onend = () => {
            if (audioSessionRef.current !== sessionId) return;
            if (!autoAdvance || filteredCards.length <= 1) {
              setAudioSpeakingPhase('idle');
              if (!autoAdvance) setAudioAutoPlay(false);
              return;
            }
            audioTimerRef.current = window.setTimeout(() => {
              if (audioSessionRef.current !== sessionId) return;
              const nextIndex = (idxForAdvance + 1) % filteredCards.length;
              setCurrentIdx(nextIndex);
              setIsFlipped(false);
              setShowHint(false);
              const nextCard = filteredCards[nextIndex];
              if (nextCard) {
                speakFlashcard(nextCard, true, nextIndex);
              }
            }, 1100);
          };

          aUtterance.onerror = () => {
            if (audioSessionRef.current !== sessionId) return;
            setAudioSpeakingPhase('idle');
            setAudioAutoPlay(false);
          };

          window.speechSynthesis.speak(aUtterance);
        }, 650);
      };

      qUtterance.onerror = () => {
        if (audioSessionRef.current !== sessionId) return;
        setAudioSpeakingPhase('idle');
        setAudioAutoPlay(false);
      };

      window.speechSynthesis.speak(qUtterance);
    },
    [audioRate, filteredCards, recordStudyActivity, showToast]
  );

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const handleShuffle = () => {
    stopAudio();
    const ids = filteredCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledIds(ids);
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    showToast('Flashcard deck shuffled!');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--yellow)]">
              <Layers className="h-3.5 w-3.5" />
              <span>Quick Revision Mode</span>
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight">
              Quick Revision Flashcards
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--hero-muted)]">
              Tap any card to flip between the question and its crisp exam answer. Ideal for 5-minute daily GK, Polity, WB GK &amp; Computer revision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'deck' ? 'list' : 'deck')}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <BookOpen className="h-4 w-4" />
              <span>{viewMode === 'deck' ? 'View All as Cheat Sheet' : 'Switch to Flip Deck'}</span>
            </button>
            <Link
              to="/tests"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
            >
              <span>Practice Mock Tests</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Mastery Progress Bar */}
      <div className="mt-6 rounded-2xl border border-[var(--light-line)] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
            Deck Mastery:{' '}
            <strong className="font-mono-num text-[var(--navy)] dark:text-[var(--yellow)]">
              {masteredInAll} / {publishedCards.length}
            </strong>{' '}
            cards mastered ({progressPct}%)
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              <input
                type="checkbox"
                checked={onlyNeedReview}
                onChange={(e) => setOnlyNeedReview(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--navy)]"
              />
              <span>Only unmastered cards</span>
            </label>
            {masteredInAll > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetMasteredFlashcards();
                  showToast('Mastered progress cleared.');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--light-soft)] dark:bg-[var(--dark-bg)]">
          <div
            className="h-full rounded-full bg-[#16A36A] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Hands-Free Audio Listening Bar */}
      {filteredCards.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] px-4 py-3 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--navy)] text-[var(--yellow)]">
              <Headphones className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-bold text-[var(--navy)] dark:text-white">
                Audio Revision Mode (শুনতে শুনতে রিভিশন)
              </div>
              <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {audioSpeakingPhase === 'question'
                  ? 'Reading question aloud…'
                  : audioSpeakingPhase === 'answer'
                    ? 'Reading answer aloud…'
                    : 'Listen hands-free while commuting — auto-reads question then answer.'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'deck' && currentCard && (
              <button
                type="button"
                onClick={() => {
                  if (audioSpeakingPhase !== 'idle' && !audioAutoPlay) {
                    stopAudio();
                  } else {
                    setAudioAutoPlay(false);
                    speakFlashcard(currentCard, false, safeIdx);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen Card</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (audioAutoPlay) {
                  stopAudio();
                } else if (filteredCards.length > 0) {
                  if (viewMode !== 'deck') setViewMode('deck');
                  const targetCard = currentCard || filteredCards[0];
                  const targetIdx = currentCard ? safeIdx : 0;
                  setAudioAutoPlay(true);
                  speakFlashcard(targetCard, true, targetIdx);
                }
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                audioAutoPlay
                  ? 'bg-[#E5484D] text-white hover:bg-rose-700'
                  : 'bg-[var(--navy)] text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
              }`}
            >
              {audioAutoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              <span>{audioAutoPlay ? 'Stop Auto-Listen' : 'Auto-Listen All'}</span>
            </button>

            {audioSpeakingPhase !== 'idle' && !audioAutoPlay && (
              <button
                type="button"
                onClick={stopAudio}
                aria-label="Stop audio playback"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--light-line)] bg-white px-2.5 text-xs font-bold text-[#E5484D] hover:bg-rose-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </button>
            )}

            <select
              aria-label="Audio playback speed"
              value={audioRate}
              onChange={(e) => setAudioRate(Number(e.target.value))}
              className="h-9 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-2.5 font-mono-num text-xs font-bold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value={0.85}>0.85x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
            </select>
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'border border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--light-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or keyword…"
              aria-label="Search flashcards"
              className="h-9 rounded-xl border border-[var(--light-line)] bg-white pl-8 pr-3 text-xs text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--navy)] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:focus:border-[var(--yellow)]"
            />
          </div>
          <button
            type="button"
            onClick={handleShuffle}
            disabled={filteredCards.length < 2}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-3 text-xs font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] disabled:opacity-40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Main Stage */}
      {filteredCards.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            onReset={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              setOnlyNeedReview(false);
            }}
          />
        </div>
      ) : viewMode === 'deck' && currentCard ? (
        <div className="mx-auto mt-8 max-w-2xl">
          {/* Card Counter */}
          <div className="mb-3 flex items-center justify-between text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
            <span>
              Card <strong className="font-mono-num text-[var(--navy)] dark:text-white">{safeIdx + 1}</strong> of{' '}
              <strong className="font-mono-num text-[var(--navy)] dark:text-white">{filteredCards.length}</strong> ·{' '}
              <span className="font-bold text-[var(--navy)] dark:text-[var(--yellow)]">{currentCard.category}</span>
            </span>
            <span>{isFlipped ? 'Answer Side' : 'Question Side · Tap card to flip'}</span>
          </div>

          {/* Interactive Flip Card */}
          <button
            type="button"
            onClick={() =>
              setIsFlipped((prev) => {
                if (!prev) recordStudyActivity();
                return !prev;
              })
            }
            aria-label={isFlipped ? 'Showing answer, click to show question' : 'Showing question, click to reveal answer'}
            className={`group relative flex min-h-[270px] w-full cursor-pointer flex-col justify-between rounded-2xl border-2 p-6 text-left shadow-xs transition-all sm:p-8 ${
              isFlipped
                ? 'border-[#16A36A] bg-emerald-50/70 dark:border-emerald-500/70 dark:bg-emerald-950/25'
                : 'border-[var(--light-line)] bg-white hover:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  isFlipped
                    ? 'text-[#16A36A] dark:text-emerald-400'
                    : 'text-[var(--navy)] dark:text-[var(--yellow)]'
                }`}
              >
                {isFlipped ? 'Answer' : currentCard.category}
              </span>

              {isMastered && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16A36A] dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Mastered</span>
                </span>
              )}
            </div>

            <div className="my-6">
              {isFlipped ? (
                <>
                  <div className="text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {currentCard.front}
                  </div>
                  <div className="mt-2 font-display text-xl font-extrabold leading-snug text-[var(--navy)] sm:text-2xl dark:text-white">
                    {currentCard.back}
                  </div>
                  {currentCard.hint && (
                    <div className="mt-3 rounded-xl border border-[#16A36A]/25 bg-white/90 px-3.5 py-2.5 text-xs text-[var(--light-text)] dark:border-emerald-500/20 dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
                      <strong>Exam Tip:</strong> {currentCard.hint}
                    </div>
                  )}
                </>
              ) : (
                <h2 className="font-display text-xl font-extrabold leading-snug text-[var(--navy)] sm:text-2xl dark:text-white">
                  {currentCard.front}
                </h2>
              )}
            </div>

            <div className="flex w-full items-center justify-between text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                <Eye className="h-3.5 w-3.5" />
                <span>{isFlipped ? 'Click to see question again' : 'Tap card or press Space to reveal answer'}</span>
              </span>
              <span className="hidden font-mono-num sm:inline">← Prev · Next →</span>
            </div>
          </button>

          {/* Optional Hint Toggle on Question Side */}
          {!isFlipped && currentCard.hint && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--light-line)] bg-white px-4 py-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
              {showHint ? (
                <span className="text-[var(--light-text)] dark:text-[var(--dark-text)]">
                  <strong>Hint:</strong> {currentCard.hint}
                </span>
              ) : (
                <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">Need a small clue first?</span>
              )}
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
              >
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </button>
            </div>
          )}

          {/* Deck Navigation & Mastery Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goToIndex(safeIdx - 1)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-4 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!isMastered) {
                    toggleMasteredFlashcard(currentCard.id);
                    showToast('Marked as mastered!');
                  } else {
                    toggleMasteredFlashcard(currentCard.id);
                  }
                  goToIndex(safeIdx + 1);
                }}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                  isMastered
                    ? 'border border-[#16A36A] bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'bg-[#16A36A] text-white hover:bg-emerald-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isMastered ? 'Mastered (Undo & Next)' : 'Got It! Next'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => goToIndex(safeIdx + 1)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
            >
              <span>Next Card</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Cheat Sheet List View */
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCards.map((card, idx) => {
            const done = state.masteredFlashcards.includes(card.id);
            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      #{idx + 1} · {card.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAudioAutoPlay(false);
                          speakFlashcard(card, false, idx);
                        }}
                        aria-label={`Listen to card ${idx + 1}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--light-soft)] px-2.5 py-1 font-semibold text-[var(--navy)] hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)]"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Listen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMasteredFlashcard(card.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                          done
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-[var(--light-soft)] text-[var(--light-muted)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{done ? 'Mastered' : 'Mark Done'}</span>
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                    {card.front}
                  </h3>
                  <p className="mt-2 rounded-xl bg-[var(--light-bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--light-text)] dark:bg-[var(--dark-bg)] dark:text-emerald-300">
                    {card.back}
                  </p>
                  {card.hint && (
                    <p className="mt-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      <strong>Tip:</strong> {card.hint}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
