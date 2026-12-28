import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Keyboard,
  Layers,
  Map as MapIcon,
  Play,
  PlayCircle,
  Rocket,
  Star,
  Swords,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoLabel } from '../components/CommonUI';
import { ExamLogoBadge } from '../components/ExamLogoBadge';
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
    location: 'Kolkata · WBCS & Clerkship',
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
];

const CARD_SURFACE =
  'rounded-[14px] border border-[var(--light-line)] bg-[var(--light-surface)] shadow-[0_6px_18px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.3)]';

const SECTION_REVEAL = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.05 },
  transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] as const },
} as const;

const EXAM_BADGE_SPECS: Array<{
  abbr: string;
  label: string;
  matchIds: string[];
  fallbackTo: string;
}> = [
  { abbr: 'SSC', label: 'SSC', matchIds: ['ssc'], fallbackTo: '/exams/ssc' },
  { abbr: 'RLY', label: 'Railway', matchIds: ['railway', 'rrb'], fallbackTo: '/exams/railway' },
  { abbr: 'BNK', label: 'Banking', matchIds: ['banking', 'bank'], fallbackTo: '/exams/banking' },
  { abbr: 'UPSC', label: 'UPSC', matchIds: ['upsc'], fallbackTo: '/exams/upsc' },
  { abbr: 'PSC', label: 'State PSC', matchIds: ['wbpsc', 'state-psc', 'psc'], fallbackTo: '/exams/wbpsc' },
  { abbr: 'POL', label: 'Police', matchIds: ['police', 'wbp'], fallbackTo: '/exams/police' },
  { abbr: 'DEF', label: 'Defence', matchIds: ['defence', 'defense'], fallbackTo: '/exams/defence' },
  { abbr: '+', label: 'More Exams', matchIds: [], fallbackTo: '/exams' },
];

export const HomePage: React.FC = () => {
  const {
    state,
    t,
    firebaseUser,
    totalVisitorCount,
    leaderboardEntries,
    leaderboardLoading,
    toggleFavoriteVideo,
    recordVideoWatch,
    examCategories,
  } = useApp();

  const [gkSelected, setGkSelected] = useState<number | null>(null);
  const [activeReelVideo, setActiveReelVideo] = useState<VideoItem | null>(null);

  const trendingScroll = useWheelScrollRef<HTMLDivElement>();
  const reelsScroll = useWheelScrollRef<HTMLDivElement>();
  const notesScroll = useWheelScrollRef<HTMLDivElement>();

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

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
  const extraVisibleBanners = state.banners.filter(
    (b) => b.visible && b.id !== heroBanner?.id
  );

  const prioritizedTests = useMemo(
    () => state.tests.filter((x) => x.published !== false).slice(0, 8),
    [state.tests]
  );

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
    return [
      ...published.filter((v) => v.isShort || v.featured),
      ...published.filter((v) => !v.isShort && !v.featured),
    ].slice(0, 10);
  }, [state.videos]);

  const publishedFlashcardsCount = useMemo(
    () => state.flashcards.filter((fc) => fc.published !== false).length,
    [state.flashcards]
  );

  const publishedQuestionsCount = useMemo(
    () => state.questions.filter((q) => q.published).length,
    [state.questions]
  );

  const publishedMaterialsCount = useMemo(
    () => state.materials.filter((m) => m.published !== false).length,
    [state.materials]
  );

  const examCards = useMemo(
    () =>
      EXAM_BADGE_SPECS.map((spec) => {
        if (spec.matchIds.length === 0) {
          return { ...spec, to: spec.fallbackTo };
        }
        const matched = examCategories.find((cat) =>
          spec.matchIds.some(
            (id) => cat.id.toLowerCase() === id || cat.id.toLowerCase().includes(id)
          )
        );
        return {
          ...spec,
          to: matched ? `/exams/${matched.id}` : spec.fallbackTo,
        };
      }),
    [examCategories]
  );

  const quickActionCards = [
    {
      title: 'MCQ Quiz',
      desc: 'Practice with topic-wise and subject-wise quizzes.',
      to: '/tests?type=Daily+Quiz',
      color: 'bg-[#0B63F6]',
      badge: <Check className="h-6 w-6 stroke-[2.75]" />,
    },
    {
      title: 'PDF Materials',
      desc: 'Download high-quality study materials.',
      to: '/materials',
      color: 'bg-[#10B956]',
      badge: <FileText className="h-5 w-5" />,
    },
    {
      title: 'Video Lessons',
      desc: 'Learn key concepts with easy explanations.',
      to: '/videos',
      color: 'bg-[#7C3AED]',
      badge: <Play className="ml-0.5 h-5 w-5 fill-current" />,
    },
    {
      title: 'Track Progress',
      desc: 'Monitor your performance and improve more.',
      to: '/leaderboard',
      color: 'bg-[#F59E0B]',
      badge: <BarChart3 className="h-5 w-5" />,
    },
  ];

  const studyResourceCards = [
    {
      title: 'Current Affairs PDF',
      desc: 'Latest updates and facts',
      to: '/affairs',
      color: 'bg-[#C81E1E]',
    },
    {
      title: 'General Science Notes',
      desc: 'Key concepts in short',
      to: '/materials?subject=Science',
      color: 'bg-[#15803D]',
    },
    {
      title: 'Aptitude Tricks',
      desc: 'Solve faster and better',
      to: '/cheatsheets',
      color: 'bg-[#6D28D9]',
    },
    {
      title: 'Reasoning Notes',
      desc: 'Improve your logic',
      to: '/materials?subject=Reasoning',
      color: 'bg-[#B45309]',
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-[var(--bg)] text-[var(--text)]">
        {/* Section 1: Seamless Full-Bleed Royal Blue Hero with Bottom Wave */}
        {isSectionVisible('hero') && (
          <section className="relative overflow-hidden bg-[linear-gradient(108deg,#031F52_0%,#06327A_36%,#0D58B8_66%,#0A4698_100%)] text-white">
            {/* Desktop Background Artwork positioned cleanly on the right */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-[64%] overflow-hidden lg:block xl:w-[58%]"
            >
              <img
                src="/assets/aistudio/hero-study-desk.jpg"
                alt=""
                className="h-full w-full object-cover object-right-bottom"
              />
              {/* Seamless horizontal navy-to-transparent fade blending image edge & hiding cropped text */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#06327A_0%,#06327A_5%,rgba(7,58,136,0.92)_9%,rgba(10,70,152,0.45)_16%,rgba(10,70,152,0)_27%)]" />
              {/* Localized soft royal-blue sky patch over the upper-left corner to cover the cropped 'er.' fragment */}
              <div className="absolute left-0 top-0 h-[47%] w-[16%] bg-[linear-gradient(to_right,#06327A_0%,#0B4CA8_48%,rgba(14,85,184,0)_100%)]" />
              {/* Subtle bottom navy feather so the curved wave transitions crisply */}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,rgba(4,34,88,0.42)_0%,rgba(4,34,88,0)_100%)]" />
            </div>

            {/* Subtle top sky glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-[18%] h-72 w-96 rounded-full bg-[#2B82F6]/20 blur-3xl"
            />

            <div className="relative z-10 mx-auto max-w-[1220px] px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-11">
              <div className="max-w-[590px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold tracking-wide text-white/95 backdrop-blur-xs">
                  <Star className="h-3.5 w-3.5 fill-[#FFC928] text-[#FFC928]" />
                  <span>Your Complete Exam Preparation Partner</span>
                </div>

                <h1 className="mt-4 font-editorial text-[2.6rem] font-bold leading-[1.06] tracking-tight text-white drop-shadow-sm sm:text-[3.35rem] lg:text-[58px]">
                  Learn with TG
                  <span className="mt-1 block whitespace-nowrap text-[1.6rem] font-extrabold leading-[1.15] tracking-tight text-[#FFC928] sm:text-[2.25rem] lg:text-[36px]">
                    Prepare Better. Score Higher.
                  </span>
                </h1>

                <p className="mt-3.5 max-w-[465px] text-[15px] leading-relaxed text-[#E4EEFF] sm:text-[16px]">
                  Take free mock tests, explore MCQ quizzes and access quality study materials for
                  all major government exams &mdash; all in one place!
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/tests"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FFC928] px-6 py-3 text-[15px] font-bold text-[#06285C] shadow-[0_6px_20px_rgba(255,201,40,0.3)] transition-all hover:-translate-y-0.5 hover:bg-[#ffd44f]"
                  >
                    <Rocket className="h-4 w-4 stroke-[2.25]" />
                    <span>Start Learning</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </Link>
                  <Link
                    to="/tests?type=Mock+Test"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/60 bg-white/5 px-6 py-3 text-[15px] font-bold text-white backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:bg-white/15"
                  >
                    <PlayCircle className="h-4 w-4 stroke-[2.25]" />
                    <span>Explore Mock Tests</span>
                  </Link>
                </div>

                {/* 3 Bold Horizontal Stats with Yellow Icons */}
                <div className="mt-8 flex flex-wrap items-center gap-6 sm:gap-9">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-6 w-6 shrink-0 text-[#FFC928]" />
                    <div>
                      <div className="font-mono-num text-[20px] font-extrabold leading-none text-white sm:text-[22px]">
                        {totalVisitorCount > 0 ? `${totalVisitorCount.toLocaleString()}+` : 'Free'}
                      </div>
                      <div className="mt-1 text-[12px] text-[#CFE0FA]">Happy Learners</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ClipboardCheck className="h-6 w-6 shrink-0 text-[#FFC928]" />
                    <div>
                      <div className="font-mono-num text-[20px] font-extrabold leading-none text-white sm:text-[22px]">
                        {publishedQuestionsCount > 0 ? `${publishedQuestionsCount}+` : '100%'}
                      </div>
                      <div className="mt-1 text-[12px] text-[#CFE0FA]">MCQ Questions</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-6 w-6 shrink-0 text-[#FFC928]" />
                    <div>
                      <div className="font-mono-num text-[20px] font-extrabold leading-none text-white sm:text-[22px]">
                        {publishedMaterialsCount > 0 ? `${publishedMaterialsCount}+` : 'CBT+OMR'}
                      </div>
                      <div className="mt-1 text-[12px] text-[#CFE0FA]">
                        {publishedMaterialsCount > 0 ? 'PDF Materials' : 'Practice Modes'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile / Tablet Inline Desk Showcase (cleanly masked edge) */}
              <div className="relative mt-7 overflow-hidden rounded-2xl border border-white/15 shadow-xl lg:hidden">
                <img
                  src="/assets/aistudio/hero-study-desk.jpg"
                  alt="Exam books, a mug and a laptop showing LearnWith TG"
                  className="h-[220px] w-full object-cover object-right sm:h-[290px]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-[12%] bg-[linear-gradient(to_right,#06327A_0%,#0A4698_35%,rgba(10,70,152,0)_100%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-[48%] w-[18%] bg-[linear-gradient(to_right,#06327A_0%,#0B4CA8_46%,rgba(14,85,184,0)_100%)]"
                />
              </div>
            </div>

            {/* Smooth Bottom Curved Wave Divider */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 72"
              preserveAspectRatio="none"
              className="pointer-events-none absolute bottom-0 left-0 z-20 h-[30px] w-full sm:h-[44px] lg:h-[56px]"
            >
              <path
                d="M0,18 C240,72 520,0 820,38 C1080,70 1280,58 1440,26 L1440,72 L0,72 Z"
                className="fill-[var(--bg)]"
              />
            </svg>
          </section>
        )}

        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
          {/* Section 2: 4 Quick Action Cards with Colored Circles & Right Arrow Buttons */}
          <section className="relative z-30 -mt-1 grid grid-cols-1 gap-4 pb-12 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {quickActionCards.map((card) => (
              <Link
                key={card.title}
                to={card.to}
                className={`${CARD_SURFACE} group flex items-center gap-3.5 rounded-[16px] px-4 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 hover:shadow-[0_10px_24px_rgba(6,40,92,0.12)] dark:hover:border-[#FFC928]/50`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full text-white shadow-sm ${card.color}`}
                >
                  {card.badge}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold leading-snug text-[#06285C] group-hover:text-[#0B5ED7] dark:text-white dark:group-hover:text-[#FFC928]">
                    {card.title}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-[#4A628A] dark:text-[var(--dark-muted)]">
                    {card.desc}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF1FD] text-[#0B5ED7] transition-all group-hover:translate-x-0.5 group-hover:bg-[#0B5ED7] group-hover:text-white dark:bg-[#132C52] dark:text-[#FFC928] dark:group-hover:bg-[#FFC928] dark:group-hover:text-[#06285C]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </section>

          {/* Featured Spotlight: Interactive India Map & Atlas */}
          <section className="mb-8">
            <Link
              to="/india-map"
              className="group flex flex-col justify-between gap-4 rounded-[18px] border border-[#BBF7D0] bg-[linear-gradient(108deg,#ECFDF5_0%,#E0F2FE_65%,#EAF3FF_100%)] p-5 shadow-[0_8px_22px_rgba(6,40,92,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#059669]/60 hover:shadow-[0_14px_28px_rgba(6,40,92,0.12)] sm:flex-row sm:items-center sm:px-6 dark:border-[#1E4D3B] dark:bg-[linear-gradient(108deg,#0D2926_0%,#0D1F3C_100%)]"
            >
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#0284C7_100%)] text-white shadow-[0_6px_16px_rgba(5,150,105,0.28)] sm:h-14 sm:w-14"
                >
                  <MapIcon className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-editorial text-xl font-bold text-[#06285C] sm:text-2xl dark:text-white">
                      Interactive India Map &amp; Atlas
                    </h2>
                    <span className="rounded-full bg-[#059669] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                      Explore
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-[#35527A] dark:text-[#CBE0FA]">
                    Tap any of 28 states &amp; 8 UTs to explore capitals, rivers, GK facts &amp; live map quiz.
                  </p>
                </div>
              </div>
              <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#06285C] px-5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(6,40,92,0.18)] transition-colors group-hover:bg-[#059669] sm:text-sm dark:bg-[#FFC928] dark:text-[#06285C] dark:group-hover:bg-[#eab308]">
                <span>Open India Map</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </section>

          {/* Extra Admin Promotional Banners */}
          {extraVisibleBanners.length > 0 && (
            <section className="mb-10 space-y-3">
              {extraVisibleBanners.map((b) => (
                <div
                  key={b.id}
                  className={`${CARD_SURFACE} flex flex-col items-center justify-between gap-4 px-6 py-5 sm:flex-row sm:px-8`}
                >
                  <div className="flex-1 text-center sm:text-left">
                    <h2 className="font-editorial text-xl font-bold text-[#06285C] dark:text-white">
                      {b.title}
                    </h2>
                    {b.subtitle && (
                      <p className="mt-1 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                        {b.subtitle}
                      </p>
                    )}
                  </div>
                  {b.buttonText && (
                    <Link
                      to="/tests?type=Daily+Quiz"
                      className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#FFC928] px-5 text-sm font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
                    >
                      {b.buttonText}
                    </Link>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* Section 3: Explore exam categories — 8 Circular Badge Cards */}
          {isSectionVisible('exams') && (
            <motion.section id="exam-categories" {...SECTION_REVEAL}>
              <div className="mb-6 text-center">
                <h2 className="font-editorial text-[28px] font-bold leading-tight text-[#06285C] sm:text-[34px] dark:text-white">
                  {getSectionHeading('exams', 'Explore exam categories')}
                </h2>
                <p className="mt-1 text-[15px] text-[#4A628A] dark:text-[var(--dark-muted)]">
                  Choose your target exam and start your preparation journey
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
                {examCards.map((exam) => (
                  <Link
                    key={exam.label}
                    to={exam.to}
                    className={`${CARD_SURFACE} group flex flex-col items-center px-2 py-[18px] text-center font-bold text-[#06285C] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 dark:text-white dark:hover:border-[#FFC928]/50`}
                  >
                    <ExamLogoBadge
                      id={exam.abbr}
                      name={exam.label}
                      sizeClass="h-14 w-14"
                      className="mb-2.5"
                    />
                    <span className="text-[14px] leading-snug">{exam.label}</span>
                  </Link>
                ))}
              </div>
            </motion.section>
          )}

          {/* Section 4: Daily GK Quiz Challenge Gradient Banner */}
          <motion.section
            {...SECTION_REVEAL}
            className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-[18px] bg-[linear-gradient(100deg,#06285C,#0B5ED7)] px-6 py-8 text-white sm:px-11 sm:py-9"
          >
            <div className="max-w-xl">
              <h2 className="font-editorial text-[28px] font-bold leading-tight sm:text-[34px]">
                Daily <span className="text-[#FFC928]">GK Quiz</span> Challenge
              </h2>
              <p className="mb-5 mt-1.5 text-[15px] text-[#E6EEFC]">
                Keep your mind sharp with daily current affairs and GK quizzes.
              </p>
              <Link
                to={dailyQuizTest ? `/tests?start=${dailyQuizTest.id}` : '/tests?type=Daily+Quiz'}
                className="inline-flex items-center justify-center rounded-full border border-[#FFC928] bg-[#FFC928] px-6 py-3 text-[15px] font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
              >
                Take the Quiz
              </Link>
            </div>
            <div className="font-editorial text-[32px] font-bold text-[#FFC928] sm:text-[40px]">
              Score more!
            </div>
          </motion.section>

          {/* Section 5: Study resources — 4 Solid Colored Download Cards */}
          <motion.section {...SECTION_REVEAL} className="py-12">
            <div className="mb-6 text-center">
              <h2 className="font-editorial text-[28px] font-bold leading-tight text-[#06285C] sm:text-[34px] dark:text-white">
                Study resources
              </h2>
              <p className="mt-1 text-[15px] text-[#4A628A] dark:text-[var(--dark-muted)]">
                Download PDFs and read important notes
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {studyResourceCards.map((res) => (
                <Link
                  key={res.title}
                  to={res.to}
                  className={`${CARD_SURFACE} group flex items-center gap-3.5 p-[18px] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 dark:hover:border-[#FFC928]/50`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-white ${res.color}`}
                  >
                    <Download className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[17px] font-bold leading-snug text-[#06285C] group-hover:text-[#0B5ED7] dark:text-white dark:group-hover:text-[#FFC928]">
                      {res.title}
                    </span>
                    <span className="block text-[14px] leading-snug text-[#4A628A] dark:text-[var(--dark-muted)]">
                      {res.desc}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </motion.section>

          {/* Mega Mock Banner */}
          <MegaMockBanner />

          {/* Dynamic App Section: Trending Mock Tests Carousel */}
          {isSectionVisible('mocks') && prioritizedTests.length > 0 && (
            <motion.section {...SECTION_REVEAL} className="pt-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-3.5 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#06285C] sm:text-[28px] dark:text-white">
                    {getSectionHeading('mocks', 'Trending Mock Tests')}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                    {t.home.popularMocksSub}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollTrack(trendingScroll.ref, -1)}
                    aria-label="Scroll tests left"
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] transition-colors hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrack(trendingScroll.ref, 1)}
                    aria-label="Scroll tests right"
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] transition-colors hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <Link
                    to="/tests"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] px-4 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <span>{t.common.viewAll}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div
                ref={trendingScroll.setRef}
                className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-3 pt-1"
              >
                {prioritizedTests.map((test) => {
                  const count =
                    test.questionCount ??
                    test.questionLimit ??
                    (test.questionIds && test.questionIds.length > 0
                      ? state.questions.filter((q) => q.published && test.questionIds?.includes(q.id))
                          .length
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
                      className={`${CARD_SURFACE} flex w-[275px] shrink-0 snap-start flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 sm:w-[290px] dark:hover:border-[#FFC928]/50`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                          <span>{test.type}</span>
                          <span className="font-mono-num text-[#4A628A] dark:text-[var(--dark-muted)]">
                            {test.negativeMarking > 0 ? `-${test.negativeMarking} Neg.` : 'No Neg.'}
                          </span>
                        </div>
                        <h3 className="mt-2 line-clamp-2 font-display text-base font-bold text-[#06285C] dark:text-white">
                          {test.name}
                        </h3>
                        <div className="mt-3 flex items-center gap-2 font-mono-num text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                          <span>
                            <strong className="text-[#06285C] dark:text-white">{count}</strong>{' '}
                            {t.common.questionsCount}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            <strong className="text-[#06285C] dark:text-white">
                              {test.minutes}
                            </strong>{' '}
                            {t.common.minutes}
                          </span>
                        </div>
                        <TestCardPracticeRow testId={test.id} compact />
                      </div>

                      <div className="mt-5">
                        <Link
                          to={`/tests?start=${test.id}`}
                          className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#06285C] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0B5ED7] sm:text-sm dark:bg-[#FFC928] dark:text-[#06285C] dark:hover:bg-[#eab308]"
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

          {/* Compact Tools Row: India Interactive Atlas + Typing + Flashcards */}
          <motion.section {...SECTION_REVEAL} className="pt-10">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  to: '/india-map',
                  title: 'Interactive India Atlas',
                  desc: 'Explore 28 States, 8 UTs, rivers, districts & quick map quizzes.',
                  cta: 'Open India Atlas',
                  icon: MapIcon,
                  color: 'bg-[#0B5ED7]',
                },
                {
                  to: '/typing',
                  title: 'WPM Typing Practice',
                  desc: 'Timed speed and accuracy drills for SSC CHSL, CGL & Clerkship.',
                  cta: 'Start Typing',
                  icon: Keyboard,
                  color: 'bg-[#15803D]',
                },
                {
                  to: '/flashcards',
                  title: 'Revision Flashcards',
                  desc: `${publishedFlashcardsCount} cards with hands-free audio listen mode.`,
                  cta: 'Revise Cards',
                  icon: Layers,
                  color: 'bg-[#6D28D9]',
                },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    className={`${CARD_SURFACE} group flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 dark:hover:border-[#FFC928]/50`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${tool.color}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#06285C] group-hover:text-[#0B5ED7] dark:text-white dark:group-hover:text-[#FFC928]">
                          {tool.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#4A628A] dark:text-[var(--dark-muted)]">
                          {tool.desc}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                      <span>{tool.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.section>

          {/* Dynamic App Section: Watch & Learn Video Reels */}
          {reelVideos.length > 0 && (
            <motion.section {...SECTION_REVEAL} className="pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-3.5 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#06285C] sm:text-[28px] dark:text-white">
                    Watch &amp; Learn Video Lessons
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                    Bite-sized GK tricks, reasoning shortcuts &amp; class explanations
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollTrack(reelsScroll.ref, -1)}
                    aria-label="Scroll videos left"
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] transition-colors hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrack(reelsScroll.ref, 1)}
                    aria-label="Scroll videos right"
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] transition-colors hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <Link
                    to="/videos"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] px-4 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <span>All Videos</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div
                ref={reelsScroll.setRef}
                className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-3"
              >
                {reelVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      recordVideoWatch(vid.id);
                      setActiveReelVideo(vid);
                    }}
                    className={`${CARD_SURFACE} group flex w-[285px] shrink-0 flex-col overflow-hidden text-left transition-all hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 sm:w-[310px] dark:hover:border-[#FFC928]/50`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#06285C]">
                      <YouTubeThumbnail
                        videoId={vid.youtubeVideoId}
                        customThumbnailUrl={vid.thumbnailUrl}
                        title={vid.title}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFC928] text-[#06285C] shadow-lg">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#0B5ED7] dark:text-[#FFC928]">
                          <span>{vid.category}</span>
                          {vid.duration && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num text-[#4A628A] dark:text-[var(--dark-muted)]">
                                {vid.duration}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 line-clamp-2 font-display text-sm font-bold leading-snug text-[#06285C] group-hover:text-[#0B5ED7] sm:text-base dark:text-white dark:group-hover:text-[#FFC928]">
                          {vid.title}
                        </h3>
                      </div>

                      <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                        <Video className="h-3.5 w-3.5" />
                        <span>Watch Lesson</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </motion.section>
          )}

          {/* Featured PDF Study Notes Carousel */}
          {featuredMaterials.length > 0 && (
            <motion.section {...SECTION_REVEAL} className="pt-10">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-3.5 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#06285C] sm:text-[28px] dark:text-white">
                    Featured PDF Notes
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                    Latest uploaded study materials ready to read and download
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {featuredMaterials.length > 3 && (
                    <>
                      <button
                        type="button"
                        onClick={() => scrollTrack(notesScroll.ref, -1)}
                        aria-label="Scroll notes left"
                        className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollTrack(notesScroll.ref, 1)}
                        aria-label="Scroll notes right"
                        className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] text-[#06285C] hover:bg-[#EAF1FD] sm:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <Link
                    to="/materials"
                    className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--light-line)] bg-[var(--light-surface)] px-4 text-xs font-bold text-[#06285C] hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928]"
                  >
                    <span>All PDFs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div
                ref={notesScroll.setRef}
                className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-3"
              >
                {featuredMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className={`${CARD_SURFACE} flex w-[275px] shrink-0 snap-start flex-col justify-between overflow-hidden transition-all hover:border-[#0B5ED7]/45 sm:w-[295px] dark:hover:border-[#FFC928]/50`}
                  >
                    <div>
                      <Link to={`/materials?mat=${encodeURIComponent(mat.id)}`} className="block">
                        <MaterialThumbnail material={mat} />
                      </Link>
                      <div className="p-4">
                        <div className="text-xs font-medium text-[#4A628A] dark:text-[var(--dark-muted)]">
                          {mat.subject} · {mat.pages ? `${mat.pages} Pages` : 'PDF'}
                        </div>
                        <h3 className="mt-1 line-clamp-2 font-display text-base font-bold text-[#06285C] dark:text-white">
                          {mat.title}
                        </h3>
                        <div className="mt-2.5 flex items-center gap-3 text-[11px] font-medium text-[#4A628A] dark:text-[var(--dark-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5 text-[#0B5ED7] dark:text-[#FFC928]" />
                            <span className="font-mono-num text-[#06285C] dark:text-white">
                              {(mat.viewCount || 0).toLocaleString()}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Download className="h-3.5 w-3.5 text-[#15803D]" />
                            <span className="font-mono-num text-[#06285C] dark:text-white">
                              {(mat.downloadCount || 0).toLocaleString()}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <Link
                        to={`/materials?mat=${encodeURIComponent(mat.id)}`}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#EAF1FD] px-3.5 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white dark:bg-[#132C52] dark:text-white dark:hover:bg-[#FFC928] dark:hover:text-[#06285C]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Open Notes</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Dynamic App Section: Daily GK Question & Live Leaderboard */}
          {isSectionVisible('quiz') && (
            <motion.section {...SECTION_REVEAL} className="pt-12">
              <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
                <div className="flex flex-col">
                  <div className="border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                    <h2 className="font-editorial text-2xl font-bold text-[#06285C] dark:text-white">
                      {getSectionHeading('quiz', t.home.dailyGkTitle)}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                      {t.home.dailyGkSub}
                    </p>
                  </div>

                  <div className={`${CARD_SURFACE} mt-4 flex flex-1 flex-col justify-between p-5 sm:p-6`}>
                    <div>
                      <DemoLabel text={t.home.dailyGkTitle} />
                      <h3 className="mt-2 font-display text-lg font-bold text-[#06285C] dark:text-white">
                        {t.home.dailyGkQuestion}
                      </h3>
                      <div className="mt-4 space-y-2">
                        {t.home.dailyGkOptions.map((opt, idx) => {
                          const isCorrect = idx === 1;
                          const isSel = gkSelected === idx;
                          let cls =
                            'border-[var(--light-line)] bg-[#F7F9FE] text-[#06285C] hover:border-[#0B5ED7] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:border-[#FFC928]';
                          if (gkSelected !== null) {
                            if (isCorrect) {
                              cls =
                                'border-[#15803D] bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200';
                            } else if (isSel) {
                              cls =
                                'border-[#C81E1E] bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-200';
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                if (gkSelected === null) setGkSelected(idx);
                              }}
                              className={`block min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {gkSelected !== null && (
                        <p
                          className={`mt-3 text-xs font-semibold ${
                            gkSelected === 1 ? 'text-[#15803D]' : 'text-[#C81E1E]'
                          }`}
                        >
                          {gkSelected === 1 ? t.home.dailyGkCorrect : t.home.dailyGkWrong}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--light-line)] pt-4 dark:border-[var(--dark-line)]">
                      <span className="text-xs font-medium text-[#4A628A] dark:text-[var(--dark-muted)]">
                        Want to challenge friends live?
                      </span>
                      <Link
                        to="/battle"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#06285C] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0B5ED7] dark:bg-[#FFC928] dark:text-[#06285C]"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>1v1 Quiz Battle</span>
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col">
                  <div className="flex items-end justify-between border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                    <div>
                      <h2 className="font-editorial text-2xl font-bold text-[#06285C] dark:text-white">
                        {t.home.leaderboardTitle}
                      </h2>
                      <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                        {t.home.leaderboardSub}
                      </p>
                    </div>
                    <Link
                      to="/leaderboard"
                      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#0B5ED7] hover:underline sm:text-sm dark:text-[#FFC928]"
                    >
                      <span>View All</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>

                  <div
                    className={`${CARD_SURFACE} mt-4 flex-1 divide-y divide-[var(--light-line)] px-5 dark:divide-[var(--dark-line)]`}
                  >
                    {leaderboardLoading && leaderboardEntries.length === 0 ? (
                      [1, 2, 3, 4].map((n) => (
                        <div key={n} className="flex items-center justify-between py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 animate-pulse rounded-full bg-[#EAF1FD] dark:bg-[var(--dark-soft)]" />
                            <div className="space-y-1.5">
                              <div className="h-4 w-28 animate-pulse rounded bg-[#EAF1FD] dark:bg-[var(--dark-soft)]" />
                              <div className="h-3 w-20 animate-pulse rounded bg-[#EAF1FD] dark:bg-[var(--dark-soft)]" />
                            </div>
                          </div>
                          <div className="h-4 w-14 animate-pulse rounded bg-[#EAF1FD] dark:bg-[var(--dark-soft)]" />
                        </div>
                      ))
                    ) : leaderboardEntries.length === 0 ? (
                      <div className="py-10 text-center">
                        <Trophy className="mx-auto h-8 w-8 text-[#FFC928]" />
                        <p className="mt-2 text-sm font-semibold text-[#06285C] dark:text-white">
                          No live scores recorded yet
                        </p>
                        <p className="mt-1 text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                          Complete a mock test or quiz while signed in to take #1.
                        </p>
                        <Link
                          to="/tests"
                          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFC928] px-5 py-2 text-xs font-bold text-[#06285C]"
                        >
                          <span>{t.home.exploreMocks}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ) : (
                      leaderboardEntries.slice(0, 4).map((entry, idx) => {
                        const isMe = Boolean(firebaseUser && entry.uid === firebaseUser.uid);
                        return (
                          <div key={entry.uid} className="flex items-center justify-between py-4">
                            <div className="flex items-center gap-3">
                              <span
                                className={`grid h-8 w-8 place-items-center rounded-full font-mono-num text-sm font-extrabold ${
                                  idx === 0
                                    ? 'bg-[#FFC928] text-[#06285C]'
                                    : idx === 1
                                      ? 'bg-[#06285C] text-white dark:bg-slate-200 dark:text-slate-900'
                                      : 'bg-[#EAF1FD] text-[#0B5ED7] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-text)]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div>
                                <div className="flex items-center gap-1.5 text-sm font-bold text-[#06285C] dark:text-white">
                                  <span>{entry.displayName}</span>
                                  {isMe && (
                                    <span className="text-[11px] font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                                      (You)
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                                  {entry.targetExam || 'SSC'}
                                  {entry.testsCompleted > 0
                                    ? ` · ${entry.testsCompleted} tests`
                                    : ` · ${t.home.weeklyPoints}`}
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-num text-sm font-bold text-[#0B5ED7] dark:text-[#FFC928]">
                              {entry.points.toLocaleString('en-IN')} {t.common.pts}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* Latest Job Updates */}
          {isSectionVisible('jobs') && (
            <motion.section {...SECTION_REVEAL} className="pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--light-line)] pb-3 dark:border-[var(--dark-line)]">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#06285C] dark:text-white">
                    {getSectionHeading('jobs', t.home.jobsTitle)}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#4A628A] dark:text-[var(--dark-muted)]">
                    {t.home.jobsSub}
                  </p>
                </div>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-bold text-[#0B5ED7] hover:underline dark:text-[#FFC928]"
                >
                  <span>{t.common.viewAll}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div
                className={`${CARD_SURFACE} mt-4 divide-y divide-[var(--light-line)] px-5 dark:divide-[var(--dark-line)]`}
              >
                {state.jobs
                  .filter((j) => j.published !== false)
                  .slice(0, 3)
                  .map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <Briefcase className="mt-1 h-4 w-4 shrink-0 text-[#0B5ED7] dark:text-[#FFC928]" />
                        <div>
                          <div className="font-bold text-[#06285C] dark:text-white">{job.title}</div>
                          <div className="mt-0.5 text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                            {job.organization} · {t.updates.deadline}: {job.deadline}
                          </div>
                        </div>
                      </div>
                      <Link
                        to="/jobs"
                        className="inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-[var(--light-line)] bg-[#EAF1FD] px-4 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[#FFC928] dark:hover:text-[#06285C]"
                      >
                        {t.common.details}
                      </Link>
                    </div>
                  ))}
              </div>
            </motion.section>
          )}

          {/* Section 6: What our learners say — 3 Real Review Cards */}
          <motion.section {...SECTION_REVEAL} className="pt-12 pb-12">
            <div className="mb-6 text-center">
              <h2 className="font-editorial text-[28px] font-bold leading-tight text-[#06285C] sm:text-[34px] dark:text-white">
                What our learners say
              </h2>
              <p className="mt-1 text-[15px] text-[#4A628A] dark:text-[var(--dark-muted)]">
                Real feedback from SSC, Railway &amp; WBPSC aspirants
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STUDENT_STORIES.map((story) => (
                <div key={story.name} className={`${CARD_SURFACE} flex flex-col justify-between p-[22px]`}>
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                      <span
                        className="inline-flex items-center gap-0.5 text-[#eab308]"
                        aria-label="5 out of 5 stars"
                      >
                        {[0, 1, 2, 3, 4].map((n) => (
                          <Star key={n} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </span>
                      <span className="font-mono-num">{story.date}</span>
                    </div>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#06285C] dark:text-[#D8E4F8]">
                      &ldquo;{story.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-4">
                    <div className="text-sm font-bold text-[#06285C] dark:text-white">
                      {story.name}
                    </div>
                    <div className="text-xs text-[#4A628A] dark:text-[var(--dark-muted)]">
                      {story.location}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Compact FAQ Accordion */}
          {isSectionVisible('faq') && (
            <motion.section {...SECTION_REVEAL} className="pb-12">
              <div className="mb-6 text-center">
                <h2 className="font-editorial text-[28px] font-bold text-[#06285C] sm:text-[32px] dark:text-white">
                  {getSectionHeading('faq', t.home.faqTitle)}
                </h2>
              </div>
              <div
                className={`${CARD_SURFACE} mx-auto max-w-3xl divide-y divide-[var(--light-line)] dark:divide-[var(--dark-line)]`}
              >
                {t.home.faqs.map((faq) => (
                  <details key={faq.q} className="group p-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-[#06285C] dark:text-white">
                      <span>{faq.q}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#4A628A] transition-transform group-open:rotate-180 dark:text-[var(--dark-muted)]" />
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4A628A] dark:text-[var(--dark-muted)]">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </motion.section>
          )}
        </div>

        {/* Section 7: Pre-footer Navy CTA Band */}
        <section className="border-b border-[#35548A] bg-[#06285C] px-6 py-7 text-white">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-[26px] font-bold leading-tight sm:text-[28px]">
                Your dream job is possible!
              </h2>
              <p className="mt-0.5 text-[15px] text-[#D8E4F8]">
                Start preparing today with LearnWith TG.
              </p>
            </div>
            <Link
              to="/tests"
              className="inline-flex items-center justify-center rounded-full border border-[#FFC928] bg-[#FFC928] px-6 py-3 text-[15px] font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
            >
              Start Learning Now
            </Link>
          </div>
        </section>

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
