import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  FileText,
  Globe,
  HelpCircle,
  Home,
  Info,
  Keyboard,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Map as MapIcon,
  Megaphone,
  Menu,
  MessagesSquare,
  Moon,
  Newspaper,
  PlayCircle,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Target,
  Trophy,
  User,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOGO_URL } from '../data/demoData';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../i18n';
import {
  FooterSocialLinks,
  SESSION_POPUP_KEY,
  WelcomeNotificationPopup,
  buildSocialChannels,
} from './SocialCommunity';
import {
  NEW_YEAR_2027_SESSION_KEY,
  NewYear2027Modal,
  isNewYear2027Active,
} from './NewYear2027Modal';
import { OfflineIndicator, PWAInstallButton } from './PWAInstall';
import { GlobalSearchModal } from './GlobalSearchModal';
import { ExamLogoBadge } from './ExamLogoBadge';
import { SectionAtmosphere } from './SectionAtmosphere';
import { SeoHead } from './SeoHead';
import { YouTubePlayBadgeIcon } from './YouTubeMedia';
import { NavigationProgressBar } from './BrandLoader';
import { useWheelScrollRef } from '../utils/useHorizontalWheelScroll';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    t,
    toastMessage,
    toggleTheme,
    setLanguage,
    unreadNotificationsCount,
    firebaseUser,
    isAdmin,
    liveVisitorCount,
    totalVisitorCount,
    reportVisitorPath,
    examCategories,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [examsOpen, setExamsOpen] = useState(false);
  const [welcomePopupOpen, setWelcomePopupOpen] = useState(false);
  const [newYearOpen, setNewYearOpen] = useState(false);
  const [newYearDone, setNewYearDone] = useState(false);
  const newYearActive = useMemo(() => isNewYear2027Active(), []);

  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const examsDropdownRef = useRef<HTMLDivElement>(null);
  const examSlideBarWheel = useWheelScrollRef<HTMLDivElement>();
  const location = useLocation();

  const headerSocials = useMemo(
    () =>
      buildSocialChannels(state.communityConfig).filter((ch) =>
        ['youtube', 'facebook', 'instagram', 'telegram'].includes(ch.key)
      ),
    [state.communityConfig]
  );

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isIndiaMapRoute =
    location.pathname === '/india-map' || location.pathname.startsWith('/india-map/');
  const isAtlasFrameCollision =
    typeof window !== 'undefined' &&
    (window.name === 'tg-india-map-frame' ||
      (window.frameElement instanceof Element &&
        window.frameElement.getAttribute('data-tg-atlas-frame') === '1'));

  useEffect(() => {
    reportVisitorPath(location.pathname);
  }, [location.pathname, reportVisitorPath]);

  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
    setMoreOpen(false);
    setExamsOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!moreOpen && !examsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreOpen && moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (examsOpen && examsDropdownRef.current && !examsDropdownRef.current.contains(e.target as Node)) {
        setExamsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setExamsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [moreOpen, examsOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [drawerOpen]);

  useEffect(() => {
    if (isAdminRoute) return;
    const handleGlobalSearchShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalSearchShortcut);
    return () => window.removeEventListener('keydown', handleGlobalSearchShortcut);
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || !newYearActive) {
      setNewYearDone(true);
      return;
    }
    try {
      if (sessionStorage.getItem(NEW_YEAR_2027_SESSION_KEY) === '1') {
        setNewYearDone(true);
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }
    const timer = window.setTimeout(() => {
      setNewYearOpen(true);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [isAdminRoute, newYearActive]);

  const dismissNewYearPopup = () => {
    setNewYearOpen(false);
    setNewYearDone(true);
    try {
      sessionStorage.setItem(NEW_YEAR_2027_SESSION_KEY, '1');
    } catch {
      // Ignore storage access restrictions
    }
  };

  useEffect(() => {
    if (isAdminRoute || !newYearDone || !state.communityConfig.popupEnabled) return;
    try {
      if (sessionStorage.getItem(SESSION_POPUP_KEY) === '1') return;
    } catch {
      // Ignore storage access restrictions
    }
    const timer = window.setTimeout(() => {
      setWelcomePopupOpen(true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [isAdminRoute, newYearDone, state.communityConfig.popupEnabled]);

  const dismissWelcomePopup = () => {
    setWelcomePopupOpen(false);
    try {
      sessionStorage.setItem(SESSION_POPUP_KEY, '1');
    } catch {
      // Ignore storage access restrictions
    }
  };

  const primaryLinks = useMemo(
    () => [
      { to: '/', label: t.nav.home, icon: Home, iconClass: 'text-[#0B63F6]', end: true },
      { to: '/exams', label: t.nav.exams, icon: FileCheck2, iconClass: 'text-[#0B63F6]', isExamsMenu: true },
      { to: '/tests?type=Mock+Test', label: t.nav.mockTests, icon: CheckSquare, iconClass: 'text-[#0B63F6]' },
      { to: '/tests?type=Daily+Quiz', label: t.nav.quizzes, icon: Trophy, iconClass: 'text-[#F59E0B]' },
      { to: '/videos', label: t.nav.videos, icon: PlayCircle, iconClass: 'text-[#0B63F6]' },
      { to: '/materials', label: t.nav.materials, icon: BookOpen, iconClass: 'text-[#0284C7]' },
      { to: '/india-map', label: 'India Map', icon: MapIcon, iconClass: 'text-[#059669]' },
    ],
    [t]
  );

  const moreLinks = useMemo(
    () => [
      { to: '/battle', label: t.nav.battle, desc: '1v1 & Group live MCQ battle room', icon: Swords },
      { to: '/doubts', label: 'Doubt Forum', desc: 'Ask questions & pin best peer answers', icon: MessagesSquare },
      { to: '/courses', label: t.nav.courses, desc: 'Structured course playlists & checklists', icon: Video },
      { to: '/flashcards', label: 'Flashcards', desc: 'Audio GK & static revision cards', icon: Layers },
      { to: '/cheatsheets', label: 'Cheat-Sheets', desc: 'Maths formulas, tricks, dates & shortcuts', icon: Sparkles },
      { to: '/cutoffs', label: 'Cutoff Guide', desc: 'Safe score calculator & category cutoffs', icon: Target },
      { to: '/typing', label: t.nav.typing, desc: 'SSC & Clerkship WPM speed test', icon: Keyboard },
      { to: '/affairs', label: t.nav.affairs, desc: 'Daily current affairs & capsules', icon: Newspaper },
      { to: '/jobs', label: t.nav.jobs, desc: 'Govt job alerts & official portals', icon: Briefcase },
      { to: '/planner', label: t.nav.planner, desc: 'Daily study targets & checklist', icon: CalendarDays },
      { to: '/leaderboard', label: t.nav.leaderboard, desc: 'Weekly aspirant ranking table', icon: Trophy },
      { to: '/saved', label: 'Saved Bookmarks', desc: 'Saved PDFs, questions, videos & jobs', icon: Bookmark },
      { to: '/dashboard', label: t.nav.dashboard, desc: 'Accuracy chart & test history', icon: LayoutDashboard },
      { to: '/about', label: t.nav.about, desc: 'Mission & platform information', icon: Info },
      ...(isAdmin
        ? [{ to: '/admin', label: t.nav.admin, desc: 'Manage content, tests & settings', icon: Shield }]
        : []),
    ],
    [t, isAdmin]
  );

  const sheetTools = useMemo(
    () => [
      { to: '/exams', label: t.nav.exams, icon: BookOpen },
      { to: '/india-map', label: 'India Map', icon: MapIcon },
      { to: '/tests?type=Daily+Quiz', label: t.nav.quizzes, icon: HelpCircle },
      ...moreLinks.map((m) => ({ to: m.to, label: m.label, icon: m.icon })),
    ],
    [t.nav.exams, t.nav.quizzes, moreLinks]
  );

  const isNavItemActive = (to: string, end?: boolean) => {
    const [targetPath, targetSearch] = to.split('?');
    if (end) return location.pathname === targetPath;
    if (targetPath === '/tests' && targetSearch) {
      return (
        location.pathname === '/tests' &&
        location.search.includes(targetSearch.split('=')[1] || '')
      );
    }
    return location.pathname === targetPath || location.pathname.startsWith(`${targetPath}/`);
  };

  const isMoreActive = useMemo(
    () => moreLinks.some((item) => isNavItemActive(item.to)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.pathname, location.search, moreLinks]
  );

  if (isAtlasFrameCollision) {
    return <>{children}</>;
  }

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[var(--light-bg)] text-[var(--light-text)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
        <SeoHead />
        <NavigationProgressBar />
        {children}
        <OfflineIndicator />
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[var(--yellow)]/40 bg-[var(--navy)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--light-bg)] text-[var(--light-text)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
      <SeoHead />
      <NavigationProgressBar />

      {/* Mobile Festive 2027 Strip (auto-hides after 7 Jan 2027) */}
      {newYearActive && (
        <button
          type="button"
          onClick={() => setNewYearOpen(true)}
          className="flex w-full items-center justify-center gap-2 bg-[linear-gradient(90deg,#031F52_0%,#0B3E9C_50%,#031F52_100%)] px-3 py-1.5 text-[11.5px] font-bold text-white sm:hidden"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FFC928]" />
          <span className="truncate">
            <strong className="font-extrabold text-[#FFC928]">শুভ নববর্ষ ২০২৭!</strong>{' '}
            Tap for New Year Wishes
          </span>
        </button>
      )}

      {/* Royal Navy Announcement Bar with Follow Us Social Icons */}
      <div className="relative hidden overflow-hidden bg-[linear-gradient(90deg,#031F52_0%,#0B3E9C_50%,#031F52_100%)] text-white sm:block">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-4 top-0 h-full w-20 -skew-x-12 bg-[linear-gradient(90deg,#0B63F6_0%,#0B63F6_45%,transparent_45%,transparent_62%,#0B63F6_62%,#0B63F6_82%,transparent_82%)] opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 top-0 h-full w-20 skew-x-12 bg-[linear-gradient(270deg,#0B63F6_0%,#0B63F6_45%,transparent_45%,transparent_62%,#0B63F6_62%,#0B63F6_82%,transparent_82%)] opacity-45"
        />
        <div className="relative z-10 mx-auto flex max-w-[1320px] items-center justify-center gap-4 px-4 py-2 text-[12px] font-medium">
          <div className="flex min-w-0 items-center gap-2 truncate">
            <Megaphone className="h-4 w-4 shrink-0 text-[#FFC928]" />
            <span className="truncate">
              <strong className="font-extrabold text-[#FFC928]">
                {newYearActive ? 'Happy New Year 2027!' : 'New:'}
              </strong>{' '}
              Everything on Learn With TG is{' '}
              <strong className="font-extrabold text-[#FFC928]">100% free.</strong>{' '}
              {!newYearActive && 'No subscription, no locked content. '}
              <span className="text-[#CFE2FF]">- English, বাংলা &amp; हिन्दी</span>
            </span>
            {newYearActive && (
              <button
                type="button"
                onClick={() => setNewYearOpen(true)}
                className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FFC928]/50 bg-[#FFC928]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFE28A] transition hover:bg-[#FFC928] hover:text-[#06285C]"
              >
                <Sparkles className="h-3 w-3" />
                2027
              </button>
            )}
          </div>

          {headerSocials.length > 0 && (
            <div className="flex shrink-0 items-center gap-2 border-l border-white/25 pl-4">
              <span className="text-[11px] font-bold text-[#E6EEFC]">Follow Us:</span>
              <div className="flex items-center gap-1.5">
                {headerSocials.map((ch) => (
                  <a
                    key={ch.key}
                    href={ch.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={ch.label}
                    title={ch.label}
                    className={`flex h-6 w-6 items-center justify-center rounded-full shadow-xs transition-transform hover:scale-110 [&_svg]:h-3.5 [&_svg]:w-3.5 ${ch.iconBg}`}
                  >
                    {ch.icon}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Global Navigation Header (White Bar + Icon-Over-Label Nav) */}
      <header className="sticky top-0 z-40 border-b border-[#E3ECFA] bg-white/98 shadow-[0_6px_22px_rgba(6,40,92,0.08)] backdrop-blur-md dark:border-[var(--dark-line)] dark:bg-[#071429]/95">
        <div className="mx-auto flex h-[58px] max-w-[1320px] items-center justify-between gap-2 px-3 sm:px-6 lg:h-[76px] lg:gap-3 lg:px-6">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex min-w-0 shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5"
            title={t.brand.name}
          >
            <img
              src={LOGO_URL}
              alt={t.brand.logoAlt}
              className="h-9 w-9 shrink-0 rounded-full border-2 border-[#0B5ED7] bg-white object-cover shadow-[0_4px_10px_rgba(11,94,215,0.18)] sm:h-11 sm:w-11 dark:border-[#FFC928]"
              referrerPolicy="no-referrer"
            />
            <div className="hidden sm:block">
              <div className="font-display text-[19px] font-extrabold leading-none tracking-tight text-[#06285C] dark:text-white">
                LearnWith <span className="text-[#0B63F6] dark:text-[#FFC928]">TG</span>
              </div>
              <div className="mt-1 text-[11px] font-semibold italic leading-none text-[#0B5ED7] dark:text-[#93C5FD]">
                {t.brand.tagline}
              </div>
            </div>
            <span className="truncate font-display text-sm font-extrabold tracking-tight text-[#06285C] sm:hidden dark:text-white">
              LearnWith <span className="text-[#0B63F6] dark:text-[#FFC928]">TG</span>
            </span>
          </Link>

          {/* Desktop Icon-Over-Label Navigation */}
          <LayoutGroup id="desktop-primary-nav">
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 lg:flex xl:gap-2"
            >
              {primaryLinks.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.to, item.end);

                if (item.isExamsMenu) {
                  return (
                    <div key={item.to} ref={examsDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setExamsOpen((v) => !v);
                          setMoreOpen(false);
                        }}
                        aria-expanded={examsOpen}
                        aria-haspopup="menu"
                        className={`relative flex min-w-[56px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-2xl px-2 py-2 text-[11px] leading-none transition-all xl:min-w-[64px] xl:px-2.5 xl:text-[12px] ${
                          active || examsOpen
                            ? 'bg-[linear-gradient(180deg,#2C92FF_0%,#0B63F6_100%)] font-bold text-white shadow-[0_8px_18px_rgba(11,99,246,0.34)]'
                            : 'font-bold text-[#06285C] hover:bg-[#F0F6FF] dark:text-[#D8E4F8] dark:hover:bg-[#0D1F3C]'
                        }`}
                      >
                        <Icon
                          className={`h-[21px] w-[21px] ${active || examsOpen ? 'text-white' : item.iconClass}`}
                          strokeWidth={2.2}
                        />
                        <span className="inline-flex items-center gap-0.5">
                          <span>{item.label}</span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${examsOpen ? 'rotate-180' : ''}`}
                          />
                        </span>
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-1.5 h-1 w-10 rounded-full bg-[#0B63F6]/35"
                          />
                        )}
                      </button>

                      <AnimatePresence>
                        {examsOpen && (
                          <motion.div
                            role="menu"
                            initial={{ opacity: 0, y: -8, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute left-0 top-full z-50 mt-2.5 max-h-[calc(100vh-110px)] w-72 origin-top-left overflow-y-auto rounded-2xl border border-[#DCE8FA] bg-white p-2 shadow-[0_14px_34px_rgba(6,40,92,0.16)] dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]"
                          >
                            <Link
                              to="/exams"
                              role="menuitem"
                              onClick={() => setExamsOpen(false)}
                              className="mb-1 flex items-center justify-between rounded-xl bg-[#EAF3FF] px-3 py-2 text-xs font-bold text-[#0B63F6] hover:bg-[#DCEBFF] dark:bg-[#132C52] dark:text-[#FFC928]"
                            >
                              <span>Explore All Exam Categories</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <div className="space-y-0.5">
                              {examCategories.map((ex) => (
                                <Link
                                  key={ex.id}
                                  to={`/exams/${ex.id}`}
                                  role="menuitem"
                                  onClick={() => setExamsOpen(false)}
                                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-[#06285C] transition-colors hover:bg-[#F0F6FF] dark:text-white dark:hover:bg-[#132C52]"
                                >
                                  <ExamLogoBadge id={ex.id} name={ex.name} sizeClass="h-7 w-7" />
                                  <span className="truncate">{ex.name}</span>
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative flex min-w-[54px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-2xl px-2 py-2 text-[11px] leading-none transition-all xl:min-w-[62px] xl:px-2.5 xl:text-[12px] ${
                      active
                        ? 'bg-[linear-gradient(180deg,#2C92FF_0%,#0B63F6_100%)] font-bold text-white shadow-[0_8px_18px_rgba(11,99,246,0.34)]'
                        : 'font-bold text-[#06285C] hover:bg-[#F0F6FF] dark:text-[#D8E4F8] dark:hover:bg-[#0D1F3C]'
                    }`}
                  >
                    <Icon
                      className={`h-[21px] w-[21px] ${active ? 'text-white' : item.iconClass}`}
                      strokeWidth={2.2}
                    />
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="desktopNavUnderline"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute -bottom-1.5 h-1 w-10 rounded-full bg-[#0B63F6]/35 dark:bg-[#FFC928]/60"
                      />
                    )}
                  </Link>
                );
              })}

              {/* More Dropdown */}
              <div ref={moreDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen((v) => !v);
                    setExamsOpen(false);
                  }}
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  className={`relative flex min-w-[52px] flex-col items-center justify-center gap-1 whitespace-nowrap rounded-2xl px-2 py-2 text-[11px] leading-none transition-all xl:min-w-[58px] xl:px-2.5 xl:text-[12px] ${
                    moreOpen || isMoreActive
                      ? 'bg-[linear-gradient(180deg,#2C92FF_0%,#0B63F6_100%)] font-bold text-white shadow-[0_8px_18px_rgba(11,99,246,0.34)]'
                      : 'font-bold text-[#06285C] hover:bg-[#F0F6FF] dark:text-[#D8E4F8] dark:hover:bg-[#0D1F3C]'
                  }`}
                >
                  <LayoutGrid
                    className={`h-[21px] w-[21px] ${moreOpen || isMoreActive ? 'text-white' : 'text-[#06285C] dark:text-[#D8E4F8]'}`}
                    strokeWidth={2.1}
                  />
                  <span className="inline-flex items-center gap-0.5">
                    <span>More</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}
                    />
                  </span>
                </button>

                <AnimatePresence>
                  {moreOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 top-full z-50 mt-2.5 max-h-[calc(100vh-110px)] w-72 origin-top-right overflow-y-auto rounded-2xl border border-[#DCE8FA] bg-white p-2 shadow-[0_14px_34px_rgba(6,40,92,0.16)] dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]"
                    >
                      {/* Compact Language Switcher inside More menu */}
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#DCE8FA] bg-[#F4F8FF] px-3 py-2 dark:border-[var(--dark-line)] dark:bg-[#071429]">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#06285C] dark:text-white">
                          <Globe className="h-3.5 w-3.5 text-[#0B63F6] dark:text-[#FFC928]" />
                          <span>Language</span>
                        </span>
                        <select
                          aria-label={t.nav.languageLabel}
                          value={state.language}
                          onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                          className="cursor-pointer rounded-lg border border-[#CFE0FA] bg-white px-2 py-1 text-xs font-bold text-[#06285C] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[#0D1F3C] dark:text-white"
                        >
                          {LANGUAGE_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-0.5">
                        {moreLinks.map((item) => {
                          const Icon = item.icon;
                          const active = isNavItemActive(item.to);
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              role="menuitem"
                              onClick={() => setMoreOpen(false)}
                              className={`flex items-start gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                                active
                                  ? 'bg-[#EAF3FF] text-[#0B63F6] dark:bg-[#132C52] dark:text-[#FFC928]'
                                  : 'text-[#06285C] hover:bg-[#F4F8FF] dark:text-white dark:hover:bg-[#132C52]'
                              }`}
                            >
                              <Icon
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  active ? 'text-[#0B63F6] dark:text-[#FFC928]' : 'text-[#4A628A] dark:text-[var(--dark-muted)]'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="font-semibold leading-snug">{item.label}</div>
                                <div className="text-[11px] text-[#4A628A] dark:text-[var(--dark-muted)]">
                                  {item.desc}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </nav>
          </LayoutGroup>

          {/* Right Utility Controls: Search Pill, Theme Circle, Bell Circle, Gold-Bordered Login Pill */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.common.search}
              title={`${t.globalSearch.triggerLabel} (${t.globalSearch.shortcutHint})`}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[#CFE0FA] bg-[#F4F8FF] px-3 text-[#06285C] shadow-[inset_0_1px_2px_rgba(6,40,92,0.04)] transition-colors hover:border-[#0B63F6]/60 hover:bg-white sm:w-44 sm:justify-between xl:w-52 dark:border-[var(--dark-line)] dark:bg-[#0D1F3C] dark:text-white dark:hover:border-[#FFC928]/50"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-4 w-4 shrink-0 text-[#06285C] dark:text-[#FFC928]" />
                <span className="hidden truncate text-[12px] font-medium text-[#4A628A] sm:inline dark:text-[var(--dark-muted)]">
                  Search here...
                </span>
              </span>
              <kbd className="hidden shrink-0 rounded-full bg-[#DCEBFF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0B63F6] sm:inline dark:bg-[#132C52] dark:text-[#FFC928]">
                {t.globalSearch.shortcutHint}
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.nav.toggleTheme}
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#CFE0FA] bg-white text-[#06285C] shadow-[0_2px_8px_rgba(6,40,92,0.06)] transition-colors hover:bg-[#EAF3FF] lg:inline-flex dark:border-[var(--dark-line)] dark:bg-[#0D1F3C] dark:text-white dark:hover:bg-[#132C52]"
            >
              {state.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#FFC928]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              to="/notifications"
              aria-label={t.nav.notifications}
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#CFE0FA] bg-white text-[#06285C] shadow-[0_2px_8px_rgba(6,40,92,0.06)] transition-colors hover:bg-[#EAF3FF] dark:border-[var(--dark-line)] dark:bg-[#0D1F3C] dark:text-white dark:hover:bg-[#132C52]"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono-num text-[10px] font-extrabold text-white shadow-xs">
                  {unreadNotificationsCount}
                </span>
              )}
            </Link>

            <div className="hidden 2xl:block">
              <PWAInstallButton variant="header" />
            </div>

            {/* Gold-Bordered Royal Navy Login Pill */}
            <Link
              to="/account"
              aria-label={firebaseUser ? state.profile.name : t.nav.account}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-[#FFC928] bg-[linear-gradient(180deg,#0A3A8C_0%,#052052_100%)] px-4 text-xs font-bold text-white shadow-[0_6px_14px_rgba(6,40,92,0.24)] transition-transform active:scale-[0.97] hover:brightness-110 sm:px-5 sm:text-sm"
            >
              <User className="h-4 w-4 shrink-0" />
              <span className="max-w-[74px] truncate sm:max-w-[110px]">
                {firebaseUser ? state.profile.name.split(' ')[0] : t.nav.login}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Floating Target Exam Strip with Angled Blue Target Badge & Logo Icons */}
      {!isAdminRoute && !isIndiaMapRoute && (
        <div className="bg-[linear-gradient(180deg,#F4F8FF_0%,#EDF4FF_100%)] px-3 py-2.5 sm:px-6 lg:px-6 dark:bg-[linear-gradient(180deg,#071429_0%,#0A1A34_100%)]">
          <div className="mx-auto flex max-w-[1320px] items-stretch overflow-hidden rounded-[20px] border border-[#DCE8FA] bg-white shadow-[0_10px_28px_rgba(6,40,92,0.08)] dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]">
            {/* Left Slanted Royal Blue Target Exam Block */}
            <Link
              to="/exams"
              className="group relative flex shrink-0 flex-col items-center justify-center bg-[linear-gradient(135deg,#0B5ED7_0%,#06285C_100%)] px-4 py-2.5 text-center text-white sm:w-[162px] sm:pr-7 sm:[clip-path:polygon(0_0,86%_0,100%_100%,0_100%)]"
            >
              {/* Crisp Bullseye Target SVG */}
              <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0 drop-shadow-sm sm:h-10 sm:w-10" aria-hidden="true">
                <circle cx="23" cy="25" r="18" fill="#EF4444" />
                <circle cx="23" cy="25" r="12.5" fill="#FFFFFF" />
                <circle cx="23" cy="25" r="7.5" fill="#EF4444" />
                <circle cx="23" cy="25" r="3" fill="#FFFFFF" />
                <path d="M23 25 L39 9" stroke="#0B63F6" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M35 8 L40 8 L40 13 L35 13 Z" fill="#38BDF8" />
                <circle cx="23" cy="25" r="1.8" fill="#06285C" />
              </svg>
              <div className="mt-1 font-display text-[13px] font-extrabold leading-tight sm:text-[14px]">
                Target Exam
              </div>
              <div className="mt-0.5 hidden items-center gap-1.5 text-[10.5px] font-semibold italic text-[#DCEBFF] sm:inline-flex">
                <span className="leading-tight">Choose Your Exam</span>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFC928] text-[#06285C] transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3 w-3 stroke-[2.75]" />
                </span>
              </div>
            </Link>

            {/* Right Scrollable Divider-Separated Exam Logo Cards */}
            <LayoutGroup id="target-exam-strip">
              <div
                ref={examSlideBarWheel.setRef}
                className="no-scrollbar flex flex-1 items-stretch overflow-x-auto py-1.5"
              >
                {examCategories.map((ex) => {
                  const isSelectedExam = location.pathname === `/exams/${ex.id}`;
                  return (
                    <Link
                      key={ex.id}
                      to={`/exams/${ex.id}`}
                      className={`group relative flex min-w-[82px] flex-1 shrink-0 flex-col items-center justify-center gap-1.5 border-r border-[#E6EEF9] px-2.5 py-2 text-center transition-colors last:border-r-0 sm:min-w-[94px] dark:border-white/10 ${
                        isSelectedExam
                          ? 'bg-[#EAF3FF] text-[#0B63F6] dark:bg-[#132C52] dark:text-[#FFC928]'
                          : 'text-[#06285C] hover:bg-[#F5F9FF] dark:text-[#E6EEFC] dark:hover:bg-[#132C52]/60'
                      }`}
                    >
                      <ExamLogoBadge
                        id={ex.id}
                        name={ex.name}
                        sizeClass="h-9 w-9 sm:h-10 sm:w-10"
                      />
                      <span className="line-clamp-2 max-w-[92px] text-[11px] font-bold leading-tight sm:text-[11.5px]">
                        {ex.name}
                      </span>
                      {isSelectedExam && (
                        <motion.span
                          layoutId="targetExamActiveBar"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          aria-hidden="true"
                          className="absolute inset-x-3 bottom-0 h-0.5 rounded-t-full bg-[#0B63F6] dark:bg-[#FFC928]"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${isIndiaMapRoute ? 'pb-[58px] lg:pb-0' : 'pb-20 lg:pb-0'}`}>
        {!isAdminRoute && !isIndiaMapRoute && location.pathname !== '/' ? (
          <SectionAtmosphere>{children}</SectionAtmosphere>
        ) : (
          children
        )}
      </main>

      {/* Deep Maroon 4-Column Footer */}
      <footer
        className={`${isIndiaMapRoute ? 'hidden lg:block ' : ''}border-t border-[var(--navy-soft)] bg-[var(--brand-deep)] pb-20 text-[var(--hero-muted)] lg:pb-0 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]`}
      >
        <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-1">
              <div className="flex items-center gap-3">
                <img
                  src={LOGO_URL}
                  alt={t.brand.logoAlt}
                  className="h-11 w-11 rounded-xl border border-[var(--yellow)]/40 bg-white object-cover"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="font-editorial text-base font-bold text-white">
                    {t.brand.name}
                  </div>
                  <div className="text-xs font-semibold text-[var(--yellow)]">
                    {t.brand.tagline}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--hero-muted)]">
                {t.footer.aboutText}
              </p>
              <FooterSocialLinks onOpenPopup={() => setWelcomePopupOpen(true)} />
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-3 md:gap-8">
              <div>
                <h4 className="mb-3 font-display text-sm font-bold text-white">
                  {t.footer.learnCol}
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li><Link to="/exams" className="hover:text-[var(--yellow)]">{t.nav.exams}</Link></li>
                  <li><Link to="/tests?type=Mock+Test" className="hover:text-[var(--yellow)]">{t.nav.mockTests}</Link></li>
                  <li><Link to="/tests?type=Daily+Quiz" className="hover:text-[var(--yellow)]">{t.nav.quizzes}</Link></li>
                  <li><Link to="/materials" className="hover:text-[var(--yellow)]">{t.nav.materials}</Link></li>
                  <li><Link to="/videos" className="hover:text-[var(--yellow)]">{t.nav.videos}</Link></li>
                  <li><Link to="/courses" className="hover:text-[var(--yellow)]">{t.nav.courses}</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="mb-3 font-display text-sm font-bold text-white">
                  {t.footer.toolsCol}
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li><Link to="/battle" className="hover:text-[var(--yellow)]">{t.nav.battle}</Link></li>
                  <li><Link to="/flashcards" className="hover:text-[var(--yellow)]">Flashcards &amp; Audio</Link></li>
                  <li><Link to="/cheatsheets" className="hover:text-[var(--yellow)]">Cheat-Sheets</Link></li>
                  <li><Link to="/cutoffs" className="hover:text-[var(--yellow)]">Cutoff &amp; Safe Score</Link></li>
                  <li><Link to="/india-map" className="hover:text-[var(--yellow)]">India Map</Link></li>
                  <li><Link to="/typing" className="hover:text-[var(--yellow)]">{t.nav.typing}</Link></li>
                  <li><Link to="/planner" className="hover:text-[var(--yellow)]">{t.nav.planner}</Link></li>
                  <li><Link to="/affairs" className="hover:text-[var(--yellow)]">{t.nav.affairs}</Link></li>
                  <li><Link to="/jobs" className="hover:text-[var(--yellow)]">{t.nav.jobs}</Link></li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h4 className="mb-3 font-display text-sm font-bold text-white">
                  {t.footer.platformCol}
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li><Link to="/dashboard" className="hover:text-[var(--yellow)]">{t.nav.dashboard}</Link></li>
                  <li><Link to="/leaderboard" className="hover:text-[var(--yellow)]">{t.nav.leaderboard}</Link></li>
                  <li><Link to="/about" className="hover:text-[var(--yellow)]">{t.nav.about}</Link></li>
                  <li><Link to="/account" className="hover:text-[var(--yellow)]">{t.nav.account}</Link></li>
                  {isAdmin && (
                    <li><Link to="/admin" className="font-semibold text-[var(--yellow)] hover:underline">{t.nav.admin}</Link></li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--navy-soft)] pt-6 text-xs text-[var(--dark-muted)] dark:border-[var(--dark-line)]">
            <span>{t.footer.copyright}</span>
            <div className="flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="footer" />
              <span className="font-mono-num text-[var(--hero-muted)]">
                {liveVisitorCount} online · {totalVisitorCount.toLocaleString()} visitors
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Native-Style Mobile Bottom Tab Bar */}
      <LayoutGroup id="mobile-bottom-tabs">
        <nav
          aria-label="Mobile quick tabs"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--light-line)] bg-[var(--light-surface)]/95 backdrop-blur-md lg:hidden dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]/95"
        >
          <div className="grid h-14 grid-cols-6">
            {[
              { to: '/', label: t.nav.home, icon: Home, end: true },
              { to: '/india-map', label: 'Map', icon: MapIcon },
              { to: '/tests?type=Mock+Test', label: 'Tests', icon: ClipboardList },
              { to: '/videos', label: t.nav.videos, icon: YouTubePlayBadgeIcon },
              { to: '/materials', label: 'Notes', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = !drawerOpen && isNavItemActive(tab.to, tab.end);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] tracking-tight transition-colors active:scale-[0.95] ${
                    active
                      ? 'font-bold text-[var(--navy)] dark:text-[var(--yellow)]'
                      : 'font-medium text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobileBottomTabBar"
                      transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      aria-hidden="true"
                      className="absolute top-0 h-0.5 w-6 rounded-b-full bg-[var(--navy)] dark:bg-[var(--yellow)]"
                    />
                  )}
                  <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={active ? 2.4 : 1.9} />
                  <span className="max-w-[54px] truncate">{tab.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] tracking-tight transition-colors active:scale-[0.95] ${
                drawerOpen || isMoreActive
                  ? 'font-bold text-[var(--navy)] dark:text-[var(--yellow)]'
                  : 'font-medium text-[var(--light-muted)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:text-white'
              }`}
            >
              {(drawerOpen || isMoreActive) && (
                <motion.span
                  layoutId="mobileBottomTabBar"
                  transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-6 rounded-b-full bg-[var(--navy)] dark:bg-[var(--yellow)]"
                />
              )}
              <Menu className="h-[19px] w-[19px] shrink-0" strokeWidth={drawerOpen || isMoreActive ? 2.4 : 1.9} />
              <span className="max-w-[54px] truncate">{t.nav.more}</span>
            </button>
          </div>
        </nav>
      </LayoutGroup>

      {/* Mobile Slide-Up Bottom Action Sheet */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Learn With TG Tools Menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-[var(--dark-bg)]/75 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }}
              className="pb-safe fixed inset-x-0 bottom-0 z-10 flex max-h-[86vh] flex-col rounded-t-3xl border-t border-[var(--light-line)] bg-[var(--light-surface)] shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
            >
            {/* Sheet Drag Handle */}
            <div className="mx-auto my-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[#D8C5B0] dark:bg-[var(--dark-line)]" />

            {/* Sheet Header */}
            <div className="flex items-center justify-between border-b border-[var(--light-line)] px-5 pb-3.5 dark:border-[var(--dark-line)]">
              <div className="flex items-center gap-2.5">
                <img
                  src={LOGO_URL}
                  alt={t.brand.logoAlt}
                  className="h-9 w-9 rounded-xl border border-[var(--light-line)] bg-white object-cover dark:border-[var(--dark-line)]"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="font-editorial text-sm font-bold text-[var(--navy)] dark:text-white">
                    {firebaseUser ? state.profile.name : t.brand.name}
                  </div>
                  <div className="text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    {firebaseUser ? state.profile.exam || t.brand.tagline : t.brand.tagline}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t.nav.close}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--light-muted)] hover:bg-[var(--light-soft)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Sheet Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {/* Quick Preferences Row */}
              <div className="mb-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 text-xs font-bold text-[var(--navy)] transition-colors active:scale-[0.98] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                >
                  {state.theme === 'dark' ? (
                    <>
                      <Sun className="h-4 w-4 text-[var(--yellow)]" />
                      <span>Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 text-[var(--navy)]" />
                      <span>Dark Mode</span>
                    </>
                  )}
                </button>

                <div className="relative flex min-h-[44px] items-center rounded-xl border border-[var(--light-line)] bg-[var(--light-bg)] px-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  <Globe className="mr-2 h-4 w-4 shrink-0 text-[var(--light-muted)] dark:text-[var(--yellow)]" />
                  <select
                    aria-label={t.nav.languageLabel}
                    value={state.language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="h-full w-full cursor-pointer bg-transparent text-xs font-bold text-[var(--navy)] focus:outline-none dark:text-white"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code} className="bg-white text-[var(--navy)] dark:bg-[var(--dark-surface)] dark:text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2-Column Thumb-Friendly Navigation Grid */}
              <div className="mb-2 px-1 text-[11px] font-bold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                Study Hub &amp; Tools
              </div>
              <nav className="grid grid-cols-2 gap-2.5" aria-label="Mobile navigation">
                {sheetTools.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex min-h-[50px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-all active:scale-[0.98] ${
                        active
                          ? 'border-[var(--navy)] bg-[var(--light-soft)] text-[var(--navy)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]'
                          : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--navy)] dark:text-[var(--yellow)]' : 'text-[var(--light-muted)] dark:text-[var(--dark-muted)]'}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-40" />
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Pinned Sheet Footer CTA */}
            <div className="space-y-2 border-t border-[var(--light-line)] bg-[var(--light-bg)]/80 p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]/80">
              <PWAInstallButton variant="drawer" />
              <Link
                to="/account"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-[var(--dark-text)] shadow-xs transition-transform active:scale-[0.98] hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
              >
                <User className="h-4 w-4" />
                <span>{firebaseUser ? `${t.nav.account} · ${state.profile.name}` : `${t.nav.login} / ${t.nav.account}`}</span>
              </Link>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <NewYear2027Modal open={newYearOpen} onClose={dismissNewYearPopup} />
      <WelcomeNotificationPopup open={welcomePopupOpen} onClose={dismissWelcomePopup} />
      <OfflineIndicator />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed bottom-18 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl border border-[var(--yellow)]/50 bg-[var(--navy)] px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg lg:bottom-5"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
};
