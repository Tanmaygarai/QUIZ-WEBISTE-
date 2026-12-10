import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Map as MapIcon,
  Newspaper,
  Search,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CHEATSHEET_ITEMS } from '../data/cheatsheetsData';
import { isTestLockedBySchedule } from './MegaMockBanner';

type SearchTabKey =
  | 'all'
  | 'tests'
  | 'materials'
  | 'videos'
  | 'affairs'
  | 'jobs'
  | 'examsCourses'
  | 'studyTools';

interface SearchEntry {
  id: string;
  tab: Exclude<SearchTabKey, 'all'>;
  kindLabel: string;
  title: string;
  subtitle: string;
  meta?: string;
  to: string;
  searchBlob: string;
}

const RECENT_SEARCHES_KEY = 'tg_recent_searches_v1';
const POPULAR_SEARCHES = ['SSC CGL', 'WBCS', 'Computer', 'Current Affairs', 'Polity', 'Railway'];

function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 6);
  } catch {
    return [];
  }
}

function writeRecentSearches(items: string[]): void {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(items.slice(0, 6)));
  } catch {
    // Ignore storage errors
  }
}

function scoreMatch(entry: SearchEntry, tokens: string[], fullQuery: string): number {
  const titleLower = entry.title.toLowerCase();
  const subLower = entry.subtitle.toLowerCase();
  const allMatch = tokens.every(
    (tok) => titleLower.includes(tok) || subLower.includes(tok) || entry.searchBlob.includes(tok)
  );
  if (!allMatch) return 0;

  let score = 10;
  if (titleLower === fullQuery) score += 100;
  else if (titleLower.startsWith(fullQuery)) score += 60;
  else if (titleLower.includes(fullQuery)) score += 40;
  else if (tokens.every((tok) => titleLower.includes(tok))) score += 25;
  return score;
}

const HighlightMatch: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return <>{text}</>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);
  return (
    <>
      {before}
      <mark className="rounded bg-[var(--yellow)]/40 px-0.5 font-bold text-inherit dark:bg-[var(--yellow)]/30">
        {match}
      </mark>
      {after}
    </>
  );
};

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const { state, t, examCategories } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTabKey>('all');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab('all');
    setHighlightedIndex(0);
    setRecentSearches(readRecentSearches());
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const entries: SearchEntry[] = [];
    const nowMs = Date.now();

    // 1. Tests & Quizzes
    state.tests
      .filter((tst) => tst.published !== false)
      .forEach((tst) => {
        const locked = isTestLockedBySchedule(tst, nowMs);
        const qCount = tst.questionLimit ?? tst.questionCount ?? tst.questionIds?.length ?? 0;
        const examText = (tst.examIds || []).join(', ');
        entries.push({
          id: `test_${tst.id}`,
          tab: 'tests',
          kindLabel: tst.type,
          title: tst.name,
          subtitle: [
            qCount > 0 ? `${qCount} Qs` : '',
            `${tst.minutes} min`,
            examText ? examText.toUpperCase() : '',
          ]
            .filter(Boolean)
            .join(' · '),
          meta: tst.isMegaMock ? 'Mega Live' : undefined,
          to: locked
            ? `/tests?type=${encodeURIComponent(tst.type)}&q=${encodeURIComponent(tst.name)}`
            : `/tests?start=${encodeURIComponent(tst.id)}`,
          searchBlob: `${tst.name} ${tst.type} ${tst.note || ''} ${examText} ${tst.subjectKeys.join(' ')}`.toLowerCase(),
        });
      });

    // 2. Study Materials (PDFs & Notes)
    state.materials
      .filter((mat) => mat.published !== false)
      .forEach((mat) => {
        const hasPdf = Boolean(
          mat.pdfUrl || mat.pdfDataUrl || (mat.pdfChunkCount && mat.pdfChunkCount > 0)
        );
        entries.push({
          id: `mat_${mat.id}`,
          tab: 'materials',
          kindLabel: hasPdf ? 'PDF Note' : t.nav.materials,
          title: mat.title,
          subtitle: `${mat.subject}${mat.pages ? ` · ${mat.pages} pages` : ''}`,
          meta: mat.subject,
          to: hasPdf
            ? `/materials?mat=${encodeURIComponent(mat.id)}`
            : `/materials?q=${encodeURIComponent(mat.title)}`,
          searchBlob: `${mat.title} ${mat.subject} ${mat.summary} ${mat.fileName || ''}`.toLowerCase(),
        });
      });

    // 3. Videos
    state.videos
      .filter((v) => v.published && v.youtubeVideoId)
      .forEach((v) => {
        entries.push({
          id: `vid_${v.id}`,
          tab: 'videos',
          kindLabel: t.nav.videos,
          title: v.title,
          subtitle: [v.category, v.duration, v.tags.slice(0, 2).join(', ')].filter(Boolean).join(' · '),
          meta: v.duration || undefined,
          to: `/videos?v=${encodeURIComponent(v.id)}`,
          searchBlob: `${v.title} ${v.category} ${v.tags.join(' ')} ${v.description || ''}`.toLowerCase(),
        });
      });

    // 4. Current Affairs
    state.affairs
      .filter((a) => a.published !== false)
      .forEach((a) => {
        entries.push({
          id: `aff_${a.id}`,
          tab: 'affairs',
          kindLabel: `${a.period} CA`,
          title: a.title,
          subtitle: `${a.category} · ${a.date}`,
          meta: a.period,
          to: `/affairs?q=${encodeURIComponent(a.title)}`,
          searchBlob: `${a.title} ${a.category} ${a.period} ${a.summary} ${a.date}`.toLowerCase(),
        });
      });

    // 5. Job Updates
    state.jobs
      .filter((j) => j.published !== false)
      .forEach((j) => {
        entries.push({
          id: `job_${j.id}`,
          tab: 'jobs',
          kindLabel: j.tab,
          title: j.title,
          subtitle: `${j.organization}${j.deadline ? ` · Last Date: ${j.deadline}` : ''}`,
          meta: j.tab,
          to: `/jobs?q=${encodeURIComponent(j.title)}`,
          searchBlob: `${j.title} ${j.organization} ${j.tab} ${j.eligibility} ${j.deadline}`.toLowerCase(),
        });
      });

    // 6. Exam Categories & Courses
    examCategories.forEach((ex) => {
      entries.push({
        id: `exam_${ex.id}`,
        tab: 'examsCourses',
        kindLabel: t.nav.exams,
        title: ex.name,
        subtitle: `${ex.group} · ${ex.description}`,
        meta: ex.group,
        to: `/exams/${encodeURIComponent(ex.id)}`,
        searchBlob: `${ex.name} ${ex.group} ${ex.description} ${ex.stages.join(' ')}`.toLowerCase(),
      });
    });

    state.courses
      .filter((c) => c.published !== false)
      .forEach((c) => {
        entries.push({
          id: `course_${c.id}`,
          tab: 'examsCourses',
          kindLabel: t.nav.courses,
          title: c.title,
          subtitle: `${c.lessons.length} lessons · ${c.description}`,
          meta: `${c.lessons.length} lessons`,
          to: `/courses/${encodeURIComponent(c.id)}`,
          searchBlob: `${c.title} ${c.description} ${c.lessons.join(' ')}`.toLowerCase(),
        });
      });

    // 7. Flashcards & Cheat-Sheets
    state.flashcards
      .filter((fc) => fc.published !== false)
      .forEach((fc) => {
        entries.push({
          id: `fc_${fc.id}`,
          tab: 'studyTools',
          kindLabel: 'Flashcard',
          title: fc.front,
          subtitle: `${fc.category} · ${fc.back}`,
          meta: fc.category,
          to: `/flashcards?q=${encodeURIComponent(fc.front)}`,
          searchBlob: `${fc.front} ${fc.back} ${fc.category} ${fc.hint || ''}`.toLowerCase(),
        });
      });

    CHEATSHEET_ITEMS.forEach((cs) => {
      entries.push({
        id: `cs_${cs.id}`,
        tab: 'studyTools',
        kindLabel: 'Cheat-Sheet',
        title: cs.title,
        subtitle: `${cs.category} · ${cs.formulaOrFact}`,
        meta: cs.examTags,
        to: `/cheatsheets?q=${encodeURIComponent(cs.title)}`,
        searchBlob: `${cs.title} ${cs.category} ${cs.formulaOrFact} ${cs.exampleOrNote} ${cs.examTags}`.toLowerCase(),
      });
    });

    entries.push({
      id: 'tool_india_map_atlas',
      tab: 'studyTools',
      kindLabel: 'Study Tool',
      title: 'India Map & Interactive State GK Atlas',
      subtitle: 'All 28 States & 8 Union Territories · Capitals, Literacy, Rivers, Compare & Quiz',
      meta: 'Geography & Static GK',
      to: '/india-map',
      searchBlob:
        'india map atlas states union territories capital literacy rivers geography gk static gk compare quiz map quiz',
    });

    return entries;
  }, [state.tests, state.materials, state.videos, state.affairs, state.jobs, state.courses, state.flashcards, examCategories, t.nav]);

  const normalizedQuery = query.trim().toLowerCase();

  const matchedEntries = useMemo(() => {
    if (!normalizedQuery) return [] as SearchEntry[];
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];

    return allEntries
      .map((entry) => ({
        entry,
        score: scoreMatch(entry, tokens, normalizedQuery),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.entry);
  }, [allEntries, normalizedQuery]);

  const tabCounts = useMemo(() => {
    const counts: Record<SearchTabKey, number> = {
      all: matchedEntries.length,
      tests: 0,
      materials: 0,
      videos: 0,
      affairs: 0,
      jobs: 0,
      examsCourses: 0,
      studyTools: 0,
    };
    matchedEntries.forEach((item) => {
      counts[item.tab] += 1;
    });
    return counts;
  }, [matchedEntries]);

  const visibleResults = useMemo(() => {
    const filtered =
      activeTab === 'all'
        ? matchedEntries
        : matchedEntries.filter((item) => item.tab === activeTab);
    return filtered.slice(0, 24);
  }, [matchedEntries, activeTab]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [normalizedQuery, activeTab]);

  const saveRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      writeRecentSearches(next);
      return next;
    });
  }, []);

  const handleSelectEntry = useCallback(
    (entry: SearchEntry) => {
      if (query.trim()) saveRecentSearch(query);
      onClose();
      navigate(entry.to);
    },
    [navigate, onClose, query, saveRecentSearch]
  );

  const handleFallbackSearch = useCallback(() => {
    const clean = query.trim();
    if (!clean) return;
    saveRecentSearch(clean);
    onClose();
    navigate(`/tests?q=${encodeURIComponent(clean)}`);
  }, [navigate, onClose, query, saveRecentSearch]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (!normalizedQuery) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (visibleResults.length ? (prev + 1) % visibleResults.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          visibleResults.length ? (prev - 1 + visibleResults.length) % visibleResults.length : 0
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const picked = visibleResults[highlightedIndex];
        if (picked) {
          handleSelectEntry(picked);
        } else {
          handleFallbackSearch();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, normalizedQuery, visibleResults, highlightedIndex, handleSelectEntry, handleFallbackSearch]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(`[data-search-idx="${highlightedIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  const tabs: Array<{ key: SearchTabKey; label: string }> = [
    { key: 'all', label: t.globalSearch.tabs.all },
    { key: 'tests', label: t.globalSearch.tabs.tests },
    { key: 'materials', label: t.globalSearch.tabs.materials },
    { key: 'videos', label: t.globalSearch.tabs.videos },
    { key: 'affairs', label: t.globalSearch.tabs.affairs },
    { key: 'jobs', label: t.globalSearch.tabs.jobs },
    { key: 'examsCourses', label: t.globalSearch.tabs.examsCourses },
    { key: 'studyTools', label: t.globalSearch.tabs.studyTools },
  ];

  const quickSections = [
    { label: t.nav.mockTests, to: '/tests?type=Mock+Test', icon: ClipboardList },
    { label: t.nav.materials, to: '/materials', icon: FileText },
    { label: t.nav.videos, to: '/videos', icon: Video },
    { label: t.nav.affairs, to: '/affairs', icon: Newspaper },
    { label: t.nav.jobs, to: '/jobs', icon: Briefcase },
    { label: t.nav.exams, to: '/exams', icon: BookOpen },
    { label: 'Flashcards', to: '/flashcards', icon: Layers },
    { label: 'Cheat-Sheets', to: '/cheatsheets', icon: Sparkles },
    { label: 'India Map', to: '/india-map', icon: MapIcon },
  ];

  const getEntryIcon = (tab: Exclude<SearchTabKey, 'all'>) => {
    switch (tab) {
      case 'tests':
        return ClipboardList;
      case 'materials':
        return FileText;
      case 'videos':
        return Video;
      case 'affairs':
        return Newspaper;
      case 'jobs':
        return Briefcase;
      case 'examsCourses':
        return GraduationCap;
      case 'studyTools':
        return Sparkles;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-4 sm:p-6 sm:pt-14"
          role="dialog"
          aria-modal="true"
          aria-label={t.common.search}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[var(--dark-bg)]/75 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
          >
        {/* Search Input Header */}
        <div className="flex items-center gap-2 border-b border-[var(--light-line)] px-3.5 py-3 sm:px-4 dark:border-[var(--dark-line)]">
          <Search className="h-5 w-5 shrink-0 text-[var(--navy)] dark:text-[var(--yellow)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.globalSearch.modalPlaceholder}
            aria-label={t.globalSearch.modalPlaceholder}
            className="h-10 w-full bg-transparent text-sm font-medium text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:outline-none sm:text-base dark:text-white dark:placeholder:text-[var(--dark-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="rounded-lg border border-[var(--light-line)] px-2.5 py-1 text-xs font-semibold text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white"
            >
              {t.common.clear}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.nav.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Tabs when searching */}
        {normalizedQuery && (
          <LayoutGroup id="global-search-tabs">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[var(--light-line)] bg-[var(--light-bg)] px-3.5 py-2 sm:px-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              {tabs.map((tab) => {
                const count = tabCounts[tab.key];
                if (tab.key !== 'all' && count === 0) return null;
                const isSelected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      isSelected
                        ? 'border-transparent text-white dark:text-[var(--accent-ink)]'
                        : 'border-[var(--light-line)] bg-white text-[var(--light-muted)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="globalSearchTabPill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-[var(--navy)] dark:bg-[var(--yellow)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    <span className="relative z-10 font-mono-num opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}

        {/* Body */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 sm:p-4">
          {!normalizedQuery ? (
            <div className="space-y-5">
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {t.globalSearch.recentTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        writeRecentSearches([]);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-[var(--yellow)]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{t.globalSearch.clearRecent}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--light-line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--light-text)] transition-colors hover:border-[var(--navy)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:border-[var(--yellow)] dark:hover:text-[var(--yellow)]"
                      >
                        <Clock className="h-3.5 w-3.5 text-[var(--light-muted)] dark:text-[var(--dark-muted)]" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Popular Searches */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.globalSearch.popularTitle}
                </div>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--light-line)] bg-[var(--light-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--navy)] transition-colors hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                    >
                      <Search className="h-3 w-3" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Section Shortcuts */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.globalSearch.quickJumpTitle}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {quickSections.map((sec) => {
                    const Icon = sec.icon;
                    return (
                      <button
                        key={sec.to}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(sec.to);
                        }}
                        className="flex items-center gap-2 rounded-xl border border-[var(--light-line)] bg-white px-3 py-2.5 text-left text-xs font-bold text-[var(--light-text)] transition-colors hover:border-[var(--navy)] hover:bg-[var(--light-bg)] hover:text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:border-[var(--yellow)] dark:hover:text-[var(--yellow)]"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[var(--navy)] dark:text-[var(--yellow)]" />
                        <span className="truncate">{sec.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : visibleResults.length === 0 ? (
            <div className="py-10 text-center">
              <Search className="mx-auto h-9 w-9 text-[var(--light-muted)] opacity-60 dark:text-[var(--dark-muted)]" />
              <div className="mt-3 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                {t.globalSearch.noResultsTitle}
              </div>
              <p className="mx-auto mt-1 max-w-md text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.globalSearch.noResultsSub}
              </p>
              <button
                type="button"
                onClick={handleFallbackSearch}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--yellow-hover)]"
              >
                <span>{t.globalSearch.viewAllResults.replace('{query}', query.trim())}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                <span>
                  {t.globalSearch.resultsCount.replace(
                    '{count}',
                    String(activeTab === 'all' ? matchedEntries.length : tabCounts[activeTab])
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleFallbackSearch}
                  className="font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                >
                  {t.globalSearch.viewAllResults.replace('{query}', query.trim())}
                </button>
              </div>

              {visibleResults.map((entry, idx) => {
                const Icon = getEntryIcon(entry.tab);
                const active = idx === highlightedIndex;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    data-search-idx={idx}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelectEntry(entry)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[var(--navy)] bg-[var(--light-soft)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                        : 'border-transparent bg-white hover:border-[var(--light-line)] hover:bg-[var(--light-bg)] dark:bg-[var(--dark-bg)]/60 dark:hover:border-[var(--dark-line)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          active
                            ? 'bg-[var(--navy)] text-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                            : 'bg-[var(--light-bg)] text-[var(--navy)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[var(--light-text)] dark:text-white">
                          <HighlightMatch text={entry.title} query={query} />
                        </div>
                        <div className="truncate text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          {entry.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-md border border-[var(--light-line)] bg-[var(--light-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]">
                        {entry.kindLabel}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--light-muted)] dark:text-[var(--dark-muted)]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="hidden items-center justify-between border-t border-[var(--light-line)] bg-[var(--light-bg)] px-4 py-2 text-[11px] font-medium text-[var(--light-muted)] sm:flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
          <span>{t.globalSearch.navigateHint}</span>
          <span className="font-mono-num">
            {allEntries.length.toLocaleString()} indexed items
          </span>
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
