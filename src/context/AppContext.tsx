import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { TRANSLATIONS, type LanguageCode, type TranslationSchema } from '../i18n';
import {
  DEFAULT_PDF_BRANDING,
  DEFAULT_SITE_COMMUNITY,
  DEFAULT_SITE_THEME,
  DEFAULT_SUBJECTS,
  EXAM_CATEGORIES,
  INITIAL_AFFAIRS,
  INITIAL_BANNERS,
  INITIAL_COURSES,
  INITIAL_FLASHCARDS,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_JOBS,
  INITIAL_MATERIALS,
  INITIAL_NOTIFICATIONS,
  INITIAL_QUESTIONS,
  INITIAL_TESTS,
  INITIAL_TYPING_PASSAGES,
  INITIAL_VIDEOS,
  type BannerItem,
  type CourseItem,
  type CurrentAffairItem,
  type ExamCategory,
  type FlashcardItem,
  type HomepageSectionItem,
  type IndiaStateExtraItem,
  type JobUpdateItem,
  type NotificationItem,
  type PdfBrandingConfig,
  type QuestionItem,
  type QuestionLanguage,
  type SiteCommunityConfig,
  type SiteThemeConfig,
  type StudyMaterialItem,
  type SubjectOption,
  type TestDefinition,
  type TypingPassageItem,
  type VideoItem,
} from '../data/demoData';
import {
  OperationType,
  auth,
  clearCachedMaterialPdf,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  migrateInlineMaterialToChunks,
  splitIntoChunks,
} from '../firebase';
import { applySiteThemeToDom, normalizeHex } from '../utils/themeEngine';
import { isValidHttpsUrl, parseYouTubeUrl } from '../utils/youtube';
import {
  formatLocalDateKey,
  formatLocalMonthKey,
  normalizeTestPracticeStats,
  pruneDailyStatsMap,
  pruneMonthlyStatsMap,
  type TestPracticeStats,
} from '../utils/testStats';

export type UserRole = 'student' | 'admin' | 'super_admin';

export interface TypingAttempt {
  id: string;
  language: string;
  wpm: number;
  cpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  date: string;
}

export interface TestAttempt {
  id: string;
  testId: string;
  testName: string;
  mode?: 'CBT' | 'OMR';
  score: number;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number;
  timeUsedSec: number;
  date: string;
  wrongQuestionIds?: string[];
  attemptedQuestionIds?: string[];
}

export interface TestAnalyticsPerTest {
  testId: string;
  testName: string;
  testType: string;
  attempts: number;
  omrAttempts: number;
  avgScore: number;
  avgTotal: number;
  avgAccuracy: number;
  avgTimeSec: number;
  lastAttemptIso: string;
}

export interface QuestionMissStat {
  questionId: string;
  questionText: string;
  subjectName: string;
  attempts: number;
  wrongCount: number;
  missRate: number;
}

export interface TestAnalyticsSummary {
  totalAttempts: number;
  omrAttempts: number;
  cbtAttempts: number;
  avgAccuracy: number;
  totalQuestionResponses: number;
  perTest: TestAnalyticsPerTest[];
  mostMissedQuestions: QuestionMissStat[];
  testAttemptsRulePending: boolean;
}

export interface PlannerTask {
  id: string;
  text: string;
  done: boolean;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  activeDates: string[];
}

export interface UserProfile {
  name: string;
  email: string;
  exam: string;
  language: string;
}

export interface GenericRow {
  id: string;
  pub: boolean;
  updatedAt?: string;
  updatedAtMs?: number;
  [key: string]: string | number | boolean | undefined;
}

export type AdminActionHint = 'create' | 'update' | 'publish' | 'unpublish';

export interface LiveVisitorItem {
  id: string;
  path: string;
  signedIn: boolean;
  lastSeenMs: number;
}

export interface DashboardCollectionStat {
  key: string;
  label: string;
  total: number;
  published: number;
  draft: number;
}

export interface DashboardCountsData {
  studentsTotal: number;
  studentsActive: number;
  studentsSuspended: number;
  testsTotal: number;
  testsPublished: number;
  questionsTotal: number;
  questionsPublished: number;
  materialsTotal: number;
  materialsPublished: number;
  bannersTotal: number;
  bannersPublished: number;
  coursesTotal: number;
  coursesPublished: number;
  videosTotal: number;
  videosPublished: number;
  affairsTotal: number;
  affairsPublished: number;
  jobsTotal: number;
  jobsPublished: number;
  typingTotal: number;
  typingPublished: number;
  notificationsTotal: number;
  notificationsPublished: number;
  logsTotal?: number;
  chartData: DashboardCollectionStat[];
}

export interface PersistedState {
  theme: 'light' | 'dark';
  language: LanguageCode;
  savedMaterials: string[];
  completedLessons: string[];
  syllabusChecked: string[];
  typingHistory: TypingAttempt[];
  testHistory: TestAttempt[];
  bookmarkedQuestionIds: string[];
  mistakeQuestionIds: string[];
  streak: StreakData;
  planner: {
    exam: string;
    date: string;
    tasks: PlannerTask[];
    subjectProgress: Record<string, number>;
  };
  notifications: {
    readIds: number[];
    clearedIds: number[];
  };
  profile: UserProfile;
  questions: QuestionItem[];
  tests: TestDefinition[];
  flashcards: FlashcardItem[];
  masteredFlashcards: string[];
  atlasStateExtras: IndiaStateExtraItem[];
  banners: BannerItem[];
  homepageSections: HomepageSectionItem[];
  materials: StudyMaterialItem[];
  courses: CourseItem[];
  videos: VideoItem[];
  favoriteVideos: string[];
  recentVideos: string[];
  affairs: CurrentAffairItem[];
  savedAffairIds: string[];
  jobs: JobUpdateItem[];
  savedJobIds: string[];
  notificationsList: NotificationItem[];
  typingPassages: TypingPassageItem[];
  pdfBranding: PdfBrandingConfig;
  communityConfig: SiteCommunityConfig;
  siteTheme: SiteThemeConfig;
  adminTables: Record<string, GenericRow[]>;
}

const DEFAULT_ADMIN_TABLES: Record<string, GenericRow[]> = {
  students: [],
  exams: [
    { id: 'ex1', name: 'SSC CGL', cat: 'All India', pub: true },
    { id: 'ex2', name: 'RRB NTPC', cat: 'All India', pub: true },
    { id: 'ex3', name: 'WBCS', cat: 'State & WB', pub: true },
    { id: 'ex4', name: 'WBP Constable', cat: 'State & WB', pub: true },
    { id: 'ex5', name: 'IBPS Clerk', cat: 'All India', pub: true },
  ],
  subjects: [
    { id: 'sb1', name: 'General Knowledge', desc: 'Static and current GK', pub: true },
    { id: 'sb2', name: 'Computer Knowledge', desc: 'Computer basics and MS Office', pub: true },
    { id: 'sb3', name: 'Reasoning', desc: 'Logical and analytical reasoning', pub: true },
    { id: 'sb4', name: 'Mathematics', desc: 'Arithmetic and quantitative aptitude', pub: true },
    { id: 'sb5', name: 'English', desc: 'Grammar and vocabulary', pub: true },
  ],
  categories: [
    { id: 'ct1', name: 'SSC', desc: 'Staff Selection Commission exams', pub: true },
    { id: 'ct2', name: 'Railway', desc: 'Railway recruitment exams', pub: true },
    { id: 'ct3', name: 'Banking', desc: 'Bank recruitment exams', pub: true },
    { id: 'ct4', name: 'Police', desc: 'Police recruitment exams', pub: true },
    { id: 'ct5', name: 'West Bengal Govt Exams', desc: 'State government exams', pub: true },
  ],
  reports: [
    { id: 'rp1', name: 'Weekly activity', period: 'Nov 2026', status: 'Ready', pub: true },
    { id: 'rp2', name: 'Quiz performance', period: 'Oct 2026', status: 'Ready', pub: true },
  ],
  sitesettings: [
    { id: 'ss1', key: 'Site name', val: 'LEARN WITH TG', pub: true },
    { id: 'ss2', key: 'Tagline', val: 'Learn Smart, Grow Every Day.', pub: true },
    { id: 'ss3', key: 'Contact email', val: 'contact@learnwithtg.example', pub: true },
    { id: 'ss4', key: 'Access policy', val: '100% Free — No paid tiers', pub: true },
  ],
  logs: [],
};

const STORAGE_KEY = 'learn_with_tg_v2';

const getInitialState = (): PersistedState => {
  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

  const base: PersistedState = {
    theme: prefersDark ? 'dark' : 'light',
    language: 'en',
    savedMaterials: [],
    completedLessons: [],
    syllabusChecked: [],
    typingHistory: [],
    testHistory: [],
    bookmarkedQuestionIds: [],
    mistakeQuestionIds: [],
    streak: {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeDates: [],
    },
    planner: {
      exam: 'SSC',
      date: '',
      tasks: [
        { id: 't1', text: 'Revise Indian Polity Fundamental Rights notes', done: false },
        { id: 't2', text: 'Solve 20 reasoning & GK practice questions', done: false },
      ],
      subjectProgress: {
        'General Knowledge': 40,
        Mathematics: 25,
        Reasoning: 30,
        English: 50,
      },
    },
    notifications: {
      readIds: [],
      clearedIds: [],
    },
    profile: {
      name: 'Learner_4821',
      email: '',
      exam: 'SSC',
      language: 'English',
    },
    questions: INITIAL_QUESTIONS,
    tests: INITIAL_TESTS,
    flashcards: INITIAL_FLASHCARDS,
    masteredFlashcards: [],
    atlasStateExtras: [],
    banners: INITIAL_BANNERS,
    homepageSections: INITIAL_HOMEPAGE_SECTIONS.map((s, idx) => ({ ...s, order: idx })),
    materials: INITIAL_MATERIALS,
    courses: INITIAL_COURSES,
    videos: INITIAL_VIDEOS,
    favoriteVideos: [],
    recentVideos: [],
    affairs: INITIAL_AFFAIRS,
    savedAffairIds: [],
    jobs: INITIAL_JOBS,
    savedJobIds: [],
    notificationsList: INITIAL_NOTIFICATIONS.map((n) => ({
      ...n,
      docId: `nt_${n.id}`,
      published: true,
    })),
    typingPassages: INITIAL_TYPING_PASSAGES,
    pdfBranding: DEFAULT_PDF_BRANDING,
    communityConfig: DEFAULT_SITE_COMMUNITY,
    siteTheme: DEFAULT_SITE_THEME,
    adminTables: DEFAULT_ADMIN_TABLES,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        videos: Array.isArray(parsed.videos) ? parsed.videos : base.videos,
        atlasStateExtras: Array.isArray(parsed.atlasStateExtras)
          ? parsed.atlasStateExtras
          : base.atlasStateExtras,
        favoriteVideos: Array.isArray(parsed.favoriteVideos) ? parsed.favoriteVideos : base.favoriteVideos,
        recentVideos: Array.isArray(parsed.recentVideos) ? parsed.recentVideos : base.recentVideos,
        bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
          ? parsed.bookmarkedQuestionIds
          : base.bookmarkedQuestionIds,
        mistakeQuestionIds: Array.isArray(parsed.mistakeQuestionIds)
          ? parsed.mistakeQuestionIds
          : base.mistakeQuestionIds,
        savedAffairIds: Array.isArray(parsed.savedAffairIds)
          ? parsed.savedAffairIds
          : base.savedAffairIds,
        savedJobIds: Array.isArray(parsed.savedJobIds)
          ? parsed.savedJobIds
          : base.savedJobIds,
        streak: parsed.streak
          ? {
              currentStreak: Number(parsed.streak.currentStreak || 0),
              longestStreak: Number(parsed.streak.longestStreak || 0),
              lastActiveDate: String(parsed.streak.lastActiveDate || ''),
              activeDates: Array.isArray(parsed.streak.activeDates) ? parsed.streak.activeDates : [],
            }
          : base.streak,
        planner: { ...base.planner, ...(parsed.planner || {}) },
        notifications: { ...base.notifications, ...(parsed.notifications || {}) },
        profile: { ...base.profile, ...(parsed.profile || {}) },
        pdfBranding: { ...base.pdfBranding, ...(parsed.pdfBranding || {}) },
        communityConfig: { ...base.communityConfig, ...(parsed.communityConfig || {}) },
        siteTheme: { ...base.siteTheme, ...(parsed.siteTheme || {}) },
        adminTables: { ...base.adminTables, ...(parsed.adminTables || {}) },
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return base;
};

export const getLocalDateKey = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const computeNextStreak = (prev: StreakData, dateKey = getLocalDateKey()): StreakData => {
  const activeSet = new Set(Array.isArray(prev.activeDates) ? prev.activeDates : []);
  activeSet.add(dateKey);
  const sortedDates = Array.from(activeSet).sort().slice(-60);

  if (prev.lastActiveDate === dateKey) {
    const cur = Math.max(1, prev.currentStreak || 1);
    return {
      currentStreak: cur,
      longestStreak: Math.max(prev.longestStreak || 0, cur),
      lastActiveDate: dateKey,
      activeDates: sortedDates,
    };
  }

  const todayDate = new Date(`${dateKey}T12:00:00`);
  const yesterdayDate = new Date(todayDate.getTime() - 86_400_000);
  const yesterdayKey = getLocalDateKey(yesterdayDate);

  const nextCurrent = prev.lastActiveDate === yesterdayKey ? (prev.currentStreak || 0) + 1 : 1;
  return {
    currentStreak: nextCurrent,
    longestStreak: Math.max(prev.longestStreak || 0, nextCurrent),
    lastActiveDate: dateKey,
    activeDates: sortedDates,
  };
};

export const getEffectiveStreakCount = (streak: StreakData): number => {
  if (!streak.lastActiveDate) return 0;
  const todayKey = getLocalDateKey();
  if (streak.lastActiveDate === todayKey) return Math.max(1, streak.currentStreak);
  const yesterdayKey = getLocalDateKey(new Date(Date.now() - 86_400_000));
  if (streak.lastActiveDate === yesterdayKey) return streak.currentStreak;
  return 0;
};

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  targetExam: string;
  preferredLang: string;
  status: 'Active' | 'Suspended';
  points: number;
  dailyPoints: number;
  dailyKey: string;
  weeklyPoints: number;
  weeklyKey: string;
  monthlyPoints: number;
  monthlyKey: string;
  testsCompleted: number;
  avgAccuracy: number;
  streakCount: number;
  updatedAtMs: number;
}

export const getLocalWeekKey = (d = new Date()): string => {
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayNum = target.getDay() || 7;
  target.setDate(target.getDate() + 4 - dayNum);
  const yearStart = new Date(target.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${target.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

export const getLocalMonthKey = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const calcTestAttemptPoints = (attempt: TestAttempt): number => {
  const scorePart = Math.round(Math.max(0, Number(attempt.score || 0)) * 10);
  const correctPart = Math.max(0, Math.round(Number(attempt.correct || 0))) * 2;
  const accuracyBonus = Number(attempt.accuracy || 0) >= 80 ? 10 : 0;
  return Math.max(5, scorePart + correctPart + accuracyBonus);
};

export const calcTypingAttemptPoints = (attempt: TypingAttempt): number => {
  const wpmPart = Math.round(Math.max(0, Number(attempt.wpm || 0)) * 0.5);
  const accuracyBonus = Number(attempt.accuracy || 0) >= 90 ? 10 : 0;
  return Math.max(5, wpmPart + accuracyBonus);
};

const sanitizePublicDisplayName = (rawName: string, uid: string): string => {
  const trimmed = (rawName || '').trim();
  const noEmail = trimmed.includes('@') ? trimmed.split('@')[0].trim() : trimmed;
  const cleaned = noEmail.slice(0, 80);
  if (cleaned.length >= 2) return cleaned;
  return `Learner_${uid.slice(0, 5)}`;
};

const computeHistoryPointSummary = (
  testHistory: TestAttempt[],
  typingHistory: TypingAttempt[]
) => {
  const todayKey = getLocalDateKey();
  const weekKey = getLocalWeekKey();
  const monthKey = getLocalMonthKey();

  let totalEarned = 0;
  let dailyEarned = 0;
  let weeklyEarned = 0;
  let monthlyEarned = 0;
  let accSum = 0;

  testHistory.forEach((att) => {
    const pts = calcTestAttemptPoints(att);
    totalEarned += pts;
    accSum += Math.max(0, Math.min(100, Number(att.accuracy || 0)));
    const parsed = att.date ? new Date(att.date) : null;
    if (parsed && !Number.isNaN(parsed.getTime())) {
      if (getLocalDateKey(parsed) === todayKey) dailyEarned += pts;
      if (getLocalWeekKey(parsed) === weekKey) weeklyEarned += pts;
      if (getLocalMonthKey(parsed) === monthKey) monthlyEarned += pts;
    }
  });

  typingHistory.forEach((typ) => {
    const pts = calcTypingAttemptPoints(typ);
    totalEarned += pts;
    const parsed = typ.date ? new Date(typ.date) : null;
    if (parsed && !Number.isNaN(parsed.getTime())) {
      if (getLocalDateKey(parsed) === todayKey) dailyEarned += pts;
      if (getLocalWeekKey(parsed) === weekKey) weeklyEarned += pts;
      if (getLocalMonthKey(parsed) === monthKey) monthlyEarned += pts;
    }
  });

  const testsCompleted = testHistory.length;
  const avgAccuracy = testsCompleted > 0 ? Math.round(accSum / testsCompleted) : 0;

  return {
    totalEarned,
    dailyEarned,
    weeklyEarned,
    monthlyEarned,
    testsCompleted,
    avgAccuracy,
  };
};

interface AppContextValue {
  state: PersistedState;
  t: TranslationSchema;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  authReady: boolean;
  firebaseUser: User | null;
  userRole: UserRole;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  toggleTheme: () => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleSaveMaterial: (id: string) => void;
  toggleMasteredFlashcard: (id: string) => void;
  resetMasteredFlashcards: () => void;
  toggleLesson: (lessonKey: string) => void;
  toggleSyllabusKey: (key: string) => void;
  addTypingAttempt: (attempt: TypingAttempt) => void;
  addTestAttempt: (attempt: TestAttempt) => void;
  toggleBookmarkQuestion: (questionId: string) => void;
  toggleSaveAffair: (affairId: string) => void;
  toggleSaveJob: (jobId: string) => void;
  removeMistakeQuestion: (questionId: string) => void;
  clearMistakeBank: () => void;
  recordStudyActivity: () => void;
  updatePlanner: (updater: (prev: PersistedState['planner']) => PersistedState['planner']) => void;
  toggleNotifRead: (id: number) => void;
  markAllNotifsRead: () => void;
  clearAllNotifs: () => void;
  restoreNotifs: () => void;
  unreadNotificationsCount: number;
  updateProfile: (profile: UserProfile) => Promise<void>;
  // Firestore Admin CRUD actions
  saveQuestionDoc: (item: QuestionItem, actionHint?: AdminActionHint) => Promise<void>;
  saveQuestionsBatchDoc: (items: QuestionItem[]) => Promise<string[]>;
  deleteQuestionDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveTestDoc: (item: TestDefinition, actionHint?: AdminActionHint) => Promise<void>;
  deleteTestDoc: (id: string, displayLabel?: string) => Promise<void>;
  setMegaMockTimerState: (opts: {
    enabled: boolean;
    testId?: string;
    scheduledAt?: string;
  }) => Promise<void>;
  testsSynced: boolean;
  saveFlashcardDoc: (item: FlashcardItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteFlashcardDoc: (id: string, displayLabel?: string) => Promise<void>;
  flashcardsRulePending: boolean;
  saveAtlasExtraDoc: (item: IndiaStateExtraItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteAtlasExtraDoc: (id: string, displayLabel?: string) => Promise<void>;
  atlasExtrasRulePending: boolean;
  saveMaterialDoc: (item: StudyMaterialItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteMaterialDoc: (id: string, displayLabel?: string) => Promise<void>;
  trackMaterialEngagement: (materialId: string, kind: 'view' | 'download') => Promise<void>;
  saveCourseDoc: (item: CourseItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteCourseDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveVideoDoc: (item: VideoItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteVideoDoc: (id: string, displayLabel?: string) => Promise<void>;
  videosSynced: boolean;
  videosLoading: boolean;
  videosError: string | null;
  videosRulePending: boolean;
  toggleFavoriteVideo: (videoId: string) => void;
  recordVideoWatch: (videoId: string) => void;
  saveAffairDoc: (item: CurrentAffairItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteAffairDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveJobDoc: (item: JobUpdateItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteJobDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveBannerDoc: (item: BannerItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteBannerDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveHomepageSectionDoc: (
    item: HomepageSectionItem,
    order: number,
    actionHint?: AdminActionHint
  ) => Promise<void>;
  saveHomepageSectionsOrder: (items: HomepageSectionItem[], customLog?: string) => Promise<void>;
  saveNotificationDoc: (item: NotificationItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteNotificationDoc: (docId: string, displayLabel?: string) => Promise<void>;
  saveTypingPassageDoc: (item: TypingPassageItem, actionHint?: AdminActionHint) => Promise<void>;
  deleteTypingPassageDoc: (id: string, displayLabel?: string) => Promise<void>;
  saveCatalogRowDoc: (
    kind: 'exams' | 'subjects' | 'categories' | 'sitesettings',
    row: GenericRow,
    actionHint?: AdminActionHint
  ) => Promise<void>;
  deleteCatalogRowDoc: (id: string, displayLabel?: string, kindLabel?: string) => Promise<void>;
  examCategories: ExamCategory[];
  createCustomExamBox: (opts: {
    name: string;
    group: 'All India' | 'State & WB' | 'Computer';
    description?: string;
  }) => Promise<ExamCategory>;
  subjectOptions: SubjectOption[];
  createCustomSubject: (opts: {
    name: string;
    description?: string;
  }) => Promise<SubjectOption>;
  getSubjectLabel: (key: string) => string;
  saveReportDoc: (row: GenericRow, actionHint?: AdminActionHint) => Promise<void>;
  deleteReportDoc: (id: string, displayLabel?: string) => Promise<void>;
  savePdfBrandingDoc: (config: PdfBrandingConfig) => Promise<void>;
  saveCommunityConfigDoc: (config: SiteCommunityConfig) => Promise<void>;
  saveSiteThemeDoc: (config: SiteThemeConfig) => Promise<void>;
  resetSiteThemeDoc: () => Promise<void>;
  siteThemeRulePending: boolean;
  toggleStudentStatusDoc: (
    uid: string,
    nextStatus: 'Active' | 'Suspended',
    displayLabel?: string
  ) => Promise<void>;
  updateUserRoleDoc: (
    uid: string,
    nextRole: UserRole,
    displayLabel?: string
  ) => Promise<void>;
  fetchDashboardCounts: () => Promise<DashboardCountsData>;
  fetchTestAnalytics: () => Promise<TestAnalyticsSummary>;
  liveVisitors: LiveVisitorItem[];
  liveVisitorCount: number;
  liveVisitorsRulePending: boolean;
  totalVisitorCount: number;
  totalVisitsRulePending: boolean;
  reportVisitorPath: (pathname: string) => void;
  leaderboardEntries: LeaderboardEntry[];
  leaderboardLoading: boolean;
  leaderboardRulePending: boolean;
  myLeaderboardEntry: LeaderboardEntry | null;
  syncAllStudentsToLeaderboard: () => Promise<number>;
  testStatsMap: Record<string, TestPracticeStats>;
  testStatsRulePending: boolean;
  syncHistoricalTestStats: () => Promise<number>;
  seedFirestoreCatalog: (silent?: boolean) => Promise<void>;
  resetDemoState: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const cleanId = (raw: string, fallbackPrefix: string) => {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
};

const extractTimestampInfo = (val: unknown): { formatted: string; ms: number } => {
  if (!val) return { formatted: '—', ms: 0 };
  let date: Date | null = null;
  if (typeof val === 'string') {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
    else return { formatted: val, ms: 0 };
  } else if (typeof val === 'number') {
    date = new Date(val);
  } else {
    const ts = val as { toDate?: () => Date; seconds?: number };
    if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (typeof ts.seconds === 'number') {
      date = new Date(ts.seconds * 1000);
    }
  }
  if (!date || Number.isNaN(date.getTime())) return { formatted: '—', ms: 0 };
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return { formatted, ms: date.getTime() };
};

const describeAdminAction = (
  hint: AdminActionHint | undefined,
  existsInList: boolean,
  entityLabel: string,
  title: string
) => {
  const verb =
    hint === 'publish'
      ? 'Published'
      : hint === 'unpublish'
        ? 'Unpublished'
        : hint === 'create' || (!hint && !existsInList)
          ? 'Created'
          : 'Updated';
  const cleanTitle = title.trim() || 'Untitled';
  return `${verb} ${entityLabel}: ${cleanTitle}`;
};

const getLogTimestampMs = (row: GenericRow): number => {
  if (typeof row.updatedAtMs === 'number' && row.updatedAtMs > 0) return row.updatedAtMs;
  const rawTime = String(row.time || '').trim();
  if (!rawTime) return 0;
  const parsed = new Date(rawTime.replace(' ', 'T')).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

export interface GroupedActivityLog {
  id: string;
  time: string;
  who: string;
  act: string;
  count: number;
}

export const groupActivityLogs = (logs: GenericRow[]): GroupedActivityLog[] => {
  const groups: Array<{
    id: string;
    time: string;
    who: string;
    act: string;
    count: number;
    anchorMs: number;
  }> = [];

  for (const row of logs) {
    const who = String(row.who || '');
    const act = String(row.act || '');
    const time = String(row.time || '');
    const ms = getLogTimestampMs(row);
    const existing = groups.find(
      (g) =>
        g.who === who &&
        g.act === act &&
        ms > 0 &&
        g.anchorMs > 0 &&
        Math.abs(g.anchorMs - ms) <= 60_000
    );
    if (existing) {
      existing.count += 1;
    } else {
      groups.push({
        id: row.id,
        time,
        who,
        act,
        count: 1,
        anchorMs: ms,
      });
    }
  }

  return groups.map(({ id, time, who, act, count }) => ({
    id,
    time,
    who,
    act,
    count,
  }));
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(getInitialState);
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const firebaseUserRef = useRef<User | null>(null);
  firebaseUserRef.current = firebaseUser;
  const [userRole, setUserRole] = useState<UserRole>('student');
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';
  const [rawLiveVisitors, setRawLiveVisitors] = useState<LiveVisitorItem[]>([]);
  const [liveVisitorTick, setLiveVisitorTick] = useState<number>(() => Date.now());
  const [liveVisitorsRulePending, setLiveVisitorsRulePending] = useState(false);
  const [rawTotalVisits, setRawTotalVisits] = useState<number>(0);
  const [totalVisitsRulePending, setTotalVisitsRulePending] = useState(false);
  const [flashcardsRulePending, setFlashcardsRulePending] = useState(false);
  const [atlasExtrasRulePending, setAtlasExtrasRulePending] = useState(false);
  const [siteThemeRulePending, setSiteThemeRulePending] = useState(false);
  const [videosSynced, setVideosSynced] = useState(!isFirebaseConfigured);
  const [videosLoading, setVideosLoading] = useState(isFirebaseConfigured);
  const [videosError, setVideosError] = useState<string | null>(null);
  const [videosRulePending, setVideosRulePending] = useState(false);
  const [testsSynced, setTestsSynced] = useState(false);
  const [rawFirestoreTestStats, setRawFirestoreTestStats] = useState<Record<string, TestPracticeStats>>({});
  const [localFallbackTestStats, setLocalFallbackTestStats] = useState<Record<string, TestPracticeStats>>(() => {
    try {
      const raw = localStorage.getItem('tg_local_test_stats_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>>;
      if (!parsed || typeof parsed !== 'object') return {};
      const next: Record<string, TestPracticeStats> = {};
      for (const [id, val] of Object.entries(parsed)) {
        const norm = normalizeTestPracticeStats(val, id);
        if (norm) next[id] = norm;
      }
      return next;
    } catch {
      return {};
    }
  });
  const [testStatsRulePending, setTestStatsRulePending] = useState(false);
  const [rawLeaderboardEntries, setRawLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(isFirebaseConfigured);
  const [leaderboardRulePending, setLeaderboardRulePending] = useState(false);
  const [myAccountPoints, setMyAccountPoints] = useState<number | null>(null);
  const leaderboardSnapshotSettledRef = useRef(false);
  const leaderboardAutoBackfilledRef = useRef(false);
  const totalVisitIncrementStartedRef = useRef(false);
  const visitorIdRef = useRef<string>('');
  const tabIdRef = useRef<string>(
    `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );
  const visitorPathRef = useRef<string>(
    typeof window !== 'undefined' ? (window.location.pathname || '/').slice(0, 120) : '/'
  );

  const readCookieValue = useCallback((cookieName: string): string => {
    try {
      const pairs = document.cookie ? document.cookie.split(';') : [];
      for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const k = pair.slice(0, idx).trim();
        if (k === cookieName) {
          return decodeURIComponent(pair.slice(idx + 1).trim());
        }
      }
    } catch {
      // Ignore cookie access errors
    }
    return '';
  }, []);

  const writeLongLivedCookie = useCallback((cookieName: string, value: string) => {
    try {
      document.cookie = `${cookieName}=${encodeURIComponent(value)}; max-age=31536000; path=/; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors
    }
  }, []);

  const getVisitorId = useCallback(() => {
    if (visitorIdRef.current) return visitorIdRef.current;
    const isValidVisitorId = (v: string | null | undefined): v is string =>
      Boolean(v && /^vis_[a-zA-Z0-9_-]{6,60}$/.test(v));

    let id = '';
    try {
      const fromLocal = localStorage.getItem('tg_unique_visitor_id_v1');
      const fromCookie = readCookieValue('tg_vis_id');
      const fromSession = sessionStorage.getItem('tg_live_visitor_id');

      if (isValidVisitorId(fromLocal)) {
        id = fromLocal;
      } else if (isValidVisitorId(fromCookie)) {
        id = fromCookie;
      } else if (isValidVisitorId(fromSession)) {
        id = fromSession;
      } else {
        id = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      }

      try {
        localStorage.setItem('tg_unique_visitor_id_v1', id);
      } catch {
        // Ignore localStorage quota/privacy errors
      }
      try {
        sessionStorage.setItem('tg_live_visitor_id', id);
      } catch {
        // Ignore sessionStorage errors
      }
      writeLongLivedCookie('tg_vis_id', id);
    } catch {
      id = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
    visitorIdRef.current = id;
    return id;
  }, [readCookieValue, writeLongLivedCookie]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = state.language;
    applySiteThemeToDom(state.siteTheme, state.theme);
  }, [state.theme, state.language, state.siteTheme]);

  const migratedInlineMaterialsRef = useRef<Set<string>>(new Set());

  const inFlightMaterialEngagementsRef = useRef<Set<string>>(new Set());
  const guestMaterialEngIdRef = useRef<string>('');
  const getGuestMaterialEngagementId = useCallback(() => {
    if (guestMaterialEngIdRef.current) return guestMaterialEngIdRef.current;
    let id = '';
    try {
      const existing = localStorage.getItem('tg_mat_guest_id_v1');
      if (existing && /^guest_[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
        id = existing;
      } else {
        id = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('tg_mat_guest_id_v1', id);
      }
    } catch {
      id = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
    guestMaterialEngIdRef.current = id;
    return id;
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        // Do not bloat localStorage with giant base64 PDF or thumbnail blobs
        const slimMaterials = state.materials.map((m) =>
          m.pdfDataUrl || m.pendingPdfChunks || m.thumbnailDataUrl
            ? {
                ...m,
                pdfDataUrl: undefined,
                pendingPdfChunks: undefined,
                thumbnailDataUrl: undefined,
              }
            : m
        );
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...state, materials: slimMaterials })
        );
        localStorage.setItem(
          'tg_atlas_state_extras_v1',
          JSON.stringify((state.atlasStateExtras || []).filter((x) => x.published))
        );
      } catch {
        // Ignore quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const logAdminActivity = useCallback(async (actionText: string) => {
    if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
    const logId = `lg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date();
    const timeStr = `${now.toISOString().slice(0, 10)} ${now.toISOString().slice(11, 16)}`;
    try {
      await setDoc(doc(db, 'activityLogs', logId), {
        id: logId,
        time: timeStr,
        who: auth.currentUser.email || auth.currentUser.uid,
        act: actionText.slice(0, 290),
        published: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `activityLogs/${logId}`);
    }
  }, []);

  const seedFirestoreCatalog = useCallback(
    async (silent = false) => {
      if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
      const batch = writeBatch(db);

      INITIAL_QUESTIONS.forEach((q) => {
        batch.set(doc(db, 'questions', q.id), {
          id: q.id,
          subjectKey: q.subjectKey,
          subjectName: q.subjectName,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          language: q.language || 'English',
          published: q.published,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_TESTS.forEach((tst) => {
        const defaultCount =
          tst.type === 'Daily Quiz' ? 10 : tst.type === 'Mock Test' ? 50 : 20;
        const docPayload: Record<string, unknown> = {
          id: tst.id,
          type: tst.type,
          name: tst.name,
          subjectKeys: tst.subjectKeys,
          examIds: tst.examIds || [],
          questionIds: tst.questionIds || [],
          questionCount: tst.questionCount ?? tst.questionLimit ?? defaultCount,
          minutes: tst.minutes,
          negativeMarking: tst.negativeMarking,
          shuffle: Boolean(tst.shuffle ?? tst.type === 'Daily Quiz'),
          note: tst.note || '',
          published: tst.published ?? true,
          updatedAt: serverTimestamp(),
        };
        if (tst.scheduledAt) docPayload.scheduledAt = tst.scheduledAt;
        if (tst.isMegaMock) docPayload.isMegaMock = true;
        batch.set(doc(db, 'tests', tst.id), docPayload);
      });

      batch.set(doc(db, 'siteBranding', 'pdf'), {
        id: 'pdf',
        brandName: DEFAULT_PDF_BRANDING.brandName,
        tagline: DEFAULT_PDF_BRANDING.tagline,
        footerNote: DEFAULT_PDF_BRANDING.footerNote,
        logoUrl: DEFAULT_PDF_BRANDING.logoUrl || '',
        accentColor: DEFAULT_PDF_BRANDING.accentColor,
        watermarkMode: DEFAULT_PDF_BRANDING.watermarkMode || 'both',
        watermarkText: DEFAULT_PDF_BRANDING.watermarkText || DEFAULT_PDF_BRANDING.brandName,
        watermarkColor: DEFAULT_PDF_BRANDING.watermarkColor || DEFAULT_PDF_BRANDING.accentColor,
        watermarkOpacity: DEFAULT_PDF_BRANDING.watermarkOpacity ?? 0.08,
        published: true,
        updatedAt: serverTimestamp(),
      });

      INITIAL_MATERIALS.forEach((mat) => {
        batch.set(doc(db, 'materials', mat.id), {
          id: mat.id,
          title: mat.title,
          subject: mat.subject,
          pages: mat.pages,
          summary: mat.summary,
          published: mat.published,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_COURSES.forEach((c) => {
        batch.set(doc(db, 'courses', c.id), {
          id: c.id,
          title: c.title,
          description: c.description,
          lessons: c.lessons,
          published: c.published,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_AFFAIRS.forEach((a) => {
        batch.set(doc(db, 'affairs', a.id), {
          id: a.id,
          title: a.title,
          category: a.category,
          period: a.period,
          date: a.date,
          summary: a.summary,
          published: a.published,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_JOBS.forEach((j) => {
        batch.set(doc(db, 'jobs', j.id), {
          id: j.id,
          tab: j.tab,
          title: j.title,
          organization: j.organization,
          publishedDate: j.publishedDate,
          startDate: j.startDate,
          deadline: j.deadline,
          eligibility: j.eligibility,
          officialLink: j.officialLink || '',
          published: j.published,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_BANNERS.forEach((b) => {
        batch.set(doc(db, 'banners', b.id), {
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          buttonText: b.buttonText,
          bgColor: b.bgColor,
          align: b.align,
          visible: b.visible,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_HOMEPAGE_SECTIONS.forEach((s, idx) => {
        batch.set(doc(db, 'homepageSections', s.id), {
          id: s.id,
          key: s.key,
          name: s.name,
          heading: s.heading,
          order: idx,
          visible: s.visible,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_NOTIFICATIONS.forEach((n) => {
        const docId = `nt_${n.id}`;
        batch.set(doc(db, 'notifications', docId), {
          id: docId,
          numericId: n.id,
          type: n.type,
          title: n.title,
          message: n.message,
          audience: n.audience,
          date: n.date,
          published: true,
          updatedAt: serverTimestamp(),
        });
      });

      INITIAL_TYPING_PASSAGES.forEach((tp) => {
        batch.set(doc(db, 'typingPassages', tp.id), {
          id: tp.id,
          title: tp.title,
          lang: tp.lang,
          langLabel: tp.langLabel,
          text: tp.text,
          published: tp.published,
          updatedAt: serverTimestamp(),
        });
      });

      (['exams', 'subjects', 'categories', 'sitesettings'] as const).forEach((kind) => {
        (DEFAULT_ADMIN_TABLES[kind] || []).forEach((row) => {
          const col1 =
            kind === 'sitesettings' ? String(row.key || '') : String(row.name || '');
          const col2 =
            kind === 'exams'
              ? String(row.cat || '')
              : kind === 'sitesettings'
                ? String(row.val || '')
                : String(row.desc || '');
          batch.set(doc(db, 'catalogRows', row.id), {
            id: row.id,
            kind,
            col1,
            col2,
            col3: '',
            published: row.pub,
            updatedAt: serverTimestamp(),
          });
        });
      });

      (DEFAULT_ADMIN_TABLES.reports || []).forEach((rp) => {
        batch.set(doc(db, 'reports', rp.id), {
          id: rp.id,
          name: String(rp.name || ''),
          period: String(rp.period || ''),
          status: String(rp.status || ''),
          published: rp.pub,
          updatedAt: serverTimestamp(),
        });
      });

      batch.set(doc(db, 'siteCommunity', 'main'), {
        id: 'main',
        youtubeUrl: DEFAULT_SITE_COMMUNITY.youtubeUrl,
        telegramUrl: DEFAULT_SITE_COMMUNITY.telegramUrl,
        instagramUrl: DEFAULT_SITE_COMMUNITY.instagramUrl,
        whatsappUrl: DEFAULT_SITE_COMMUNITY.whatsappUrl,
        facebookUrl: DEFAULT_SITE_COMMUNITY.facebookUrl,
        twitterUrl: DEFAULT_SITE_COMMUNITY.twitterUrl,
        popupEnabled: DEFAULT_SITE_COMMUNITY.popupEnabled,
        popupTitle: DEFAULT_SITE_COMMUNITY.popupTitle,
        popupSubtitle: DEFAULT_SITE_COMMUNITY.popupSubtitle,
        popupHighlight: DEFAULT_SITE_COMMUNITY.popupHighlight,
        published: true,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        await logAdminActivity('Seeded initial platform data to Firestore');
        if (!silent) showToast('Starter catalog synced to Firebase Firestore!');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'batchSeed');
      }
    },
    [logAdminActivity, showToast]
  );

  // Firebase Auth listener + Firestore users/{uid} role & profile bootstrap
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setFirebaseUser(null);
      setUserRole('student');
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserRole('student');
        setAuthReady(true);
        return;
      }

      const rawName = (user.displayName || '').trim();
      const safeDisplayName =
        rawName.length >= 2 && !rawName.includes('@')
          ? rawName.slice(0, 80)
          : `Learner_${user.uid.slice(0, 5)}`;

      let resolvedRole: UserRole = 'student';
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            email: (user.email || '').slice(0, 200),
            displayName: safeDisplayName,
            targetExam: 'SSC',
            preferredLang: 'English',
            role: 'student',
            status: 'Active',
            points: 100,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setMyAccountPoints(100);
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              name: safeDisplayName,
              email: user.email || '',
            },
          }));
        } else {
          const data = userSnap.data();
          const rawRole = String(data.role || 'student');
          resolvedRole =
            rawRole === 'super_admin' || rawRole === 'admin' ? rawRole : 'student';
          setMyAccountPoints(Number(data.points ?? 100));
          setState((prev) => ({
            ...prev,
            profile: {
              name: String(data.displayName || safeDisplayName),
              email: user.email || String(data.email || ''),
              exam: String(data.targetExam || 'SSC'),
              language: String(data.preferredLang || 'English'),
            },
          }));
        }
      } catch {
        resolvedRole = 'student';
      }

      setUserRole(resolvedRole);
      setAuthReady(true);

      let resolvedTests: TestAttempt[] = [];
      let resolvedTyping: TypingAttempt[] = [];
      let resolvedStreak: StreakData = {
        currentStreak: 0,
        longestStreak: 0,
        lastActiveDate: '',
        activeDates: [],
      };
      let resolvedProfileName = safeDisplayName;
      let resolvedExam = 'SSC';
      let resolvedLang = 'English';
      let resolvedStatus: 'Active' | 'Suspended' = 'Active';
      let userDocPoints = 100;

      try {
        const userSnapAgain = await getDoc(doc(db, 'users', user.uid));
        if (userSnapAgain.exists()) {
          const d = userSnapAgain.data();
          resolvedProfileName = sanitizePublicDisplayName(String(d.displayName || safeDisplayName), user.uid);
          resolvedExam = String(d.targetExam || 'SSC').slice(0, 80) || 'SSC';
          resolvedLang = String(d.preferredLang || 'English').slice(0, 40) || 'English';
          resolvedStatus = d.status === 'Suspended' ? 'Suspended' : 'Active';
          userDocPoints = Math.max(0, Number(d.points ?? 100));
        }
      } catch {
        // Non-fatal
      }

      // Sync signed-in user progress
      try {
        const progSnap = await getDoc(doc(db, 'userProgress', user.uid));
        if (progSnap.exists()) {
          const p = progSnap.data();
          const remotePlanner = (p.planner && typeof p.planner === 'object' ? p.planner : {}) as Record<string, unknown>;
          const studyMeta = (
            remotePlanner.studyMeta && typeof remotePlanner.studyMeta === 'object'
              ? remotePlanner.studyMeta
              : {}
          ) as {
            bookmarkedQuestionIds?: unknown;
            mistakeQuestionIds?: unknown;
            streak?: Partial<StreakData>;
            masteredFlashcards?: unknown;
            savedAffairIds?: unknown;
            savedJobIds?: unknown;
          };
          const cleanPlanner = { ...remotePlanner };
          delete cleanPlanner.studyMeta;

          resolvedTyping = Array.isArray(p.typingHistory) ? (p.typingHistory as TypingAttempt[]) : [];
          resolvedTests = Array.isArray(p.testHistory) ? (p.testHistory as TestAttempt[]) : [];
          resolvedStreak =
            studyMeta.streak && typeof studyMeta.streak === 'object'
              ? {
                  currentStreak: Number(studyMeta.streak.currentStreak || 0),
                  longestStreak: Number(studyMeta.streak.longestStreak || 0),
                  lastActiveDate: String(studyMeta.streak.lastActiveDate || ''),
                  activeDates: Array.isArray(studyMeta.streak.activeDates)
                    ? studyMeta.streak.activeDates.map(String)
                    : [],
                }
              : resolvedStreak;

          setState((prev) => ({
            ...prev,
            savedMaterials: Array.isArray(p.savedMaterials) ? p.savedMaterials : prev.savedMaterials,
            completedLessons: Array.isArray(p.completedLessons)
              ? p.completedLessons
              : prev.completedLessons,
            syllabusChecked: Array.isArray(p.syllabusChecked)
              ? p.syllabusChecked
              : prev.syllabusChecked,
            typingHistory: resolvedTyping.length ? resolvedTyping : prev.typingHistory,
            testHistory: resolvedTests.length ? resolvedTests : prev.testHistory,
            favoriteVideos: Array.isArray(p.favoriteVideos)
              ? p.favoriteVideos
              : prev.favoriteVideos,
            recentVideos: Array.isArray(p.recentVideos)
              ? p.recentVideos
              : prev.recentVideos,
            bookmarkedQuestionIds: Array.isArray(studyMeta.bookmarkedQuestionIds)
              ? studyMeta.bookmarkedQuestionIds.map(String)
              : prev.bookmarkedQuestionIds,
            mistakeQuestionIds: Array.isArray(studyMeta.mistakeQuestionIds)
              ? studyMeta.mistakeQuestionIds.map(String)
              : prev.mistakeQuestionIds,
            masteredFlashcards: Array.isArray(studyMeta.masteredFlashcards)
              ? studyMeta.masteredFlashcards.map(String)
              : prev.masteredFlashcards,
            savedAffairIds: Array.isArray(studyMeta.savedAffairIds)
              ? studyMeta.savedAffairIds.map(String)
              : prev.savedAffairIds,
            savedJobIds: Array.isArray(studyMeta.savedJobIds)
              ? studyMeta.savedJobIds.map(String)
              : prev.savedJobIds,
            streak:
              studyMeta.streak && typeof studyMeta.streak === 'object'
                ? resolvedStreak
                : prev.streak,
            planner: p.planner ? { ...prev.planner, ...cleanPlanner } : prev.planner,
            notifications: {
              readIds: Array.isArray(p.readNotifIds)
                ? p.readNotifIds
                : prev.notifications.readIds,
              clearedIds: Array.isArray(p.clearedNotifIds)
                ? p.clearedNotifIds
                : prev.notifications.clearedIds,
            },
          }));
        }
      } catch {
        // Non-fatal if userProgress doesn't exist yet
      }

      // Bootstrap or upgrade public non-PII Leaderboard entry for this user
      try {
        const pubRef = doc(db, 'usersPublic', user.uid);
        const pubSnap = await getDoc(pubRef);
        const hist = computeHistoryPointSummary(resolvedTests, resolvedTyping);
        const streakCount = getEffectiveStreakCount(resolvedStreak);
        const todayKey = getLocalDateKey();
        const weekKey = getLocalWeekKey();
        const monthKey = getLocalMonthKey();

        if (!pubSnap.exists()) {
          const syncedPoints = Math.min(10000000, Math.max(userDocPoints, 100 + hist.totalEarned));
          await setDoc(pubRef, {
            uid: user.uid,
            displayName: resolvedProfileName,
            targetExam: resolvedExam,
            preferredLang: resolvedLang,
            status: resolvedStatus,
            points: syncedPoints,
            dailyPoints: hist.dailyEarned,
            dailyKey: todayKey,
            weeklyPoints: hist.weeklyEarned,
            weeklyKey: weekKey,
            monthlyPoints: hist.monthlyEarned,
            monthlyKey: monthKey,
            testsCompleted: hist.testsCompleted,
            avgAccuracy: hist.avgAccuracy,
            streakCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setMyAccountPoints(syncedPoints);
          if (syncedPoints > userDocPoints) {
            await updateDoc(doc(db, 'users', user.uid), {
              points: syncedPoints,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } else {
          const pubData = pubSnap.data();
          const pubTests = Number(pubData.testsCompleted || 0);
          const pubPoints = Number(pubData.points || 0);
          setMyAccountPoints(Math.max(pubPoints, userDocPoints));
          if (resolvedStatus === 'Active' && pubTests === 0 && (hist.testsCompleted > 0 || streakCount > 0)) {
            const syncedPoints = Math.min(10000000, Math.max(pubPoints, userDocPoints, 100 + hist.totalEarned));
            await updateDoc(pubRef, {
              displayName: resolvedProfileName,
              targetExam: resolvedExam,
              preferredLang: resolvedLang,
              points: syncedPoints,
              dailyPoints: Math.max(pubData.dailyKey === todayKey ? Number(pubData.dailyPoints || 0) : 0, hist.dailyEarned),
              dailyKey: todayKey,
              weeklyPoints: Math.max(pubData.weeklyKey === weekKey ? Number(pubData.weeklyPoints || 0) : 0, hist.weeklyEarned),
              weeklyKey: weekKey,
              monthlyPoints: Math.max(pubData.monthlyKey === monthKey ? Number(pubData.monthlyPoints || 0) : 0, hist.monthlyEarned),
              monthlyKey: monthKey,
              testsCompleted: hist.testsCompleted,
              avgAccuracy: hist.avgAccuracy,
              streakCount,
              updatedAt: serverTimestamp(),
            });
            setMyAccountPoints(syncedPoints);
            if (syncedPoints > userDocPoints) {
              await updateDoc(doc(db, 'users', user.uid), {
                points: syncedPoints,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
          }
        }
      } catch {
        // Non-fatal if usersPublic rules are pending update
      }
    });
    return () => unsub();
  }, []);

  // Keep user role & account points synced live if updated in Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !firebaseUser) {
      setMyAccountPoints(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const rawRole = String(data.role || 'student');
        const nextRole: UserRole =
          rawRole === 'super_admin' || rawRole === 'admin' ? rawRole : 'student';
        setUserRole(nextRole);
        if (typeof data.points === 'number') {
          setMyAccountPoints(data.points);
        }
      },
      () => {
        // Ignore transient permission errors on sign-out
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  // Firestore Real-time Subscriptions
  useEffect(() => {
    if (!authReady || !isFirebaseConfigured || !db) return;
    const unsubs: Array<() => void> = [];

    const makePublicOrAdminQuery = (colName: string, visibilityField = 'published') =>
      isAdmin
        ? collection(db, colName)
        : query(collection(db, colName), where(visibilityField, '==', true));

    // Questions
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('questions'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as QuestionItem & { updatedAt?: unknown };
            const rawLang = data.language;
            const language: QuestionLanguage =
              rawLang === 'Bengali' || rawLang === 'Hindi' ? rawLang : 'English';
            return {
              ...data,
              language,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, questions: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'questions')
      )
    );

    // Tests (Quizzes & Mock Tests)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('tests'),
        (snap) => {
          if (snap.empty) {
            setTestsSynced(false);
            return;
          }
          setTestsSynced(true);
          const list = snap.docs.map((d) => {
            const data = d.data() as TestDefinition & { updatedAt?: unknown };
            return {
              ...data,
              examIds: Array.isArray(data.examIds) ? data.examIds : [],
              questionIds: Array.isArray(data.questionIds) ? data.questionIds : [],
              questionCount:
                typeof data.questionCount === 'number'
                  ? data.questionCount
                  : typeof data.questionLimit === 'number'
                    ? data.questionLimit
                    : undefined,
              shuffle: Boolean(data.shuffle ?? data.type === 'Daily Quiz'),
              scheduledAt: typeof data.scheduledAt === 'string' && data.scheduledAt.trim() ? data.scheduledAt.trim() : undefined,
              isMegaMock: Boolean(data.isMegaMock),
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, tests: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'tests')
      )
    );

    // Quick Revision Flashcards (graceful fallback if rule not yet published)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('flashcards'),
        (snap) => {
          setFlashcardsRulePending(false);
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as FlashcardItem & { updatedAt?: unknown };
            return {
              ...data,
              hint: data.hint ? String(data.hint) : undefined,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, flashcards: list }));
        },
        (err) => {
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            setFlashcardsRulePending(true);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'flashcards');
        }
      )
    );

    // India Atlas Admin Extra State Details (graceful fallback if rule not yet published)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('atlasStateExtras'),
        (snap) => {
          setAtlasExtrasRulePending(false);
          const list = snap.docs
            .map((d) => {
              const data = d.data() as IndiaStateExtraItem & { updatedAt?: unknown };
              return {
                id: String(data.id || d.id),
                stateKey: String(data.stateKey || ''),
                stateCode: String(data.stateCode || ''),
                category: (data.category || 'extra') as IndiaStateExtraItem['category'],
                title: String(data.title || ''),
                content: String(data.content || ''),
                titleBn: data.titleBn ? String(data.titleBn) : undefined,
                titleHi: data.titleHi ? String(data.titleHi) : undefined,
                contentBn: data.contentBn ? String(data.contentBn) : undefined,
                contentHi: data.contentHi ? String(data.contentHi) : undefined,
                linkUrl: data.linkUrl ? String(data.linkUrl) : undefined,
                sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 100,
                published: data.published !== false,
                updatedAt: extractTimestampInfo(data.updatedAt).formatted,
              };
            })
            .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
          if (list.length > 0) {
            setState((prev) => ({ ...prev, atlasStateExtras: list }));
          }
        },
        (err) => {
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            setAtlasExtrasRulePending(true);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'atlasStateExtras');
        }
      )
    );

    // Site Branding (PDF Name & Logo)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('siteBranding'),
        (snap) => {
          if (snap.empty) return;
          const pdfDoc = snap.docs.find((d) => d.id === 'pdf') || snap.docs[0];
          if (!pdfDoc) return;
          const data = pdfDoc.data();
          const rawMode = String(data.watermarkMode || DEFAULT_PDF_BRANDING.watermarkMode || 'both');
          const watermarkMode: PdfBrandingConfig['watermarkMode'] =
            rawMode === 'logo' || rawMode === 'text' || rawMode === 'none' ? rawMode : 'both';
          const rawOpacity = Number(data.watermarkOpacity);
          setState((prev) => ({
            ...prev,
            pdfBranding: {
              id: pdfDoc.id,
              brandName: String(data.brandName || DEFAULT_PDF_BRANDING.brandName),
              tagline: String(data.tagline ?? DEFAULT_PDF_BRANDING.tagline),
              footerNote: String(data.footerNote ?? DEFAULT_PDF_BRANDING.footerNote),
              logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
              logoDataUrl: data.logoDataUrl ? String(data.logoDataUrl) : undefined,
              accentColor: String(data.accentColor || DEFAULT_PDF_BRANDING.accentColor),
              watermarkMode,
              watermarkText: String(
                data.watermarkText ?? data.brandName ?? DEFAULT_PDF_BRANDING.watermarkText ?? ''
              ),
              watermarkColor: String(
                data.watermarkColor || data.accentColor || DEFAULT_PDF_BRANDING.watermarkColor
              ),
              watermarkOpacity: Number.isFinite(rawOpacity)
                ? Math.max(0, Math.min(0.4, rawOpacity))
                : (DEFAULT_PDF_BRANDING.watermarkOpacity ?? 0.08),
              watermarkLogoUrl: data.watermarkLogoUrl ? String(data.watermarkLogoUrl) : '',
              watermarkLogoDataUrl: data.watermarkLogoDataUrl
                ? String(data.watermarkLogoDataUrl)
                : '',
            },
          }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'siteBranding')
      )
    );

    // Site Community (Social Media Channel Links & Visit Welcome Popup)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('siteCommunity'),
        (snap) => {
          if (snap.empty) return;
          const commDoc = snap.docs.find((d) => d.id === 'main') || snap.docs[0];
          if (!commDoc) return;
          const data = commDoc.data();
          setState((prev) => ({
            ...prev,
            communityConfig: {
              id: commDoc.id,
              youtubeUrl: String(data.youtubeUrl ?? ''),
              telegramUrl: String(data.telegramUrl ?? ''),
              instagramUrl: String(data.instagramUrl ?? ''),
              whatsappUrl: String(data.whatsappUrl ?? ''),
              facebookUrl: String(data.facebookUrl ?? ''),
              twitterUrl: String(data.twitterUrl ?? ''),
              popupEnabled: data.popupEnabled !== false,
              popupTitle: String(data.popupTitle || DEFAULT_SITE_COMMUNITY.popupTitle),
              popupSubtitle: String(data.popupSubtitle ?? DEFAULT_SITE_COMMUNITY.popupSubtitle),
              popupHighlight: String(data.popupHighlight ?? DEFAULT_SITE_COMMUNITY.popupHighlight),
            },
          }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'siteCommunity')
      )
    );

    // Site-wide Color Theme (Real-time sync for all visitors)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('siteTheme'),
        (snap) => {
          setSiteThemeRulePending(false);
          if (snap.empty) return;
          const themeDoc = snap.docs.find((d) => d.id === 'main') || snap.docs[0];
          if (!themeDoc) return;
          const data = themeDoc.data();
          setState((prev) => ({
            ...prev,
            siteTheme: {
              id: themeDoc.id,
              presetId: String(data.presetId || DEFAULT_SITE_THEME.presetId),
              primaryColor: normalizeHex(String(data.primaryColor || ''), DEFAULT_SITE_THEME.primaryColor),
              accentColor: normalizeHex(String(data.accentColor || ''), DEFAULT_SITE_THEME.accentColor),
              lightBgColor: normalizeHex(String(data.lightBgColor || ''), DEFAULT_SITE_THEME.lightBgColor),
              lightSurfaceColor: normalizeHex(
                String(data.lightSurfaceColor || ''),
                DEFAULT_SITE_THEME.lightSurfaceColor
              ),
              darkBgColor: normalizeHex(String(data.darkBgColor || ''), DEFAULT_SITE_THEME.darkBgColor),
              published: data.published !== false,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            },
          }));
        },
        (err) => {
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            setSiteThemeRulePending(true);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'siteTheme');
        }
      )
    );

    // Materials (including PDF uploads)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('materials'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as StudyMaterialItem & { updatedAt?: unknown };
            return {
              ...data,
              viewCount: typeof data.viewCount === 'number' && data.viewCount >= 0 ? data.viewCount : 0,
              downloadCount: typeof data.downloadCount === 'number' && data.downloadCount >= 0 ? data.downloadCount : 0,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, materials: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'materials')
      )
    );

    // Courses
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('courses'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as CourseItem & { updatedAt?: unknown };
            return {
              ...data,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, courses: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'courses')
      )
    );

    // YouTube Videos Library
    setVideosLoading(true);
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('videos'),
        (snap) => {
          setVideosRulePending(false);
          setVideosError(null);
          setVideosSynced(true);
          setVideosLoading(false);
          const list = snap.docs
            .map((d) => {
              const data = d.data() as VideoItem & { createdAt?: unknown; updatedAt?: unknown };
              const createdInfo = extractTimestampInfo(data.createdAt);
              const updatedInfo = extractTimestampInfo(data.updatedAt);
              const parsed = parseYouTubeUrl(String(data.youtubeUrl || ''));
              const resolvedId =
                typeof data.youtubeVideoId === 'string' && data.youtubeVideoId
                  ? data.youtubeVideoId
                  : parsed.valid
                    ? parsed.videoId
                    : '';
              return {
                id: String(data.id || d.id),
                title: String(data.title || ''),
                youtubeUrl: String(data.youtubeUrl || ''),
                youtubeVideoId: resolvedId,
                embedUrl:
                  typeof data.embedUrl === 'string' && data.embedUrl
                    ? data.embedUrl
                    : resolvedId
                      ? `https://www.youtube.com/embed/${resolvedId}`
                      : '',
                thumbnailUrl: data.thumbnailUrl ? String(data.thumbnailUrl) : '',
                isShort: Boolean(data.isShort ?? (parsed.valid ? parsed.isShort : false)),
                category: String(data.category || 'General Knowledge'),
                description: String(data.description || ''),
                tags: Array.isArray(data.tags) ? data.tags.map((tItem) => String(tItem)) : [],
                duration: data.duration ? String(data.duration) : '',
                featured: Boolean(data.featured),
                published: Boolean(data.published),
                createdAtMs: createdInfo.ms || updatedInfo.ms || 0,
                updatedAt: updatedInfo.formatted,
              } satisfies VideoItem;
            })
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          setState((prev) => ({ ...prev, videos: list }));
        },
        (err) => {
          setVideosLoading(false);
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            setVideosRulePending(true);
            setVideosError(null);
            return;
          }
          setVideosError(err instanceof Error ? err.message : 'Unable to load videos.');
          handleFirestoreError(err, OperationType.LIST, 'videos');
        }
      )
    );

    // Affairs
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('affairs'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as CurrentAffairItem & { updatedAt?: unknown };
            return {
              ...data,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, affairs: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'affairs')
      )
    );

    // Jobs
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('jobs'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as JobUpdateItem & { updatedAt?: unknown };
            return {
              ...data,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, jobs: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'jobs')
      )
    );

    // Banners
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('banners', 'visible'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as BannerItem & { updatedAt?: unknown };
            return {
              ...data,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, banners: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'banners')
      )
    );

    // Homepage Sections
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('homepageSections', 'visible'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs
            .map((d) => {
              const data = d.data() as HomepageSectionItem & { updatedAt?: unknown };
              return {
                ...data,
                updatedAt: extractTimestampInfo(data.updatedAt).formatted,
              };
            })
            .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setState((prev) => ({ ...prev, homepageSections: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homepageSections')
      )
    );

    // Notifications
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('notifications'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: Number(data.numericId || 1),
                docId: d.id,
                type: String(data.type || 'Announcement'),
                title: String(data.title || ''),
                message: String(data.message || ''),
                audience: String(data.audience || 'All students'),
                date: String(data.date || ''),
                published: Boolean(data.published),
                updatedAt: extractTimestampInfo(data.updatedAt).formatted,
              } as NotificationItem;
            })
            .sort((a, b) => b.id - a.id);
          setState((prev) => ({ ...prev, notificationsList: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    // Typing Passages
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('typingPassages'),
        (snap) => {
          if (snap.empty) return;
          const list = snap.docs.map((d) => {
            const data = d.data() as TypingPassageItem & { updatedAt?: unknown };
            return {
              ...data,
              updatedAt: extractTimestampInfo(data.updatedAt).formatted,
            };
          });
          setState((prev) => ({ ...prev, typingPassages: list }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'typingPassages')
      )
    );

    // Catalog Rows (Exams, Subjects, Categories, Site Settings)
    unsubs.push(
      onSnapshot(
        makePublicOrAdminQuery('catalogRows'),
        (snap) => {
          if (snap.empty) return;
          const exams: GenericRow[] = [];
          const subjects: GenericRow[] = [];
          const categories: GenericRow[] = [];
          const sitesettings: GenericRow[] = [];

          snap.docs.forEach((d) => {
            const data = d.data();
            const kind = String(data.kind);
            const updatedAt = extractTimestampInfo(data.updatedAt).formatted;
            if (kind === 'exams') {
              exams.push({
                id: d.id,
                name: String(data.col1 || ''),
                cat: String(data.col2 || ''),
                desc: String(data.col3 || ''),
                pub: Boolean(data.published),
                updatedAt,
              });
            } else if (kind === 'subjects') {
              subjects.push({
                id: d.id,
                name: String(data.col1 || ''),
                desc: String(data.col2 || ''),
                subjectKey: String(data.col3 || ''),
                pub: Boolean(data.published),
                updatedAt,
              });
            } else if (kind === 'categories') {
              categories.push({
                id: d.id,
                name: String(data.col1 || ''),
                desc: String(data.col2 || ''),
                pub: Boolean(data.published),
                updatedAt,
              });
            } else if (kind === 'sitesettings') {
              sitesettings.push({
                id: d.id,
                key: String(data.col1 || ''),
                val: String(data.col2 || ''),
                pub: Boolean(data.published),
                updatedAt,
              });
            }
          });

          setState((prev) => ({
            ...prev,
            adminTables: {
              ...prev.adminTables,
              exams: exams.length ? exams : prev.adminTables.exams,
              subjects: subjects.length ? subjects : prev.adminTables.subjects,
              categories: categories.length ? categories : prev.adminTables.categories,
              sitesettings: sitesettings.length ? sitesettings : prev.adminTables.sitesettings,
            },
          }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'catalogRows')
      )
    );

    // Admin-only collections
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const rows: GenericRow[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                name: String(data.displayName || d.id),
                email: String(data.email || ''),
                role: String(data.role || 'student'),
                exam: String(data.targetExam || 'SSC'),
                status: String(data.status || 'Active'),
                points: String(data.points ?? 0),
                pub: data.status === 'Active',
                updatedAt: extractTimestampInfo(data.updatedAt).formatted,
              };
            });
            setState((prev) => ({
              ...prev,
              adminTables: { ...prev.adminTables, students: rows },
            }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'reports'),
          (snap) => {
            if (snap.empty) return;
            const rows: GenericRow[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                name: String(data.name || ''),
                period: String(data.period || ''),
                status: String(data.status || ''),
                pub: Boolean(data.published),
                updatedAt: extractTimestampInfo(data.updatedAt).formatted,
              };
            });
            setState((prev) => ({
              ...prev,
              adminTables: { ...prev.adminTables, reports: rows },
            }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'reports')
        )
      );
    }

    // Super Admin-only Activity Logs
    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'activityLogs'),
          (snap) => {
            const rows: GenericRow[] = snap.docs
              .map((d) => {
                const data = d.data();
                const ts = extractTimestampInfo(data.updatedAt);
                return {
                  id: d.id,
                  time: ts.ms > 0 ? ts.formatted : String(data.time || 'Pending…'),
                  who: String(data.who || ''),
                  act: String(data.act || ''),
                  pub: Boolean(data.published),
                  updatedAt: ts.formatted,
                  updatedAtMs: ts.ms,
                };
              })
              .sort((a, b) => {
                const diff = (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
                if (diff !== 0) return diff;
                return String(b.time).localeCompare(String(a.time));
              });
            setState((prev) => ({
              ...prev,
              adminTables: { ...prev.adminTables, logs: rows },
            }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'activityLogs')
        )
      );
    } else {
      setState((prev) =>
        prev.adminTables.logs?.length
          ? { ...prev, adminTables: { ...prev.adminTables, logs: [] } }
          : prev
      );
    }

    // Public non-PII Live Leaderboard subscription
    const leaderboardQuery = isAdmin
      ? query(collection(db, 'usersPublic'), limit(100))
      : query(collection(db, 'usersPublic'), where('status', '==', 'Active'), limit(100));

    unsubs.push(
      onSnapshot(
        leaderboardQuery,
        (snap) => {
          leaderboardSnapshotSettledRef.current = true;
          setLeaderboardRulePending(false);
          setLeaderboardLoading(false);
          const list: LeaderboardEntry[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                uid: String(data.uid || d.id),
                displayName: sanitizePublicDisplayName(String(data.displayName || ''), d.id),
                targetExam: String(data.targetExam || 'SSC'),
                preferredLang: String(data.preferredLang || 'English'),
                status: data.status === 'Suspended' ? ('Suspended' as const) : ('Active' as const),
                points: Number(data.points || 0),
                dailyPoints: Number(data.dailyPoints || 0),
                dailyKey: String(data.dailyKey || ''),
                weeklyPoints: Number(data.weeklyPoints || 0),
                weeklyKey: String(data.weeklyKey || ''),
                monthlyPoints: Number(data.monthlyPoints || 0),
                monthlyKey: String(data.monthlyKey || ''),
                testsCompleted: Number(data.testsCompleted || 0),
                avgAccuracy: Number(data.avgAccuracy || 0),
                streakCount: Number(data.streakCount || 0),
                updatedAtMs: extractTimestampInfo(data.updatedAt).ms,
              };
            })
            .filter((entry) => entry.status === 'Active');
          setRawLeaderboardEntries(list);
        },
        (err) => {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
            setLeaderboardRulePending(true);
          }
          setLeaderboardLoading(false);
        }
      )
    );

    // Public Quiz & Mock Test Practice Counters (Today, Rolling 7d, Month, Total)
    const testStatsQuery = isAdmin
      ? query(collection(db, 'testStats'), limit(200))
      : query(collection(db, 'testStats'), where('published', '==', true), limit(200));

    unsubs.push(
      onSnapshot(
        testStatsQuery,
        (snap) => {
          setTestStatsRulePending(false);
          const nextMap: Record<string, TestPracticeStats> = {};
          snap.docs.forEach((d) => {
            const data = d.data() as Record<string, unknown>;
            const norm = normalizeTestPracticeStats(
              {
                ...data,
                updatedAtMs: extractTimestampInfo(data.updatedAt).ms,
              },
              d.id
            );
            if (norm) nextMap[norm.testId] = norm;
          });
          setRawFirestoreTestStats(nextMap);
        },
        (err) => {
          const code = (err as { code?: string })?.code || '';
          const msg = err instanceof Error ? err.message : String(err);
          if (
            code === 'permission-denied' ||
            msg.includes('permission-denied') ||
            msg.includes('Missing or insufficient permissions')
          ) {
            setTestStatsRulePending(true);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'testStats');
        }
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, isAdmin, isSuperAdmin]);

  // Admin: Backfill existing registered users from `users` into public `usersPublic` leaderboard
  const syncAllStudentsToLeaderboard = useCallback(async (): Promise<number> => {
    if (!isAdmin || !isFirebaseConfigured || !db) return 0;
    const studentsSnap = await getDocs(query(collection(db, 'users'), limit(200)));
    const pubSnap = await getDocs(query(collection(db, 'usersPublic'), limit(200)));
    const existingPubIds = new Set(pubSnap.docs.map((d) => d.id));
    const todayKey = getLocalDateKey();
    const weekKey = getLocalWeekKey();
    const monthKey = getLocalMonthKey();

    let syncedCount = 0;
    const batch = writeBatch(db);
    studentsSnap.docs.forEach((uDoc) => {
      const uid = uDoc.id;
      if (existingPubIds.has(uid)) return;
      const d = uDoc.data();
      const status = d.status === 'Suspended' ? 'Suspended' : 'Active';
      batch.set(doc(db, 'usersPublic', uid), {
        uid,
        displayName: sanitizePublicDisplayName(String(d.displayName || ''), uid),
        targetExam: String(d.targetExam || 'SSC').slice(0, 80) || 'SSC',
        preferredLang: String(d.preferredLang || 'English').slice(0, 40) || 'English',
        status,
        points: Math.max(0, Math.min(10000000, Number(d.points ?? 100))),
        dailyPoints: 0,
        dailyKey: todayKey,
        weeklyPoints: 0,
        weeklyKey: weekKey,
        monthlyPoints: 0,
        monthlyKey: monthKey,
        testsCompleted: 0,
        avgAccuracy: 0,
        streakCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      syncedCount += 1;
    });

    if (syncedCount > 0) {
      await batch.commit();
    }
    return syncedCount;
  }, [isAdmin]);

  // Automatically backfill missing users into usersPublic once per admin session
  useEffect(() => {
    if (!authReady || !isAdmin || !isFirebaseConfigured || !db) return;
    if (leaderboardAutoBackfilledRef.current) return;
    if (!leaderboardSnapshotSettledRef.current) return;
    const students = state.adminTables.students || [];
    if (students.length === 0) return;

    const existingIds = new Set(rawLeaderboardEntries.map((e) => e.uid));
    const hasMissing = students.some((s) => s.status === 'Active' && !existingIds.has(s.id));
    if (!hasMissing) {
      leaderboardAutoBackfilledRef.current = true;
      return;
    }

    leaderboardAutoBackfilledRef.current = true;
    void syncAllStudentsToLeaderboard().catch(() => {});
  }, [authReady, isAdmin, state.adminTables.students, rawLeaderboardEntries, syncAllStudentsToLeaderboard]);

  // Safely migrate legacy inline pdfDataUrl materials into `/materials/{id}/chunks` when an admin is active
  useEffect(() => {
    if (!authReady || !isAdmin || !isFirebaseConfigured || !db) return;
    const candidates = state.materials.filter(
      (m) =>
        Boolean(m.pdfDataUrl && m.pdfDataUrl.startsWith('data:')) &&
        !migratedInlineMaterialsRef.current.has(m.id)
    );
    if (candidates.length === 0) return;

    let cancelled = false;
    const runMigration = async () => {
      for (const mat of candidates) {
        if (cancelled) return;
        migratedInlineMaterialsRef.current.add(mat.id);
        await migrateInlineMaterialToChunks(mat);
      }
    };
    void runMigration();
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, state.materials]);

  // Multi-tab registry so closing one tab does not mark other open tabs offline
  const updateOpenTabRegistry = useCallback((isClosing: boolean): number => {
    const TAB_KEY = 'tg_vis_open_tabs_v1';
    const now = Date.now();
    try {
      const raw = localStorage.getItem(TAB_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      const next: Record<string, number> = {};
      if (parsed && typeof parsed === 'object') {
        for (const [k, ts] of Object.entries(parsed)) {
          if (typeof ts === 'number' && now - ts < 95_000) {
            next[k] = ts;
          }
        }
      }
      if (isClosing) {
        delete next[tabIdRef.current];
      } else {
        next[tabIdRef.current] = now;
      }
      localStorage.setItem(TAB_KEY, JSON.stringify(next));
      return Object.keys(next).length;
    } catch {
      return isClosing ? 0 : 1;
    }
  }, []);

  // Live Visitor Heartbeat + Real-time Online Count Subscription
  const sendVisitorHeartbeat = useCallback(
    async (active = true) => {
      if (!authReady || !isFirebaseConfigured || !db) return;
      if (active) {
        updateOpenTabRegistry(false);
      }
      const visitorId = getVisitorId();
      const safePath = (visitorPathRef.current || '/').slice(0, 120) || '/';
      try {
        await setDoc(doc(db, 'liveVisitors', visitorId), {
          id: visitorId,
          path: safePath,
          signedIn: Boolean(firebaseUser),
          active,
          lastSeen: serverTimestamp(),
        });
        setLiveVisitorsRulePending(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
          setLiveVisitorsRulePending(true);
        }
      }
    },
    [authReady, firebaseUser, getVisitorId, updateOpenTabRegistry]
  );

  const reportVisitorPath = useCallback(
    (pathname: string) => {
      const normalized = (pathname || '/').trim().slice(0, 120) || '/';
      if (visitorPathRef.current === normalized) return;
      visitorPathRef.current = normalized;
      void sendVisitorHeartbeat(true);
    },
    [sendVisitorHeartbeat]
  );

  useEffect(() => {
    if (!authReady || !isFirebaseConfigured || !db) return;
    void sendVisitorHeartbeat(true);

    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void sendVisitorHeartbeat(true);
      }
    }, 45_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void sendVisitorHeartbeat(true);
      }
    };

    const handlePageHide = () => {
      const remainingTabs = updateOpenTabRegistry(true);
      if (remainingTabs === 0) {
        void sendVisitorHeartbeat(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [authReady, sendVisitorHeartbeat, updateOpenTabRegistry]);

  useEffect(() => {
    if (!authReady || !isFirebaseConfigured || !db) return;
    const activeQuery = query(
      collection(db, 'liveVisitors'),
      where('active', '==', true),
      limit(500)
    );
    const unsub = onSnapshot(
      activeQuery,
      (snap) => {
        setLiveVisitorsRulePending(false);
        const now = Date.now();
        const items: LiveVisitorItem[] = [];
        const staleIds: string[] = [];

        snap.docs.forEach((d) => {
          const data = d.data();
          const ts = extractTimestampInfo(data.lastSeen);
          if (ts.ms > 0 && ts.ms < now - 5 * 60 * 1000) {
            staleIds.push(d.id);
          }
          items.push({
            id: d.id,
            path: String(data.path || '/'),
            signedIn: Boolean(data.signedIn),
            lastSeenMs: ts.ms,
          });
        });

        setRawLiveVisitors(items);
        setLiveVisitorTick(now);

        if (isAdmin && staleIds.length > 0) {
          staleIds.slice(0, 20).forEach((id) => {
            void deleteDoc(doc(db, 'liveVisitors', id)).catch(() => {});
          });
        }
      },
      (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
          setLiveVisitorsRulePending(true);
        }
      }
    );

    const expireTimer = window.setInterval(() => {
      setLiveVisitorTick(Date.now());
    }, 15_000);

    return () => {
      unsub();
      window.clearInterval(expireTimer);
    };
  }, [authReady, isAdmin]);

  // Total Unique Site Visitors (real-time read + deduplicated atomic +1 once per unique browser/user)
  useEffect(() => {
    if (!authReady || !isFirebaseConfigured || !db) return;
    const statRef = doc(db, 'siteStats', 'visitors');

    const unsub = onSnapshot(
      statRef,
      (snap) => {
        setTotalVisitsRulePending(false);
        if (snap.exists()) {
          const val = Number(snap.data().totalVisits || 0);
          if (Number.isFinite(val) && val >= 0) {
            setRawTotalVisits(val);
          }
        }
      },
      (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
          setTotalVisitsRulePending(true);
        }
      }
    );

    const hasAlreadyCountedVisit = (): boolean => {
      try {
        if (localStorage.getItem('tg_unique_visit_counted_v1') === '1') return true;
      } catch {
        // Ignore localStorage access errors
      }
      if (readCookieValue('tg_vis_counted') === '1') return true;
      try {
        if (sessionStorage.getItem('tg_total_visit_counted') === '1') return true;
      } catch {
        // Ignore sessionStorage access errors
      }
      return false;
    };

    const markVisitCounted = () => {
      try {
        localStorage.setItem('tg_unique_visit_counted_v1', '1');
        localStorage.removeItem('tg_unique_visit_lock_v1');
      } catch {
        // Ignore localStorage errors
      }
      writeLongLivedCookie('tg_vis_counted', '1');
      try {
        sessionStorage.setItem('tg_total_visit_counted', '1');
      } catch {
        // Ignore sessionStorage errors
      }
    };

    // Never inflate the public visitor count when an Admin visits their own site
    if (!isAdmin && !totalVisitIncrementStartedRef.current) {
      if (hasAlreadyCountedVisit()) {
        // Sync all storage layers so future visits remain deduplicated
        markVisitCounted();
      } else {
        let lockedBySiblingTab = false;
        try {
          const lockRaw = Number(localStorage.getItem('tg_unique_visit_lock_v1') || '0');
          if (Number.isFinite(lockRaw) && Date.now() - lockRaw < 15_000) {
            lockedBySiblingTab = true;
          } else {
            localStorage.setItem('tg_unique_visit_lock_v1', String(Date.now()));
          }
        } catch {
          lockedBySiblingTab = false;
        }

        if (!lockedBySiblingTab) {
          totalVisitIncrementStartedRef.current = true;
          void runTransaction(db, async (tx) => {
            const snap = await tx.get(statRef);
            if (!snap.exists()) {
              tx.set(statRef, {
                id: 'visitors',
                totalVisits: 1,
                updatedAt: serverTimestamp(),
              });
            } else {
              const current = Number(snap.data().totalVisits || 0);
              const nextCount = Number.isFinite(current) && current >= 1 ? current + 1 : 1;
              tx.update(statRef, {
                totalVisits: nextCount,
                updatedAt: serverTimestamp(),
              });
            }
          })
            .then(() => {
              setTotalVisitsRulePending(false);
              markVisitCounted();
            })
            .catch((err) => {
              totalVisitIncrementStartedRef.current = false;
              try {
                localStorage.removeItem('tg_unique_visit_lock_v1');
              } catch {
                // Ignore
              }
              const msg = err instanceof Error ? err.message : String(err);
              if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
                setTotalVisitsRulePending(true);
              }
            });
        }
      }
    }

    return () => unsub();
  }, [authReady, isAdmin, readCookieValue, writeLongLivedCookie]);

  const liveVisitors = useMemo(() => {
    const cutoff = liveVisitorTick - 120_000;
    return rawLiveVisitors
      .filter((v) => v.lastSeenMs === 0 || v.lastSeenMs >= cutoff)
      .sort((a, b) => b.lastSeenMs - a.lastSeenMs);
  }, [rawLiveVisitors, liveVisitorTick]);

  const liveVisitorCount = useMemo(() => {
    if (!isFirebaseConfigured || !db || liveVisitorsRulePending) return 1;
    return Math.max(1, liveVisitors.length);
  }, [liveVisitors.length, liveVisitorsRulePending]);

  const totalVisitorCount = useMemo(() => {
    if (!isFirebaseConfigured || !db || totalVisitsRulePending) return liveVisitorCount;
    return Math.max(liveVisitorCount, rawTotalVisits);
  }, [liveVisitorCount, rawTotalVisits, totalVisitsRulePending]);

  // Persist user progress to Firestore when signed in
  const persistProgressToFirestore = useCallback(async (nextState: PersistedState) => {
    if (!isFirebaseConfigured || !db || !auth) return;
    const user = auth.currentUser;
    if (!user) return;
    try {
      await setDoc(doc(db, 'userProgress', user.uid), {
        uid: user.uid,
        savedMaterials: nextState.savedMaterials.slice(0, 200),
        completedLessons: nextState.completedLessons.slice(0, 300),
        syllabusChecked: nextState.syllabusChecked.slice(0, 500),
        typingHistory: nextState.typingHistory.slice(-100),
        testHistory: nextState.testHistory.slice(0, 100),
        planner: {
          ...nextState.planner,
          studyMeta: {
            bookmarkedQuestionIds: (nextState.bookmarkedQuestionIds || []).slice(0, 250),
            mistakeQuestionIds: (nextState.mistakeQuestionIds || []).slice(0, 250),
            masteredFlashcards: (nextState.masteredFlashcards || []).slice(0, 300),
            savedAffairIds: (nextState.savedAffairIds || []).slice(0, 200),
            savedJobIds: (nextState.savedJobIds || []).slice(0, 200),
            streak: nextState.streak,
          },
        },
        readNotifIds: nextState.notifications.readIds.slice(0, 200),
        clearedNotifIds: nextState.notifications.clearedIds.slice(0, 200),
        favoriteVideos: (nextState.favoriteVideos || []).slice(0, 200),
        recentVideos: (nextState.recentVideos || []).slice(0, 100),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking sync
    }
  }, []);

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured yet.');
    }
    await signInWithPopup(auth, googleProvider);
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase is not configured yet.');
    }
    const cleanEmail = email.trim();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const safeName = sanitizePublicDisplayName(name, cred.user.uid);
    await updateFirebaseAuthProfile(cred.user, { displayName: safeName });
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      email: (cred.user.email || cleanEmail).slice(0, 200),
      displayName: safeName,
      targetExam: 'SSC',
      preferredLang: 'English',
      role: 'student',
      status: 'Active',
      points: 100,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'usersPublic', cred.user.uid), {
      uid: cred.user.uid,
      displayName: safeName,
      targetExam: 'SSC',
      preferredLang: 'English',
      status: 'Active',
      points: 100,
      dailyPoints: 0,
      dailyKey: getLocalDateKey(),
      weeklyPoints: 0,
      weeklyKey: getLocalWeekKey(),
      monthlyPoints: 0,
      monthlyKey: getLocalMonthKey(),
      testsCompleted: 0,
      avgAccuracy: 0,
      streakCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured yet.');
    }
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const resetPassword = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured yet.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  const signOutUser = async () => {
    if (!isFirebaseConfigured || !auth) return;
    await signOut(auth);
    showToast('Signed out.');
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const setLanguage = (language: LanguageCode) => {
    setState((prev) => ({ ...prev, language }));
  };

  const toggleSaveMaterial = (id: string) => {
    setState((prev) => {
      const exists = prev.savedMaterials.includes(id);
      const next: PersistedState = {
        ...prev,
        savedMaterials: exists
          ? prev.savedMaterials.filter((item) => item !== id)
          : [...prev.savedMaterials, id],
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleMasteredFlashcard = (id: string) => {
    setState((prev) => {
      const exists = prev.masteredFlashcards.includes(id);
      const next: PersistedState = {
        ...prev,
        masteredFlashcards: exists
          ? prev.masteredFlashcards.filter((item) => item !== id)
          : [...prev.masteredFlashcards, id],
        streak: exists ? prev.streak : computeNextStreak(prev.streak),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const resetMasteredFlashcards = () => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        masteredFlashcards: [],
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const recordStudyActivity = () => {
    const todayKey = getLocalDateKey();
    setState((prev) => {
      if (prev.streak.lastActiveDate === todayKey) return prev;
      const next: PersistedState = {
        ...prev,
        streak: computeNextStreak(prev.streak, todayKey),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleBookmarkQuestion = (questionId: string) => {
    setState((prev) => {
      const current = prev.bookmarkedQuestionIds || [];
      const exists = current.includes(questionId);
      const next: PersistedState = {
        ...prev,
        bookmarkedQuestionIds: exists
          ? current.filter((item) => item !== questionId)
          : [questionId, ...current].slice(0, 250),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleSaveAffair = (affairId: string) => {
    setState((prev) => {
      const current = prev.savedAffairIds || [];
      const exists = current.includes(affairId);
      const next: PersistedState = {
        ...prev,
        savedAffairIds: exists
          ? current.filter((item) => item !== affairId)
          : [affairId, ...current].slice(0, 200),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleSaveJob = (jobId: string) => {
    setState((prev) => {
      const current = prev.savedJobIds || [];
      const exists = current.includes(jobId);
      const next: PersistedState = {
        ...prev,
        savedJobIds: exists
          ? current.filter((item) => item !== jobId)
          : [jobId, ...current].slice(0, 200),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const removeMistakeQuestion = (questionId: string) => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        mistakeQuestionIds: (prev.mistakeQuestionIds || []).filter((id) => id !== questionId),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const clearMistakeBank = () => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        mistakeQuestionIds: [],
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleFavoriteVideo = (videoId: string) => {
    setState((prev) => {
      const current = prev.favoriteVideos || [];
      const exists = current.includes(videoId);
      const next: PersistedState = {
        ...prev,
        favoriteVideos: exists
          ? current.filter((item) => item !== videoId)
          : [videoId, ...current].slice(0, 200),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const recordVideoWatch = (videoId: string) => {
    setState((prev) => {
      const current = prev.recentVideos || [];
      const deduped = [videoId, ...current.filter((item) => item !== videoId)].slice(0, 50);
      const next: PersistedState = {
        ...prev,
        recentVideos: deduped,
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleLesson = (lessonKey: string) => {
    setState((prev) => {
      const exists = prev.completedLessons.includes(lessonKey);
      const next: PersistedState = {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((item) => item !== lessonKey)
          : [...prev.completedLessons, lessonKey],
        streak: exists ? prev.streak : computeNextStreak(prev.streak),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleSyllabusKey = (key: string) => {
    setState((prev) => {
      const exists = prev.syllabusChecked.includes(key);
      const next: PersistedState = {
        ...prev,
        syllabusChecked: exists
          ? prev.syllabusChecked.filter((item) => item !== key)
          : [...prev.syllabusChecked, key],
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const syncEarnedLeaderboardPoints = useCallback(
    async (
      ptsToAdd: number,
      meta: {
        testsCompleted: number;
        avgAccuracy: number;
        streakCount: number;
        profile: UserProfile;
      }
    ) => {
      if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
      const user = auth.currentUser;
      const uid = user.uid;
      const todayKey = getLocalDateKey();
      const weekKey = getLocalWeekKey();
      const monthKey = getLocalMonthKey();
      const safeName = sanitizePublicDisplayName(meta.profile.name, uid);
      const safeExam = (meta.profile.exam || 'SSC').slice(0, 80) || 'SSC';
      const safeLang = (meta.profile.language || 'English').slice(0, 40) || 'English';

      const pubRef = doc(db, 'usersPublic', uid);
      const userRef = doc(db, 'users', uid);

      try {
        const nextTotal = await runTransaction(db, async (tx) => {
          const [pubSnap, userSnap] = await Promise.all([tx.get(pubRef), tx.get(userRef)]);
          const currentUserPoints = userSnap.exists() ? Number(userSnap.data().points ?? 100) : 100;

          if (pubSnap.exists()) {
            const d = pubSnap.data();
            if (d.status === 'Suspended') return currentUserPoints;
            const prevTotal = Math.max(Number(d.points ?? 0), currentUserPoints);
            const total = Math.min(10000000, prevTotal + ptsToAdd);
            const daily = Math.min(1000000, (d.dailyKey === todayKey ? Number(d.dailyPoints || 0) : 0) + ptsToAdd);
            const weekly = Math.min(5000000, (d.weeklyKey === weekKey ? Number(d.weeklyPoints || 0) : 0) + ptsToAdd);
            const monthly = Math.min(10000000, (d.monthlyKey === monthKey ? Number(d.monthlyPoints || 0) : 0) + ptsToAdd);

            tx.update(pubRef, {
              displayName: safeName,
              targetExam: safeExam,
              preferredLang: safeLang,
              points: total,
              dailyPoints: daily,
              dailyKey: todayKey,
              weeklyPoints: weekly,
              weeklyKey: weekKey,
              monthlyPoints: monthly,
              monthlyKey: monthKey,
              testsCompleted: Math.max(0, Math.min(100000, meta.testsCompleted)),
              avgAccuracy: Math.max(0, Math.min(100, meta.avgAccuracy)),
              streakCount: Math.max(0, Math.min(36500, meta.streakCount)),
              updatedAt: serverTimestamp(),
            });
            if (userSnap.exists()) {
              tx.update(userRef, { points: total, updatedAt: serverTimestamp() });
            }
            return total;
          }

          const total = Math.min(10000000, currentUserPoints + ptsToAdd);
          tx.set(pubRef, {
            uid,
            displayName: safeName,
            targetExam: safeExam,
            preferredLang: safeLang,
            status: 'Active',
            points: total,
            dailyPoints: Math.min(1000000, ptsToAdd),
            dailyKey: todayKey,
            weeklyPoints: Math.min(5000000, ptsToAdd),
            weeklyKey: weekKey,
            monthlyPoints: Math.min(10000000, ptsToAdd),
            monthlyKey: monthKey,
            testsCompleted: Math.max(0, Math.min(100000, meta.testsCompleted)),
            avgAccuracy: Math.max(0, Math.min(100, meta.avgAccuracy)),
            streakCount: Math.max(0, Math.min(36500, meta.streakCount)),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (userSnap.exists()) {
            tx.update(userRef, { points: total, updatedAt: serverTimestamp() });
          }
          return total;
        });
        setMyAccountPoints(nextTotal);
      } catch {
        // Fallback: still keep users/{uid}.points updated even if usersPublic rule update is pending
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const total = Math.min(10000000, Number(userSnap.data().points ?? 100) + ptsToAdd);
            await updateDoc(userRef, { points: total, updatedAt: serverTimestamp() });
            setMyAccountPoints(total);
          }
        } catch {
          // Non-blocking
        }
      }
    },
    []
  );

  const addTypingAttempt = (attempt: TypingAttempt) => {
    const earnedPts = calcTypingAttemptPoints(attempt);
    const cur = stateRef.current;
    const nextStreak = computeNextStreak(cur.streak);
    const totalAcc = cur.testHistory.reduce((s, a) => s + (a.accuracy || 0), 0);
    const avgAcc =
      cur.testHistory.length > 0 ? Math.round(totalAcc / cur.testHistory.length) : 0;

    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        typingHistory: [...prev.typingHistory, attempt],
        streak: computeNextStreak(prev.streak),
      };
      void persistProgressToFirestore(next);
      return next;
    });

    void syncEarnedLeaderboardPoints(earnedPts, {
      testsCompleted: cur.testHistory.length,
      avgAccuracy: avgAcc,
      streakCount: getEffectiveStreakCount(nextStreak),
      profile: cur.profile,
    });
  };

  const recordTestPracticeStats = useCallback(
    async (rawTestId: string) => {
      const cleanTestId = cleanId(rawTestId, 'tst');
      const now = new Date();
      const todayKey = formatLocalDateKey(now);
      const monthKey = formatLocalMonthKey(now);
      const currentUid = firebaseUserRef.current?.uid || '';
      const participantId = currentUid || getGuestMaterialEngagementId();
      const seenStorageKey = `tg_test_stat_seen_v1_${participantId}`;

      // Optimistic + offline fallback update (deduplicated per ID & local date)
      setLocalFallbackTestStats((prev) => {
        let seenMap: Record<string, { d?: string; m?: string }> = {};
        try {
          const rawSeen = localStorage.getItem(seenStorageKey);
          if (rawSeen) {
            const parsedSeen = JSON.parse(rawSeen) as unknown;
            if (parsedSeen && typeof parsedSeen === 'object') {
              seenMap = parsedSeen as Record<string, { d?: string; m?: string }>;
            }
          }
        } catch {
          seenMap = {};
        }

        const prevSeen = seenMap[cleanTestId];
        const isNewLearner = !prevSeen;
        const isNewToday = !prevSeen || prevSeen.d !== todayKey;
        const isNewMonth = !prevSeen || prevSeen.m !== monthKey;

        try {
          seenMap[cleanTestId] = { d: todayKey, m: monthKey };
          localStorage.setItem(seenStorageKey, JSON.stringify(seenMap));
        } catch {
          // Ignore storage quota errors
        }

        const existing = prev[cleanTestId] || {
          testId: cleanTestId,
          published: true,
          totalAttempts: 0,
          uniqueLearners: 0,
          dailyAttempts: {},
          dailyLearners: {},
          monthlyLearners: {},
        };

        const nextDailyAttempts = pruneDailyStatsMap(existing.dailyAttempts, todayKey, 39);
        nextDailyAttempts[todayKey] = (nextDailyAttempts[todayKey] || 0) + 1;

        const nextDailyLearners = pruneDailyStatsMap(existing.dailyLearners, todayKey, 39);
        if (isNewToday) {
          nextDailyLearners[todayKey] = (nextDailyLearners[todayKey] || 0) + 1;
        }

        const nextMonthlyLearners = pruneMonthlyStatsMap(existing.monthlyLearners, monthKey, 9);
        if (isNewMonth) {
          nextMonthlyLearners[monthKey] = (nextMonthlyLearners[monthKey] || 0) + 1;
        }

        const updated: Record<string, TestPracticeStats> = {
          ...prev,
          [cleanTestId]: {
            testId: cleanTestId,
            published: true,
            totalAttempts: (existing.totalAttempts || 0) + 1,
            uniqueLearners: (existing.uniqueLearners || 0) + (isNewLearner ? 1 : 0),
            dailyAttempts: nextDailyAttempts,
            dailyLearners: nextDailyLearners,
            monthlyLearners: nextMonthlyLearners,
            updatedAtMs: Date.now(),
          },
        };
        try {
          localStorage.setItem('tg_local_test_stats_v1', JSON.stringify(updated));
        } catch {
          // Ignore storage quota errors
        }
        return updated;
      });

      if (!isFirebaseConfigured || !db) return;

      const statsRef = doc(db, 'testStats', cleanTestId);
      const participantRef = doc(db, 'testStats', cleanTestId, 'participants', participantId);

      try {
        await runTransaction(db, async (tx) => {
          const [statsSnap, partSnap] = await Promise.all([
            tx.get(statsRef),
            tx.get(participantRef),
          ]);

          const isNewLearner = !partSnap.exists();
          const partData = partSnap.exists()
            ? (partSnap.data() as { lastDateKey?: unknown; lastMonthKey?: unknown; attemptCount?: unknown })
            : null;
          const prevDateKey = typeof partData?.lastDateKey === 'string' ? partData.lastDateKey : '';
          const prevMonthKey = typeof partData?.lastMonthKey === 'string' ? partData.lastMonthKey : '';
          const isNewToday = !partSnap.exists() || prevDateKey !== todayKey;
          const isNewMonth = !partSnap.exists() || prevMonthKey !== monthKey;

          if (partSnap.exists()) {
            tx.update(participantRef, {
              lastDateKey: todayKey,
              lastMonthKey: monthKey,
              attemptCount: Math.max(1, Math.floor(Number(partData?.attemptCount) || 1)) + 1,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(participantRef, {
              uid: participantId,
              testId: cleanTestId,
              lastDateKey: todayKey,
              lastMonthKey: monthKey,
              attemptCount: 1,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (!statsSnap.exists()) {
            tx.set(statsRef, {
              testId: cleanTestId,
              published: true,
              totalAttempts: 1,
              uniqueLearners: 1,
              dailyAttempts: { [todayKey]: 1 },
              dailyLearners: { [todayKey]: 1 },
              monthlyLearners: { [monthKey]: 1 },
              updatedAt: serverTimestamp(),
            });
          } else {
            const sData = statsSnap.data() as Record<string, unknown>;
            const curDailyAtt = pruneDailyStatsMap(sData.dailyAttempts, todayKey, 39);
            const nextDailyAtt: Record<string, number> = {
              ...curDailyAtt,
              [todayKey]: (curDailyAtt[todayKey] || 0) + 1,
            };

            const curDailyLr = pruneDailyStatsMap(sData.dailyLearners, todayKey, 39);
            const nextDailyLr: Record<string, number> = isNewToday
              ? {
                  ...curDailyLr,
                  [todayKey]: (curDailyLr[todayKey] || 0) + 1,
                }
              : curDailyLr;

            const curMonthlyLr = pruneMonthlyStatsMap(sData.monthlyLearners, monthKey, 9);
            const nextMonthlyLr: Record<string, number> = isNewMonth
              ? {
                  ...curMonthlyLr,
                  [monthKey]: (curMonthlyLr[monthKey] || 0) + 1,
                }
              : curMonthlyLr;

            tx.update(statsRef, {
              totalAttempts: Math.max(0, Math.floor(Number(sData.totalAttempts) || 0)) + 1,
              uniqueLearners:
                Math.max(0, Math.floor(Number(sData.uniqueLearners) || 0)) + (isNewLearner ? 1 : 0),
              dailyAttempts: nextDailyAtt,
              dailyLearners: nextDailyLr,
              monthlyLearners: nextMonthlyLr,
              updatedAt: serverTimestamp(),
            });
          }
        });
        setTestStatsRulePending(false);
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'permission-denied' || code === 'failed-precondition') {
          setTestStatsRulePending(true);
        }
      }
    },
    [getGuestMaterialEngagementId]
  );

  const addTestAttempt = (attempt: TestAttempt) => {
    const safeAttemptId = cleanId(attempt.id, 'att');
    const safeTestId = cleanId(attempt.testId, 'tst');
    const normalizedAttempt: TestAttempt = {
      ...attempt,
      id: safeAttemptId,
      testId: safeTestId,
      mode: attempt.mode === 'OMR' ? 'OMR' : 'CBT',
      wrongQuestionIds: Array.isArray(attempt.wrongQuestionIds)
        ? attempt.wrongQuestionIds.map((q) => String(q).slice(0, 128)).slice(0, 200)
        : [],
      attemptedQuestionIds: Array.isArray(attempt.attemptedQuestionIds)
        ? attempt.attemptedQuestionIds.map((q) => String(q).slice(0, 128)).slice(0, 200)
        : [],
    };
    const earnedPts = calcTestAttemptPoints(normalizedAttempt);
    const cur = stateRef.current;
    const nextTests = [normalizedAttempt, ...cur.testHistory];
    const nextStreak = computeNextStreak(cur.streak);
    const totalAcc = nextTests.reduce((s, a) => s + (a.accuracy || 0), 0);
    const avgAcc = nextTests.length > 0 ? Math.round(totalAcc / nextTests.length) : 0;

    setState((prev) => {
      const prevMistakes = prev.mistakeQuestionIds || [];
      const wrongSet = new Set(normalizedAttempt.wrongQuestionIds || []);
      const attemptedSet = new Set(normalizedAttempt.attemptedQuestionIds || []);
      let nextMistakes: string[];
      if (safeTestId === 'mistake_revision') {
        // Remove mistakes that were answered correctly during Mistake Revision Test
        nextMistakes = prevMistakes.filter((qid) => !attemptedSet.has(qid) || wrongSet.has(qid));
      } else {
        const merged = new Set<string>([...(normalizedAttempt.wrongQuestionIds || []), ...prevMistakes]);
        nextMistakes = Array.from(merged).slice(0, 250);
      }

      const next: PersistedState = {
        ...prev,
        testHistory: [normalizedAttempt, ...prev.testHistory],
        mistakeQuestionIds: nextMistakes,
        streak: computeNextStreak(prev.streak),
      };
      void persistProgressToFirestore(next);
      return next;
    });

    void syncEarnedLeaderboardPoints(earnedPts, {
      testsCompleted: nextTests.length,
      avgAccuracy: avgAcc,
      streakCount: getEffectiveStreakCount(nextStreak),
      profile: cur.profile,
    });
    if (isFirebaseConfigured && db) {
      const total = Math.max(1, Math.min(500, Math.round(Number(normalizedAttempt.total) || 1)));
      const correct = Math.max(0, Math.min(500, Math.round(Number(normalizedAttempt.correct) || 0)));
      const incorrect = Math.max(0, Math.min(500, Math.round(Number(normalizedAttempt.incorrect) || 0)));
      const unanswered = Math.max(0, Math.min(500, Math.round(Number(normalizedAttempt.unanswered) || 0)));
      const accuracy = Math.max(0, Math.min(100, Math.round(Number(normalizedAttempt.accuracy) || 0)));
      const timeUsedSec = Math.max(1, Math.min(86400, Math.round(Number(normalizedAttempt.timeUsedSec) || 1)));
      const score = Math.max(-500, Math.min(5000, Number(normalizedAttempt.score) || 0));
      const payload: Record<string, unknown> = {
        id: safeAttemptId,
        testId: safeTestId,
        testName: (normalizedAttempt.testName || 'Test').trim().slice(0, 160) || 'Test',
        mode: normalizedAttempt.mode === 'OMR' ? 'OMR' : 'CBT',
        score,
        total,
        correct,
        incorrect,
        unanswered,
        accuracy,
        timeUsedSec,
        wrongQuestionIds: normalizedAttempt.wrongQuestionIds || [],
        attemptedQuestionIds: normalizedAttempt.attemptedQuestionIds || [],
        createdAt: serverTimestamp(),
      };
      const currentUid = auth?.currentUser?.uid;
      if (currentUid) {
        payload.uid = cleanId(currentUid, 'usr');
      }
      void setDoc(doc(db, 'testAttempts', safeAttemptId), payload).catch(() => {
        // Non-blocking fallback when /testAttempts rules are not yet published
      });
    }
    void recordTestPracticeStats(safeTestId);
  };

  const updatePlanner = (
    updater: (prev: PersistedState['planner']) => PersistedState['planner']
  ) => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        planner: updater(prev.planner),
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const toggleNotifRead = (id: number) => {
    setState((prev) => {
      const exists = prev.notifications.readIds.includes(id);
      const next: PersistedState = {
        ...prev,
        notifications: {
          ...prev.notifications,
          readIds: exists
            ? prev.notifications.readIds.filter((item) => item !== id)
            : [...prev.notifications.readIds, id],
        },
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const markAllNotifsRead = () => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        notifications: {
          ...prev.notifications,
          readIds: prev.notificationsList.map((n) => n.id),
        },
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const clearAllNotifs = () => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        notifications: {
          ...prev.notifications,
          clearedIds: prev.notificationsList.map((n) => n.id),
        },
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const restoreNotifs = () => {
    setState((prev) => {
      const next: PersistedState = {
        ...prev,
        notifications: {
          ...prev.notifications,
          clearedIds: [],
        },
      };
      void persistProgressToFirestore(next);
      return next;
    });
  };

  const unreadNotificationsCount = state.notificationsList.filter(
    (n) =>
      n.published !== false &&
      !state.notifications.clearedIds.includes(n.id) &&
      !state.notifications.readIds.includes(n.id)
  ).length;

  const updateProfile = async (profile: UserProfile) => {
    setState((prev) => ({ ...prev, profile }));
    const user = auth?.currentUser;
    if (user && isFirebaseConfigured && db) {
      const path = `users/${user.uid}`;
      const safeName = sanitizePublicDisplayName(profile.name, user.uid);
      const safeExam = (profile.exam || 'SSC').slice(0, 80) || 'SSC';
      const safeLang = (profile.language || 'English').slice(0, 40) || 'English';
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: profile.name.slice(0, 80),
          targetExam: safeExam,
          preferredLang: safeLang,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'usersPublic', user.uid), {
          displayName: safeName,
          targetExam: safeExam,
          preferredLang: safeLang,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  };

  /* -------------------- Admin Firestore CRUD Helpers -------------------- */
  const saveQuestionDoc = async (item: QuestionItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'q');
    const path = `questions/${id}`;
    const lang: QuestionLanguage =
      item.language === 'Bengali' || item.language === 'Hindi' ? item.language : 'English';
    const exists = state.questions.some((q) => q.id === id);
    try {
      await setDoc(doc(db, 'questions', id), {
        id,
        subjectKey: item.subjectKey.slice(0, 32),
        subjectName: item.subjectName.slice(0, 80),
        question: item.question.slice(0, 1000),
        options: item.options.slice(0, 6),
        correctIndex: item.correctIndex,
        explanation: item.explanation.slice(0, 1200),
        language: lang,
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'question', item.question.slice(0, 60))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveQuestionsBatchDoc = async (items: QuestionItem[]): Promise<string[]> => {
    if (!items.length) return [];
    const savedIds: string[] = [];
    const CHUNK = 400;
    try {
      for (let i = 0; i < items.length; i += CHUNK) {
        const chunk = items.slice(i, i + CHUNK);
        const batch = writeBatch(db);
        chunk.forEach((item, idx) => {
          const id = cleanId(item.id || `q_${Date.now()}_${i + idx}`, 'q');
          const lang: QuestionLanguage =
            item.language === 'Bengali' || item.language === 'Hindi' ? item.language : 'English';
          savedIds.push(id);
          batch.set(doc(db, 'questions', id), {
            id,
            subjectKey: item.subjectKey.slice(0, 32),
            subjectName: item.subjectName.slice(0, 80),
            question: item.question.slice(0, 1000),
            options: item.options.slice(0, 6),
            correctIndex: Math.max(0, Math.min(item.options.length - 1, item.correctIndex)),
            explanation: item.explanation.slice(0, 1200),
            language: lang,
            published: Boolean(item.published),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
      await logAdminActivity(`Created ${savedIds.length} bulk MCQ question(s)`);
      return savedIds;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'questions');
    }
  };

  const deleteQuestionDoc = async (id: string, displayLabel?: string) => {
    const path = `questions/${id}`;
    const docRef = doc(db, 'questions', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const data = snap.data();
      const readable = (
        displayLabel ||
        String(data.question || 'Question')
      ).slice(0, 60);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        questions: prev.questions.filter((q) => q.id !== id),
      }));
      await logAdminActivity(`Deleted question: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveTestDoc = async (item: TestDefinition, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'tst');
    const path = `tests/${id}`;
    const defaultCount =
      item.type === 'Daily Quiz' ? 10 : item.type === 'Mock Test' ? 50 : 20;
    const resolvedCount = Math.max(
      1,
      Math.min(500, Number(item.questionCount ?? item.questionLimit) || defaultCount)
    );
    const exists = state.tests.some((tItem) => tItem.id === id);
    try {
      const payload: Record<string, unknown> = {
        id,
        type: item.type,
        name: item.name.slice(0, 160),
        subjectKeys: item.subjectKeys.length ? item.subjectKeys.slice(0, 10) : ['gk'],
        examIds: (item.examIds || []).slice(0, 20),
        questionIds: (item.questionIds || []).slice(0, 200),
        questionCount: resolvedCount,
        minutes: Math.max(1, Math.min(360, Number(item.minutes) || 5)),
        negativeMarking: Math.max(0, Math.min(5, Number(item.negativeMarking) || 0)),
        shuffle: Boolean(item.shuffle ?? item.type === 'Daily Quiz'),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      };
      if (item.note) payload.note = item.note.slice(0, 400);
      if (item.scheduledAt && item.scheduledAt.trim()) {
        payload.scheduledAt = item.scheduledAt.trim().slice(0, 64);
      }
      if (item.isMegaMock) {
        payload.isMegaMock = true;
      }
      await setDoc(doc(db, 'tests', id), payload);
      await logAdminActivity(describeAdminAction(actionHint, exists, item.type, item.name));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const setMegaMockTimerState = async (opts: {
    enabled: boolean;
    testId?: string;
    scheduledAt?: string;
  }) => {
    if (!isFirebaseConfigured || !db) return;
    const toPayload = (
      item: TestDefinition,
      enableMega: boolean,
      scheduleOverride?: string
    ) => {
      const id = cleanId(item.id, 'tst');
      const defaultCount =
        item.type === 'Daily Quiz' ? 10 : item.type === 'Mock Test' ? 50 : 20;
      const resolvedCount = Math.max(
        1,
        Math.min(500, Number(item.questionCount ?? item.questionLimit) || defaultCount)
      );
      const payload: Record<string, unknown> = {
        id,
        type: item.type,
        name: item.name.slice(0, 160),
        subjectKeys: item.subjectKeys.length ? item.subjectKeys.slice(0, 10) : ['gk'],
        examIds: (item.examIds || []).slice(0, 20),
        questionIds: (item.questionIds || []).slice(0, 200),
        questionCount: resolvedCount,
        minutes: Math.max(1, Math.min(360, Number(item.minutes) || 5)),
        negativeMarking: Math.max(0, Math.min(5, Number(item.negativeMarking) || 0)),
        shuffle: Boolean(item.shuffle ?? item.type === 'Daily Quiz'),
        published: enableMega ? true : Boolean(item.published ?? true),
        updatedAt: serverTimestamp(),
      };
      if (item.note) payload.note = item.note.slice(0, 400);
      if (enableMega) {
        payload.isMegaMock = true;
        const rawSched =
          scheduleOverride !== undefined ? scheduleOverride : item.scheduledAt;
        if (rawSched && rawSched.trim()) {
          payload.scheduledAt = rawSched.trim().slice(0, 64);
        }
      }
      return { id, payload };
    };

    try {
      const batch = writeBatch(db);
      if (!opts.enabled) {
        const sourceList = testsSynced ? state.tests : INITIAL_TESTS;
        let changedCount = 0;
        sourceList.forEach((tst) => {
          if (!testsSynced || tst.isMegaMock || tst.scheduledAt) {
            const { id, payload } = toPayload(tst, false);
            batch.set(doc(db, 'tests', id), payload);
            changedCount += 1;
          }
        });
        if (changedCount > 0) {
          await batch.commit();
          await logAdminActivity('Turned Mega Mock countdown timer OFF');
        }
        return;
      }

      const sourceList = testsSynced ? state.tests : INITIAL_TESTS;
      const targetId = opts.testId || sourceList[0]?.id || 'mega_sunday';
      const target =
        sourceList.find((tItem) => tItem.id === targetId) ||
        INITIAL_TESTS.find((tItem) => tItem.id === 'mega_sunday') ||
        sourceList[0];
      if (!target) return;

      if (!testsSynced) {
        INITIAL_TESTS.forEach((tst) => {
          const isTarget = tst.id === target.id;
          const { id, payload } = toPayload(
            tst,
            isTarget,
            isTarget ? opts.scheduledAt : undefined
          );
          batch.set(doc(db, 'tests', id), payload);
        });
      } else {
        sourceList.forEach((tst) => {
          if (tst.id !== target.id && (tst.isMegaMock || tst.scheduledAt)) {
            const { id, payload } = toPayload(tst, false);
            batch.set(doc(db, 'tests', id), payload);
          }
        });
        const { id, payload } = toPayload(target, true, opts.scheduledAt);
        batch.set(doc(db, 'tests', id), payload);
      }
      await batch.commit();
      await logAdminActivity(`Turned Mega Mock countdown timer ON: ${target.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'tests');
    }
  };

  const saveFlashcardDoc = async (item: FlashcardItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'fc');
    const path = `flashcards/${id}`;
    const exists = state.flashcards.some((fc) => fc.id === id);
    try {
      const payload: Record<string, unknown> = {
        id,
        category: (item.category || 'GK').trim().slice(0, 60),
        front: item.front.trim().slice(0, 400),
        back: item.back.trim().slice(0, 600),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      };
      if (item.hint && item.hint.trim()) {
        payload.hint = item.hint.trim().slice(0, 240);
      }
      await setDoc(doc(db, 'flashcards', id), payload);
      setFlashcardsRulePending(false);
      await logAdminActivity(describeAdminAction(actionHint, exists, 'flashcard', item.front.slice(0, 50)));
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setFlashcardsRulePending(true);
        showToast('Publish the updated Firestore rules in Firebase Console to save flashcards.');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteFlashcardDoc = async (id: string, displayLabel?: string) => {
    const path = `flashcards/${id}`;
    const docRef = doc(db, 'flashcards', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().front || 'Flashcard')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        flashcards: prev.flashcards.filter((fc) => fc.id !== id),
      }));
      await logAdminActivity(`Deleted flashcard: ${readable}`);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setFlashcardsRulePending(true);
        showToast('Publish the updated Firestore rules in Firebase Console to delete flashcards.');
        return;
      }
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveAtlasExtraDoc = async (item: IndiaStateExtraItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'ase');
    const path = `atlasStateExtras/${id}`;
    const exists = state.atlasStateExtras.some((x) => x.id === id);
    const todayStr = new Date().toISOString().slice(0, 10);
    const rawLink = (item.linkUrl || '').trim();
    const safeLink =
      rawLink && !/^https?:\/\//i.test(rawLink) ? `https://${rawLink}` : rawLink;
    const validLink =
      safeLink && /^https?:\/\/.+/.test(safeLink) ? safeLink.slice(0, 512) : '';

    const normalized: IndiaStateExtraItem = {
      id,
      stateKey: item.stateKey.trim().slice(0, 80),
      stateCode: item.stateCode.trim().toUpperCase().slice(0, 6),
      category: item.category || 'extra',
      title: item.title.trim().slice(0, 160),
      content: item.content.trim().slice(0, 1200),
      titleBn: item.titleBn?.trim() ? item.titleBn.trim().slice(0, 180) : undefined,
      titleHi: item.titleHi?.trim() ? item.titleHi.trim().slice(0, 180) : undefined,
      contentBn: item.contentBn?.trim() ? item.contentBn.trim().slice(0, 1200) : undefined,
      contentHi: item.contentHi?.trim() ? item.contentHi.trim().slice(0, 1200) : undefined,
      linkUrl: validLink || undefined,
      sortOrder: Math.max(0, Math.min(10000, Math.round(Number(item.sortOrder ?? 100) || 0))),
      published: Boolean(item.published),
      updatedAt: todayStr,
    };

    // Always update local state immediately so Atlas reflects changes right away
    setState((prev) => {
      const others = prev.atlasStateExtras.filter((x) => x.id !== id);
      const nextList = [normalized, ...others].sort(
        (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
      );
      try {
        localStorage.setItem(
          'tg_atlas_state_extras_v1',
          JSON.stringify(nextList.filter((x) => x.published))
        );
      } catch {
        // Ignore storage errors
      }
      return { ...prev, atlasStateExtras: nextList };
    });

    if (!isFirebaseConfigured || !db) return;

    try {
      const payload: Record<string, unknown> = {
        id,
        stateKey: normalized.stateKey,
        stateCode: normalized.stateCode,
        category: normalized.category,
        title: normalized.title,
        content: normalized.content,
        titleBn: normalized.titleBn || '',
        titleHi: normalized.titleHi || '',
        contentBn: normalized.contentBn || '',
        contentHi: normalized.contentHi || '',
        linkUrl: validLink,
        sortOrder: normalized.sortOrder ?? 100,
        published: normalized.published,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'atlasStateExtras', id), payload);
      setAtlasExtrasRulePending(false);
      await logAdminActivity(
        describeAdminAction(
          actionHint,
          exists,
          'atlas detail',
          `${normalized.stateKey}: ${normalized.title.slice(0, 45)}`
        )
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setAtlasExtrasRulePending(true);
        showToast('Saved locally. Publish updated Firestore rules in Firebase Console to sync to all users.');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteAtlasExtraDoc = async (id: string, displayLabel?: string) => {
    const path = `atlasStateExtras/${id}`;
    const existingItem = state.atlasStateExtras.find((x) => x.id === id);
    const readable = (
      displayLabel ||
      (existingItem ? `${existingItem.stateKey}: ${existingItem.title}` : 'Atlas detail')
    ).slice(0, 80);

    setState((prev) => {
      const nextList = prev.atlasStateExtras.filter((x) => x.id !== id);
      try {
        localStorage.setItem(
          'tg_atlas_state_extras_v1',
          JSON.stringify(nextList.filter((x) => x.published))
        );
      } catch {
        // Ignore storage errors
      }
      return { ...prev, atlasStateExtras: nextList };
    });

    if (!isFirebaseConfigured || !db) return;

    const docRef = doc(db, 'atlasStateExtras', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      await deleteDoc(docRef);
      setAtlasExtrasRulePending(false);
      await logAdminActivity(`Deleted atlas detail: ${readable}`);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setAtlasExtrasRulePending(true);
        showToast('Removed locally. Publish updated Firestore rules in Firebase Console to sync deletion.');
        return;
      }
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const savePdfBrandingDoc = async (config: PdfBrandingConfig) => {
    const path = 'siteBranding/pdf';
    try {
      const wmMode =
        config.watermarkMode === 'logo' ||
        config.watermarkMode === 'text' ||
        config.watermarkMode === 'none'
          ? config.watermarkMode
          : 'both';
      const wmOpacity =
        typeof config.watermarkOpacity === 'number' && Number.isFinite(config.watermarkOpacity)
          ? Math.max(0, Math.min(0.4, Number(config.watermarkOpacity.toFixed(2))))
          : 0.08;

      const payload: Record<string, unknown> = {
        id: 'pdf',
        brandName: (config.brandName || 'LEARN WITH TG').trim().slice(0, 120),
        tagline: (config.tagline || '').trim().slice(0, 200),
        footerNote: (config.footerNote || '').trim().slice(0, 240),
        accentColor: (config.accentColor || '#102544').slice(0, 32),
        watermarkMode: wmMode,
        watermarkOpacity: wmOpacity,
        published: true,
        updatedAt: serverTimestamp(),
      };
      if (config.logoUrl?.trim()) payload.logoUrl = config.logoUrl.trim().slice(0, 2048);
      if (config.logoDataUrl?.trim()) payload.logoDataUrl = config.logoDataUrl.trim().slice(0, 350000);
      if (config.watermarkText?.trim()) {
        payload.watermarkText = config.watermarkText.trim().slice(0, 120);
      }
      if (config.watermarkColor?.trim()) {
        payload.watermarkColor = config.watermarkColor.trim().slice(0, 32);
      }
      if (config.watermarkLogoUrl?.trim()) {
        payload.watermarkLogoUrl = config.watermarkLogoUrl.trim().slice(0, 2048);
      }
      if (config.watermarkLogoDataUrl?.trim()) {
        payload.watermarkLogoDataUrl = config.watermarkLogoDataUrl.trim().slice(0, 350000);
      }
      await setDoc(doc(db, 'siteBranding', 'pdf'), payload);
      await logAdminActivity(`Updated PDF branding: ${String(payload.brandName)}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveCommunityConfigDoc = async (config: SiteCommunityConfig) => {
    const path = 'siteCommunity/main';
    try {
      await setDoc(doc(db, 'siteCommunity', 'main'), {
        id: 'main',
        youtubeUrl: (config.youtubeUrl || '').trim().slice(0, 512),
        telegramUrl: (config.telegramUrl || '').trim().slice(0, 512),
        instagramUrl: (config.instagramUrl || '').trim().slice(0, 512),
        whatsappUrl: (config.whatsappUrl || '').trim().slice(0, 512),
        facebookUrl: (config.facebookUrl || '').trim().slice(0, 512),
        twitterUrl: (config.twitterUrl || '').trim().slice(0, 512),
        popupEnabled: Boolean(config.popupEnabled),
        popupTitle: (config.popupTitle || DEFAULT_SITE_COMMUNITY.popupTitle).trim().slice(0, 160),
        popupSubtitle: (config.popupSubtitle || '').trim().slice(0, 300),
        popupHighlight: (config.popupHighlight || '').trim().slice(0, 600),
        published: true,
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity('Updated Social Media links & Welcome Notification popup');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveSiteThemeDoc = async (config: SiteThemeConfig) => {
    const cleanTheme: SiteThemeConfig = {
      id: 'main',
      presetId: (config.presetId || 'custom').trim().slice(0, 64) || 'custom',
      primaryColor: normalizeHex(config.primaryColor, DEFAULT_SITE_THEME.primaryColor),
      accentColor: normalizeHex(config.accentColor, DEFAULT_SITE_THEME.accentColor),
      lightBgColor: normalizeHex(config.lightBgColor, DEFAULT_SITE_THEME.lightBgColor),
      lightSurfaceColor: normalizeHex(config.lightSurfaceColor, DEFAULT_SITE_THEME.lightSurfaceColor),
      darkBgColor: normalizeHex(config.darkBgColor, DEFAULT_SITE_THEME.darkBgColor),
      published: true,
    };

    // Immediately apply locally so the browser reflects the new theme right away
    setState((prev) => ({
      ...prev,
      siteTheme: cleanTheme,
    }));

    if (!isFirebaseConfigured || !db || !auth?.currentUser) return;

    const path = 'siteTheme/main';
    try {
      await setDoc(doc(db, 'siteTheme', 'main'), {
        id: 'main',
        presetId: cleanTheme.presetId,
        primaryColor: cleanTheme.primaryColor,
        accentColor: cleanTheme.accentColor,
        lightBgColor: cleanTheme.lightBgColor,
        lightSurfaceColor: cleanTheme.lightSurfaceColor,
        darkBgColor: cleanTheme.darkBgColor,
        published: true,
        updatedAt: serverTimestamp(),
      });
      setSiteThemeRulePending(false);
      await logAdminActivity(`Updated Website Color Theme (${cleanTheme.presetId})`);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setSiteThemeRulePending(true);
        showToast(
          'Applied in this browser! Publish the updated siteTheme rule in firestore.rules so all visitors see it.'
        );
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const resetSiteThemeDoc = async () => {
    await saveSiteThemeDoc({ ...DEFAULT_SITE_THEME });
  };

  const deleteTestDoc = async (id: string, displayLabel?: string) => {
    const path = `tests/${id}`;
    const docRef = doc(db, 'tests', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const data = snap.data();
      const readable = (displayLabel || String(data.name || 'Test')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        tests: prev.tests.filter((tst) => tst.id !== id),
      }));
      await logAdminActivity(`Deleted ${String(data.type || 'test')}: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveMaterialDoc = async (item: StudyMaterialItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'mat');
    const path = `materials/${id}`;
    const exists = state.materials.some((m) => m.id === id);
    try {
      const legacyChunks =
        !Array.isArray(item.pendingPdfChunks) &&
        item.pdfDataUrl &&
        item.pdfDataUrl.startsWith('data:')
          ? splitIntoChunks(item.pdfDataUrl)
          : undefined;
      const pendingChunks = Array.isArray(item.pendingPdfChunks)
        ? item.pendingPdfChunks
        : legacyChunks;
      const existingChunksSnap = exists
        ? await getDocs(collection(db, 'materials', id, 'chunks'))
        : null;

      if (pendingChunks && pendingChunks.length > 0) {
        await Promise.all(
          pendingChunks.map((chunkData, idx) =>
            setDoc(doc(db, 'materials', id, 'chunks', String(idx)), {
              index: idx,
              data: chunkData,
              updatedAt: serverTimestamp(),
            })
          )
        );
        const staleDocs = (existingChunksSnap?.docs || []).filter((d) => {
          const idx = Number.parseInt(d.id, 10);
          return !Number.isFinite(idx) || idx < 0 || idx >= pendingChunks.length;
        });
        if (staleDocs.length > 0) {
          await Promise.all(staleDocs.map((d) => deleteDoc(d.ref)));
        }
      } else if (!item.pdfChunkCount || item.pdfChunkCount <= 0) {
        if (existingChunksSnap && !existingChunksSnap.empty) {
          await Promise.all(existingChunksSnap.docs.map((d) => deleteDoc(d.ref)));
        }
      }

      const cleanTitle = item.title.trim().slice(0, 180);
      const cleanSubject = item.subject.trim().slice(0, 80);
      const existingMaterial = state.materials.find((m) => m.id === id);
      const viewCount = Math.max(0, Math.round(Number(item.viewCount ?? existingMaterial?.viewCount ?? 0)));
      const downloadCount = Math.max(0, Math.round(Number(item.downloadCount ?? existingMaterial?.downloadCount ?? 0)));
      const payload: Record<string, unknown> = {
        id,
        title: cleanTitle.length >= 2 ? cleanTitle : 'Study Material',
        subject: cleanSubject.length >= 2 ? cleanSubject : 'General',
        pages: Math.max(1, Math.min(5000, Math.round(Number(item.pages) || 1))),
        summary: (item.summary || '').trim().slice(0, 1200),
        viewCount,
        downloadCount,
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      };
      if (item.fileName) payload.fileName = item.fileName.slice(0, 200);
      if (typeof item.fileSizeBytes === 'number') payload.fileSizeBytes = item.fileSizeBytes;
      if (item.pdfUrl) payload.pdfUrl = item.pdfUrl.slice(0, 2048);
      if (item.thumbnailUrl && isValidHttpsUrl(item.thumbnailUrl)) {
        payload.thumbnailUrl = item.thumbnailUrl.trim().slice(0, 2048);
      }
      if (
        typeof item.thumbnailDataUrl === 'string' &&
        item.thumbnailDataUrl.startsWith('data:image/') &&
        item.thumbnailDataUrl.length <= 245_000
      ) {
        payload.thumbnailDataUrl = item.thumbnailDataUrl;
      }
      if (pendingChunks && pendingChunks.length > 0) {
        payload.pdfChunkCount = pendingChunks.length;
      } else if (typeof item.pdfChunkCount === 'number' && item.pdfChunkCount > 0) {
        payload.pdfChunkCount = item.pdfChunkCount;
      }

      await setDoc(doc(db, 'materials', id), payload);
      clearCachedMaterialPdf(id);
      await logAdminActivity(describeAdminAction(actionHint, exists, 'study material', item.title));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteMaterialDoc = async (id: string, displayLabel?: string) => {
    const path = `materials/${id}`;
    const docRef = doc(db, 'materials', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Study Material')).slice(0, 80);
      const chunksSnap = await getDocs(collection(db, 'materials', id, 'chunks'));
      if (!chunksSnap.empty) {
        await Promise.all(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
      }
      const engSnap = await getDocs(collection(db, 'materials', id, 'engagements'));
      if (!engSnap.empty) {
        await Promise.all(engSnap.docs.map((d) => deleteDoc(d.ref)));
      }
      await deleteDoc(docRef);
      clearCachedMaterialPdf(id);
      setState((prev) => ({
        ...prev,
        materials: prev.materials.filter((m) => m.id !== id),
      }));
      await logAdminActivity(`Deleted study material: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const trackMaterialEngagement = useCallback(
    async (materialId: string, kind: 'view' | 'download') => {
      const countField = kind === 'view' ? 'viewCount' : 'downloadCount';
      const flagField = kind === 'view' ? 'viewed' : 'downloaded';
      const flagChar = kind === 'view' ? 'v' : 'd';
      const cleanMatId = cleanId(materialId, 'mat');
      const currentUid = firebaseUserRef.current?.uid || '';
      const engagementId = currentUid || getGuestMaterialEngagementId();
      const cacheStorageKey = `tg_mat_eng_v1_${engagementId}`;
      const inflightKey = `${engagementId}:${cleanMatId}:${kind}`;

      if (inFlightMaterialEngagementsRef.current.has(inflightKey)) {
        return;
      }

      const readLocalEngCache = (): Record<string, { v?: boolean; d?: boolean }> => {
        try {
          const raw = localStorage.getItem(cacheStorageKey);
          if (!raw) return {};
          const parsed = JSON.parse(raw) as unknown;
          return parsed && typeof parsed === 'object'
            ? (parsed as Record<string, { v?: boolean; d?: boolean }>)
            : {};
        } catch {
          return {};
        }
      };

      const markLocalEngCache = () => {
        try {
          const current = readLocalEngCache();
          current[cleanMatId] = {
            ...(current[cleanMatId] || {}),
            [flagChar]: true,
          };
          localStorage.setItem(cacheStorageKey, JSON.stringify(current));
        } catch {
          // Ignore storage quota errors
        }
      };

      // Deduplicate immediately on client for this exact user/guest ID
      const localMap = readLocalEngCache();
      if (localMap[cleanMatId]?.[flagChar] === true) {
        return;
      }

      inFlightMaterialEngagementsRef.current.add(inflightKey);
      try {
        if (!isFirebaseConfigured || !db) {
          markLocalEngCache();
          setState((prev) => ({
            ...prev,
            materials: prev.materials.map((m) =>
              m.id === materialId
                ? { ...m, [countField]: (Number(m[countField]) || 0) + 1 }
                : m
            ),
          }));
          return;
        }

        const materialRef = doc(db, 'materials', cleanMatId);
        const engagementRef = doc(db, 'materials', cleanMatId, 'engagements', engagementId);

        let didIncrement = false;
        let hitRuleFallback = false;

        try {
          didIncrement = await runTransaction(db, async (tx) => {
            const [matSnap, engSnap] = await Promise.all([
              tx.get(materialRef),
              tx.get(engagementRef),
            ]);

            // Demo-only material not stored in Firestore yet
            if (!matSnap.exists()) {
              return true;
            }

            if (engSnap.exists()) {
              const engData = engSnap.data() as { viewed?: unknown; downloaded?: unknown };
              if (engData[flagField] === true) {
                return false;
              }
              tx.update(engagementRef, {
                [flagField]: true,
                updatedAt: serverTimestamp(),
              });
            } else {
              tx.set(engagementRef, {
                uid: engagementId,
                materialId: cleanMatId,
                viewed: kind === 'view',
                downloaded: kind === 'download',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            tx.update(materialRef, {
              [countField]: increment(1),
            });
            return true;
          });
        } catch (err) {
          const code = (err as { code?: string })?.code || '';
          if (code === 'permission-denied' || code === 'failed-precondition') {
            hitRuleFallback = true;
          } else {
            return;
          }
        }

        if (hitRuleFallback) {
          markLocalEngCache();
          setState((prev) => ({
            ...prev,
            materials: prev.materials.map((m) =>
              m.id === materialId
                ? { ...m, [countField]: (Number(m[countField]) || 0) + 1 }
                : m
            ),
          }));
          try {
            await updateDoc(materialRef, {
              [countField]: increment(1),
            });
          } catch {
            // Non-blocking fallback when rules update is pending
          }
          return;
        }

        // Always remember in local cache so repeat views/downloads by same ID don't re-hit Firestore
        markLocalEngCache();

        if (didIncrement) {
          setState((prev) => ({
            ...prev,
            materials: prev.materials.map((m) =>
              m.id === materialId
                ? { ...m, [countField]: (Number(m[countField]) || 0) + 1 }
                : m
            ),
          }));
        }
      } finally {
        inFlightMaterialEngagementsRef.current.delete(inflightKey);
      }
    },
    [getGuestMaterialEngagementId]
  );

  const saveCourseDoc = async (item: CourseItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'crs');
    const path = `courses/${id}`;
    const exists = state.courses.some((c) => c.id === id);
    try {
      await setDoc(doc(db, 'courses', id), {
        id,
        title: item.title.slice(0, 180),
        description: item.description.slice(0, 1000),
        lessons: item.lessons.slice(0, 100),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(describeAdminAction(actionHint, exists, 'course', item.title));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteCourseDoc = async (id: string, displayLabel?: string) => {
    const path = `courses/${id}`;
    const docRef = doc(db, 'courses', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Course')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== id),
      }));
      await logAdminActivity(`Deleted course: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveVideoDoc = async (item: VideoItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'vid');
    const path = `videos/${id}`;
    const parsed = parseYouTubeUrl(item.youtubeUrl);
    if (!parsed.valid) {
      throw new Error(parsed.error);
    }
    const cleanTitle = item.title.trim().slice(0, 180);
    if (cleanTitle.length < 2) {
      throw new Error('Video title must be at least 2 characters.');
    }
    const customThumb = (item.thumbnailUrl || '').trim();
    if (customThumb && !isValidHttpsUrl(customThumb)) {
      throw new Error('Custom thumbnail URL must start with https://');
    }

    const cleanTags = (item.tags || [])
      .map((tag) => tag.trim().slice(0, 32))
      .filter(Boolean)
      .slice(0, 15);
    const exists = state.videos.some((v) => v.id === id);

    if (!isFirebaseConfigured || !db) {
      const nowMs = Date.now();
      const localItem: VideoItem = {
        id,
        title: cleanTitle,
        youtubeUrl: parsed.normalizedUrl,
        youtubeVideoId: parsed.videoId,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: customThumb ? customThumb.slice(0, 1024) : '',
        isShort: parsed.isShort,
        category: (item.category || 'General Knowledge').trim().slice(0, 80),
        description: (item.description || '').trim().slice(0, 1500),
        tags: cleanTags,
        duration: (item.duration || '').trim().slice(0, 24),
        featured: Boolean(item.featured),
        published: Boolean(item.published),
        createdAtMs: item.createdAtMs || nowMs,
        updatedAt: extractTimestampInfo(nowMs).formatted,
      };
      setState((prev) => ({
        ...prev,
        videos: exists
          ? prev.videos.map((v) => (v.id === id ? localItem : v))
          : [localItem, ...prev.videos],
      }));
      return;
    }

    try {
      const docRef = doc(db, 'videos', id);
      const existingSnap = await getDoc(docRef);
      const createdAtVal =
        existingSnap.exists() && existingSnap.data().createdAt
          ? existingSnap.data().createdAt
          : serverTimestamp();

      await setDoc(docRef, {
        id,
        title: cleanTitle,
        youtubeUrl: parsed.normalizedUrl.slice(0, 512),
        youtubeVideoId: parsed.videoId,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: customThumb ? customThumb.slice(0, 1024) : '',
        isShort: parsed.isShort,
        category: (item.category || 'General Knowledge').trim().slice(0, 80),
        description: (item.description || '').trim().slice(0, 1500),
        tags: cleanTags,
        duration: (item.duration || '').trim().slice(0, 24),
        featured: Boolean(item.featured),
        published: Boolean(item.published),
        createdAt: createdAtVal,
        updatedAt: serverTimestamp(),
      });
      setVideosRulePending(false);
      await logAdminActivity(describeAdminAction(actionHint, exists, 'video', cleanTitle));
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setVideosRulePending(true);
        showToast('Publish the updated Firestore rules in Firebase Console to save videos.');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteVideoDoc = async (id: string, displayLabel?: string) => {
    const path = `videos/${id}`;
    if (!isFirebaseConfigured || !db) {
      setState((prev) => ({
        ...prev,
        videos: prev.videos.filter((v) => v.id !== id),
      }));
      return;
    }
    const docRef = doc(db, 'videos', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Video')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        videos: prev.videos.filter((v) => v.id !== id),
      }));
      await logAdminActivity(`Deleted video: ${readable}`);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setVideosRulePending(true);
        showToast('Publish the updated Firestore rules in Firebase Console to delete videos.');
        return;
      }
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveAffairDoc = async (item: CurrentAffairItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'ca');
    const path = `affairs/${id}`;
    const exists = state.affairs.some((a) => a.id === id);
    try {
      await setDoc(doc(db, 'affairs', id), {
        id,
        title: item.title.slice(0, 220),
        category: item.category.slice(0, 60),
        period: item.period,
        date: item.date.slice(0, 32),
        summary: item.summary.slice(0, 1200),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'current affair', item.title.slice(0, 60))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteAffairDoc = async (id: string, displayLabel?: string) => {
    const path = `affairs/${id}`;
    const docRef = doc(db, 'affairs', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Current Affair')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        affairs: prev.affairs.filter((a) => a.id !== id),
      }));
      await logAdminActivity(`Deleted current affair: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveJobDoc = async (item: JobUpdateItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'job');
    const path = `jobs/${id}`;
    const exists = state.jobs.some((j) => j.id === id);
    try {
      const payload: Record<string, unknown> = {
        id,
        tab: item.tab,
        title: item.title.slice(0, 200),
        organization: item.organization.slice(0, 140),
        publishedDate: item.publishedDate.slice(0, 32),
        startDate: item.startDate.slice(0, 32),
        deadline: item.deadline.slice(0, 32),
        eligibility: item.eligibility.slice(0, 500),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      };
      if (item.officialLink) payload.officialLink = item.officialLink.slice(0, 1024);
      await setDoc(doc(db, 'jobs', id), payload);
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'job update', item.title.slice(0, 60))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteJobDoc = async (id: string, displayLabel?: string) => {
    const path = `jobs/${id}`;
    const docRef = doc(db, 'jobs', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Job Update')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== id),
      }));
      await logAdminActivity(`Deleted job update: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveBannerDoc = async (item: BannerItem, actionHint?: AdminActionHint) => {
    const id = cleanId(item.id, 'ban');
    const path = `banners/${id}`;
    const exists = state.banners.some((b) => b.id === id);
    try {
      await setDoc(doc(db, 'banners', id), {
        id,
        title: item.title.slice(0, 200),
        subtitle: item.subtitle.slice(0, 400),
        buttonText: item.buttonText.slice(0, 60),
        bgColor: item.bgColor.slice(0, 32),
        align: item.align,
        visible: Boolean(item.visible),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'banner', item.title.slice(0, 60))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteBannerDoc = async (id: string, displayLabel?: string) => {
    const path = `banners/${id}`;
    const docRef = doc(db, 'banners', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Banner')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        banners: prev.banners.filter((b) => b.id !== id),
      }));
      await logAdminActivity(`Deleted banner: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveHomepageSectionDoc = async (
    item: HomepageSectionItem,
    order: number,
    actionHint?: AdminActionHint
  ) => {
    const id = cleanId(item.id, 'hb');
    const path = `homepageSections/${id}`;
    const exists = state.homepageSections.some((s) => s.id === id);
    try {
      await setDoc(doc(db, 'homepageSections', id), {
        id,
        key: item.key.slice(0, 64),
        name: item.name.slice(0, 100),
        heading: item.heading.slice(0, 200),
        order,
        visible: Boolean(item.visible),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'homepage section', item.name)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveHomepageSectionsOrder = async (
    items: HomepageSectionItem[],
    customLog?: string
  ) => {
    const batch = writeBatch(db);
    items.forEach((sec, idx) => {
      const id = cleanId(sec.id, 'hb');
      batch.set(doc(db, 'homepageSections', id), {
        id,
        key: sec.key.slice(0, 64),
        name: sec.name.slice(0, 100),
        heading: sec.heading.slice(0, 200),
        order: idx,
        visible: Boolean(sec.visible),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      await logAdminActivity(customLog || 'Updated homepage section order & visibility');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'homepageSections');
    }
  };

  const saveNotificationDoc = async (
    item: NotificationItem,
    actionHint?: AdminActionHint
  ) => {
    const docId = cleanId(item.docId || `nt_${item.id}`, 'nt');
    const path = `notifications/${docId}`;
    const exists = state.notificationsList.some(
      (n) => (n.docId || `nt_${n.id}`) === docId
    );
    try {
      await setDoc(doc(db, 'notifications', docId), {
        id: docId,
        numericId: Number(item.id) || Date.now(),
        type: item.type.slice(0, 60),
        title: item.title.slice(0, 200),
        message: item.message.slice(0, 800),
        audience: item.audience.slice(0, 80),
        date: item.date.slice(0, 32),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'notification', item.title.slice(0, 60))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteNotificationDoc = async (docId: string, displayLabel?: string) => {
    const path = `notifications/${docId}`;
    const docRef = doc(db, 'notifications', docId);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Notification')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        notificationsList: prev.notificationsList.filter(
          (n) => (n.docId || `nt_${n.id}`) !== docId
        ),
      }));
      await logAdminActivity(`Deleted notification: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveTypingPassageDoc = async (
    item: TypingPassageItem,
    actionHint?: AdminActionHint
  ) => {
    const id = cleanId(item.id, 'tp');
    const path = `typingPassages/${id}`;
    const exists = state.typingPassages.some((tp) => tp.id === id);
    try {
      await setDoc(doc(db, 'typingPassages', id), {
        id,
        title: item.title.slice(0, 120),
        lang: item.lang,
        langLabel: item.langLabel.slice(0, 40),
        text: item.text.slice(0, 4000),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'typing passage', item.title)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteTypingPassageDoc = async (id: string, displayLabel?: string) => {
    const path = `typingPassages/${id}`;
    const docRef = doc(db, 'typingPassages', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().title || 'Typing Passage')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        typingPassages: prev.typingPassages.filter((tp) => tp.id !== id),
      }));
      await logAdminActivity(`Deleted typing passage: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveCatalogRowDoc = async (
    kind: 'exams' | 'subjects' | 'categories' | 'sitesettings',
    row: GenericRow,
    actionHint?: AdminActionHint
  ) => {
    const id = cleanId(row.id, kind);
    const path = `catalogRows/${id}`;
    const col1 =
      kind === 'sitesettings' ? String(row.key || '') : String(row.name || '');
    const col2 =
      kind === 'exams'
        ? String(row.cat || '')
        : kind === 'sitesettings'
          ? String(row.val || '')
          : String(row.desc || '');
    const exists = (state.adminTables[kind] || []).some((r) => r.id === id);
    const kindLabel =
      kind === 'exams'
        ? 'exam'
        : kind === 'subjects'
          ? 'subject'
          : kind === 'categories'
            ? 'category'
            : 'site setting';
    try {
      await setDoc(doc(db, 'catalogRows', id), {
        id,
        kind,
        col1: col1.slice(0, 160),
        col2: col2.slice(0, 300),
        col3:
          kind === 'exams'
            ? String(row.desc || '').slice(0, 300)
            : kind === 'subjects'
              ? String(row.subjectKey || '').slice(0, 32)
              : '',
        published: Boolean(row.pub),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(describeAdminAction(actionHint, exists, kindLabel, col1));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const examCategories = useMemo<ExamCategory[]>(() => {
    const merged: ExamCategory[] = [...EXAM_CATEGORIES];
    const seenIds = new Set(merged.map((e) => e.id.toLowerCase()));
    const seenNames = new Set(merged.map((e) => e.name.trim().toLowerCase()));
    const defaultUnsavedIds = new Set(['ex1', 'ex2', 'ex3', 'ex4', 'ex5']);

    (state.adminTables.exams || []).forEach((row) => {
      if (row.pub === false) return;
      if (defaultUnsavedIds.has(row.id) && !row.updatedAt) return;
      const name = String(row.name || '').trim();
      if (!name) return;
      const idLower = row.id.toLowerCase();
      const nameLower = name.toLowerCase();
      if (seenIds.has(idLower) || seenNames.has(nameLower)) return;

      const rawGroup = String(row.cat || '').trim();
      const group: ExamCategory['group'] =
        rawGroup === 'State & WB'
          ? 'State & WB'
          : rawGroup === 'Computer'
            ? 'Computer'
            : 'All India';
      const customDesc = String(row.desc || '').trim();

      merged.push({
        id: row.id,
        name,
        group,
        description:
          customDesc ||
          `${name} mock tests, daily quizzes, and exam-focused practice sets.`,
        quizzesCount: 0,
        mocksCount: 0,
        pdfsCount: 0,
        stages: ['Objective / Prelims Practice', 'Full-Length Mock & Revision'],
        subjectKeys: group === 'Computer' ? ['cs', 'gk'] : ['gk', 'qa', 'rs', 'en'],
      });
      seenIds.add(idLower);
      seenNames.add(nameLower);
    });

    return merged;
  }, [state.adminTables.exams]);

  const createCustomExamBox = async (opts: {
    name: string;
    group: 'All India' | 'State & WB' | 'Computer';
    description?: string;
  }): Promise<ExamCategory> => {
    const cleanName = opts.name.trim().slice(0, 80);
    const existing = examCategories.find(
      (e) => e.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36);
    let candidateId = baseSlug ? `box_${baseSlug}` : `box_${Date.now()}`;
    if (examCategories.some((e) => e.id === candidateId)) {
      candidateId = `${candidateId}_${Date.now().toString(36).slice(-4)}`;
    }

    const cleanDesc = (opts.description || '').trim().slice(0, 240);
    const newRow: GenericRow = {
      id: candidateId,
      name: cleanName,
      cat: opts.group,
      desc: cleanDesc,
      pub: true,
      updatedAt: new Date().toLocaleDateString('en-IN'),
    };

    setState((prev) => ({
      ...prev,
      adminTables: {
        ...prev.adminTables,
        exams: [...(prev.adminTables.exams || []), newRow],
      },
    }));

    if (isFirebaseConfigured && isAdmin) {
      await saveCatalogRowDoc('exams', newRow, 'create');
    }

    return {
      id: candidateId,
      name: cleanName,
      group: opts.group,
      description:
        cleanDesc ||
        `${cleanName} mock tests, daily quizzes, and exam-focused practice sets.`,
      quizzesCount: 0,
      mocksCount: 0,
      pdfsCount: 0,
      stages: ['Objective / Prelims Practice', 'Full-Length Mock & Revision'],
      subjectKeys: opts.group === 'Computer' ? ['cs', 'gk'] : ['gk', 'qa', 'rs', 'en'],
    };
  };

  const subjectOptions = useMemo<SubjectOption[]>(() => {
    const merged: SubjectOption[] = [...DEFAULT_SUBJECTS];
    const seenKeys = new Set(merged.map((s) => s.key.toLowerCase()));
    const seenNames = new Set(merged.map((s) => s.name.trim().toLowerCase()));
    const defaultUnsavedSubjectIds = new Set(['sb1', 'sb2', 'sb3', 'sb4', 'sb5']);

    (state.adminTables.subjects || []).forEach((row) => {
      if (row.pub === false) return;
      if (defaultUnsavedSubjectIds.has(row.id) && !row.updatedAt) return;
      const name = String(row.name || '').trim();
      if (!name) return;

      const explicitKey = String(row.subjectKey || '').trim();
      const fallbackSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24);
      const rawKey =
        explicitKey ||
        (row.id.startsWith('sub_') ? row.id.slice(0, 32) : fallbackSlug ? `sub_${fallbackSlug}` : row.id.slice(0, 32));
      const key = rawKey.slice(0, 32);
      const keyLower = key.toLowerCase();
      const nameLower = name.toLowerCase();
      if (seenKeys.has(keyLower) || seenNames.has(nameLower)) return;

      merged.push({
        key,
        name,
        description: String(row.desc || '').trim() || undefined,
      });
      seenKeys.add(keyLower);
      seenNames.add(nameLower);
    });

    // Ensure any subject already attached to existing questions also appears
    state.questions.forEach((q) => {
      const k = String(q.subjectKey || '').trim();
      const n = String(q.subjectName || '').trim();
      if (!k || seenKeys.has(k.toLowerCase())) return;
      if (n && seenNames.has(n.toLowerCase())) return;
      merged.push({
        key: k,
        name: n || k.toUpperCase(),
      });
      seenKeys.add(k.toLowerCase());
      if (n) seenNames.add(n.toLowerCase());
    });

    return merged;
  }, [state.adminTables.subjects, state.questions]);

  const getSubjectLabel = useCallback(
    (key: string): string => {
      const clean = String(key || '').trim();
      if (!clean) return 'General Knowledge';
      const found = subjectOptions.find((s) => s.key.toLowerCase() === clean.toLowerCase());
      if (found) return found.name;
      const fromQuestion = state.questions.find(
        (q) => q.subjectKey.toLowerCase() === clean.toLowerCase() && q.subjectName
      );
      if (fromQuestion) return fromQuestion.subjectName;
      return clean.toUpperCase();
    },
    [subjectOptions, state.questions]
  );

  const createCustomSubject = async (opts: {
    name: string;
    description?: string;
  }): Promise<SubjectOption> => {
    const cleanName = opts.name.trim().slice(0, 80);
    const existing = subjectOptions.find(
      (s) => s.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 22);
    let candidateKey = baseSlug ? `sub_${baseSlug}` : `sub_${Date.now().toString(36)}`;
    if (subjectOptions.some((s) => s.key.toLowerCase() === candidateKey.toLowerCase())) {
      candidateKey = `${candidateKey.slice(0, 24)}_${Date.now().toString(36).slice(-4)}`;
    }
    candidateKey = candidateKey.slice(0, 32);

    const cleanDesc = (opts.description || '').trim().slice(0, 240);
    const newRow: GenericRow = {
      id: candidateKey,
      name: cleanName,
      desc: cleanDesc || `${cleanName} quiz & MCQ subject`,
      subjectKey: candidateKey,
      pub: true,
      updatedAt: new Date().toLocaleDateString('en-IN'),
    };

    setState((prev) => ({
      ...prev,
      adminTables: {
        ...prev.adminTables,
        subjects: [...(prev.adminTables.subjects || []), newRow],
      },
    }));

    if (isFirebaseConfigured && isAdmin) {
      await saveCatalogRowDoc('subjects', newRow, 'create');
    }

    return {
      key: candidateKey,
      name: cleanName,
      description: cleanDesc || undefined,
    };
  };

  const deleteCatalogRowDoc = async (
    id: string,
    displayLabel?: string,
    kindLabel?: string
  ) => {
    const path = `catalogRows/${id}`;
    const docRef = doc(db, 'catalogRows', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const data = snap.data();
      const kind = String(data.kind || '');
      const resolvedKindLabel =
        kindLabel ||
        (kind === 'exams'
          ? 'exam'
          : kind === 'subjects'
            ? 'subject'
            : kind === 'categories'
              ? 'category'
              : kind === 'sitesettings'
                ? 'site setting'
                : 'catalog item');
      const readable = (displayLabel || String(data.col1 || 'Item')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        adminTables: {
          ...prev.adminTables,
          exams: (prev.adminTables.exams || []).filter((r) => r.id !== id),
          subjects: (prev.adminTables.subjects || []).filter((r) => r.id !== id),
          categories: (prev.adminTables.categories || []).filter((r) => r.id !== id),
          sitesettings: (prev.adminTables.sitesettings || []).filter((r) => r.id !== id),
        },
      }));
      await logAdminActivity(`Deleted ${resolvedKindLabel}: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveReportDoc = async (row: GenericRow, actionHint?: AdminActionHint) => {
    const id = cleanId(row.id, 'rp');
    const path = `reports/${id}`;
    const exists = (state.adminTables.reports || []).some((r) => r.id === id);
    try {
      await setDoc(doc(db, 'reports', id), {
        id,
        name: String(row.name || '').slice(0, 160),
        period: String(row.period || '').slice(0, 60),
        status: String(row.status || 'Ready').slice(0, 40),
        published: Boolean(row.pub),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        describeAdminAction(actionHint, exists, 'report', String(row.name || id))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const deleteReportDoc = async (id: string, displayLabel?: string) => {
    const path = `reports/${id}`;
    const docRef = doc(db, 'reports', id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return;
      const readable = (displayLabel || String(snap.data().name || 'Report')).slice(0, 80);
      await deleteDoc(docRef);
      setState((prev) => ({
        ...prev,
        adminTables: {
          ...prev.adminTables,
          reports: (prev.adminTables.reports || []).filter((r) => r.id !== id),
        },
      }));
      await logAdminActivity(`Deleted report: ${readable}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const resolveUserReadableName = (uid: string, displayLabel?: string) => {
    if (displayLabel?.trim()) return displayLabel.trim().slice(0, 100);
    const match = (state.adminTables.students || []).find((s) => s.id === uid);
    if (!match) return 'User';
    const name = String(match.name || '').trim();
    const email = String(match.email || '').trim();
    if (name && email) return `${name} (${email})`;
    return name || email || 'User';
  };

  const toggleStudentStatusDoc = async (
    uid: string,
    nextStatus: 'Active' | 'Suspended',
    displayLabel?: string
  ) => {
    const path = `users/${uid}`;
    const readable = resolveUserReadableName(uid, displayLabel);
    try {
      await updateDoc(doc(db, 'users', uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'usersPublic', uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      await logAdminActivity(`Updated student ${readable} status to ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const updateUserRoleDoc = async (
    uid: string,
    nextRole: UserRole,
    displayLabel?: string
  ) => {
    if (!isSuperAdmin) {
      throw new Error('Only Super Admin can change user roles.');
    }
    if (auth?.currentUser?.uid === uid) {
      throw new Error('You cannot change your own role.');
    }
    const path = `users/${uid}`;
    const readable = resolveUserReadableName(uid, displayLabel);
    try {
      await updateDoc(doc(db, 'users', uid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(`Changed role for ${readable} to ${nextRole}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const fetchDashboardCounts = useCallback(async (): Promise<DashboardCountsData> => {
    const buildLocalFallback = (): DashboardCountsData => {
      const students = state.adminTables.students || [];
      const studentsActive = students.filter((s) => s.status === 'Active').length;
      const testsPublished = state.tests.filter((x) => x.published !== false).length;
      const questionsPublished = state.questions.filter((x) => x.published).length;
      const materialsPublished = state.materials.filter((x) => x.published).length;
      const coursesPublished = state.courses.filter((x) => x.published).length;
      const videosPublished = state.videos.filter((x) => x.published).length;
      const affairsPublished = state.affairs.filter((x) => x.published).length;
      const jobsPublished = state.jobs.filter((x) => x.published).length;
      const typingPublished = state.typingPassages.filter((x) => x.published).length;
      const notificationsPublished = state.notificationsList.filter((x) => x.published !== false).length;
      const bannersPublished = state.banners.filter((x) => x.visible).length;

      const makeStat = (key: string, label: string, total: number, published: number): DashboardCollectionStat => ({
        key,
        label,
        total,
        published,
        draft: Math.max(0, total - published),
      });

      return {
        studentsTotal: students.length,
        studentsActive,
        studentsSuspended: Math.max(0, students.length - studentsActive),
        testsTotal: state.tests.length,
        testsPublished,
        questionsTotal: state.questions.length,
        questionsPublished,
        materialsTotal: state.materials.length,
        materialsPublished,
        bannersTotal: state.banners.length,
        bannersPublished,
        coursesTotal: state.courses.length,
        coursesPublished,
        videosTotal: state.videos.length,
        videosPublished,
        affairsTotal: state.affairs.length,
        affairsPublished,
        jobsTotal: state.jobs.length,
        jobsPublished,
        typingTotal: state.typingPassages.length,
        typingPublished,
        notificationsTotal: state.notificationsList.length,
        notificationsPublished,
        logsTotal: isSuperAdmin ? (state.adminTables.logs || []).length : undefined,
        chartData: [
          makeStat('questions', 'Questions', state.questions.length, questionsPublished),
          makeStat('tests', 'Tests', state.tests.length, testsPublished),
          makeStat('materials', 'PDFs', state.materials.length, materialsPublished),
          makeStat('courses', 'Courses', state.courses.length, coursesPublished),
          makeStat('videos', 'Videos', state.videos.length, videosPublished),
          makeStat('affairs', 'Affairs', state.affairs.length, affairsPublished),
          makeStat('jobs', 'Jobs', state.jobs.length, jobsPublished),
          makeStat('typingPassages', 'Typing', state.typingPassages.length, typingPublished),
          makeStat('notifications', 'Notices', state.notificationsList.length, notificationsPublished),
          makeStat('banners', 'Banners', state.banners.length, bannersPublished),
        ],
      };
    };

    if (!isFirebaseConfigured || !db || !auth?.currentUser) {
      return buildLocalFallback();
    }

    const countPair = async (colName: string, field = 'published', value: unknown = true) => {
      const colRef = collection(db, colName);
      const [totalSnap, pubSnap] = await Promise.all([
        getCountFromServer(colRef),
        getCountFromServer(query(colRef, where(field, '==', value))),
      ]);
      return {
        total: totalSnap.data().count,
        published: pubSnap.data().count,
      };
    };

    try {
      const [
        usersRes,
        questionsRes,
        testsRes,
        materialsRes,
        coursesRes,
        videosRes,
        affairsRes,
        jobsRes,
        typingRes,
        notificationsRes,
        bannersRes,
        logsSnap,
      ] = await Promise.all([
        countPair('users', 'status', 'Active'),
        countPair('questions'),
        countPair('tests'),
        countPair('materials'),
        countPair('courses'),
        countPair('videos').catch(() => ({
          total: state.videos.length,
          published: state.videos.filter((v) => v.published).length,
        })),
        countPair('affairs'),
        countPair('jobs'),
        countPair('typingPassages'),
        countPair('notifications'),
        countPair('banners', 'visible', true),
        isSuperAdmin ? getCountFromServer(collection(db, 'activityLogs')) : Promise.resolve(null),
      ]);

      const makeStat = (
        key: string,
        label: string,
        res: { total: number; published: number }
      ): DashboardCollectionStat => ({
        key,
        label,
        total: res.total,
        published: res.published,
        draft: Math.max(0, res.total - res.published),
      });

      return {
        studentsTotal: usersRes.total,
        studentsActive: usersRes.published,
        studentsSuspended: Math.max(0, usersRes.total - usersRes.published),
        testsTotal: testsRes.total,
        testsPublished: testsRes.published,
        questionsTotal: questionsRes.total,
        questionsPublished: questionsRes.published,
        materialsTotal: materialsRes.total,
        materialsPublished: materialsRes.published,
        bannersTotal: bannersRes.total,
        bannersPublished: bannersRes.published,
        coursesTotal: coursesRes.total,
        coursesPublished: coursesRes.published,
        videosTotal: videosRes.total,
        videosPublished: videosRes.published,
        affairsTotal: affairsRes.total,
        affairsPublished: affairsRes.published,
        jobsTotal: jobsRes.total,
        jobsPublished: jobsRes.published,
        typingTotal: typingRes.total,
        typingPublished: typingRes.published,
        notificationsTotal: notificationsRes.total,
        notificationsPublished: notificationsRes.published,
        logsTotal: logsSnap ? logsSnap.data().count : undefined,
        chartData: [
          makeStat('questions', 'Questions', questionsRes),
          makeStat('tests', 'Tests', testsRes),
          makeStat('materials', 'PDFs', materialsRes),
          makeStat('courses', 'Courses', coursesRes),
          makeStat('videos', 'Videos', videosRes),
          makeStat('affairs', 'Affairs', affairsRes),
          makeStat('jobs', 'Jobs', jobsRes),
          makeStat('typingPassages', 'Typing', typingRes),
          makeStat('notifications', 'Notices', notificationsRes),
          makeStat('banners', 'Banners', bannersRes),
        ],
      };
    } catch {
      return buildLocalFallback();
    }
  }, [isSuperAdmin, state]);

  const fetchTestAnalytics = useCallback(async (): Promise<TestAnalyticsSummary> => {
    const attemptMap = new Map<string, TestAttempt>();
    let testAttemptsRulePending = false;

    const ingestAttempt = (raw: Partial<TestAttempt> & Record<string, unknown>, fallbackId: string) => {
      const id = String(raw.id || fallbackId || '');
      if (!id) return;
      const existing = attemptMap.get(id);
      const createdAtInfo = extractTimestampInfo(raw.createdAt);
      const dateStr =
        typeof raw.date === 'string' && raw.date
          ? raw.date
          : createdAtInfo.ms > 0
          ? new Date(createdAtInfo.ms).toISOString()
          : '';
      const candidate: TestAttempt = {
        id,
        testId: String(raw.testId || 'custom'),
        testName: String(raw.testName || 'Test'),
        mode: raw.mode === 'OMR' ? 'OMR' : 'CBT',
        score: Number(raw.score || 0),
        total: Math.max(1, Number(raw.total || 1)),
        correct: Math.max(0, Number(raw.correct || 0)),
        incorrect: Math.max(0, Number(raw.incorrect || 0)),
        unanswered: Math.max(0, Number(raw.unanswered || 0)),
        accuracy: Math.max(0, Math.min(100, Number(raw.accuracy || 0))),
        timeUsedSec: Math.max(0, Number(raw.timeUsedSec || 0)),
        date: dateStr,
        wrongQuestionIds: Array.isArray(raw.wrongQuestionIds)
          ? raw.wrongQuestionIds.map(String)
          : existing?.wrongQuestionIds || [],
        attemptedQuestionIds: Array.isArray(raw.attemptedQuestionIds)
          ? raw.attemptedQuestionIds.map(String)
          : existing?.attemptedQuestionIds || [],
      };
      if (!existing || (candidate.attemptedQuestionIds?.length || 0) >= (existing.attemptedQuestionIds?.length || 0)) {
        attemptMap.set(id, candidate);
      }
    };

    if (isFirebaseConfigured && db && auth?.currentUser) {
      const [attemptsRes, progressRes] = await Promise.allSettled([
        getDocs(query(collection(db, 'testAttempts'), limit(500))),
        getDocs(query(collection(db, 'userProgress'), limit(300))),
      ]);

      if (attemptsRes.status === 'fulfilled') {
        attemptsRes.value.docs.forEach((d) => {
          ingestAttempt(d.data() as Record<string, unknown>, d.id);
        });
      } else {
        const msg = attemptsRes.reason instanceof Error ? attemptsRes.reason.message : String(attemptsRes.reason);
        if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
          testAttemptsRulePending = true;
        }
      }

      if (progressRes.status === 'fulfilled') {
        progressRes.value.docs.forEach((d) => {
          const hist = (d.data() as { testHistory?: unknown }).testHistory;
          if (Array.isArray(hist)) {
            hist.forEach((item, idx) => {
              if (item && typeof item === 'object') {
                const rec = item as Record<string, unknown>;
                ingestAttempt(rec, `${d.id}_${idx}`);
              }
            });
          }
        });
      }
    }

    state.testHistory.forEach((item, idx) => {
      ingestAttempt(item as unknown as Record<string, unknown>, `local_${idx}`);
    });

    const allAttempts = Array.from(attemptMap.values());
    const perTestMap = new Map<
      string,
      {
        testId: string;
        testName: string;
        testType: string;
        attempts: number;
        omrAttempts: number;
        scoreSum: number;
        totalSum: number;
        accuracySum: number;
        timeSum: number;
        lastAttemptIso: string;
      }
    >();

    const questionStatMap = new Map<string, { attempts: number; wrongCount: number }>();
    let omrAttempts = 0;
    let accuracySum = 0;
    let totalQuestionResponses = 0;

    allAttempts.forEach((att) => {
      if (att.mode === 'OMR') omrAttempts += 1;
      accuracySum += att.accuracy;

      const matchedTest = state.tests.find((tDef) => tDef.id === att.testId);
      const testType =
        att.testId === 'omr_blank'
          ? 'Blank OMR Sheet'
          : att.testId === 'custom'
          ? 'Custom Practice'
          : matchedTest?.type || 'Mock Test';
      const bucketKey = att.testId || att.testName;
      const cur = perTestMap.get(bucketKey) || {
        testId: att.testId,
        testName: matchedTest?.name || att.testName,
        testType,
        attempts: 0,
        omrAttempts: 0,
        scoreSum: 0,
        totalSum: 0,
        accuracySum: 0,
        timeSum: 0,
        lastAttemptIso: att.date || '',
      };
      cur.attempts += 1;
      if (att.mode === 'OMR') cur.omrAttempts += 1;
      cur.scoreSum += att.score;
      cur.totalSum += att.total;
      cur.accuracySum += att.accuracy;
      cur.timeSum += att.timeUsedSec;
      if (att.date && (!cur.lastAttemptIso || att.date > cur.lastAttemptIso)) {
        cur.lastAttemptIso = att.date;
      }
      perTestMap.set(bucketKey, cur);

      const wrongSet = new Set(att.wrongQuestionIds || []);
      const attemptedIds =
        att.attemptedQuestionIds && att.attemptedQuestionIds.length > 0
          ? att.attemptedQuestionIds
          : Array.from(wrongSet);

      attemptedIds.forEach((qid) => {
        totalQuestionResponses += 1;
        const qs = questionStatMap.get(qid) || { attempts: 0, wrongCount: 0 };
        qs.attempts += 1;
        if (wrongSet.has(qid)) qs.wrongCount += 1;
        questionStatMap.set(qid, qs);
      });
    });

    const perTest: TestAnalyticsPerTest[] = Array.from(perTestMap.values())
      .map((item) => ({
        testId: item.testId,
        testName: item.testName,
        testType: item.testType,
        attempts: item.attempts,
        omrAttempts: item.omrAttempts,
        avgScore: Number((item.scoreSum / Math.max(1, item.attempts)).toFixed(2)),
        avgTotal: Math.round(item.totalSum / Math.max(1, item.attempts)),
        avgAccuracy: Math.round(item.accuracySum / Math.max(1, item.attempts)),
        avgTimeSec: Math.round(item.timeSum / Math.max(1, item.attempts)),
        lastAttemptIso: item.lastAttemptIso,
      }))
      .sort((a, b) => b.attempts - a.attempts);

    const mostMissedQuestions: QuestionMissStat[] = Array.from(questionStatMap.entries())
      .filter(([, stats]) => stats.wrongCount > 0)
      .map(([questionId, stats]) => {
        const foundQ = state.questions.find((q) => q.id === questionId);
        return {
          questionId,
          questionText: foundQ?.question || `Question (${questionId})`,
          subjectName: foundQ?.subjectName || 'General',
          attempts: stats.attempts,
          wrongCount: stats.wrongCount,
          missRate: Math.round((stats.wrongCount / Math.max(1, stats.attempts)) * 100),
        };
      })
      .sort((a, b) => b.wrongCount - a.wrongCount || b.missRate - a.missRate)
      .slice(0, 50);

    return {
      totalAttempts: allAttempts.length,
      omrAttempts,
      cbtAttempts: Math.max(0, allAttempts.length - omrAttempts),
      avgAccuracy: allAttempts.length > 0 ? Math.round(accuracySum / allAttempts.length) : 0,
      totalQuestionResponses,
      perTest,
      mostMissedQuestions,
      testAttemptsRulePending,
    };
  }, [state.questions, state.testHistory, state.tests]);

  const syncHistoricalTestStats = useCallback(async (): Promise<number> => {
    if (!isAdmin || !isFirebaseConfigured || !db) return 0;

    interface BackfillAttempt {
      id: string;
      testId: string;
      participantKey: string;
      dateMs: number;
    }

    const attemptMap = new Map<string, BackfillAttempt>();

    const ingestRaw = (
      raw: Record<string, unknown>,
      fallbackAttemptId: string,
      fallbackUid?: string
    ) => {
      const id = String(raw.id || fallbackAttemptId || '').trim();
      if (!id) return;
      const testId = cleanId(String(raw.testId || 'custom'), 'tst');
      const createdInfo = extractTimestampInfo(raw.createdAt);
      let dateMs = createdInfo.ms;
      if (!dateMs && typeof raw.date === 'string' && raw.date) {
        const parsed = Date.parse(raw.date);
        if (Number.isFinite(parsed) && parsed > 0) dateMs = parsed;
      }
      const rawUid = typeof raw.uid === 'string' && raw.uid.trim() ? raw.uid.trim() : fallbackUid;
      const participantKey = rawUid ? cleanId(rawUid, 'usr') : `anon_${cleanId(id, 'att')}`;

      const prev = attemptMap.get(id);
      if (!prev || (dateMs > 0 && prev.dateMs === 0)) {
        attemptMap.set(id, { id, testId, participantKey, dateMs });
      }
    };

    const [attemptsRes, progressRes, existingStatsRes] = await Promise.allSettled([
      getDocs(query(collection(db, 'testAttempts'), limit(500))),
      getDocs(query(collection(db, 'userProgress'), limit(300))),
      getDocs(query(collection(db, 'testStats'), limit(200))),
    ]);

    if (attemptsRes.status === 'fulfilled') {
      attemptsRes.value.docs.forEach((d) => {
        ingestRaw(d.data() as Record<string, unknown>, d.id);
      });
    }

    if (progressRes.status === 'fulfilled') {
      progressRes.value.docs.forEach((d) => {
        const hist = (d.data() as { testHistory?: unknown }).testHistory;
        if (Array.isArray(hist)) {
          hist.forEach((item, idx) => {
            if (item && typeof item === 'object') {
              ingestRaw(item as Record<string, unknown>, `${d.id}_${idx}`, d.id);
            }
          });
        }
      });
    }

    const existingMap = new Map<string, TestPracticeStats>();
    if (existingStatsRes.status === 'fulfilled') {
      existingStatsRes.value.docs.forEach((d) => {
        const norm = normalizeTestPracticeStats(d.data() as Record<string, unknown>, d.id);
        if (norm) existingMap.set(norm.testId, norm);
      });
    }

    interface Bucket {
      totalAttempts: number;
      learners: Set<string>;
      dailyAttempts: Record<string, number>;
      dailyLearnerSets: Record<string, Set<string>>;
      monthlyLearnerSets: Record<string, Set<string>>;
    }

    const buckets = new Map<string, Bucket>();
    attemptMap.forEach((att) => {
      const b = buckets.get(att.testId) || {
        totalAttempts: 0,
        learners: new Set<string>(),
        dailyAttempts: {},
        dailyLearnerSets: {},
        monthlyLearnerSets: {},
      };
      b.totalAttempts += 1;
      b.learners.add(att.participantKey);
      if (att.dateMs > 0) {
        const dt = new Date(att.dateMs);
        const dKey = formatLocalDateKey(dt);
        const mKey = formatLocalMonthKey(dt);
        b.dailyAttempts[dKey] = (b.dailyAttempts[dKey] || 0) + 1;
        if (!b.dailyLearnerSets[dKey]) b.dailyLearnerSets[dKey] = new Set<string>();
        b.dailyLearnerSets[dKey].add(att.participantKey);
        if (!b.monthlyLearnerSets[mKey]) b.monthlyLearnerSets[mKey] = new Set<string>();
        b.monthlyLearnerSets[mKey].add(att.participantKey);
      }
      buckets.set(att.testId, b);
    });

    if (buckets.size === 0) return 0;

    const batch = writeBatch(db);
    let syncedCount = 0;

    buckets.forEach((b, testId) => {
      if (syncedCount >= 400) return;
      const existing = existingMap.get(testId);

      const mergedDailyAtt: Record<string, number> = { ...(existing?.dailyAttempts || {}) };
      for (const [k, cnt] of Object.entries(b.dailyAttempts)) {
        mergedDailyAtt[k] = Math.max(mergedDailyAtt[k] || 0, cnt);
      }

      const mergedDailyLr: Record<string, number> = { ...(existing?.dailyLearners || {}) };
      for (const [k, setObj] of Object.entries(b.dailyLearnerSets)) {
        mergedDailyLr[k] = Math.max(mergedDailyLr[k] || 0, setObj.size);
      }

      const mergedMonthlyLr: Record<string, number> = { ...(existing?.monthlyLearners || {}) };
      for (const [k, setObj] of Object.entries(b.monthlyLearnerSets)) {
        mergedMonthlyLr[k] = Math.max(mergedMonthlyLr[k] || 0, setObj.size);
      }

      const dailyAttempts = pruneDailyStatsMap(mergedDailyAtt, undefined, 40);
      const dailyLearners = pruneDailyStatsMap(mergedDailyLr, undefined, 40);
      const monthlyLearners = pruneMonthlyStatsMap(mergedMonthlyLr, undefined, 10);

      const totalAttempts = Math.max(existing?.totalAttempts || 0, b.totalAttempts);
      const uniqueLearners = Math.min(
        totalAttempts,
        Math.max(existing?.uniqueLearners || 0, b.learners.size)
      );

      batch.set(doc(db, 'testStats', testId), {
        testId,
        published: true,
        totalAttempts,
        uniqueLearners,
        dailyAttempts,
        dailyLearners,
        monthlyLearners,
        updatedAt: serverTimestamp(),
      });
      syncedCount += 1;
    });

    if (syncedCount > 0) {
      await batch.commit();
      setTestStatsRulePending(false);
    }
    return syncedCount;
  }, [isAdmin]);

  const testStatsMap = useMemo<Record<string, TestPracticeStats>>(() => {
    if (!isFirebaseConfigured || !db || testStatsRulePending) {
      const merged: Record<string, TestPracticeStats> = { ...rawFirestoreTestStats };
      for (const [id, loc] of Object.entries(localFallbackTestStats)) {
        const cur = merged[id];
        if (!cur) {
          merged[id] = loc;
        } else {
          const dailyAttempts: Record<string, number> = { ...cur.dailyAttempts };
          for (const [k, v] of Object.entries(loc.dailyAttempts)) {
            dailyAttempts[k] = Math.max(dailyAttempts[k] || 0, v);
          }
          const dailyLearners: Record<string, number> = { ...cur.dailyLearners };
          for (const [k, v] of Object.entries(loc.dailyLearners)) {
            dailyLearners[k] = Math.max(dailyLearners[k] || 0, v);
          }
          const monthlyLearners: Record<string, number> = { ...cur.monthlyLearners };
          for (const [k, v] of Object.entries(loc.monthlyLearners)) {
            monthlyLearners[k] = Math.max(monthlyLearners[k] || 0, v);
          }
          merged[id] = {
            ...cur,
            totalAttempts: Math.max(cur.totalAttempts, loc.totalAttempts),
            uniqueLearners: Math.max(cur.uniqueLearners, loc.uniqueLearners),
            dailyAttempts: pruneDailyStatsMap(dailyAttempts, undefined, 40),
            dailyLearners: pruneDailyStatsMap(dailyLearners, undefined, 40),
            monthlyLearners: pruneMonthlyStatsMap(monthlyLearners, undefined, 10),
          };
        }
      }
      return merged;
    }

    const combined: Record<string, TestPracticeStats> = { ...localFallbackTestStats };
    for (const [id, fsStat] of Object.entries(rawFirestoreTestStats)) {
      combined[id] = fsStat;
    }
    return combined;
  }, [rawFirestoreTestStats, localFallbackTestStats, testStatsRulePending]);

  const leaderboardEntries = useMemo(() => {
    if (rawLeaderboardEntries.length > 0) {
      return [...rawLeaderboardEntries].sort((a, b) => b.points - a.points || b.testsCompleted - a.testsCompleted);
    }
    // Admin fallback from live `users` collection if `usersPublic` has not been synced yet
    if (isAdmin && (state.adminTables.students || []).length > 0) {
      return (state.adminTables.students || [])
        .filter((s) => s.status === 'Active')
        .map((s) => ({
          uid: s.id,
          displayName: sanitizePublicDisplayName(String(s.name || ''), s.id),
          targetExam: String(s.exam || 'SSC'),
          preferredLang: 'English',
          status: 'Active' as const,
          points: Number(s.points || 0),
          dailyPoints: 0,
          dailyKey: '',
          weeklyPoints: 0,
          weeklyKey: '',
          monthlyPoints: 0,
          monthlyKey: '',
          testsCompleted: 0,
          avgAccuracy: 0,
          streakCount: 0,
          updatedAtMs: 0,
        }))
        .sort((a, b) => b.points - a.points);
    }
    return [];
  }, [rawLeaderboardEntries, isAdmin, state.adminTables.students]);

  const myLeaderboardEntry = useMemo<LeaderboardEntry | null>(() => {
    if (!firebaseUser) return null;
    const fromLive = leaderboardEntries.find((e) => e.uid === firebaseUser.uid);
    if (fromLive) return fromLive;
    const hist = computeHistoryPointSummary(state.testHistory, state.typingHistory);
    return {
      uid: firebaseUser.uid,
      displayName: sanitizePublicDisplayName(state.profile.name, firebaseUser.uid),
      targetExam: state.profile.exam || 'SSC',
      preferredLang: state.profile.language || 'English',
      status: 'Active',
      points: myAccountPoints !== null ? myAccountPoints : 100 + hist.totalEarned,
      dailyPoints: hist.dailyEarned,
      dailyKey: getLocalDateKey(),
      weeklyPoints: hist.weeklyEarned,
      weeklyKey: getLocalWeekKey(),
      monthlyPoints: hist.monthlyEarned,
      monthlyKey: getLocalMonthKey(),
      testsCompleted: hist.testsCompleted,
      avgAccuracy: hist.avgAccuracy,
      streakCount: getEffectiveStreakCount(state.streak),
      updatedAtMs: Date.now(),
    };
  }, [firebaseUser, leaderboardEntries, state.testHistory, state.typingHistory, state.profile, state.streak, myAccountPoints]);

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(getInitialState());
    showToast('Local preferences reset.');
  };

  const t = TRANSLATIONS[state.language] || TRANSLATIONS.en;

  return (
    <AppContext.Provider
      value={{
        state,
        t,
        toastMessage,
        showToast,
        authReady,
        firebaseUser,
        userRole,
        isAdmin,
        isSuperAdmin,
        signInWithGoogle,
        registerWithEmail,
        signInWithEmail,
        resetPassword,
        signOutUser,
        toggleTheme,
        setLanguage,
        toggleSaveMaterial,
        toggleMasteredFlashcard,
        resetMasteredFlashcards,
        toggleLesson,
        toggleSyllabusKey,
        addTypingAttempt,
        addTestAttempt,
        toggleBookmarkQuestion,
        toggleSaveAffair,
        toggleSaveJob,
        removeMistakeQuestion,
        clearMistakeBank,
        recordStudyActivity,
        updatePlanner,
        toggleNotifRead,
        markAllNotifsRead,
        clearAllNotifs,
        restoreNotifs,
        unreadNotificationsCount,
        updateProfile,
        saveQuestionDoc,
        saveQuestionsBatchDoc,
        deleteQuestionDoc,
        saveTestDoc,
        deleteTestDoc,
        setMegaMockTimerState,
        testsSynced,
        saveFlashcardDoc,
        deleteFlashcardDoc,
        flashcardsRulePending,
        saveAtlasExtraDoc,
        deleteAtlasExtraDoc,
        atlasExtrasRulePending,
        saveMaterialDoc,
        deleteMaterialDoc,
        trackMaterialEngagement,
        saveCourseDoc,
        deleteCourseDoc,
        saveVideoDoc,
        deleteVideoDoc,
        videosSynced,
        videosLoading,
        videosError,
        videosRulePending,
        toggleFavoriteVideo,
        recordVideoWatch,
        saveAffairDoc,
        deleteAffairDoc,
        saveJobDoc,
        deleteJobDoc,
        saveBannerDoc,
        deleteBannerDoc,
        saveHomepageSectionDoc,
        saveHomepageSectionsOrder,
        saveNotificationDoc,
        deleteNotificationDoc,
        saveTypingPassageDoc,
        deleteTypingPassageDoc,
        saveCatalogRowDoc,
        deleteCatalogRowDoc,
        examCategories,
        createCustomExamBox,
        subjectOptions,
        createCustomSubject,
        getSubjectLabel,
        saveReportDoc,
        deleteReportDoc,
        savePdfBrandingDoc,
        saveCommunityConfigDoc,
        saveSiteThemeDoc,
        resetSiteThemeDoc,
        siteThemeRulePending,
        toggleStudentStatusDoc,
        updateUserRoleDoc,
        fetchDashboardCounts,
        fetchTestAnalytics,
        liveVisitors,
        liveVisitorCount,
        liveVisitorsRulePending,
        totalVisitorCount,
        totalVisitsRulePending,
        reportVisitorPath,
        leaderboardEntries,
        leaderboardLoading,
        leaderboardRulePending,
        myLeaderboardEntry,
        syncAllStudentsToLeaderboard,
        testStatsMap,
        testStatsRulePending,
        syncHistoricalTestStats,
        seedFirestoreCatalog,
        resetDemoState,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
