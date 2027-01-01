import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LogIn,
  MessageCircle,
  MessageSquarePlus,
  MessagesSquare,
  Pin,
  PinOff,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isFirebaseConfigured } from '../firebase';
import {
  DOUBT_LANGUAGES,
  DOUBT_LIMITS,
  DOUBT_SUBJECTS,
  acceptDoubtReply,
  checkUserUpvoted,
  createDoubt,
  createDoubtReply,
  deleteDoubt,
  deleteDoubtReply,
  fetchDoubtReplies,
  fetchDoubts,
  formatRelativeTime,
  sanitizeHttpUrl,
  setDoubtPinned,
  setDoubtPublished,
  toggleDoubtUpvote,
  type DoubtItem,
  type DoubtLanguage,
  type DoubtReplyItem,
  type DoubtSubject,
} from '../services/doubtsService';

type StatusFilter = 'all' | 'open' | 'solved' | 'pinned';
type SortMode = 'latest' | 'popular' | 'unanswered';

const SUBJECT_STYLES: Record<DoubtSubject, string> = {
  Maths: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  Reasoning: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  'GK / GS': 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  English: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  Bengali: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  Science: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60',
  Computer: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
  'Current Affairs': 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  Other: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700',
};

function parseFriendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Firestore permission denied for /doubts. Please publish the updated firestore.rules file in Firebase Console → Firestore Database → Rules.';
  }
  if (raw.includes('unavailable') || raw.includes('offline')) {
    return 'Network seems offline. Please check your connection and try again.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) return parsed.error;
  } catch {
    // Plain error message
  }
  return raw || 'Something went wrong. Please try again.';
}

export const DoubtsPage: React.FC = () => {
  const { state, authReady, firebaseUser, isAdmin, showToast } = useApp();

  const [doubts, setDoubts] = useState<DoubtItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'All' | DoubtSubject>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [langFilter, setLangFilter] = useState<'All' | DoubtLanguage>('All');
  const [sortMode, setSortMode] = useState<SortMode>('latest');

  // Ask Doubt Modal state
  const [askModalOpen, setAskModalOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftSubject, setDraftSubject] = useState<DoubtSubject>('Maths');
  const [draftExamTag, setDraftExamTag] = useState('');
  const [draftLanguage, setDraftLanguage] = useState<DoubtLanguage>('Bengali');
  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [submittingDoubt, setSubmittingDoubt] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  // Selected Doubt Thread Drawer
  const [selectedDoubtId, setSelectedDoubtId] = useState<string | null>(null);
  const [replies, setReplies] = useState<DoubtReplyItem[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesError, setRepliesError] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replyImageUrl, setReplyImageUrl] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [hasUpvotedSelected, setHasUpvotedSelected] = useState(false);
  const [upvotingId, setUpvotingId] = useState<string | null>(null);
  const [confirmDeleteDoubtId, setConfirmDeleteDoubtId] = useState<string | null>(null);
  const [confirmDeleteReplyId, setConfirmDeleteReplyId] = useState<string | null>(null);
  const [mutatingAction, setMutatingAction] = useState(false);

  const selectedDoubt = useMemo(
    () => doubts.find((d) => d.id === selectedDoubtId) ?? null,
    [doubts, selectedDoubtId]
  );

  const loadDoubtsList = useCallback(async () => {
    if (!authReady) return;
    if (!isFirebaseConfigured) {
      setLoading(false);
      setLoadError('Database is not configured in this environment.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const items = await fetchDoubts({ includeHidden: isAdmin });
      setDoubts(items);
    } catch (err) {
      setLoadError(parseFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [authReady, isAdmin]);

  useEffect(() => {
    void loadDoubtsList();
  }, [loadDoubtsList]);

  useEffect(() => {
    if (!selectedDoubtId || !isFirebaseConfigured) {
      setReplies([]);
      setHasUpvotedSelected(false);
      return;
    }
    let cancelled = false;
    setRepliesLoading(true);
    setRepliesError(null);
    setConfirmDeleteDoubtId(null);
    setConfirmDeleteReplyId(null);

    Promise.all([
      fetchDoubtReplies(selectedDoubtId),
      firebaseUser ? checkUserUpvoted(selectedDoubtId, firebaseUser.uid) : Promise.resolve(false),
    ])
      .then(([loadedReplies, upvoted]) => {
        if (cancelled) return;
        setReplies(loadedReplies);
        setHasUpvotedSelected(upvoted);
      })
      .catch((err) => {
        if (cancelled) return;
        setRepliesError(parseFriendlyError(err));
      })
      .finally(() => {
        if (!cancelled) setRepliesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDoubtId, firebaseUser]);

  // Close drawer/modal on Escape and lock background body scroll while open
  useEffect(() => {
    if (!askModalOpen && !selectedDoubtId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (askModalOpen) setAskModalOpen(false);
        else if (selectedDoubtId) setSelectedDoubtId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [askModalOpen, selectedDoubtId]);

  const stats = useMemo(() => {
    const visible = doubts.filter((d) => d.published || isAdmin);
    return {
      total: visible.length,
      open: visible.filter((d) => d.status === 'open').length,
      solved: visible.filter((d) => d.status === 'solved').length,
      pinned: visible.filter((d) => d.pinned).length,
    };
  }, [doubts, isAdmin]);

  const filteredDoubts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = doubts.filter((d) => {
      if (!d.published && !isAdmin) return false;
      if (subjectFilter !== 'All' && d.subject !== subjectFilter) return false;
      if (langFilter !== 'All' && d.language !== langFilter) return false;
      if (statusFilter === 'open' && d.status !== 'open') return false;
      if (statusFilter === 'solved' && d.status !== 'solved') return false;
      if (statusFilter === 'pinned' && !d.pinned) return false;
      if (q) {
        const hay = `${d.title} ${d.body} ${d.subject} ${d.examTag} ${d.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      // Pinned always float to top
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortMode === 'popular') {
        if (b.upvoteCount !== a.upvoteCount) return b.upvoteCount - a.upvoteCount;
        return b.replyCount - a.replyCount;
      }
      if (sortMode === 'unanswered') {
        if ((a.replyCount === 0) !== (b.replyCount === 0)) return a.replyCount === 0 ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      }
      return b.createdAtMs - a.createdAtMs;
    });
  }, [doubts, isAdmin, subjectFilter, langFilter, statusFilter, searchQuery, sortMode]);

  const orderedReplies = useMemo(() => {
    return [...replies].sort((a, b) => {
      if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
      return a.createdAtMs - b.createdAtMs;
    });
  }, [replies]);

  const resetAskForm = () => {
    setDraftTitle('');
    setDraftBody('');
    setDraftSubject('Maths');
    setDraftExamTag('');
    setDraftLanguage('Bengali');
    setDraftImageUrl('');
    setAskError(null);
  };

  const handleOpenAskModal = () => {
    if (!firebaseUser) {
      showToast('Please sign in first to post a doubt.');
      return;
    }
    resetAskForm();
    setAskModalOpen(true);
  };

  const handleCreateDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setAskError('Please sign in to post a doubt.');
      return;
    }
    const cleanTitle = draftTitle.trim();
    const cleanBody = draftBody.trim();
    const cleanImg = draftImageUrl.trim();

    if (cleanTitle.length < DOUBT_LIMITS.TITLE_MIN) {
      setAskError(`Title must be at least ${DOUBT_LIMITS.TITLE_MIN} characters.`);
      return;
    }
    if (cleanBody.length < DOUBT_LIMITS.BODY_MIN) {
      setAskError(`Please explain your doubt in at least ${DOUBT_LIMITS.BODY_MIN} characters.`);
      return;
    }
    if (cleanImg && !sanitizeHttpUrl(cleanImg)) {
      setAskError('Image URL must start with https:// or http://');
      return;
    }

    setSubmittingDoubt(true);
    setAskError(null);
    try {
      const displayName = state.profile.name || firebaseUser.displayName || 'Student';
      const created = await createDoubt({
        authorUid: firebaseUser.uid,
        authorName: displayName,
        authorRole: isAdmin ? 'admin' : 'student',
        subject: draftSubject,
        examTag: draftExamTag,
        language: draftLanguage,
        title: cleanTitle,
        body: cleanBody,
        imageUrl: cleanImg,
      });
      setDoubts((prev) => [created, ...prev]);
      setAskModalOpen(false);
      resetAskForm();
      setSelectedDoubtId(created.id);
      showToast('Your doubt has been posted!');
    } catch (err) {
      setAskError(parseFriendlyError(err));
    } finally {
      setSubmittingDoubt(false);
    }
  };

  const handleCreateReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoubt || !firebaseUser) return;
    const cleanBody = replyBody.trim();
    const cleanImg = replyImageUrl.trim();
    if (cleanBody.length < DOUBT_LIMITS.REPLY_MIN) {
      showToast(`Answer must be at least ${DOUBT_LIMITS.REPLY_MIN} characters.`);
      return;
    }
    if (cleanImg && !sanitizeHttpUrl(cleanImg)) {
      showToast('Image URL must start with https:// or http://');
      return;
    }
    setSubmittingReply(true);
    try {
      const displayName = state.profile.name || firebaseUser.displayName || 'Student';
      const created = await createDoubtReply({
        doubtId: selectedDoubt.id,
        currentReplyCount: selectedDoubt.replyCount,
        authorUid: firebaseUser.uid,
        authorName: displayName,
        authorRole: isAdmin ? 'admin' : 'student',
        body: cleanBody,
        imageUrl: cleanImg,
      });
      setReplies((prev) => [...prev, created]);
      setDoubts((prev) =>
        prev.map((d) =>
          d.id === selectedDoubt.id
            ? { ...d, replyCount: d.replyCount + 1, lastReplyId: created.id, updatedAtMs: Date.now() }
            : d
        )
      );
      setReplyBody('');
      setReplyImageUrl('');
      showToast('Answer posted!');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleToggleUpvote = async (doubt: DoubtItem) => {
    if (!firebaseUser) {
      showToast('Sign in to mark a doubt as helpful.');
      return;
    }
    if (upvotingId) return;
    setUpvotingId(doubt.id);
    try {
      const result = await toggleDoubtUpvote(doubt.id, firebaseUser.uid);
      setDoubts((prev) =>
        prev.map((d) => (d.id === doubt.id ? { ...d, upvoteCount: result.nextCount } : d))
      );
      if (selectedDoubtId === doubt.id) {
        setHasUpvotedSelected(result.upvoted);
      }
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setUpvotingId(null);
    }
  };

  const handleAcceptReply = async (reply: DoubtReplyItem) => {
    if (!selectedDoubt || !firebaseUser) return;
    const canAccept = isAdmin || selectedDoubt.authorUid === firebaseUser.uid;
    if (!canAccept) return;

    setMutatingAction(true);
    try {
      const unaccepting = selectedDoubt.acceptedReplyId === reply.id;
      await acceptDoubtReply(selectedDoubt.id, reply.id, selectedDoubt.acceptedReplyId);
      setReplies((prev) =>
        prev.map((r) => ({
          ...r,
          isAccepted: unaccepting ? false : r.id === reply.id,
        }))
      );
      setDoubts((prev) =>
        prev.map((d) =>
          d.id === selectedDoubt.id
            ? {
                ...d,
                status: unaccepting ? 'open' : 'solved',
                acceptedReplyId: unaccepting ? '' : reply.id,
                updatedAtMs: Date.now(),
              }
            : d
        )
      );
      showToast(unaccepting ? 'Best answer unpinned.' : 'Best answer pinned & marked Solved!');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setMutatingAction(false);
    }
  };

  const handleDeleteReply = async (reply: DoubtReplyItem) => {
    if (!selectedDoubt || !firebaseUser) return;
    setMutatingAction(true);
    try {
      const { nextReplyCount } = await deleteDoubtReply(
        selectedDoubt.id,
        reply.id,
        reply.isAccepted
      );
      setReplies((prev) => prev.filter((r) => r.id !== reply.id));
      setDoubts((prev) =>
        prev.map((d) =>
          d.id === selectedDoubt.id
            ? {
                ...d,
                replyCount: nextReplyCount,
                lastReplyId: reply.id,
                status: reply.isAccepted ? 'open' : d.status,
                acceptedReplyId: reply.isAccepted ? '' : d.acceptedReplyId,
                updatedAtMs: Date.now(),
              }
            : d
        )
      );
      setConfirmDeleteReplyId(null);
      showToast('Answer removed.');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setMutatingAction(false);
    }
  };

  const handleDeleteDoubt = async (doubt: DoubtItem) => {
    setMutatingAction(true);
    try {
      await deleteDoubt(doubt.id);
      setDoubts((prev) => prev.filter((d) => d.id !== doubt.id));
      if (selectedDoubtId === doubt.id) setSelectedDoubtId(null);
      setConfirmDeleteDoubtId(null);
      showToast('Doubt deleted.');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setMutatingAction(false);
    }
  };

  const handleTogglePin = async (doubt: DoubtItem) => {
    if (!isAdmin) return;
    setMutatingAction(true);
    try {
      await setDoubtPinned(doubt.id, !doubt.pinned);
      setDoubts((prev) =>
        prev.map((d) => (d.id === doubt.id ? { ...d, pinned: !doubt.pinned } : d))
      );
      showToast(!doubt.pinned ? 'Doubt pinned to top.' : 'Doubt unpinned.');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setMutatingAction(false);
    }
  };

  const handleTogglePublished = async (doubt: DoubtItem) => {
    if (!isAdmin) return;
    setMutatingAction(true);
    try {
      await setDoubtPublished(doubt.id, !doubt.published);
      setDoubts((prev) =>
        prev.map((d) => (d.id === doubt.id ? { ...d, published: !doubt.published } : d))
      );
      showToast(!doubt.published ? 'Doubt restored publicly.' : 'Doubt hidden from public feed.');
    } catch (err) {
      showToast(parseFriendlyError(err));
    } finally {
      setMutatingAction(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-24 pt-6 sm:px-6 lg:pb-16 lg:pt-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#DCE8FA] bg-[linear-gradient(135deg,#06285C_0%,#0B439E_55%,#0B63F6_100%)] p-6 text-white shadow-[0_18px_48px_rgba(6,40,92,0.16)] sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#FFC928]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-sky-300/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-bold tracking-wide text-[#FFC928] uppercase backdrop-blur-sm">
              <MessagesSquare className="h-3.5 w-3.5" />
              Community Q&amp;A Wall
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
              Ask Doubts, Solve Together
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#DDEAFE] sm:text-[15px]">
              Post tough Maths, Reasoning, GK or exam questions in English, বাংলা or हिन्दी. Get
              peer answers and pin the best solution for everyone.
            </p>

            {/* Quick Stats */}
            <div className="mt-5 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-center backdrop-blur-sm sm:px-3.5 sm:text-left">
                <div className="text-lg font-extrabold leading-none text-white">{stats.total}</div>
                <div className="mt-1 text-[10px] font-medium text-[#CFE2FF] sm:text-[11px]">
                  Total Doubts
                </div>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-center backdrop-blur-sm sm:px-3.5 sm:text-left">
                <div className="text-lg font-extrabold leading-none text-[#FFC928]">{stats.open}</div>
                <div className="mt-1 text-[10px] font-medium text-[#CFE2FF] sm:text-[11px]">
                  Needs Answer
                </div>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-center backdrop-blur-sm sm:px-3.5 sm:text-left">
                <div className="text-lg font-extrabold leading-none text-emerald-300">
                  {stats.solved}
                </div>
                <div className="mt-1 text-[10px] font-medium text-[#CFE2FF] sm:text-[11px]">
                  Solved
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {firebaseUser ? (
              <button
                type="button"
                onClick={handleOpenAskModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFC928] px-5 py-3 text-sm font-extrabold text-[#06285C] shadow-lg shadow-black/20 transition hover:bg-[#FFD452] active:scale-[0.98]"
              >
                <MessageSquarePlus className="h-4.5 w-4.5" />
                Ask a Doubt
              </button>
            ) : (
              <Link
                to="/account"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFC928] px-5 py-3 text-sm font-extrabold text-[#06285C] shadow-lg shadow-black/20 transition hover:bg-[#FFD452]"
              >
                <LogIn className="h-4.5 w-4.5" />
                Sign in to Ask
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadDoubtsList()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="mt-6 rounded-2xl border border-[#DCE8FA] bg-white p-4 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doubts by topic, exam (SSC, WBCS, Rail), or keyword..."
              className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/15 dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by language"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as 'All' | DoubtLanguage)}
              className="rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-slate-200"
            >
              <option value="All">All Languages</option>
              {DOUBT_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l === 'Bengali' ? 'বাংলা (Bengali)' : l === 'Hindi' ? 'हिन्दी (Hindi)' : 'English'}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort doubts"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-slate-200"
            >
              <option value="latest">Newest First</option>
              <option value="popular">Most Helpful</option>
              <option value="unanswered">Unanswered First</option>
            </select>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAF3FF] pt-3.5 dark:border-[var(--dark-line)]">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: `All (${stats.total})` },
                { key: 'open', label: `Open (${stats.open})` },
                { key: 'solved', label: `Solved (${stats.solved})` },
                { key: 'pinned', label: `Pinned (${stats.pinned})` },
              ] as { key: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === tab.key
                    ? 'bg-[#06285C] text-white shadow-xs dark:bg-[#0B63F6]'
                    : 'bg-[#F1F6FE] text-slate-600 hover:bg-[#E2EEFD] dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Subject Dropdown/Chips */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('All')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                subjectFilter === 'All'
                  ? 'border-[#0B63F6] bg-[#EAF3FF] text-[#06285C] dark:bg-[#0B63F6]/20 dark:text-sky-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-slate-900/40 dark:text-slate-300'
              }`}
            >
              All Subjects
            </button>
            {DOUBT_SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  subjectFilter === subj
                    ? 'border-[#0B63F6] bg-[#EAF3FF] text-[#06285C] dark:bg-[#0B63F6]/20 dark:text-sky-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-slate-900/40 dark:text-slate-300'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Error State */}
      {loadError && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="flex-1">
            <div className="font-bold">Could not load community doubts</div>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadDoubtsList()}
            className="rounded-lg bg-amber-200/70 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-900/60 dark:text-amber-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Feed Content */}
      <section className="mt-6">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-[#DCE8FA] bg-white p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <div className="flex gap-2">
                  <div className="h-5 w-20 rounded-md bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-14 rounded-md bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-4 h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2.5 h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="mt-2 h-3.5 w-2/3 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            ))}
          </div>
        ) : filteredDoubts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#C7DCF8] bg-[#F8FBFF] px-6 py-14 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#0B63F6] dark:bg-blue-950/60 dark:text-sky-300">
              <MessagesSquare className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#06285C] dark:text-white">
              No doubts found
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {doubts.length === 0
                ? 'Be the first student to post a question and start the discussion!'
                : 'Try clearing your search or choosing a different subject filter.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {(subjectFilter !== 'All' || statusFilter !== 'all' || langFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSubjectFilter('All');
                    setStatusFilter('all');
                    setLangFilter('All');
                    setSearchQuery('');
                  }}
                  className="rounded-xl border border-[#DCE8FA] bg-white px-4 py-2.5 text-sm font-bold text-[#06285C] hover:bg-[#F1F6FE] dark:border-[var(--dark-line)] dark:bg-slate-800 dark:text-white"
                >
                  Clear Filters
                </button>
              )}
              {firebaseUser ? (
                <button
                  type="button"
                  onClick={handleOpenAskModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#06285C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B439E]"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Ask a Doubt
                </button>
              ) : (
                <Link
                  to="/account"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#06285C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B439E]"
                >
                  <LogIn className="h-4 w-4" />
                  Sign in to Ask
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredDoubts.map((doubt) => (
              <article
                key={doubt.id}
                onClick={() => setSelectedDoubtId(doubt.id)}
                className={`group flex cursor-pointer flex-col rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#9EC2F8] hover:shadow-[0_12px_30px_rgba(11,99,246,0.09)] dark:bg-[var(--dark-surface)] ${
                  doubt.pinned
                    ? 'border-[#FFC928] ring-1 ring-[#FFC928]/40'
                    : !doubt.published
                    ? 'border-rose-300 opacity-75 dark:border-rose-800'
                    : 'border-[#DCE8FA] dark:border-[var(--dark-line)]'
                }`}
              >
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {doubt.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FFC928]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#7D5300] dark:text-[#FFC928]">
                      <Pin className="h-3 w-3" />
                      Pinned
                    </span>
                  )}
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${SUBJECT_STYLES[doubt.subject]}`}
                  >
                    {doubt.subject}
                  </span>
                  {doubt.status === 'solved' ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Solved
                    </span>
                  ) : (
                    <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                      Open
                    </span>
                  )}
                  {doubt.examTag && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {doubt.examTag}
                    </span>
                  )}
                  {!doubt.published && (
                    <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      Hidden
                    </span>
                  )}
                  <span className="ml-auto text-[11px] font-medium text-slate-400">
                    {doubt.language}
                  </span>
                </div>

                {/* Title & Snippet */}
                <h3 className="mt-3 line-clamp-2 text-[16px] font-extrabold leading-snug text-[#06285C] transition group-hover:text-[#0B63F6] dark:text-white dark:group-hover:text-sky-300">
                  {doubt.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {doubt.body}
                </p>

                {doubt.imageUrl && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B63F6] dark:text-sky-300">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Includes image attachment
                  </div>
                )}

                {/* Footer */}
                <div className="mt-4 flex items-center justify-between border-t border-[#F1F6FE] pt-3 text-xs dark:border-[var(--dark-line)]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-bold text-slate-700 dark:text-slate-200">
                      {doubt.authorName}
                    </span>
                    {doubt.authorRole === 'admin' && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#06285C] px-1.5 py-0.5 text-[10px] font-bold text-[#FFC928]">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        Admin
                      </span>
                    )}
                    <span className="inline-flex shrink-0 items-center gap-1 text-slate-400">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(doubt.createdAtMs)}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleUpvote(doubt);
                      }}
                      disabled={upvotingId === doubt.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F1F6FE] px-2.5 py-1 text-xs font-bold text-[#06285C] transition hover:bg-[#DCEAFE] dark:bg-slate-800 dark:text-sky-200"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {doubt.upvoteCount}
                    </button>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300">
                      <MessageCircle className="h-3.5 w-3.5 text-[#0B63F6]" />
                      {doubt.replyCount}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Ask a Doubt Modal (portaled above header & mobile bottom nav) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {askModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[90] flex items-end justify-center bg-[#06285C]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
                onClick={() => !submittingDoubt && setAskModalOpen(false)}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="ask-doubt-modal-title"
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 18, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#DCE8FA] bg-white shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] sm:max-h-[88vh] sm:rounded-3xl"
                >
                  {/* Pinned Modal Header */}
                  <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#EAF1FC] px-5 py-4 dark:border-[var(--dark-line)] sm:px-6">
                    <div>
                      <h2
                        id="ask-doubt-modal-title"
                        className="text-lg font-extrabold text-[#06285C] dark:text-white sm:text-xl"
                      >
                        Post a New Doubt
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Write clearly so fellow students and mentors can answer accurately.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close modal"
                      disabled={submittingDoubt}
                      onClick={() => setAskModalOpen(false)}
                      className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Scrollable Form Body */}
                  <form
                    id="ask-doubt-form"
                    onSubmit={handleCreateDoubt}
                    className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6"
                  >
                    <div>
                      <label className="mb-1 flex justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span>Question Title *</span>
                        <span className="font-medium text-slate-400">
                          {draftTitle.length}/{DOUBT_LIMITS.TITLE_MAX}
                        </span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={DOUBT_LIMITS.TITLE_MAX}
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        placeholder="e.g. How to solve compound interest difference for 3 years quickly?"
                        className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/15 dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                          Subject *
                        </label>
                        <select
                          value={draftSubject}
                          onChange={(e) => setDraftSubject(e.target.value as DoubtSubject)}
                          className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2.5 text-base text-slate-900 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                        >
                          {DOUBT_SUBJECTS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                          Language *
                        </label>
                        <select
                          value={draftLanguage}
                          onChange={(e) => setDraftLanguage(e.target.value as DoubtLanguage)}
                          className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2.5 text-base text-slate-900 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                        >
                          {DOUBT_LANGUAGES.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                          Exam Tag (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={DOUBT_LIMITS.EXAM_TAG_MAX}
                          value={draftExamTag}
                          onChange={(e) => setDraftExamTag(e.target.value)}
                          placeholder="e.g. SSC CGL, WBCS"
                          className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span>Detailed Question *</span>
                        <span className="font-medium text-slate-400">
                          {draftBody.length}/{DOUBT_LIMITS.BODY_MAX}
                        </span>
                      </label>
                      <textarea
                        rows={4}
                        required
                        maxLength={DOUBT_LIMITS.BODY_MAX}
                        value={draftBody}
                        onChange={(e) => setDraftBody(e.target.value)}
                        placeholder="Write the full question, options, or the step where you got stuck..."
                        className="w-full resize-none rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3.5 py-2.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/15 dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                        Reference Image URL (optional)
                      </label>
                      <input
                        type="url"
                        maxLength={DOUBT_LIMITS.IMAGE_URL_MAX}
                        value={draftImageUrl}
                        onChange={(e) => setDraftImageUrl(e.target.value)}
                        placeholder="https://example.com/question-photo.jpg"
                        className="w-full rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                      />
                    </div>
                  </form>

                  {/* Pinned Modal Footer */}
                  <div className="shrink-0 space-y-2.5 border-t border-[#EAF1FC] bg-white px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] sm:px-6 sm:pb-4">
                    {askError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                        {askError}
                      </div>
                    )}
                    <div className="flex items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAskModalOpen(false)}
                        disabled={submittingDoubt}
                        className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        form="ask-doubt-form"
                        disabled={submittingDoubt}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#06285C] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0B63F6] disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" />
                        {submittingDoubt ? 'Posting…' : 'Post Doubt'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Thread Detail Drawer (portaled above header & mobile bottom nav) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedDoubt && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[90] flex justify-end bg-[#06285C]/60 backdrop-blur-xs"
                onClick={() => setSelectedDoubtId(null)}
              >
                <motion.aside
                  role="dialog"
                  aria-modal="true"
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex h-[100dvh] w-full max-w-2xl flex-col bg-[#F8FBFF] shadow-2xl dark:bg-[var(--dark-bg)]"
                >
                  {/* Drawer Header */}
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCE8FA] bg-white px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${SUBJECT_STYLES[selectedDoubt.subject]}`}
                      >
                    {selectedDoubt.subject}
                  </span>
                  {selectedDoubt.status === 'solved' ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Solved
                    </span>
                  ) : (
                    <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                      Open
                    </span>
                  )}
                  <span className="text-xs font-medium text-slate-400">
                    {selectedDoubt.language}
                  </span>
                </div>

                <button
                  type="button"
                  aria-label="Close thread"
                  onClick={() => setSelectedDoubtId(null)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Thread Body */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
                {/* Original Question Card */}
                <div className="rounded-2xl border border-[#DCE8FA] bg-white p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                  <h2 className="text-lg font-extrabold leading-snug text-[#06285C] dark:text-white sm:text-xl">
                    {selectedDoubt.title}
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {selectedDoubt.authorName}
                    </span>
                    {selectedDoubt.authorRole === 'admin' && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#06285C] px-1.5 py-0.5 text-[10px] font-bold text-[#FFC928]">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        Admin
                      </span>
                    )}
                    <span>•</span>
                    <span>{formatRelativeTime(selectedDoubt.createdAtMs)}</span>
                    {selectedDoubt.examTag && (
                      <>
                        <span>•</span>
                        <span className="font-semibold text-[#0B63F6] dark:text-sky-300">
                          {selectedDoubt.examTag}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {selectedDoubt.body}
                  </p>

                  {selectedDoubt.imageUrl && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE8FA] bg-slate-50 dark:border-[var(--dark-line)] dark:bg-slate-900">
                      <img
                        src={selectedDoubt.imageUrl}
                        alt="Attached question reference"
                        loading="lazy"
                        className="max-h-72 w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Doubt Actions Bar */}
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1F6FE] pt-3.5 dark:border-[var(--dark-line)]">
                    <button
                      type="button"
                      onClick={() => void handleToggleUpvote(selectedDoubt)}
                      disabled={upvotingId === selectedDoubt.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        hasUpvotedSelected
                          ? 'bg-[#0B63F6] text-white'
                          : 'bg-[#EAF3FF] text-[#06285C] hover:bg-[#D8E9FE] dark:bg-slate-800 dark:text-sky-200'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Helpful ({selectedDoubt.upvoteCount})
                    </button>

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          disabled={mutatingAction}
                          onClick={() => void handleTogglePin(selectedDoubt)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200"
                        >
                          {selectedDoubt.pinned ? (
                            <>
                              <PinOff className="h-3.5 w-3.5" /> Unpin
                            </>
                          ) : (
                            <>
                              <Pin className="h-3.5 w-3.5" /> Pin
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={mutatingAction}
                          onClick={() => void handleTogglePublished(selectedDoubt)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-slate-800 dark:text-slate-200"
                        >
                          {selectedDoubt.published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Show
                            </>
                          )}
                        </button>
                      </>
                    )}

                    {firebaseUser &&
                      (isAdmin || selectedDoubt.authorUid === firebaseUser.uid) && (
                        <div className="ml-auto flex items-center gap-2">
                          {confirmDeleteDoubtId === selectedDoubt.id ? (
                            <>
                              <button
                                type="button"
                                disabled={mutatingAction}
                                onClick={() => void handleDeleteDoubt(selectedDoubt)}
                                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDoubtId(null)}
                                className="rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDoubtId(selectedDoubt.id)}
                              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                </div>

                {/* Replies List */}
                <div className="mt-6">
                  <h3 className="text-sm font-extrabold text-[#06285C] dark:text-white">
                    Answers ({replies.length})
                  </h3>

                  {repliesLoading ? (
                    <div className="mt-3 space-y-3">
                      <div className="h-24 animate-pulse rounded-2xl bg-white dark:bg-[var(--dark-surface)]" />
                      <div className="h-20 animate-pulse rounded-2xl bg-white dark:bg-[var(--dark-surface)]" />
                    </div>
                  ) : repliesError ? (
                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                      {repliesError}
                    </div>
                  ) : orderedReplies.length === 0 ? (
                    <div className="mt-3 rounded-2xl border border-dashed border-[#C7DCF8] bg-white p-6 text-center text-sm text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-slate-400">
                      No answers yet. Help out by posting your solution below!
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {orderedReplies.map((reply) => {
                        const canAccept =
                          Boolean(firebaseUser) &&
                          (isAdmin || selectedDoubt.authorUid === firebaseUser?.uid);
                        const canDelete =
                          Boolean(firebaseUser) &&
                          (isAdmin ||
                            reply.authorUid === firebaseUser?.uid ||
                            selectedDoubt.authorUid === firebaseUser?.uid);

                        return (
                          <div
                            key={reply.id}
                            className={`rounded-2xl border p-4 ${
                              reply.isAccepted
                                ? 'border-emerald-300 bg-emerald-50/70 shadow-xs dark:border-emerald-700/70 dark:bg-emerald-950/25'
                                : 'border-[#DCE8FA] bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-bold text-[#06285C] dark:text-white">
                                  {reply.authorName}
                                </span>
                                {reply.authorRole === 'admin' && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-[#06285C] px-1.5 py-0.5 text-[10px] font-bold text-[#FFC928]">
                                    <ShieldCheck className="h-2.5 w-2.5" />
                                    Admin
                                  </span>
                                )}
                                <span className="text-slate-400">
                                  {formatRelativeTime(reply.createdAtMs)}
                                </span>
                              </div>

                              {reply.isAccepted && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Best Answer
                                </span>
                              )}
                            </div>

                            <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                              {reply.body}
                            </p>

                            {reply.imageUrl && (
                              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-slate-900">
                                <img
                                  src={reply.imageUrl}
                                  alt="Answer attachment"
                                  loading="lazy"
                                  className="max-h-60 w-full object-contain"
                                />
                              </div>
                            )}

                            {(canAccept || canDelete) && (
                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5 dark:border-[var(--dark-line)]">
                                {canAccept && (
                                  <button
                                    type="button"
                                    disabled={mutatingAction}
                                    onClick={() => void handleAcceptReply(reply)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                      reply.isAccepted
                                        ? 'bg-emerald-200/70 text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-200'
                                        : 'bg-[#EAF3FF] text-[#06285C] hover:bg-emerald-100 hover:text-emerald-800 dark:bg-slate-800 dark:text-sky-200'
                                    }`}
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    {reply.isAccepted ? 'Unpin Best' : 'Pin Best Answer'}
                                  </button>
                                )}

                                {canDelete && (
                                  <div className="ml-auto flex items-center gap-1.5">
                                    {confirmDeleteReplyId === reply.id ? (
                                      <>
                                        <button
                                          type="button"
                                          disabled={mutatingAction}
                                          onClick={() => void handleDeleteReply(reply)}
                                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                        >
                                          Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteReplyId(null)}
                                          className="rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteReplyId(reply.id)}
                                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                                        aria-label="Delete answer"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Sticky Reply Composer */}
              <div className="shrink-0 border-t border-[#DCE8FA] bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] sm:p-4">
                {firebaseUser ? (
                  <form onSubmit={handleCreateReply} className="space-y-2.5">
                    <textarea
                      rows={2}
                      maxLength={DOUBT_LIMITS.REPLY_MAX}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write your solution or explanation clearly..."
                      className="w-full resize-none rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/15 dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:text-sm"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="url"
                        maxLength={DOUBT_LIMITS.IMAGE_URL_MAX}
                        value={replyImageUrl}
                        onChange={(e) => setReplyImageUrl(e.target.value)}
                        placeholder="Optional image URL (https://...)"
                        className="min-w-0 flex-1 rounded-xl border border-[#DCE8FA] bg-[#F8FBFF] px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-slate-900/60 dark:text-white sm:py-1.5 sm:text-xs"
                      />
                      <button
                        type="submit"
                        disabled={submittingReply || replyBody.trim().length < DOUBT_LIMITS.REPLY_MIN}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#06285C] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0B63F6] disabled:opacity-50 sm:py-2"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {submittingReply ? 'Sending…' : 'Post Answer'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Sign in to share your answer and help fellow aspirants.
                    </p>
                    <Link
                      to="/account"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#06285C] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0B63F6]"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Sign in
                    </Link>
                  </div>
                )}
              </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
