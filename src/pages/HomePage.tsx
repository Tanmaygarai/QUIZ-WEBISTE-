import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Download,
  Eye,
  FileText,
  Flame,
  HelpCircle,
  Keyboard,
  Layers,
  Newspaper,
  Play,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoLabel, EmptyState } from '../components/CommonUI';
import { MegaMockBanner } from '../components/MegaMockBanner';
import { MaterialThumbnail } from '../components/MaterialThumbnail';
import { TestCardPracticeRow } from '../components/QuizPracticeStats';
import { YouTubeThumbnail } from '../components/YouTubeMedia';
import { type VideoItem } from '../data/demoData';
import { useWheelScrollRef } from '../utils/useHorizontalWheelScroll';

const VideoPlayerModal = lazy(() =>
  import('../components/YouTubeMedia').then((m) => ({ default: m.VideoPlayerModal }))
);

const STUDENT_STORIES = [
  {
    name: 'Anirban Chatterjee',
    location: 'Kolkata · WBCS & Clerkship Aspirant',
    date: 'Nov 2026',
    quote:
      'Daily Bengali + English mixed quizzes and printable OMR sheet practice helped me cut negative marking mistakes by more than half.',
  },
  {
    name: 'Priyanka Mondal',
    location: 'Howrah · SSC CGL & CHSL',
    date: 'Oct 2026',
    quote:
      'Study Materials load instantly on mobile now, and the typing WPM speed test feels just like the real SSC skill exam.',
  },
  {
    name: 'Subhajit Ghosh',
    location: 'Siliguri · Railway NTPC',
    date: 'Oct 2026',
    quote:
      'Having current affairs capsules, quick revision flashcards, and full-length mocks in one place saved me hours every week.',
  },
  {
    name: 'Riya Chakraborty',
    location: 'Burdwan · WBP & KP Prep',
    date: 'Sep 2026',
    quote:
      'The Watch & Learn short concept videos and saved bookmarks let me revise weak topics on the train even with slow network.',
  },
  {
    name: 'Soumya Das',
    location: 'Durgapur · Banking & Computer GK',
    date: 'Sep 2026',
    quote:
      'Clean question palette, clear explanations after every mock, and zero clutter or paid paywalls.',
  },
  {
    name: 'Tanushree Sen',
    location: 'Midnapore · WBPSC Miscellaneous',
    date: 'Aug 2026',
    quote:
      'Installed the PWA right onto my Android home screen—opening Daily GK every morning takes less than two seconds.',
  },
];

const SECTION_REVEAL = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] as const },
} as const;

export const HomePage: React.FC = () => {
  const {
    state,
    t,
    firebaseUser,
    liveVisitorCount,
    totalVisitorCount,
    leaderboardEntries,
    leaderboardLoading,
    toggleFavoriteVideo,
    recordVideoWatch,
    examCategories,
  } = useApp();

  const [heroSlide, setHeroSlide] = useState(0);
  const [heroDir, setHeroDir] = useState<1 | -1>(1);
  const [heroSelected, setHeroSelected] = useState<number | null>(null);
  const [omrDemoAnswers, setOmrDemoAnswers] = useState<Record<number, number>>({ 0: 1 });
  const [heroSeconds, setHeroSeconds] = useState(3599);
  const [examSearch, setExamSearch] = useState('');
  const [examFilter, setExamFilter] = useState<'All' | 'All India' | 'State & WB' | 'Computer'>('All');
  const [targetExamId, setTargetExamId] = useState<string>('all');
  const [gkSelected, setGkSelected] = useState<number | null>(null);
  const [activeReelVideo, setActiveReelVideo] = useState<VideoItem | null>(null);

  const examFilterWheel = useWheelScrollRef<HTMLDivElement>();
  const trendingScroll = useWheelScrollRef<HTMLDivElement>();
  const reelsScroll = useWheelScrollRef<HTMLDivElement>();
  const notesScroll = useWheelScrollRef<HTMLDivElement>();
  const heroSlideRef = useRef(heroSlide);
  heroSlideRef.current = heroSlide;
  const heroWheelCooldownRef = useRef(0);
  const heroWheelCleanupRef = useRef<(() => void) | null>(null);
  const heroTouchStartXRef = useRef<number | null>(null);
  const heroTouchStartYRef = useRef<number | null>(null);
  const heroTouchAxisRef = useRef<'none' | 'x' | 'y'>('none');

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formatTimer = (secs: number) =>
    `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const filteredExams = useMemo(
    () =>
      examCategories.filter((item) => {
        const matchesGroup = examFilter === 'All' || item.group === examFilter;
        const matchesTarget = targetExamId === 'all' || item.id === targetExamId;
        const matchesSearch =
          !examSearch.trim() ||
          item.name.toLowerCase().includes(examSearch.trim().toLowerCase()) ||
          item.description.toLowerCase().includes(examSearch.trim().toLowerCase());
        return matchesGroup && matchesTarget && matchesSearch;
      }),
    [examCategories, examFilter, targetExamId, examSearch]
  );

  const prioritizedTests = useMemo(() => {
    const published = state.tests.filter((x) => x.published !== false);
    if (targetExamId === 'all') return published.slice(0, 8);
    const matched = published.filter((x) => (x.examIds || []).includes(targetExamId));
    if (matched.length >= 6) return matched.slice(0, 8);
    const matchedIds = new Set(matched.map((m) => m.id));
    return [...matched, ...published.filter((x) => !matchedIds.has(x.id))].slice(0, 8);
  }, [state.tests, targetExamId]);

  const dailyQuizTest = useMemo(
    () =>
      state.tests.find((x) => x.published !== false && x.type === 'Daily Quiz') ||
      state.tests.find((x) => x.published !== false) ||
      null,
    [state.tests]
  );

  const featuredMaterials = useMemo(
    () => state.materials.filter((m) => m.published !== false).slice(0, 8),
    [state.materials]
  );

  const reelVideos = useMemo(() => {
    const published = state.videos.filter((v) => v.published);
    const shortsFirst = [
      ...published.filter((v) => v.isShort || v.featured),
      ...published.filter((v) => !v.isShort && !v.featured),
    ];
    return shortsFirst.slice(0, 10);
  }, [state.videos]);

  const publishedFlashcardsCount = useMemo(
    () => state.flashcards.filter((fc) => fc.published !== false).length,
    [state.flashcards]
  );

  const publishedCoursesCount = useMemo(
    () => state.courses.filter((c) => c.published !== false).length,
    [state.courses]
  );

  const filterChips: Array<{ id: 'All' | 'All India' | 'State & WB' | 'Computer'; label: string }> = [
    { id: 'All', label: t.home.catAll },
    { id: 'All India', label: t.home.catAllIndia },
    { id: 'State & WB', label: 'West Bengal & State' },
    { id: 'Computer', label: t.home.catComputer },
  ];

  const isSectionVisible = (key: string) => {
    const found = state.homepageSections.find((s) => s.key === key);
    return found ? found.visible : true;
  };

  const getSectionHeading = (key: string, fallback: string) => {
    const found = state.homepageSections.find((s) => s.key === key);
    if (!found) return fallback;
    return state.language === 'en' ? found.heading : fallback;
  };

  const heroBanner = state.banners.find((b) => b.id === 'b1') || state.banners[0];
  const heroTitleText =
    heroBanner &&
    (state.language === 'en' ||
      heroBanner.title !== 'Your Complete Destination for Exam Preparation')
      ? heroBanner.title
      : t.home.heroTitle;
  const heroSubtitleText =
    heroBanner &&
    (state.language === 'en' ||
      heroBanner.subtitle !==
        'Prepare smarter with free mock tests, daily quizzes, previous-year questions and study materials.')
      ? heroBanner.subtitle
      : 'Prepare smarter with free mock tests, daily quizzes, previous-year questions and study materials.';
  const heroButtonText =
    heroBanner && (state.language === 'en' || heroBanner.buttonText !== 'Start Learning')
      ? heroBanner.buttonText
      : t.home.startLearning;
  const extraVisibleBanners = state.banners.filter(
    (b) => b.visible && b.id !== heroBanner?.id
  );

  const heroSlides = [
    {
      kicker: `${t.brand.freeBannerPrefix} · ${t.brand.freeBannerText}`,
      title: heroTitleText,
      subtitle: heroSubtitleText,
      primaryLabel: heroButtonText,
      primaryTo: targetExamId !== 'all' ? `/tests?exam=${targetExamId}` : '/tests',
      secondaryLabel: t.home.exploreMocks,
      secondaryTo: '/tests?type=Mock+Test',
      sectionBg:
        'border-[var(--navy-soft)] bg-gradient-to-br from-[var(--brand-deep)] via-[var(--navy)] to-[var(--brand-bright)] text-[var(--dark-text)] dark:border-[var(--dark-line)] dark:from-[var(--dark-bg)] dark:via-[var(--dark-surface)] dark:to-[var(--dark-soft)]',
      arrowBg: 'bg-[var(--brand-deep)]/85',
      searchBorder: 'border-[var(--navy-soft)]',
      metricLabelColor: 'text-[var(--hero-muted)]',
    },
    {
      kicker: 'Digital OMR & Live CBT Engine',
      title: 'Practice Real Exam Timing with Instant OMR & Rank Analytics',
      subtitle:
        'Attempt full mocks online or bubble responses on a digital OMR sheet with section-wise accuracy breakdowns.',
      primaryLabel: 'Open OMR Practice',
      primaryTo: '/tests?mode=omr',
      secondaryLabel: '1v1 Quiz Battle',
      secondaryTo: '/battle',
      sectionBg:
        'border-[#1D6B58] bg-gradient-to-br from-[#0F3F34] via-[#145243] to-[#1D6B58] text-[#F4FBF8] dark:border-[#1E473D] dark:from-[#09241D] dark:via-[#0F362C] dark:to-[#164A3D]',
      arrowBg: 'bg-[#0B2E26]/85',
      searchBorder: 'border-[#1D6B58]',
      metricLabelColor: 'text-[#CBE5DC]',
    },
    {
      kicker: 'Bilingual Study Capsules · Free PDFs & Videos',
      title: 'Download Subject Notes, Flashcards & Watch Quick Concept Reels',
      subtitle:
        'Curated PDF notes, WPM typing drills, and YouTube revision playlists for SSC, Railway, Banking & WBPSC.',
      primaryLabel: 'Browse Study PDFs',
      primaryTo: '/materials',
      secondaryLabel: 'Watch Videos',
      secondaryTo: '/videos',
      sectionBg:
        'border-[#26447D] bg-gradient-to-br from-[#112040] via-[#1A315E] to-[#26447D] text-[#F4F7FC] dark:border-[#24385C] dark:from-[#0B1428] dark:via-[#122140] dark:to-[#192D54]',
      arrowBg: 'bg-[#0D1A35]/85',
      searchBorder: 'border-[#26447D]',
      metricLabelColor: 'text-[#CBD8EE]',
    },
  ];

  const activeHero = heroSlides[heroSlide] || heroSlides[0];

  const heroSlideCount = heroSlides.length;

  const goToHeroSlide = useCallback(
    (nextIndex: number, explicitDir?: 1 | -1) => {
      const normalized = ((nextIndex % heroSlideCount) + heroSlideCount) % heroSlideCount;
      const current = heroSlideRef.current;
      if (normalized === current) return;
      const dir: 1 | -1 =
        explicitDir ??
        (normalized === (current + 1) % heroSlideCount
          ? 1
          : normalized === (current - 1 + heroSlideCount) % heroSlideCount
            ? -1
            : normalized > current
              ? 1
              : -1);
      setHeroDir(dir);
      setHeroSlide(normalized);
    },
    [heroSlideCount]
  );

  const heroSectionWheelRef = useCallback(
    (node: HTMLElement | null) => {
      if (heroWheelCleanupRef.current) {
        heroWheelCleanupRef.current();
        heroWheelCleanupRef.current = null;
      }
      if (!node) return;

      const handleHeroWheel = (e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) return;

        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        const isHorizontal = absX > absY;
        const rawDelta = isHorizontal ? e.deltaX : e.deltaY;
        if (Math.abs(rawDelta) < 4) return;

        // If user has scrolled well past the hero and is scrolling back up, scroll the page first
        if (!isHorizontal && node.getBoundingClientRect().top < -80) return;

        const dir: 1 | -1 = rawDelta > 0 ? 1 : -1;
        const current = heroSlideRef.current;
        const lastIndex = heroSlideCount - 1;
        const now = Date.now();

        if (now < heroWheelCooldownRef.current) {
          e.preventDefault();
          return;
        }

        if (dir > 0 && current < lastIndex) {
          e.preventDefault();
          heroWheelCooldownRef.current = now + 380;
          goToHeroSlide(current + 1, 1);
        } else if (dir < 0 && current > 0) {
          e.preventDefault();
          heroWheelCooldownRef.current = now + 380;
          goToHeroSlide(current - 1, -1);
        }
      };

      node.addEventListener('wheel', handleHeroWheel, { passive: false });
      heroWheelCleanupRef.current = () => {
        node.removeEventListener('wheel', handleHeroWheel);
      };
    },
    [heroSlideCount, goToHeroSlide]
  );

  useEffect(() => {
    return () => {
      if (heroWheelCleanupRef.current) {
        heroWheelCleanupRef.current();
        heroWheelCleanupRef.current = null;
      }
    };
  }, []);

  const dailyQuizQuestionCount = dailyQuizTest
    ? dailyQuizTest.questionCount ??
      dailyQuizTest.questionLimit ??
      (dailyQuizTest.questionIds?.length || 10)
    : 10;

  return (
    <MotionConfig reducedMotion="user">
    <div className="pb-14">
      {/* Section 1: Animated Multi-Theme Hero Showcase with Constant Metrics & Dots */}
      {isSectionVisible('hero') && (
          <section
            ref={heroSectionWheelRef}
            onTouchStart={(e) => {
              heroTouchStartXRef.current = e.touches[0]?.clientX ?? null;
              heroTouchStartYRef.current = e.touches[0]?.clientY ?? null;
              heroTouchAxisRef.current = 'none';
            }}
            onTouchMove={(e) => {
              if (heroTouchStartXRef.current === null || heroTouchStartYRef.current === null) return;
              const curX = e.touches[0]?.clientX ?? heroTouchStartXRef.current;
              const curY = e.touches[0]?.clientY ?? heroTouchStartYRef.current;
              const dx = curX - heroTouchStartXRef.current;
              const dy = curY - heroTouchStartYRef.current;

              if (heroTouchAxisRef.current === 'none') {
                if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                  heroTouchAxisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                }
              }
            }}
            onTouchEnd={(e) => {
              const axis = heroTouchAxisRef.current;
              const startX = heroTouchStartXRef.current;
              heroTouchStartXRef.current = null;
              heroTouchStartYRef.current = null;
              heroTouchAxisRef.current = 'none';

              if (startX === null || axis !== 'x') return;
              const endX = e.changedTouches[0]?.clientX ?? startX;
              const dx = endX - startX;
              if (Math.abs(dx) > 45) {
                if (dx < 0) {
                  goToHeroSlide(heroSlideRef.current + 1, 1);
                } else {
                  goToHeroSlide(heroSlideRef.current - 1, -1);
                }
              }
            }}
            onTouchCancel={() => {
              heroTouchStartXRef.current = null;
              heroTouchStartYRef.current = null;
              heroTouchAxisRef.current = 'none';
            }}
            className="relative touch-pan-y overflow-hidden border-b border-[var(--light-line)] dark:border-[var(--dark-line)]"
          >
            {/* Cross-fading Theme Backdrops */}
            {heroSlides.map((slide, idx) => (
              <div
                key={slide.kicker}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out ${slide.sectionBg} ${
                  heroSlide === idx ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}

            {/* Carousel Arrows (XL Edge) */}
            <button
              type="button"
              onClick={() => goToHeroSlide(heroSlide - 1, -1)}
              aria-label="Previous hero slide"
              className={`absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white shadow-md transition-colors hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] xl:inline-flex ${activeHero.arrowBg}`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => goToHeroSlide(heroSlide + 1, 1)}
              aria-label="Next hero slide"
              className={`absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white shadow-md transition-colors hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] xl:inline-flex ${activeHero.arrowBg}`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="relative z-10 mx-auto max-w-[1280px] px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
              <div className="grid grid-cols-1 items-stretch gap-6 lg:min-h-[520px] lg:grid-cols-12 lg:gap-8">
                {/* Left Column: Animated Editorial Headline + Constant Search + Constant Footer Metrics & Dots */}
                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    {/* Fixed-Height Grid Slot so Slide Text Changes Never Shift Controls Below */}
                    <div className="grid">
                      {heroSlides.map((s) => (
                        <div
                          key={`sizer-${s.kicker}`}
                          aria-hidden="true"
                          className="invisible pointer-events-none select-none col-start-1 row-start-1"
                        >
                          <div className="inline-flex items-center gap-2 text-xs font-semibold">
                            <span className="h-3.5 w-3.5 shrink-0" />
                            <span>{s.kicker}</span>
                          </div>
                          <div className="mt-3 font-editorial text-[1.95rem] font-bold leading-[1.15] tracking-tight sm:text-4xl lg:text-[2.85rem] text-balance">
                            {s.title}
                          </div>
                          <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
                            {s.subtitle}
                          </p>
                          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                            <span className="inline-flex h-11 px-5 sm:px-6">{s.primaryLabel}</span>
                            <span className="inline-flex h-11 px-4 sm:px-5">{s.secondaryLabel}</span>
                          </div>
                        </div>
                      ))}

                      <AnimatePresence mode="wait" custom={heroDir} initial={false}>
                        <motion.div
                          key={heroSlide}
                          custom={heroDir}
                          initial={{ opacity: 0, y: heroDir > 0 ? 16 : -16, filter: 'blur(4px)' }}
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          exit={{ opacity: 0, y: heroDir > 0 ? -12 : 12, filter: 'blur(3px)' }}
                          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                          className="col-start-1 row-start-1"
                        >
                          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--yellow)]">
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            <span>{activeHero.kicker}</span>
                          </div>

                          {heroSlide === 0 ? (
                            <h1 className="mt-3 font-editorial text-[1.95rem] font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.85rem] text-balance">
                              {activeHero.title}
                            </h1>
                          ) : (
                            <h2 className="mt-3 font-editorial text-[1.95rem] font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.85rem] text-balance">
                              {activeHero.title}
                            </h2>
                          )}
                          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--light-soft)]/90 sm:text-base">
                            {activeHero.subtitle}
                          </p>

                          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                            <Link
                              to={activeHero.primaryTo}
                              className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--yellow)] px-5 text-xs font-bold text-[var(--accent-ink)] shadow-xs transition-transform active:scale-[0.98] hover:bg-[var(--yellow-hover)] sm:px-6 sm:text-sm"
                            >
                              <span>{activeHero.primaryLabel}</span>
                              <ArrowRight className="h-4 w-4 shrink-0" />
                            </Link>
                            <Link
                              to={activeHero.secondaryTo}
                              className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--light-soft)]/35 bg-white/10 px-4 text-xs font-semibold text-white transition-transform active:scale-[0.98] hover:bg-white/20 sm:px-5 sm:text-sm"
                            >
                              {activeHero.secondaryLabel}
                            </Link>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* Constant Hero Search Bar */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setExamFilter('All');
                        setTargetExamId('all');
                        document.getElementById('exam-categories')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`mt-5 flex max-w-xl overflow-hidden rounded-xl border bg-[var(--light-surface)] shadow-sm transition-colors duration-300 sm:mt-6 ${activeHero.searchBorder}`}
                      role="search"
                    >
                      <div className="flex flex-1 items-center gap-2.5 pl-3.5">
                        <Search className="h-4 w-4 shrink-0 text-[var(--light-muted)]" />
                        <input
                          type="search"
                          value={examSearch}
                          onChange={(e) => setExamSearch(e.target.value)}
                          placeholder="Search SSC, Railway, WBP, WBCS..."
                          aria-label="Search SSC, Railway, WBP, WBCS..."
                          className="h-12 min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:outline-none sm:h-11"
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex shrink-0 items-center gap-1.5 bg-[var(--light-soft)] px-4 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] sm:text-sm"
                      >
                        <span>{t.home.searchExamBtn}</span>
                      </button>
                    </form>
                  </div>

                  {/* Constant Portal Metrics + Carousel Controls (Never Shifts Up/Down) */}
                  <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-5">
                    <div className="grid grid-cols-3 gap-6">
                      <div>
                        <div className="font-mono-num text-xl font-extrabold text-[var(--yellow)] sm:text-2xl">
                          {liveVisitorCount}
                        </div>
                        <div className={`text-xs transition-colors duration-300 ${activeHero.metricLabelColor}`}>
                          Live Learners
                        </div>
                      </div>
                      <div>
                        <div className="font-mono-num text-xl font-extrabold text-white sm:text-2xl">
                          {totalVisitorCount.toLocaleString()}
                        </div>
                        <div className={`text-xs transition-colors duration-300 ${activeHero.metricLabelColor}`}>
                          Total Visitors
                        </div>
                      </div>
                      <div>
                        <div className="font-mono-num text-xl font-extrabold text-[var(--yellow)] sm:text-2xl">
                          100%
                        </div>
                        <div className={`text-xs transition-colors duration-300 ${activeHero.metricLabelColor}`}>
                          Free Access
                        </div>
                      </div>
                    </div>

                    <div className="flex h-8 shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => goToHeroSlide(heroSlide - 1, -1)}
                        aria-label="Previous slide"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] xl:hidden"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      {heroSlides.map((dotSlide, idx) => (
                        <button
                          key={dotSlide.kicker}
                          type="button"
                          onClick={() => goToHeroSlide(idx)}
                          aria-label={`Show slide ${idx + 1}`}
                          aria-pressed={heroSlide === idx}
                          className={`h-2.5 rounded-full transition-all duration-300 ${
                            heroSlide === idx ? 'w-7 bg-[var(--yellow)]' : 'w-2.5 bg-white/35 hover:bg-white/60'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => goToHeroSlide(heroSlide + 1, 1)}
                        aria-label="Next slide"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-[var(--yellow)] hover:text-[var(--accent-ink)] xl:hidden"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Depth-Scale Animated Interactive Showcase Card */}
                <div className="flex flex-col lg:col-span-5">
                  <AnimatePresence mode="wait" custom={heroDir} initial={false}>
                    <motion.div
                      key={heroSlide}
                      custom={heroDir}
                      initial={{ opacity: 0, scale: 0.96, y: heroDir > 0 ? 18 : -18 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97, y: heroDir > 0 ? -12 : 12 }}
                      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                      className="flex h-full flex-col"
                    >
                      {heroSlide === 0 && (
                        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--light-line)]/40 bg-[var(--light-surface)] text-[var(--light-text)] shadow-xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)]">
                          <div className="flex items-center justify-between border-b border-[var(--light-line)] bg-[var(--light-soft)] px-4 py-3 text-xs sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                            <span className="font-bold text-[var(--navy)] dark:text-[var(--dark-text)]">
                              {t.home.samplePaperLabel}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--navy)] px-2.5 py-1 font-mono-num text-xs font-bold text-[var(--yellow)]">
                              <Clock className="h-3.5 w-3.5" />
                              <span>{formatTimer(heroSeconds)}</span>
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <DemoLabel text={t.home.demoQuestionTag} />
                              <h2 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--light-text)] dark:text-white">
                                {t.home.heroQuestion}
                              </h2>

                              <div className="mt-4 space-y-2">
                                {t.home.heroOptions.map((opt, idx) => {
                                  const isSel = heroSelected === idx;
                                  const isCorrect = idx === 0;
                                  let style =
                                    'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:border-[var(--navy)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:border-[var(--yellow)]';
                                  if (heroSelected !== null) {
                                    if (isCorrect) {
                                      style =
                                        'border-[#16A36A] bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200';
                                    } else if (isSel) {
                                      style =
                                        'border-[#E5484D] bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-200';
                                    }
                                  }

                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => setHeroSelected(idx)}
                                      className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all active:scale-[0.99] ${style}`}
                                    >
                                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[var(--light-soft)] font-mono-num text-xs font-bold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                        {'ABCD'[idx]}
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {heroSelected !== null && (
                                <p
                                  className={`mt-3 text-xs font-semibold ${
                                    heroSelected === 0 ? 'text-[#16A36A]' : 'text-[#E5484D]'
                                  }`}
                                >
                                  {heroSelected === 0 ? t.home.heroCorrectNote : t.home.heroWrongNote}
                                </p>
                              )}
                            </div>

                            <div className="mt-5 border-t border-[var(--light-line)] pt-4 dark:border-[var(--dark-line)]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5" aria-hidden="true">
                                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                                    <span
                                      key={n}
                                      className={`grid h-7 w-7 place-items-center rounded-lg font-mono-num text-xs font-bold ${
                                        n === 1
                                          ? heroSelected !== null
                                            ? 'bg-[#16A36A] text-white'
                                            : 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                                          : 'bg-[var(--light-soft)] text-[var(--light-muted)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]'
                                      }`}
                                    >
                                      {n}
                                    </span>
                                  ))}
                                </div>
                                <Link
                                  to="/tests"
                                  className="text-xs font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                                >
                                  Open Full Engine →
                                </Link>
                              </div>
                              <p className="mt-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                {t.home.heroPaletteNote}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {heroSlide === 1 && (
                        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/20 bg-[var(--light-surface)] text-[var(--light-text)] shadow-xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)]">
                          <div className="flex items-center justify-between border-b border-[var(--light-line)] bg-[var(--light-soft)] px-4 py-3 text-xs sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                            <span className="font-bold text-[#145243] dark:text-[var(--yellow)]">
                              Digital OMR Sheet · Preview
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#145243] px-2.5 py-1 font-mono-num text-xs font-bold text-white">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--yellow)]" />
                              <span>{Object.keys(omrDemoAnswers).length}/4 Bubbled</span>
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <div className="text-xs font-semibold text-[#145243] dark:text-[var(--yellow)]">
                                Tap any bubble to mark OMR response
                              </div>
                              <div className="mt-3 space-y-2.5">
                                {[
                                  { q: 'Q1. Constitution Day', hint: '26 Nov' },
                                  { q: 'Q2. Sundarbans River', hint: 'WB Geo' },
                                  { q: 'Q3. Ctrl + Shift + Esc', hint: 'Computer' },
                                  { q: 'Q4. Battle of Plassey', hint: '1757 AD' },
                                ].map((row, qIdx) => (
                                  <div
                                    key={row.q}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--light-line)] bg-white px-3.5 py-2.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]"
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate text-xs font-bold text-[var(--light-text)] sm:text-sm dark:text-white">
                                        {row.q}
                                      </div>
                                      <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                        {row.hint}
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      {['A', 'B', 'C', 'D'].map((optLetter, oIdx) => {
                                        const filled = omrDemoAnswers[qIdx] === oIdx;
                                        return (
                                          <button
                                            key={optLetter}
                                            type="button"
                                            onClick={() =>
                                              setOmrDemoAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                            }
                                            aria-label={`${row.q} Option ${optLetter}`}
                                            className={`grid h-8 w-8 place-items-center rounded-full border font-mono-num text-xs font-bold transition-colors ${
                                              filled
                                                ? 'border-[#145243] bg-[#145243] text-white dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                                                : 'border-[var(--light-line)] bg-[var(--light-soft)] text-[var(--light-muted)] hover:border-[#145243] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]'
                                            }`}
                                          >
                                            {optLetter}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-[var(--light-line)] pt-4 text-xs dark:border-[var(--dark-line)]">
                              <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                Auto negative marking &amp; instant rank
                              </span>
                              <Link
                                to="/tests?mode=omr"
                                className="font-bold text-[#145243] hover:underline dark:text-[var(--yellow)]"
                              >
                                Launch Full OMR →
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}

                      {heroSlide === 2 && (
                        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/20 bg-[var(--light-surface)] text-[var(--light-text)] shadow-xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)]">
                          <div className="flex items-center justify-between border-b border-[var(--light-line)] bg-[var(--light-soft)] px-4 py-3 text-xs sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                            <span className="font-bold text-[#1A315E] dark:text-[var(--yellow)]">
                              Study Library &amp; Skill Tools
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A315E] px-2.5 py-1 font-mono-num text-xs font-bold text-[var(--yellow)]">
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Free Access</span>
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div className="space-y-2.5">
                              {[
                                {
                                  to: '/materials',
                                  title: 'PDF Study Notes & Capsules',
                                  meta: `${state.materials.filter((m) => m.published !== false).length} Free PDFs`,
                                  icon: FileText,
                                },
                                {
                                  to: '/videos',
                                  title: 'Concept Reels & Video Classes',
                                  meta: `${state.videos.filter((v) => v.published).length} Lessons`,
                                  icon: Video,
                                },
                                {
                                  to: '/flashcards',
                                  title: 'One-Liner Revision Flashcards',
                                  meta: `${publishedFlashcardsCount} Cards`,
                                  icon: Layers,
                                },
                                {
                                  to: '/typing',
                                  title: 'SSC & Clerkship WPM Typing Lab',
                                  meta: `${publishedCoursesCount} Courses · Live WPM`,
                                  icon: Keyboard,
                                },
                              ].map((hub) => {
                                const HubIcon = hub.icon;
                                return (
                                  <Link
                                    key={hub.to}
                                    to={hub.to}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--light-line)] bg-white px-3.5 py-3 transition-colors hover:border-[#1A315E] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:hover:border-[var(--yellow)]"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#1A315E]/10 text-[#1A315E] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                        <HubIcon className="h-4 w-4" />
                                      </span>
                                      <div>
                                        <div className="text-xs font-bold text-[var(--light-text)] sm:text-sm dark:text-white">
                                          {hub.title}
                                        </div>
                                        <div className="font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                          {hub.meta}
                                        </div>
                                      </div>
                                    </div>
                                    <ArrowRight className="h-4 w-4 shrink-0 text-[#1A315E] dark:text-[var(--yellow)]" />
                                  </Link>
                                );
                              })}
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-[var(--light-line)] pt-4 text-xs dark:border-[var(--dark-line)]">
                              <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                Save bookmarks &amp; revise offline anytime
                              </span>
                              <Link
                                to="/materials"
                                className="font-bold text-[#1A315E] hover:underline dark:text-[var(--yellow)]"
                              >
                                Browse Notes →
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </section>
      )}

      {/* Extra Admin Promotional Banners */}
      {extraVisibleBanners.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-3">
            {extraVisibleBanners.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs sm:flex-row sm:items-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <div
                  className={`flex-1 ${
                    b.align === 'center'
                      ? 'text-center'
                      : b.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                  }`}
                >
                  <h2 className="font-editorial text-lg font-bold text-[var(--navy)] dark:text-white">
                    {b.title}
                  </h2>
                  {b.subtitle && (
                    <p className="mt-0.5 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {b.subtitle}
                    </p>
                  )}
                </div>
                {b.buttonText && (
                  <Link
                    to="/tests?type=Daily+Quiz"
                    className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--navy)] px-5 text-xs font-bold text-white transition-colors hover:bg-[var(--navy-soft)] sm:text-sm dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    {b.buttonText}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 2: Browse by Exam Category ("Shop by Category" Rhythm) */}
      {isSectionVisible('exams') && (
        <motion.section
          id="exam-categories"
          {...SECTION_REVEAL}
          className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8"
        >
          <div className="text-center">
            <div className="text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)]">
              Exam Tracks
            </div>
            <h2 className="mt-1 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
              {getSectionHeading('exams', t.home.exploreExamsTitle)}
            </h2>
            <p className="mx-auto mt-1.5 max-w-2xl text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {t.home.exploreExamsSub}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <LayoutGroup id="home-exam-filters">
              <div
                ref={examFilterWheel.setRef}
                className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-[var(--light-line)] bg-[var(--light-surface)] p-1 sm:inline-flex sm:flex-wrap dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                {filterChips.map((chip) => {
                  const isActiveChip = examFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setExamFilter(chip.id)}
                      aria-pressed={isActiveChip}
                      className={`relative min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:text-sm ${
                        isActiveChip
                          ? 'text-white dark:text-[var(--accent-ink)]'
                          : 'text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
                      }`}
                    >
                      {isActiveChip && (
                        <motion.span
                          layoutId="homeExamFilterPill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[var(--navy)] shadow-xs dark:bg-[var(--yellow)]"
                        />
                      )}
                      <span className="relative z-10">{chip.label}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            <div className="flex items-center gap-3">
              {targetExamId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTargetExamId('all')}
                  className="text-xs font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                >
                  Clear filter
                </button>
              )}
              <Link
                to="/exams"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--light-line)] bg-[var(--light-surface)] px-3 py-1.5 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <span>{t.common.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-5">
            {filteredExams.length === 0 ? (
              <EmptyState
                onReset={() => {
                  setExamFilter('All');
                  setExamSearch('');
                  setTargetExamId('all');
                }}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredExams.map((exam, idx) => (
                  <motion.div
                    key={`${examFilter}-${exam.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(idx * 0.03, 0.18),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full"
                  >
                    <Link
                      to={`/exams/${exam.id}`}
                      className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--navy)]/50 hover:shadow-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/60"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="grid h-10 w-10 place-items-center rounded-full border border-[var(--light-line)] bg-[var(--light-soft)] text-[var(--navy)] transition-colors group-hover:bg-[var(--navy)] group-hover:text-[var(--yellow)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                            <BookOpen className="h-4 w-4" />
                          </span>
                          <span className="text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            {exam.group === 'State & WB' ? 'State / WB' : exam.group}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-sm font-bold text-[var(--light-text)] sm:text-base dark:text-white">
                          {exam.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          {exam.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[var(--light-line)]/70 pt-2.5 font-mono-num text-[11px] text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)]">
                        <span>{exam.mocksCount} Mocks</span>
                        <span className="font-sans font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                          Explore →
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Section 3: Practice by Time & Format ("Shop by Price" 6-Card Strip Rhythm) */}
      <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)]">
            Quick Study Modes
          </div>
          <h2 className="mt-1 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
            Practice by Time &amp; Format
          </h2>
          <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
            Pick a quick sprint or full-length exam module tailored to your schedule today
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: '5-Min Daily Quiz', sub: '10 Quick MCQs', to: '/tests?type=Daily+Quiz' },
            { label: '15-Min Sectional', sub: 'Topic Accuracy', to: '/tests?type=Sectional+Test' },
            { label: 'Full Mock Test', sub: 'Real Exam Timer', to: '/tests?type=Mock+Test' },
            { label: 'Digital OMR Sheet', sub: 'Bubble & Score', to: '/tests?mode=omr' },
            { label: 'Free PDF Notes', sub: 'Offline Capsules', to: '/materials' },
            { label: 'WPM Typing Test', sub: 'SSC & Clerkship', to: '/typing' },
          ].map((slot, idx) => (
            <motion.div
              key={slot.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.34, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <Link
                to={slot.to}
                className="group flex h-full flex-col items-center justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] px-3 py-5 text-center transition-all duration-200 hover:-translate-y-1 hover:border-[var(--navy)] hover:shadow-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]"
              >
                <div>
                  <div className="text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {slot.sub}
                  </div>
                  <div className="mt-1.5 font-editorial text-base font-bold text-[var(--navy)] dark:text-[var(--dark-text)]">
                    {slot.label}
                  </div>
                </div>
                <span className="mt-3 text-[11px] font-bold tracking-wide text-[var(--light-text)] group-hover:text-[var(--navy)] dark:text-[var(--yellow)]">
                  START NOW →
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Section 4: Curated Study Collections (3 Showcase Cards) */}
      <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)]">
            Focused Pathways
          </div>
          <h2 className="mt-1 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
            Curated Study Collections
          </h2>
          <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
            Organized tracks for State Civil Services, Central Govt &amp; Computer Skill Exams
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: 'WB Govt & State Exams',
              sub: 'WBCS, WBP Constable, SI, Clerkship & Miscellaneous',
              to: '/exams/wbpsc',
              cta: 'Explore WB Track',
              badge: 'West Bengal Special',
              gradient: 'from-[#4B0B18] via-[var(--navy)] to-[#8C1B32]',
              icon: Award,
            },
            {
              title: 'Central Govt · SSC & RRB',
              sub: 'SSC CGL, CHSL, MTS, GD & Railway NTPC / Group D',
              to: '/exams/ssc',
              cta: 'Explore Central Track',
              badge: 'All India Exams',
              gradient: 'from-[var(--navy)] via-[#7A182B] to-[#540D1B]',
              icon: Trophy,
            },
            {
              title: 'Computer & Typing Prep',
              sub: 'MS Office, Shortcuts, DBMS, Networking & Live WPM Drills',
              to: '/exams/computer',
              cta: 'Explore Computer Track',
              badge: 'Skill & CBT Ready',
              gradient: 'from-[#3B0A15] via-[#5D1020] to-[#7D192E]',
              icon: Cpu,
            },
          ].map((col, idx) => {
            const Icon = col.icon;
            return (
              <motion.div
                key={col.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: 0.36, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <Link
                  to={col.to}
                  className={`group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--navy-soft)] bg-gradient-to-br ${col.gradient} p-6 text-[var(--dark-text)] shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-[var(--dark-line)]`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-semibold text-[var(--yellow)]">{col.badge}</span>
                    <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/10 text-[var(--yellow)] transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="mt-6">
                    <h3 className="font-editorial text-xl font-bold text-white sm:text-2xl">
                      {col.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--light-soft)]/90 sm:text-sm">
                      {col.sub}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--yellow)] group-hover:underline">
                      <span>{col.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* Section 5: Trending Tests Carousel ("Trending Now" Rhythm) */}
      {isSectionVisible('mocks') && (
        <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                Most Attempted
              </div>
              <h2 className="mt-0.5 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
                {getSectionHeading('mocks', 'Trending Mock Tests')}
              </h2>
              <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.home.popularMocksSub}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack(trendingScroll.ref, -1)}
                aria-label="Scroll tests left"
                className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(trendingScroll.ref, 1)}
                aria-label="Scroll tests right"
                className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Link
                to="/tests"
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--light-line)] bg-[var(--light-surface)] px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <span>{t.common.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div
            ref={trendingScroll.setRef}
            className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-2 pt-1"
          >
            {prioritizedTests.map((test) => {
              const count =
                test.questionCount ??
                test.questionLimit ??
                (test.questionIds && test.questionIds.length > 0
                  ? state.questions.filter(
                      (q) => q.published && test.questionIds?.includes(q.id)
                    ).length
                  : test.type === 'Daily Quiz'
                    ? 10
                    : test.type === 'Mock Test'
                      ? 50
                      : state.questions.filter(
                          (q) => q.published && test.subjectKeys.includes(q.subjectKey)
                        ).length);

              return (
                <div
                  key={test.id}
                  className="flex w-[275px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[var(--navy)]/50 hover:shadow-md sm:w-[295px] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                      <span>{test.type}</span>
                      <span className="font-mono-num text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        {test.negativeMarking > 0 ? `-${test.negativeMarking} Neg.` : 'No Neg.'}
                      </span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 font-display text-base font-bold text-[var(--light-text)] dark:text-white">
                      {test.name}
                    </h3>
                    <div className="mt-3 flex items-center gap-2.5 font-mono-num text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      <span>
                        <strong className="text-[var(--light-text)] dark:text-white">{count}</strong>{' '}
                        {t.common.questionsCount}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="text-[var(--light-text)] dark:text-white">{test.minutes}</strong>{' '}
                        {t.common.minutes}
                      </span>
                    </div>
                    <TestCardPracticeRow testId={test.id} compact />
                  </div>

                  <div className="mt-5">
                    <Link
                      to={`/tests?start=${test.id}`}
                      className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[var(--navy)] px-4 text-xs font-bold text-white transition-colors hover:bg-[var(--navy-soft)] sm:text-sm dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
                    >
                      {t.home.startTest}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Section 6: Watch & Learn — Full 16:9 Thumbnail Video Carousel */}
      <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)]">
              দেখুন ও শিখুন · Watch &amp; Learn
            </div>
            <h2 className="mt-0.5 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
              Quick Concept Reels &amp; Video Classes
            </h2>
            <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              Tap any video to watch bite-sized GK tricks, reasoning shortcuts &amp; class explanations
            </p>
          </div>

          {reelVideos.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack(reelsScroll.ref, -1)}
                aria-label="Scroll videos left"
                className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(reelsScroll.ref, 1)}
                aria-label="Scroll videos right"
                className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <Link
                to="/videos"
                className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--light-line)] bg-[var(--light-surface)] px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
              >
                <span>Open Full Video Library</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {reelVideos.length > 0 ? (
          <div
            ref={reelsScroll.setRef}
            className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-2"
          >
            {reelVideos.map((vid) => (
              <button
                key={vid.id}
                type="button"
                onClick={() => {
                  recordVideoWatch(vid.id);
                  setActiveReelVideo(vid);
                }}
                className="group flex w-[290px] shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--navy)]/50 hover:shadow-md sm:w-[325px] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/60"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[var(--navy)]">
                  <YouTubeThumbnail
                    videoId={vid.youtubeVideoId}
                    customThumbnailUrl={vid.thumbnailUrl}
                    title={vid.title}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--yellow)] text-[var(--accent-ink)] shadow-lg">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                      <span>{vid.category}</span>
                      {vid.duration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            {vid.duration}
                          </span>
                        </>
                      )}
                      {vid.isShort && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            Short
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 font-display text-sm font-bold leading-snug text-[var(--light-text)] group-hover:text-[var(--navy)] sm:text-base dark:text-white dark:group-hover:text-[var(--yellow)]">
                      {vid.title}
                    </h3>
                  </div>

                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Watch Video</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-6 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
            <Link
              to="/videos"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--navy)] px-5 py-2.5 text-sm font-bold text-white"
            >
              <Video className="h-4 w-4 text-[var(--yellow)]" />
              <span>Explore Video Classes</span>
            </Link>
          </div>
        )}
      </motion.section>

      {/* Section 7: Scheduled / Live Mega Mock Highlight Banner ("Best Sellers" Banner Rhythm) */}
      <MegaMockBanner />

      {/* Section 8: Daily GK Quiz Challenge Strip */}
      <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--yellow)]/50 bg-[var(--light-soft)] p-6 sm:flex-row sm:items-center dark:border-[var(--yellow)]/30 dark:bg-[var(--dark-surface)]">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[var(--navy)] text-[var(--yellow)] shadow-xs">
              <Flame className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                <span>Daily GK Quiz Challenge</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {dailyQuizQuestionCount} Questions · {dailyQuizTest?.minutes || 10} Min
                </span>
                {state.testHistory.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#16A36A]">
                      {state.testHistory.length} Completed
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1 font-editorial text-xl font-bold text-[var(--light-text)] sm:text-2xl dark:text-white">
                {dailyQuizTest ? dailyQuizTest.name : 'Daily Current Affairs & Static GK Sprint'}
              </h2>
              <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                Build daily accuracy across Indian Polity, History, West Bengal GK, Geography &amp; Computer basics.
              </p>
              <TestCardPracticeRow testId={dailyQuizTest ? dailyQuizTest.id : 'daily_gk'} />
            </div>
          </div>

          <Link
            to={dailyQuizTest ? `/tests?start=${dailyQuizTest.id}` : '/tests?type=Daily+Quiz'}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--navy)] px-6 text-sm font-bold text-white transition-colors hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
          >
            <HelpCircle className="h-4 w-4 text-[var(--yellow)] dark:text-[var(--accent-ink)]" />
            <span>Take the Quiz</span>
          </Link>
        </div>
      </motion.section>

      {/* Section 9: Study Materials Carousel + Learning Hub */}
      <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-4 dark:border-[var(--dark-line)]">
          <div>
            <div className="text-xs font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
              PDF Notes &amp; Practice Modules
            </div>
            <h2 className="mt-0.5 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
              Study Materials &amp; Learning Hub
            </h2>
            <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              Download revision PDFs and practice across Computer Knowledge, Flashcards, Typing &amp; Current Affairs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {featuredMaterials.length > 3 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollTrack(notesScroll.ref, -1)}
                  aria-label="Scroll notes left"
                  className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTrack(notesScroll.ref, 1)}
                  aria-label="Scroll notes right"
                  className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[var(--navy)] hover:bg-[var(--light-soft)] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <Link
              to="/materials"
              className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--light-line)] bg-[var(--light-surface)] px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
            >
              <span>All Study Notes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Horizontal Carousel for Study Materials */}
        {featuredMaterials.length > 0 && (
          <div
            ref={notesScroll.setRef}
            className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-2"
          >
            {featuredMaterials.map((mat) => (
              <div
                key={mat.id}
                className="flex w-[280px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] shadow-xs transition-all hover:border-[var(--navy)]/40 hover:shadow-md sm:w-[305px] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/50"
              >
                <div>
                  <Link to={`/materials?mat=${encodeURIComponent(mat.id)}`} className="block">
                    <MaterialThumbnail material={mat} />
                  </Link>
                  <div className="p-4">
                    <div className="text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {mat.subject} · {mat.pages ? `${mat.pages} Pages` : 'PDF'}
                    </div>
                    <h3 className="mt-1 line-clamp-2 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                      {mat.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {mat.summary}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />
                        <span className="font-mono-num text-[var(--light-text)] dark:text-white">
                          {(mat.viewCount || 0).toLocaleString()}
                        </span>
                        <span>views</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Download className="h-3.5 w-3.5 text-[#16A36A]" />
                        <span className="font-mono-num text-[var(--light-text)] dark:text-white">
                          {(mat.downloadCount || 0).toLocaleString()}
                        </span>
                        <span>downloads</span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <Link
                    to={`/materials?mat=${encodeURIComponent(mat.id)}`}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--light-soft)] px-3.5 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)] hover:text-white dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--yellow)] dark:hover:text-[var(--accent-ink)]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Open Notes</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 8 Learning Hub Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              to: '/flashcards',
              title: 'Audio Revision Flashcards',
              desc: `${publishedFlashcardsCount} cards with hands-free audio listen mode for Polity, History & GK.`,
              icon: Layers,
            },
            {
              to: '/cheatsheets',
              title: 'Formula & Shortcut Sheets',
              desc: 'Instant search & print sheets for Maths formulas, Reasoning, Articles & Shortcuts.',
              icon: Sparkles,
            },
            {
              to: '/cutoffs',
              title: 'Cutoff & Safe Score Guide',
              desc: 'UR/OBC/SC/ST exam cutoff benchmarks with live net score & negative calculator.',
              icon: Target,
            },
            {
              to: '/tests?type=Previous-Year+Paper',
              title: 'Year-Wise PYQ Archive',
              desc: 'Filter 2022–2024 WBCS, SSC, RRB & WBP previous-year papers & challenge friends.',
              icon: BookOpen,
            },
            {
              to: '/exams/computer',
              title: 'Computer Knowledge',
              desc: 'MS Office, Shortcuts, Networking, DBMS & Cyber Security questions.',
              icon: Cpu,
            },
            {
              to: '/typing',
              title: 'Typing Practice',
              desc: 'Timed WPM & accuracy test tailored for SSC CHSL, CGL & WB Clerkship.',
              icon: Keyboard,
            },
            {
              to: '/affairs',
              title: 'Current Affairs',
              desc: 'Daily news capsules and monthly exam-focused summaries.',
              icon: Newspaper,
            },
            {
              to: '/courses',
              title: 'Free Video Courses',
              desc: `${publishedCoursesCount} curated playlists for Maths, Reasoning, English & GK.`,
              icon: Video,
            },
          ].map((hub, idx) => {
            const Icon = hub.icon;
            return (
              <motion.div
                key={hub.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: 0.34, delay: Math.min(idx * 0.04, 0.24), ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <Link
                  to={hub.to}
                  className="group flex h-full items-start gap-3.5 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--navy)]/50 hover:shadow-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--light-soft)] text-[var(--navy)] transition-colors group-hover:bg-[var(--navy)] group-hover:text-[var(--yellow)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[var(--navy)] dark:text-white">
                      {hub.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {hub.desc}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* Section 10: Daily GK Question & Leaderboard Preview */}
      {isSectionVisible('quiz') && (
        <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            {/* Daily GK Question */}
            <div className="flex flex-col">
              <div className="border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                <h2 className="font-editorial text-2xl font-bold text-[var(--light-text)] dark:text-white">
                  {getSectionHeading('quiz', t.home.dailyGkTitle)}
                </h2>
                <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                  {t.home.dailyGkSub}
                </p>
              </div>

              <div className="mt-4 flex-1 rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                <DemoLabel />
                <h3 className="mt-2 font-display text-lg font-bold text-[var(--light-text)] dark:text-white">
                  {t.home.dailyGkQuestion}
                </h3>
                <div className="mt-4 space-y-2">
                  {t.home.dailyGkOptions.map((opt, idx) => {
                    const isCorrect = idx === 1;
                    const isSel = gkSelected === idx;
                    let cls =
                      'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:border-[var(--navy)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:border-[var(--yellow)]';
                    if (gkSelected !== null) {
                      if (isCorrect)
                        cls =
                          'border-[#16A36A] bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200';
                      else if (isSel)
                        cls =
                          'border-[#E5484D] bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-200';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (gkSelected === null) setGkSelected(idx);
                        }}
                        className={`block w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {gkSelected !== null && (
                  <p
                    className={`mt-3 text-xs font-semibold ${
                      gkSelected === 1 ? 'text-[#16A36A]' : 'text-[#E5484D]'
                    }`}
                  >
                    {gkSelected === 1 ? t.home.dailyGkCorrect : t.home.dailyGkWrong}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--light-line)] pt-3.5 dark:border-[var(--dark-line)]">
                  <span className="text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    Want to challenge friends live?
                  </span>
                  <Link
                    to="/battle"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-3.5 text-xs font-bold text-[var(--yellow)] transition-colors hover:bg-[var(--navy-soft)]"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>1v1 Quiz Battle</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Leaderboard Preview */}
            <div className="flex flex-col">
              <div className="flex items-end justify-between border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[var(--light-text)] dark:text-white">
                    {t.home.leaderboardTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {t.home.leaderboardSub}
                  </p>
                </div>
                <Link
                  to="/leaderboard"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                >
                  <span>View Full Leaderboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-4 flex-1 divide-y divide-[var(--light-line)] rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] px-5 shadow-xs dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                {leaderboardLoading && leaderboardEntries.length === 0 ? (
                  [1, 2, 3, 4].map((n) => (
                    <div key={n} className="flex items-center justify-between py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 animate-pulse rounded-xl bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                        <div className="space-y-1.5">
                          <div className="h-4 w-28 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                          <div className="h-3 w-20 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                        </div>
                      </div>
                      <div className="h-4 w-14 animate-pulse rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                    </div>
                  ))
                ) : leaderboardEntries.length === 0 ? (
                  <div className="py-8 text-center">
                    <Trophy className="mx-auto h-8 w-8 text-[var(--yellow-hover)]" />
                    <p className="mt-2 text-sm font-semibold text-[var(--light-text)] dark:text-white">
                      No live scores recorded yet
                    </p>
                    <p className="mt-1 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      Complete a mock test or quiz while signed in to take #1.
                    </p>
                    <Link
                      to="/tests"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--yellow-hover)]"
                    >
                      <span>{t.home.exploreMocks}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : (
                  leaderboardEntries.slice(0, 4).map((entry, idx) => {
                    const isMe = Boolean(firebaseUser && entry.uid === firebaseUser.uid);
                    return (
                      <div key={entry.uid} className="flex items-center justify-between py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`grid h-8 w-8 place-items-center rounded-xl font-mono-num text-sm font-extrabold ${
                              idx === 0
                                ? 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                                : idx === 1
                                  ? 'bg-[var(--navy)] text-white dark:bg-slate-200 dark:text-slate-900'
                                  : 'bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-text)]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--light-text)] dark:text-white">
                              <span>{entry.displayName}</span>
                              {isMe && (
                                <span className="rounded-md bg-[var(--navy)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--yellow)]">
                                  You
                                </span>
                              )}
                              {idx === 0 && <Trophy className="h-3.5 w-3.5 text-[var(--yellow-hover)]" />}
                              {idx === 1 && <Award className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />}
                            </div>
                            <div className="text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                              {entry.targetExam || 'SSC'}
                              {entry.testsCompleted > 0
                                ? ` · ${entry.testsCompleted} tests`
                                : ` · ${t.home.weeklyPoints}`}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                          {entry.points.toLocaleString('en-IN')} {t.common.pts}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <p className="mt-2 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.home.sampleDataOnly}
              </p>
            </div>
          </div>
        </motion.section>
      )}

      {/* Section 11: Job Updates, Why Learn With TG, Student Reviews & Trust Pillars */}
      {(isSectionVisible('jobs') || isSectionVisible('why') || isSectionVisible('faq')) && (
        <motion.section {...SECTION_REVEAL} className="mx-auto max-w-[1280px] px-4 pt-12 sm:px-6 lg:px-8">
          {isSectionVisible('jobs') && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[var(--light-text)] dark:text-white">
                    {getSectionHeading('jobs', t.home.jobsTitle)}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{t.home.jobsSub}</p>
                </div>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                >
                  <span>{t.common.viewAll}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-4 divide-y divide-[var(--light-line)] rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] px-5 shadow-xs dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                {state.jobs
                  .filter((j) => j.published !== false)
                  .slice(0, 3)
                  .map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                          <Briefcase className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="font-bold text-[var(--light-text)] dark:text-white">{job.title}</div>
                          <div className="mt-0.5 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            {job.organization} · {t.updates.deadline}: {job.deadline}
                          </div>
                        </div>
                      </div>
                      <Link
                        to="/jobs"
                        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-4 text-xs font-bold text-[var(--navy)] transition-colors hover:bg-[var(--navy)] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--yellow)] dark:hover:text-[var(--accent-ink)]"
                      >
                        {t.common.details}
                      </Link>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Loved by Aspirants Across India (3x2 Review Grid from Video) */}
          <div className="mt-14">
            <div className="text-center">
              <div className="text-xs font-semibold tracking-wide text-[var(--navy)] dark:text-[var(--yellow)]">
                Student Stories
              </div>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-[var(--light-text)] sm:text-3xl dark:text-white">
                Loved by Aspirants Across India
              </h2>
              <p className="mt-1 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                Feedback from SSC, Railway, Banking &amp; WBPSC learners practicing on LEARN WITH TG
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STUDENT_STORIES.map((story, idx) => (
                <motion.div
                  key={story.name}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      <span className="inline-flex items-center gap-0.5 text-[var(--yellow-hover)]" aria-label="5 out of 5 stars">
                        {[0, 1, 2, 3, 4].map((n) => (
                          <Star key={n} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </span>
                      <span className="font-mono-num">{story.date}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--light-text)] dark:text-[var(--hero-muted)]">
                      &ldquo;{story.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--light-line)]/70 pt-3 dark:border-[var(--dark-line)]">
                    <div>
                      <div className="text-xs font-bold text-[var(--navy)] dark:text-white">{story.name}</div>
                      <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                        {story.location}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A36A]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Learner</span>
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {isSectionVisible('why') && (
            <div className="mt-12">
              <h2 className="border-b border-[var(--light-line)] pb-3 font-editorial text-2xl font-bold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:text-white">
                {getSectionHeading('why', t.home.whyTitle)}
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {t.home.whyItems.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-5 shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                  >
                    <h3 className="font-display text-base font-bold text-[var(--navy)] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isSectionVisible('faq') && (
            <div className="mt-12 max-w-3xl">
              <h2 className="font-editorial text-2xl font-bold text-[var(--light-text)] dark:text-white">
                {getSectionHeading('faq', t.home.faqTitle)}
              </h2>
              <div className="mt-4 divide-y divide-[var(--light-line)] rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] shadow-xs dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                {t.home.faqs.map((faq) => (
                  <details key={faq.q} className="group p-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-[var(--light-text)] dark:text-white">
                      <span>{faq.q}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--light-muted)] transition-transform group-open:rotate-180 dark:text-[var(--dark-muted)]" />
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}

          {/* Bottom 4-Badge Trust Strip (Matching Video Bottom Pillars) */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[var(--light-line)] pt-8 sm:grid-cols-4 dark:border-[var(--dark-line)]">
            {[
              { title: '100% Free Forever', sub: 'All mocks, quizzes & PDFs open to every student', icon: ShieldCheck },
              { title: 'EN · বাংলা · हिन्दी', sub: 'Switch study language seamlessly anytime', icon: BookOpen },
              { title: 'CBT & Digital OMR', sub: 'Practice both computer-based & bubble tests', icon: CheckCircle2 },
              { title: 'Offline PWA Ready', sub: 'Install on mobile for fast revision anywhere', icon: Smartphone },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex flex-col items-center text-center">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="mt-2.5 font-display text-sm font-bold text-[var(--light-text)] dark:text-white">
                    {pillar.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {pillar.sub}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Inline Video Reel Modal */}
      {activeReelVideo && (
        <Suspense fallback={null}>
          <VideoPlayerModal
            video={activeReelVideo}
            relatedVideos={reelVideos.filter((v) => v.id !== activeReelVideo.id).slice(0, 6)}
            isFavorite={(state.favoriteVideos || []).includes(activeReelVideo.id)}
            onToggleFavorite={toggleFavoriteVideo}
            onSelectVideo={(vid) => {
              recordVideoWatch(vid.id);
              setActiveReelVideo(vid);
            }}
            onClose={() => setActiveReelVideo(null)}
          />
        </Suspense>
      )}
    </div>
    </MotionConfig>
  );
};
