import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  Globe,
  HelpCircle,
  Home,
  Info,
  Keyboard,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Moon,
  Newspaper,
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
} from './SocialCommunity';
import { OfflineIndicator, PWAInstallButton } from './PWAInstall';
import { GlobalSearchModal } from './GlobalSearchModal';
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
  const [welcomePopupOpen, setWelcomePopupOpen] = useState(false);

  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const examSlideBarWheel = useWheelScrollRef<HTMLDivElement>();
  const location = useLocation();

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
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [moreOpen]);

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
    if (isAdminRoute || !state.communityConfig.popupEnabled) return;
    try {
      if (sessionStorage.getItem(SESSION_POPUP_KEY) === '1') return;
    } catch {
      // Ignore storage access restrictions
    }
    const timer = window.setTimeout(() => {
      setWelcomePopupOpen(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [isAdminRoute, state.communityConfig.popupEnabled]);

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
      { to: '/', label: t.nav.home, icon: Home, end: true },
      { to: '/exams', label: t.nav.exams, icon: BookOpen },
      { to: '/tests?type=Mock+Test', label: t.nav.mockTests, icon: ClipboardList },
      { to: '/tests?type=Daily+Quiz', label: t.nav.quizzes, icon: HelpCircle },
      { to: '/videos', label: t.nav.videos, icon: YouTubePlayBadgeIcon },
      { to: '/materials', label: t.nav.materials, icon: FileText },
    ],
    [t]
  );

  const moreLinks = useMemo(
    () => [
      { to: '/battle', label: t.nav.battle, desc: '1v1 & Group live MCQ battle room', icon: Swords },
      { to: '/courses', label: t.nav.courses, desc: 'Structured course playlists & checklists', icon: Video },
      { to: '/flashcards', label: 'Flashcards', desc: 'Audio GK & static revision cards', icon: Layers },
      { to: '/cheatsheets', label: 'Cheat-Sheets', desc: 'Maths formulas, tricks, dates & shortcuts', icon: Sparkles },
      { to: '/cutoffs', label: 'Cutoff Guide', desc: 'Safe score calculator & category cutoffs', icon: Target },
      { to: '/india-map', label: 'India Map', desc: 'Interactive 28 states & 8 UTs atlas + quiz', icon: MapIcon },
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

      {/* Slim Maroon Announcement Strip (<=30px) */}
      <div className="hidden border-b border-[var(--navy-soft)] bg-[var(--navy)] px-4 py-1.5 text-center text-[11px] font-medium text-[var(--dark-text)] sm:block dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]">
        <span>
          {t.brand.freeBannerPrefix} · {t.brand.freeBannerText} · English, বাংলা &amp; हिन्दी
        </span>
      </div>

      {/* Sticky Global Top Navigation Header (Warm Ivory + Maroon Accent) */}
      <header className="sticky top-0 z-40 border-b border-[var(--light-line)] bg-[var(--light-surface)]/95 backdrop-blur-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]/95">
        <div className="mx-auto flex h-[54px] max-w-[1280px] items-center justify-between gap-2 px-3 sm:px-6 lg:h-16 lg:gap-3 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex min-w-0 shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5"
            title={t.brand.name}
          >
            <img
              src={LOGO_URL}
              alt={t.brand.logoAlt}
              className="h-8 w-8 shrink-0 rounded-xl border border-[var(--light-line)] bg-white object-cover sm:h-9 sm:w-9 dark:border-[var(--dark-line)]"
              referrerPolicy="no-referrer"
            />
            <div className="hidden sm:block">
              <div className="font-editorial text-base font-bold leading-none tracking-tight text-[var(--navy)] dark:text-[var(--dark-text)]">
                {t.brand.name}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                {t.brand.tagline}
              </div>
            </div>
            <span className="truncate font-editorial text-sm font-bold tracking-tight text-[var(--navy)] sm:hidden dark:text-[var(--dark-text)]">
              {t.brand.name}
            </span>
          </Link>

          {/* Desktop Primary Navigation Links */}
          <LayoutGroup id="desktop-primary-nav">
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 lg:flex"
            >
              {primaryLinks.map((item) => {
                const active = isNavItemActive(item.to, item.end);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative inline-flex h-10 items-center whitespace-nowrap rounded-xl px-3 text-sm transition-colors ${
                      active
                        ? 'font-bold text-[var(--navy)] dark:text-[var(--yellow)]'
                        : 'font-medium text-[var(--light-muted)] hover:bg-[var(--light-bg)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-surface)] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktopNavPill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="desktopNavUnderline"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-x-3 bottom-0.5 z-10 h-0.5 rounded-full bg-[var(--navy)] dark:bg-[var(--yellow)]"
                      />
                    )}
                  </Link>
                );
              })}

              {/* More Dropdown */}
              <div ref={moreDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  className={`relative inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-xl px-3 text-sm transition-colors ${
                    moreOpen || isMoreActive
                      ? 'font-bold text-[var(--navy)] dark:text-[var(--yellow)]'
                      : 'font-medium text-[var(--light-muted)] hover:bg-[var(--light-bg)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-surface)] dark:hover:text-white'
                  }`}
                >
                  {(moreOpen || isMoreActive) && (
                    <motion.span
                      layoutId="desktopNavPill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]"
                    />
                  )}
                  <span className="relative z-10">More</span>
                  <ChevronDown
                    className={`relative z-10 h-4 w-4 transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {moreOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-0 top-full z-50 mt-2 max-h-[calc(100vh-96px)] w-72 origin-top-left overflow-y-auto rounded-2xl border border-[var(--light-line)] bg-[var(--light-surface)] p-2 shadow-xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                    >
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
                                  ? 'bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]'
                                  : 'text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
                              }`}
                            >
                              <Icon
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  active ? 'text-[var(--navy)] dark:text-[var(--yellow)]' : 'text-[var(--light-muted)] dark:text-[var(--dark-muted)]'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="font-semibold leading-snug">{item.label}</div>
                                <div className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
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

          {/* Utility Controls & Profile */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.common.search}
              title={`${t.globalSearch.triggerLabel} (${t.globalSearch.shortcutHint})`}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-2.5 text-[var(--light-text)] transition-colors hover:bg-[var(--light-soft)] sm:border sm:border-[var(--light-line)] sm:bg-white lg:h-9 xl:w-48 xl:justify-between dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)] dark:sm:border-[var(--dark-line)] dark:sm:bg-[var(--dark-surface)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="h-[18px] w-[18px] shrink-0 text-[var(--navy)] lg:h-4 lg:w-4 dark:text-[var(--yellow)]" />
                <span className="hidden truncate text-xs font-medium text-[var(--light-muted)] xl:inline dark:text-[var(--dark-muted)]">
                  {t.globalSearch.triggerLabel}
                </span>
              </span>
              <kbd className="hidden rounded border border-[var(--light-line)] bg-[var(--light-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--light-muted)] xl:inline dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
                {t.globalSearch.shortcutHint}
              </kbd>
            </button>

            <div className="relative hidden items-center lg:flex">
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--light-muted)] dark:text-[var(--dark-muted)]" />
              <select
                aria-label={t.nav.languageLabel}
                value={state.language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="h-9 cursor-pointer rounded-xl border border-[var(--light-line)] bg-white pl-8 pr-2.5 text-xs font-semibold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.nav.toggleTheme}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--light-line)] bg-white text-[var(--light-text)] transition-colors hover:bg-[var(--light-soft)] lg:inline-flex dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
            >
              {state.theme === 'dark' ? <Sun className="h-4 w-4 text-[var(--yellow)]" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/notifications"
              aria-label={t.nav.notifications}
              className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--light-text)] transition-colors hover:bg-[var(--light-soft)] lg:h-9 lg:w-9 lg:border lg:border-[var(--light-line)] lg:bg-white dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)] dark:lg:border-[var(--dark-line)] dark:lg:bg-[var(--dark-surface)]"
            >
              <Bell className="h-[18px] w-[18px] lg:h-4 lg:w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--navy)] px-1 font-mono-num text-[10px] font-extrabold text-[var(--yellow)] shadow-xs lg:-right-1 lg:-top-1">
                  {unreadNotificationsCount}
                </span>
              )}
            </Link>

            <div className="hidden lg:block">
              <PWAInstallButton variant="header" />
            </div>

            {/* Account CTA Button */}
            <Link
              to="/account"
              aria-label={firebaseUser ? state.profile.name : t.nav.account}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-3 text-xs font-bold text-[var(--dark-text)] transition-transform active:scale-[0.97] hover:bg-[var(--navy-soft)] lg:h-9 lg:gap-2 lg:px-3.5 lg:text-sm dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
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

      {/* Target Exam Slide Bar */}
      {!isAdminRoute && (
        <div
          className={`${isIndiaMapRoute ? 'hidden lg:block ' : ''}border-b border-[var(--light-line)] bg-[var(--light-surface)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]`}
        >
          <LayoutGroup id="target-exam-strip">
            <div
              ref={examSlideBarWheel.setRef}
              className="no-scrollbar mx-auto flex max-w-[1280px] items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8"
            >
              <span className="shrink-0 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                Target Exam:
              </span>
              {(() => {
                const isAllExamsRoute = location.pathname === '/exams';
                const isHomeRoute = location.pathname === '/';
                const anyExamActive = examCategories.some((ex) => location.pathname === `/exams/${ex.id}`);
                const highlightAll = isAllExamsRoute || (isHomeRoute && !anyExamActive);
                return (
                  <Link
                    to="/exams"
                    className={`relative inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isAllExamsRoute
                        ? 'font-bold text-[var(--accent-ink)]'
                        : isHomeRoute && !anyExamActive
                          ? 'text-white dark:text-[var(--accent-ink)]'
                          : 'text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
                    }`}
                  >
                    {highlightAll && (
                      <motion.span
                        layoutId="targetExamActivePill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-xl ${
                          isAllExamsRoute
                            ? 'bg-[var(--yellow)]'
                            : 'bg-[var(--navy)] dark:bg-[var(--yellow)]'
                        }`}
                      />
                    )}
                    <span className="relative z-10">All Exams</span>
                  </Link>
                );
              })()}
              {examCategories.map((ex) => {
                const isSelectedExam = location.pathname === `/exams/${ex.id}`;
                return (
                  <Link
                    key={ex.id}
                    to={`/exams/${ex.id}`}
                    className={`relative inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                      isSelectedExam
                        ? 'font-bold text-[var(--accent-ink)]'
                        : 'text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
                    }`}
                  >
                    {isSelectedExam && (
                      <motion.span
                        layoutId="targetExamActivePill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-[var(--yellow)]"
                      />
                    )}
                    <span className="relative z-10">{ex.name}</span>
                  </Link>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${isIndiaMapRoute ? 'pb-[58px] lg:pb-0' : 'pb-20 lg:pb-0'}`}>{children}</main>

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
              { to: '/courses', label: t.nav.courses, icon: Video },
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
