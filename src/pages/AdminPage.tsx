import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderTree,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Keyboard,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Star,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  type DashboardCountsData,
  type GenericRow,
  type TestAnalyticsSummary,
  type UserRole,
  useApp,
} from '../context/AppContext';
import { EmptyState, LoadingState } from '../components/CommonUI';
import { MaterialThumbnail } from '../components/MaterialThumbnail';
import { WelcomeNotificationPopup } from '../components/SocialCommunity';
import { YouTubePlayBadgeIcon, YouTubeThumbnail } from '../components/YouTubeMedia';
import {
  type BannerItem,
  type CourseItem,
  type CurrentAffairItem,
  ATLAS_EXTRA_SECTION_OPTIONS,
  type AtlasExtraSectionKey,
  DEFAULT_PDF_BRANDING,
  DEFAULT_SITE_COMMUNITY,
  DEFAULT_VIDEO_CATEGORIES,
  type FlashcardItem,
  INDIA_STATES_AND_UTS,
  type IndiaStateExtraItem,
  type JobUpdateItem,
  LOGO_URL,
  type NotificationItem,
  type PdfBrandingConfig,
  type QuestionItem,
  type QuestionLanguage,
  type SiteCommunityConfig,
  type SiteThemeConfig,
  type StudyMaterialItem,
  type TestDefinition,
  type TypingPassageItem,
  type VideoItem,
  DEFAULT_SITE_THEME,
  SITE_THEME_PRESETS,
} from '../data/demoData';
import { resolveMaterialPdfPayload, uploadMaterialPdf } from '../firebase';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../i18n';
import { formatFirebaseAuthError, isInAppBrowser, isValidEmailFormat } from '../utils/authHelpers';
import { parseBulkMcqs, SAMPLE_BULK_MCQ_TEXT } from '../utils/mcqParser';
import { compressThumbnailImageFile, generatePdfFirstPageThumbnail } from '../utils/pdfThumbnail';
import { computeTestStatsSummary } from '../utils/testStats';
import { computeThemeTokens, normalizeHex } from '../utils/themeEngine';
import { isValidHttpsUrl, parseYouTubeUrl } from '../utils/youtube';

type SectionKey =
  | 'dash'
  | 'students'
  | 'exams'
  | 'subjects'
  | 'categories'
  | 'qb'
  | 'quizzes'
  | 'mocks'
  | 'analytics'
  | 'flashcards'
  | 'atlas'
  | 'materials'
  | 'courses'
  | 'videos'
  | 'affairs'
  | 'jobs'
  | 'typing'
  | 'banners'
  | 'hb'
  | 'theme'
  | 'notify'
  | 'reports'
  | 'sitesettings'
  | 'logs';

const toDatetimeLocalValue = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fromDatetimeLocalValue = (val: string): string | undefined => {
  if (!val.trim()) return undefined;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
};

interface ColumnSpec {
  key: string;
  label: string;
  required?: boolean;
}

const CATALOG_SCHEMA: Record<'exams' | 'subjects' | 'categories' | 'sitesettings', ColumnSpec[]> = {
  exams: [
    { key: 'name', label: 'Exam Name', required: true },
    { key: 'cat', label: 'Group (All India / State & WB / Computer)', required: true },
  ],
  subjects: [
    { key: 'name', label: 'Subject Name', required: true },
    { key: 'desc', label: 'Description' },
  ],
  categories: [
    { key: 'name', label: 'Category Name', required: true },
    { key: 'desc', label: 'Description' },
  ],
  sitesettings: [
    { key: 'key', label: 'Setting Key', required: true },
    { key: 'val', label: 'Value', required: true },
  ],
};

const PAGE_SIZE = 20;

const CATALOG_ADD_LABELS: Record<'exams' | 'subjects' | 'categories' | 'sitesettings', string> = {
  exams: 'Add Exam',
  subjects: 'Add Subject',
  categories: 'Add Category',
  sitesettings: 'Add Setting',
};

const CATALOG_MODAL_LABELS: Record<'exams' | 'subjects' | 'categories' | 'sitesettings', { add: string; edit: string }> = {
  exams: { add: 'Add Exam', edit: 'Edit Exam' },
  subjects: { add: 'Add Subject', edit: 'Edit Subject' },
  categories: { add: 'Add Category', edit: 'Edit Category' },
  sitesettings: { add: 'Add Setting', edit: 'Edit Setting' },
};

const SECTION_GUIDE: Record<SectionKey, string> = {
  dash: 'Everything in one place. Use Quick Actions below to add content or open any section.',
  students: 'View registered learners, activate or suspend access, and manage account roles.',
  exams: 'Add or edit the exam list shown to students on the Explore Exams page.',
  subjects: 'Manage study subjects used across quizzes, mocks, and notes.',
  categories: 'Organize content categories across the website.',
  qb: 'Create single or bulk MCQs in English, Bengali, or Hindi for quizzes and mock tests.',
  quizzes: 'Manage Daily Quizzes. Students see published quizzes immediately on the Quizzes page.',
  mocks: 'Manage full-length Mock Tests, Sectional Tests, Previous-Year Papers, and scheduled Mega Live Mocks.',
  analytics: 'Analyze how many times each Mock Test or Quiz was taken (CBT vs OMR) and spot the most missed questions.',
  flashcards: 'Create and edit one-tap Quick Revision Flashcards for GK, Polity, History, Science, and Computer.',
  atlas: 'Add, edit, or publish extra facts, schemes, exam notes, and official links for each Indian State & UT in the India Atlas.',
  materials: 'Upload PDF study notes or attach external PDF links for students to read and save.',
  courses: 'Create free video/lesson courses and manage their lesson checklists.',
  videos: 'Publish educational YouTube classes & Shorts with live URL parsing, thumbnails, categories, and featured flags.',
  affairs: 'Post Daily, Weekly, or Monthly current affairs headlines and summaries.',
  jobs: 'Publish government job vacancies, admit cards, results, answer keys, and exam dates.',
  typing: 'Add English, Bengali, or Hindi passages for the 60-second typing practice tool.',
  banners: 'Edit the promotional hero banners displayed on the website.',
  hb: 'Reorder, rename, or show/hide sections on the website homepage.',
  theme: 'Change the color palette of the entire website — pick a preset or customize primary, accent, light, and dark colors.',
  notify: 'Send announcements and exam alerts to the website notification bell.',
  reports: 'Track and publish platform summary reports.',
  sitesettings: 'Super Admin controls for PDF branding/watermark, social links, welcome popup, and starter data.',
  logs: 'Read-only audit trail showing who created, edited, published, or deleted items.',
};

export const AdminPage: React.FC = () => {
  const {
    state,
    t,
    authReady,
    firebaseUser,
    isAdmin,
    isSuperAdmin,
    signInWithGoogle,
    signInWithEmail,
    resetPassword,
    signOutUser,
    toggleTheme,
    setLanguage,
    showToast,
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
    saveCourseDoc,
    deleteCourseDoc,
    saveVideoDoc,
    deleteVideoDoc,
    videosRulePending,
    saveAffairDoc,
    deleteAffairDoc,
    saveJobDoc,
    deleteJobDoc,
    saveBannerDoc,
    deleteBannerDoc,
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
    toggleStudentStatusDoc,
    updateUserRoleDoc,
    fetchDashboardCounts,
    fetchTestAnalytics,
    liveVisitors,
    liveVisitorCount,
    liveVisitorsRulePending,
    totalVisitorCount,
    totalVisitsRulePending,
    seedFirestoreCatalog,
    savePdfBrandingDoc,
    saveCommunityConfigDoc,
    saveSiteThemeDoc,
    resetSiteThemeDoc,
    siteThemeRulePending,
    testStatsMap,
    testStatsRulePending,
    syncHistoricalTestStats,
  } = useApp();

  const [searchParams] = useSearchParams();
  const [section, setSection] = useState<SectionKey>(() => {
    const raw = searchParams.get('section');
    if (raw === 'tests') {
      return searchParams.get('type') === 'Daily Quiz' ? 'quizzes' : 'mocks';
    }
    if (raw && raw in SECTION_GUIDE) return raw as SectionKey;
    return 'dash';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [settingsTab, setSettingsTab] = useState<'pdf' | 'social' | 'catalog'>('pdf');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [videoCategoryFilter, setVideoCategoryFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [dashboardCounts, setDashboardCounts] = useState<DashboardCountsData | null>(null);
  const [countsLoading, setCountsLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<TestAnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [statsSyncBusy, setStatsSyncBusy] = useState(false);
  const [analyticsSearch, setAnalyticsSearch] = useState('');
  const [analyticsTab, setAnalyticsTab] = useState<'tests' | 'questions'>('tests');
  const [roleUpdatingUid, setRoleUpdatingUid] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminAuthInfo, setAdminAuthInfo] = useState<string | null>(null);
  const [syncConfirmModalOpen, setSyncConfirmModalOpen] = useState(false);
  const [syncConfirmText, setSyncConfirmText] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [savingBusy, setSavingBusy] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfUploadError, setPdfUploadError] = useState<string | null>(null);
  const [pdfDraft, setPdfDraft] = useState<PdfBrandingConfig>(state.pdfBranding);
  const [pdfBrandSaving, setPdfBrandSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [wmLogoBusy, setWmLogoBusy] = useState(false);
  const [pdfExportBusyId, setPdfExportBusyId] = useState<string | null>(null);
  const [communityDraft, setCommunityDraft] = useState<SiteCommunityConfig>(state.communityConfig);
  const [communitySaving, setCommunitySaving] = useState(false);
  const [previewCommunityPopup, setPreviewCommunityPopup] = useState(false);
  const [themeDraft, setThemeDraft] = useState<SiteThemeConfig>(state.siteTheme);
  const [themeSaving, setThemeSaving] = useState(false);
  const [themePreviewDark, setThemePreviewDark] = useState(false);

  const inAppBrowser = isInAppBrowser();

  useEffect(() => {
    if (!authBusy) return;
    let timer: number | undefined;
    const handleFocus = () => {
      timer = window.setTimeout(() => setAuthBusy(false), 1500);
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      if (timer) window.clearTimeout(timer);
    };
  }, [authBusy]);

  useEffect(() => {
    setPdfDraft(state.pdfBranding);
  }, [state.pdfBranding]);

  useEffect(() => {
    setCommunityDraft(state.communityConfig);
  }, [state.communityConfig]);

  useEffect(() => {
    setThemeDraft(state.siteTheme);
  }, [state.siteTheme]);

  useEffect(() => {
    const raw = searchParams.get('section');
    if (!raw) return;
    if (raw === 'tests') {
      setSection(searchParams.get('type') === 'Daily Quiz' ? 'quizzes' : 'mocks');
      return;
    }
    if (raw in SECTION_GUIDE) {
      setSection(raw as SectionKey);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isSuperAdmin && (section === 'sitesettings' || section === 'logs')) {
      setSection('dash');
      setSearchTerm('');
      setStatusFilter('all');
      setPage(1);
    }
  }, [isSuperAdmin, section]);

  const loadDashboardCounts = async () => {
    setCountsLoading(true);
    try {
      const counts = await fetchDashboardCounts();
      setDashboardCounts(counts);
    } finally {
      setCountsLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !isAdmin || section !== 'dash') return;
    void loadDashboardCounts();
  }, [authReady, isAdmin, isSuperAdmin, section]);

  const loadTestAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const summary = await fetchTestAnalytics();
      setAnalyticsData(summary);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !isAdmin || section !== 'analytics') return;
    void loadTestAnalytics();
  }, [authReady, isAdmin, section]);

  // Modals
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: string;
    id: string;
    label: string;
    isPublished?: boolean;
  } | null>(null);
  const [qbModal, setQbModal] = useState<{ mode: 'add' | 'edit'; item: QuestionItem } | null>(null);
  const [bulkQbModal, setBulkQbModal] = useState<{
    subjectKey: string;
    language: QuestionLanguage;
    published: boolean;
    rawText: string;
    correctOverrides: Record<number, number>;
    destinationMode: 'bank_only' | 'existing_test' | 'new_test';
    targetTestId: string;
    newTestName: string;
    newTestType: TestDefinition['type'];
    newTestExamIds: string[];
  } | null>(null);
  const [testModal, setTestModal] = useState<{
    mode: 'add' | 'edit';
    item: TestDefinition;
    tab: 'bulk' | 'bank';
    bulkSubjectKey: string;
    bulkLanguage: QuestionLanguage;
    bulkText: string;
    correctOverrides: Record<number, number>;
    bankSearch: string;
    showAdvanced?: boolean;
    timingEdited?: boolean;
  } | null>(null);
  const [newBoxTarget, setNewBoxTarget] = useState<'qb' | 'test' | null>(null);
  const [newBoxName, setNewBoxName] = useState('');
  const [newBoxGroup, setNewBoxGroup] = useState<'All India' | 'State & WB' | 'Computer'>('State & WB');
  const [newBoxDesc, setNewBoxDesc] = useState('');
  const [newBoxBusy, setNewBoxBusy] = useState(false);
  const [newSubTarget, setNewSubTarget] = useState<'qb' | 'test' | null>(null);
  const [newSubName, setNewSubName] = useState('');
  const [newSubBusy, setNewSubBusy] = useState(false);
  const [flashcardModal, setFlashcardModal] = useState<{ mode: 'add' | 'edit'; item: FlashcardItem } | null>(null);
  const [atlasStateFilter, setAtlasStateFilter] = useState<string>('all');
  const [atlasExtraModal, setAtlasExtraModal] = useState<{
    mode: 'add' | 'edit';
    item: IndiaStateExtraItem;
    showTranslations?: boolean;
  } | null>(null);
  const [megaPickerId, setMegaPickerId] = useState<string>('');
  const [megaScheduleInput, setMegaScheduleInput] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setHours(10, 0, 0, 0);
    return toDatetimeLocalValue(d.toISOString());
  });
  const [materialModal, setMaterialModal] = useState<{ mode: 'add' | 'edit'; item: StudyMaterialItem } | null>(null);
  const [thumbGenerating, setThumbGenerating] = useState(false);
  const [courseModal, setCourseModal] = useState<{ mode: 'add' | 'edit'; item: CourseItem; lessonsText: string } | null>(null);
  const [videoModal, setVideoModal] = useState<{
    mode: 'add' | 'edit';
    item: VideoItem;
    tagsText: string;
    showLivePreview: boolean;
    formError: string | null;
  } | null>(null);
  const [affairModal, setAffairModal] = useState<{ mode: 'add' | 'edit'; item: CurrentAffairItem } | null>(null);
  const [jobModal, setJobModal] = useState<{ mode: 'add' | 'edit'; item: JobUpdateItem } | null>(null);
  const [typingModal, setTypingModal] = useState<{ mode: 'add' | 'edit'; item: TypingPassageItem } | null>(null);
  const [notifModal, setNotifModal] = useState<{ mode: 'add' | 'edit'; item: NotificationItem } | null>(null);
  const [catalogModal, setCatalogModal] = useState<{ mode: 'add' | 'edit'; kind: 'exams' | 'subjects' | 'categories' | 'sitesettings'; row: GenericRow } | null>(null);
  const [reportModal, setReportModal] = useState<{ mode: 'add' | 'edit'; row: GenericRow } | null>(null);

  // Banner & Homepage Builder state
  const [selectedBannerId, setSelectedBannerId] = useState<string>(state.banners[0]?.id || 'b1');
  const [draftBanner, setDraftBanner] = useState<BannerItem | null>(null);
  const [newSectionName, setNewSectionName] = useState('');

  const handleExportTestPdf = async (tst: TestDefinition) => {
    const resolvedQuestions =
      tst.questionIds && tst.questionIds.length > 0
        ? tst.questionIds
            .map((qid) => state.questions.find((q) => q.id === qid))
            .filter((q): q is QuestionItem => Boolean(q))
        : state.questions.filter((q) => tst.subjectKeys.includes(q.subjectKey));

    if (!resolvedQuestions.length) {
      showToast('No questions found in this quiz to export as PDF.');
      return;
    }

    setPdfExportBusyId(tst.id);
    try {
      const { exportQuizToPdf } = await import('../utils/quizPdfExport');
      await exportQuizToPdf({
        testName: tst.name,
        testType: tst.type,
        minutes: tst.minutes,
        questions: resolvedQuestions,
        branding: state.pdfBranding,
        includeAnswers: true,
      });
      showToast(`Downloaded Q&A PDF for "${tst.name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not export PDF.');
    } finally {
      setPdfExportBusyId(null);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setLogoBusy(true);
    try {
      const { resizeImageFileToDataUrl } = await import('../utils/quizPdfExport');
      const dataUrl = await resizeImageFileToDataUrl(file, 220);
      setPdfDraft((prev) => ({
        ...prev,
        logoDataUrl: dataUrl,
      }));
      showToast('Logo ready! Click "Save PDF Branding" to publish.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to process logo image.');
    } finally {
      setLogoBusy(false);
    }
  };

  const handleWatermarkLogoUpload = async (file: File) => {
    setWmLogoBusy(true);
    try {
      const { resizeImageFileToDataUrl } = await import('../utils/quizPdfExport');
      const dataUrl = await resizeImageFileToDataUrl(file, 260);
      setPdfDraft((prev) => ({
        ...prev,
        watermarkLogoDataUrl: dataUrl,
      }));
      showToast('Watermark logo ready! Click "Save PDF Branding" to publish.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to process watermark image.');
    } finally {
      setWmLogoBusy(false);
    }
  };

  const parsedTestBulk = useMemo(
    () => (testModal ? parseBulkMcqs(testModal.bulkText) : { items: [], warnings: [] }),
    [testModal?.bulkText]
  );

  const parsedQbBulk = useMemo(
    () => (bulkQbModal ? parseBulkMcqs(bulkQbModal.rawText) : { items: [], warnings: [] }),
    [bulkQbModal?.rawText]
  );

  const matchesStatus = (isPub: boolean) =>
    statusFilter === 'all' ? true : statusFilter === 'published' ? isPub : !isPub;

  // Filtered lists — hooks must stay above early returns
  const qFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.questions.filter(
      (item) =>
        matchesStatus(item.published) &&
        (!q ||
          item.question.toLowerCase().includes(q) ||
          item.subjectName.toLowerCase().includes(q))
    );
  }, [state.questions, searchTerm, statusFilter]);

  const quizFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.tests.filter(
      (tItem) =>
        tItem.type === 'Daily Quiz' &&
        matchesStatus(tItem.published !== false) &&
        (!q || tItem.name.toLowerCase().includes(q))
    );
  }, [state.tests, searchTerm, statusFilter]);

  const mockFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.tests.filter(
      (tItem) =>
        tItem.type !== 'Daily Quiz' &&
        matchesStatus(tItem.published !== false) &&
        (!q || tItem.name.toLowerCase().includes(q) || tItem.type.toLowerCase().includes(q))
    );
  }, [state.tests, searchTerm, statusFilter]);

  const matFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.materials.filter(
      (m) =>
        matchesStatus(m.published) &&
        (!q || m.title.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q))
    );
  }, [state.materials, searchTerm, statusFilter]);

  const flashcardFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.flashcards.filter(
      (fc) =>
        matchesStatus(fc.published) &&
        (!q ||
          fc.front.toLowerCase().includes(q) ||
          fc.back.toLowerCase().includes(q) ||
          fc.category.toLowerCase().includes(q))
    );
  }, [state.flashcards, searchTerm, statusFilter]);

  const atlasExtraCountsByState = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of state.atlasStateExtras || []) {
      map[item.stateKey] = (map[item.stateKey] || 0) + 1;
    }
    return map;
  }, [state.atlasStateExtras]);

  const atlasExtraFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (state.atlasStateExtras || []).filter((item) => {
      if (!matchesStatus(item.published)) return false;
      if (atlasStateFilter !== 'all' && item.stateKey !== atlasStateFilter) return false;
      if (!q) return true;
      return (
        item.stateKey.toLowerCase().includes(q) ||
        item.stateCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        (item.titleBn && item.titleBn.toLowerCase().includes(q)) ||
        (item.titleHi && item.titleHi.toLowerCase().includes(q))
      );
    });
  }, [state.atlasStateExtras, searchTerm, statusFilter, atlasStateFilter]);

  const courseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.courses.filter(
      (c) =>
        matchesStatus(c.published) &&
        (!q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    );
  }, [state.courses, searchTerm, statusFilter]);

  const videoCategoryChoices = useMemo(() => {
    const seen = new Map<string, string>();
    const add = (val: string) => {
      const clean = val.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) seen.set(key, clean);
    };
    (state.adminTables.categories || [])
      .filter((c) => c.pub !== false)
      .forEach((c) => add(String(c.name || '')));
    DEFAULT_VIDEO_CATEGORIES.forEach(add);
    state.videos.forEach((v) => add(v.category));
    return Array.from(seen.values());
  }, [state.adminTables.categories, state.videos]);

  const videoFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.videos.filter(
      (v) =>
        matchesStatus(v.published) &&
        (videoCategoryFilter === 'all' ||
          v.category.toLowerCase() === videoCategoryFilter.toLowerCase()) &&
        (!q ||
          v.title.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.youtubeVideoId.toLowerCase().includes(q) ||
          v.tags.some((tItem) => tItem.toLowerCase().includes(q)))
    );
  }, [state.videos, searchTerm, statusFilter, videoCategoryFilter]);

  const parsedVideoPreview = useMemo(
    () => (videoModal ? parseYouTubeUrl(videoModal.item.youtubeUrl) : null),
    [videoModal?.item.youtubeUrl]
  );

  const duplicateVideoMatch = useMemo(() => {
    if (!videoModal || !parsedVideoPreview?.valid) return null;
    return (
      state.videos.find(
        (v) =>
          v.id !== videoModal.item.id &&
          v.youtubeVideoId === parsedVideoPreview.videoId
      ) || null
    );
  }, [videoModal, parsedVideoPreview, state.videos]);

  const affairFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.affairs.filter(
      (a) =>
        matchesStatus(a.published) &&
        (!q || a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q))
    );
  }, [state.affairs, searchTerm, statusFilter]);

  const jobFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.jobs.filter(
      (j) =>
        matchesStatus(j.published) &&
        (!q ||
          j.title.toLowerCase().includes(q) ||
          j.organization.toLowerCase().includes(q) ||
          j.tab.toLowerCase().includes(q))
    );
  }, [state.jobs, searchTerm, statusFilter]);

  const typingFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.typingPassages.filter(
      (tp) =>
        matchesStatus(tp.published) &&
        (!q ||
          tp.title.toLowerCase().includes(q) ||
          tp.langLabel.toLowerCase().includes(q))
    );
  }, [state.typingPassages, searchTerm, statusFilter]);

  const notifFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.notificationsList.filter(
      (n) =>
        matchesStatus(n.published !== false) &&
        (!q ||
          n.title.toLowerCase().includes(q) ||
          n.audience.toLowerCase().includes(q))
    );
  }, [state.notificationsList, searchTerm, statusFilter]);

  const bannerFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.banners.filter(
      (b) =>
        matchesStatus(b.visible) &&
        (!q ||
          b.title.toLowerCase().includes(q) ||
          b.subtitle.toLowerCase().includes(q))
    );
  }, [state.banners, searchTerm, statusFilter]);

  const hbFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return state.homepageSections.filter(
      (sec) =>
        matchesStatus(sec.visible) &&
        (!q ||
          sec.name.toLowerCase().includes(q) ||
          sec.heading.toLowerCase().includes(q))
    );
  }, [state.homepageSections, searchTerm, statusFilter]);

  const genericRows = useMemo(() => {
    const rows = state.adminTables[section] || [];
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((r) => {
      if (section !== 'logs' && !matchesStatus(Boolean(r.pub))) return false;
      if (!q) return true;
      return Object.values(r).some((val) => String(val ?? '').toLowerCase().includes(q));
    });
  }, [state.adminTables, section, searchTerm, statusFilter]);

  /* -------------------- STRICT ADMIN ACCESS GATE -------------------- */
  if (!authReady) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <LoadingState message="Checking administrator credentials…" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-8 dark:bg-[var(--dark-bg)]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--navy)] text-[var(--yellow)]">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Admin Access Restricted
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-[var(--dark-muted)]">
              Sign in with an administrator account to manage quizzes, study materials, and site settings.
            </p>
          </div>

          {inAppBrowser && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-left text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Open this page in Chrome or Safari to use Google login, or log in with email.
              </span>
            </div>
          )}

          {adminAuthError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{adminAuthError}</span>
            </div>
          )}

          {adminAuthInfo && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-left text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{adminAuthInfo}</span>
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={async () => {
              setAdminAuthError(null);
              setAdminAuthInfo(null);
              setAuthBusy(true);
              try {
                await signInWithGoogle();
              } catch (err) {
                setAdminAuthError(formatFirebaseAuthError(err));
              } finally {
                setAuthBusy(false);
              }
            }}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-[var(--navy)] hover:bg-slate-50 disabled:opacity-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
          >
            <LogIn className="h-4 w-4" />
            <span>{authBusy ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>

          <form
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              setAdminAuthError(null);
              setAdminAuthInfo(null);
              if (!isValidEmailFormat(adminEmail)) {
                setAdminAuthError('Please enter a valid email address.');
                return;
              }
              if (adminPass.length < 6) {
                setAdminAuthError('Password must be at least 6 characters.');
                return;
              }
              setAuthBusy(true);
              try {
                await signInWithEmail(adminEmail, adminPass);
              } catch (err) {
                setAdminAuthError(formatFirebaseAuthError(err));
              } finally {
                setAuthBusy(false);
              }
            }}
            className="mt-4 space-y-3 border-t border-slate-200 pt-4 text-left dark:border-[var(--dark-line)]"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Admin Email
              </label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@example.com"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Password
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    setAdminAuthError(null);
                    setAdminAuthInfo(null);
                    if (!isValidEmailFormat(adminEmail)) {
                      setAdminAuthError('Enter your email above first to send a reset link.');
                      return;
                    }
                    setAuthBusy(true);
                    try {
                      await resetPassword(adminEmail);
                      setAdminAuthInfo(`Password reset link sent to ${adminEmail.trim()}.`);
                    } catch (err) {
                      setAdminAuthError(formatFirebaseAuthError(err));
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  className="text-xs font-semibold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="Enter password"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
            >
              {authBusy ? 'Signing in…' : 'Sign in with Email'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link
              to="/"
              className="inline-block text-sm font-semibold text-slate-600 hover:underline dark:text-[var(--dark-muted)]"
            >
              ← Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 dark:bg-[var(--dark-bg)]">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center shadow-lg dark:border-red-900/40 dark:bg-[var(--dark-surface)]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Access Denied
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-[var(--dark-muted)]">
            You are signed in as <strong className="text-slate-900 dark:text-white">{firebaseUser.email}</strong>, which does not have administrator privileges.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              to="/"
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
            >
              Back to Website
            </Link>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:text-slate-200"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- AUTHENTICATED ADMIN WORKSPACE -------------------- */
  const dailyQuizCount = state.tests.filter((tItem) => tItem.type === 'Daily Quiz').length;
  const mockTestCount = state.tests.filter((tItem) => tItem.type !== 'Daily Quiz').length;

  const sidebarGroups: Array<{
    title: string;
    items: Array<{ key: SectionKey; label: string; icon: React.ReactNode; count?: number }>;
  }> = [
    {
      title: 'Overview',
      items: [
        { key: 'dash', label: t.admin.sections.dash, icon: <LayoutDashboard className="h-4 w-4" /> },
        {
          key: 'students',
          label: t.admin.sections.students,
          icon: <Users className="h-4 w-4" />,
          count: (state.adminTables.students || []).length,
        },
      ],
    },
    {
      title: 'Tests & Study',
      items: [
        {
          key: 'quizzes',
          label: t.admin.sections.quizzes,
          icon: <CheckCircle2 className="h-4 w-4" />,
          count: dailyQuizCount,
        },
        {
          key: 'mocks',
          label: t.admin.sections.mocks,
          icon: <ClipboardList className="h-4 w-4" />,
          count: mockTestCount,
        },
        {
          key: 'analytics',
          label: t.admin.sections.analytics,
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          key: 'qb',
          label: t.admin.sections.qb,
          icon: <HelpCircle className="h-4 w-4" />,
          count: state.questions.length,
        },
        {
          key: 'flashcards',
          label: t.admin.sections.flashcards,
          icon: <Layers className="h-4 w-4" />,
          count: state.flashcards.length,
        },
        {
          key: 'atlas',
          label: t.admin.sections.atlas,
          icon: <Globe className="h-4 w-4" />,
          count: (state.atlasStateExtras || []).length,
        },
        {
          key: 'materials',
          label: t.admin.sections.materials,
          icon: <FileText className="h-4 w-4" />,
          count: state.materials.length,
        },
        {
          key: 'courses',
          label: t.admin.sections.courses,
          icon: <Video className="h-4 w-4" />,
          count: state.courses.length,
        },
        {
          key: 'videos',
          label: t.admin.sections.videos,
          icon: <YouTubePlayBadgeIcon className="h-4 w-4" />,
          count: state.videos.length,
        },
      ],
    },
    {
      title: 'News & Alerts',
      items: [
        {
          key: 'affairs',
          label: t.admin.sections.affairs,
          icon: <Newspaper className="h-4 w-4" />,
          count: state.affairs.length,
        },
        {
          key: 'jobs',
          label: t.admin.sections.jobs,
          icon: <Briefcase className="h-4 w-4" />,
          count: state.jobs.length,
        },
        {
          key: 'notify',
          label: t.admin.sections.notify,
          icon: <Bell className="h-4 w-4" />,
          count: state.notificationsList.length,
        },
        {
          key: 'typing',
          label: t.admin.sections.typing,
          icon: <Keyboard className="h-4 w-4" />,
          count: state.typingPassages.length,
        },
      ],
    },
    {
      title: 'Website & Lists',
      items: [
        {
          key: 'banners',
          label: t.admin.sections.banners,
          icon: <ImageIcon className="h-4 w-4" />,
          count: state.banners.length,
        },
        {
          key: 'hb',
          label: t.admin.sections.hb,
          icon: <LayoutTemplate className="h-4 w-4" />,
          count: state.homepageSections.length,
        },
        {
          key: 'theme',
          label: t.admin.sections.theme,
          icon: <Palette className="h-4 w-4" />,
        },
        {
          key: 'exams',
          label: t.admin.sections.exams,
          icon: <BookOpen className="h-4 w-4" />,
          count: (state.adminTables.exams || []).length,
        },
        {
          key: 'subjects',
          label: t.admin.sections.subjects,
          icon: <Sliders className="h-4 w-4" />,
          count: (state.adminTables.subjects || []).length,
        },
        {
          key: 'categories',
          label: t.admin.sections.categories,
          icon: <FolderTree className="h-4 w-4" />,
          count: (state.adminTables.categories || []).length,
        },
        {
          key: 'reports',
          label: t.admin.sections.reports,
          icon: <TrendingUp className="h-4 w-4" />,
          count: (state.adminTables.reports || []).length,
        },
      ],
    },
    ...(isSuperAdmin
      ? [
          {
            title: 'Super Admin',
            items: [
              {
                key: 'sitesettings' as SectionKey,
                label: t.admin.sections.sitesettings,
                icon: <Settings className="h-4 w-4" />,
              },
              {
                key: 'logs' as SectionKey,
                label: t.admin.sections.logs,
                icon: <FileText className="h-4 w-4" />,
                count: (state.adminTables.logs || []).length,
              },
            ],
          },
        ]
      : []),
  ];

  const filteredSidebarGroups = sidebarGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !sidebarSearch.trim() ||
          item.label.toLowerCase().includes(sidebarSearch.trim().toLowerCase())
      ),
    }))
    .filter((group) => group.items.length > 0);

  const switchSection = (key: SectionKey) => {
    if (!isSuperAdmin && (key === 'sitesettings' || key === 'logs')) return;
    setSection(key);
    setSidebarOpen(false);
    setSearchTerm('');
    setStatusFilter('all');
    setVideoCategoryFilter('all');
    setPage(1);
    mainScrollRef.current?.scrollTo({ top: 0 });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setVideoCategoryFilter('all');
    setAtlasStateFilter('all');
    setPage(1);
  };

  const isDark = state.theme === 'dark';
  const gridColor = isDark ? 'var(--dark-line)' : 'var(--light-line)';
  const tickColor = isDark ? 'var(--dark-muted)' : 'var(--light-muted)';

  const currentBanner =
    draftBanner && draftBanner.id === selectedBannerId
      ? draftBanner
      : state.banners.find((b) => b.id === selectedBannerId) || state.banners[0] || null;

  const updateDraftBanner = <K extends keyof BannerItem>(key: K, val: BannerItem[K]) => {
    if (!currentBanner) return;
    setDraftBanner({ ...currentBanner, [key]: val });
  };

  const saveCurrentBanner = async () => {
    if (!currentBanner) return;
    setSavingBusy(true);
    try {
      await saveBannerDoc(currentBanner, 'update');
      setDraftBanner(null);
      showToast('Banner saved to Firebase!');
    } finally {
      setSavingBusy(false);
    }
  };

  const addNewBanner = async () => {
    const newItem: BannerItem = {
      id: `ban_${Date.now()}`,
      title: 'New Free Prep Campaign',
      subtitle: 'Highlight quizzes, courses or announcements here.',
      buttonText: 'Explore Now',
      bgColor: '#6B1224',
      align: 'left',
      visible: true,
    };
    await saveBannerDoc(newItem, 'create');
    setSelectedBannerId(newItem.id);
    setDraftBanner(newItem);
    showToast('Banner created in Firebase.');
  };

  const moveHomepageSection = async (id: string, dir: -1 | 1) => {
    const index = state.homepageSections.findIndex((s) => s.id === id);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= state.homepageSections.length) return;
    const next = [...state.homepageSections];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    await saveHomepageSectionsOrder(next, `Reordered homepage section: ${removed.name}`);
  };

  const addHomepageSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSectionName.trim();
    if (!trimmed) return;
    const next = [
      ...state.homepageSections,
      {
        id: `hb_${Date.now()}`,
        key: `custom_${Date.now()}`,
        name: trimmed,
        heading: trimmed,
        order: state.homepageSections.length,
        visible: true,
      },
    ];
    await saveHomepageSectionsOrder(next, `Created homepage section: ${trimmed}`);
    setNewSectionName('');
    showToast('Homepage section saved to Firebase.');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { kind, id } = deleteTarget;
    setSavingBusy(true);
    try {
      if (kind === 'qb') await deleteQuestionDoc(id);
      else if (kind === 'quizzes' || kind === 'mocks') await deleteTestDoc(id);
      else if (kind === 'flashcards') await deleteFlashcardDoc(id);
      else if (kind === 'atlas') await deleteAtlasExtraDoc(id);
      else if (kind === 'materials') await deleteMaterialDoc(id);
      else if (kind === 'courses') await deleteCourseDoc(id);
      else if (kind === 'videos') await deleteVideoDoc(id);
      else if (kind === 'affairs') await deleteAffairDoc(id);
      else if (kind === 'jobs') await deleteJobDoc(id);
      else if (kind === 'typing') await deleteTypingPassageDoc(id);
      else if (kind === 'notify') await deleteNotificationDoc(id);
      else if (kind === 'banners') await deleteBannerDoc(id);
      else if (kind === 'reports') await deleteReportDoc(id);
      else await deleteCatalogRowDoc(id);
      showToast('Deleted from Firebase.');
      setDeleteTarget(null);
    } finally {
      setSavingBusy(false);
    }
  };

  const unpublishInsteadOfDelete = async () => {
    if (!deleteTarget) return;
    const { kind, id } = deleteTarget;
    setSavingBusy(true);
    try {
      if (kind === 'qb') {
        const q = state.questions.find((item) => item.id === id);
        if (q) await saveQuestionDoc({ ...q, published: false }, 'unpublish');
      } else if (kind === 'quizzes' || kind === 'mocks') {
        const tst = state.tests.find((item) => item.id === id);
        if (tst) await saveTestDoc({ ...tst, published: false }, 'unpublish');
      } else if (kind === 'flashcards') {
        const fc = state.flashcards.find((item) => item.id === id);
        if (fc) await saveFlashcardDoc({ ...fc, published: false }, 'unpublish');
      } else if (kind === 'atlas') {
        const item = (state.atlasStateExtras || []).find((x) => x.id === id);
        if (item) await saveAtlasExtraDoc({ ...item, published: false }, 'unpublish');
      } else if (kind === 'courses') {
        const crs = state.courses.find((item) => item.id === id);
        if (crs) await saveCourseDoc({ ...crs, published: false }, 'unpublish');
      } else if (kind === 'videos') {
        const vid = state.videos.find((item) => item.id === id);
        if (vid) await saveVideoDoc({ ...vid, published: false }, 'unpublish');
      }
      showToast('Unpublished (moved to Draft).');
      setDeleteTarget(null);
    } finally {
      setSavingBusy(false);
    }
  };

  const paginate = <T,>(items: T[]) => {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const slice = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    return { slice, totalPages, safePage, totalCount: items.length };
  };

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-[#0f172a] lg:h-dvh lg:overflow-hidden dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-[var(--navy)] text-white transition-transform lg:static lg:h-full lg:overflow-hidden lg:translate-x-0 dark:border-[var(--dark-line)] ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--dark-line)] px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src={LOGO_URL}
              alt={t.brand.logoAlt}
              className="h-9 w-9 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="font-display text-sm font-extrabold">{t.brand.name}</div>
              <div className="text-[11px] font-semibold text-[var(--yellow)]">{t.nav.admin}</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-[var(--navy-soft)] lg:hidden"
            aria-label={t.nav.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-[var(--dark-line)] px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Find menu…"
              aria-label="Find admin section"
              className="h-8 w-full rounded-lg border border-[var(--dark-line)] bg-[var(--dark-bg)] pl-8 pr-2.5 text-xs text-white placeholder:text-slate-400 focus:border-[var(--yellow)] focus:outline-none"
            />
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3" aria-label="Admin sections">
          {filteredSidebarGroups.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-slate-400">
              No matching menu item.
            </p>
          ) : (
            filteredSidebarGroups.map((group) => (
              <div key={group.title}>
                <div className="mb-1 px-2.5 text-[11px] font-semibold tracking-wide text-slate-400">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => switchSection(item.key)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-sm transition-colors ${
                        section === item.key
                          ? 'bg-[var(--yellow)] font-bold text-[var(--accent-ink)]'
                          : 'font-medium text-slate-200 hover:bg-[var(--navy-soft)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`shrink-0 font-mono-num text-[11px] ${
                            section === item.key ? 'font-bold text-[var(--navy)]/80' : 'text-slate-400'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.nav.menu}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-[var(--dark-line)] dark:text-slate-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                {section !== 'dash' && (
                  <>
                    <button
                      type="button"
                      onClick={() => switchSection('dash')}
                      className="font-semibold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                    >
                      Dashboard
                    </button>
                    <span aria-hidden="true">/</span>
                  </>
                )}
                <span className="truncate">
                  {firebaseUser.email} · {isSuperAdmin ? 'Super Admin' : 'Admin'}
                </span>
              </div>
              <h1 className="truncate font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {t.admin.sections[section]}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {section !== 'dash' && (
              <button
                type="button"
                onClick={() => switchSection('dash')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-slate-100"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>All Tools</span>
              </button>
            )}

            <div className="relative flex items-center">
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-500 dark:text-[var(--dark-muted)]" />
              <select
                aria-label={t.nav.languageLabel}
                value={state.language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-xs font-medium text-slate-800 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
            >
              {state.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>

            <Link
              to="/"
              className="inline-flex h-9 items-center rounded-lg bg-[var(--navy)] px-3.5 text-xs font-bold text-white hover:bg-[var(--navy-soft)] whitespace-nowrap dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
            >
              {t.admin.viewWebsite}
            </Link>
          </div>
        </header>

        {/* Body */}
        <div ref={mainScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-6">
          {/* Plain-English Section Guide */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-muted)]">
            <span>{SECTION_GUIDE[section]}</span>
            {section === 'dash' && (
              <button
                type="button"
                disabled={countsLoading}
                onClick={() => void loadDashboardCounts()}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy)] hover:underline disabled:opacity-60 dark:text-[var(--yellow)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${countsLoading ? 'animate-spin' : ''}`} />
                <span>{countsLoading ? 'Refreshing…' : 'Refresh counts'}</span>
              </button>
            )}
          </div>

          {/* 1. DASHBOARD */}
          {section === 'dash' && (
            <div className="space-y-6">
              {/* Step 1: Quick Actions */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Quick Actions — Add Something New
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                    Click any button to open the form right away
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  <button
                    type="button"
                    onClick={() =>
                      setTestModal({
                        mode: 'add',
                        item: {
                          id: `tst_${Date.now()}`,
                          type: 'Daily Quiz',
                          name: '',
                          subjectKeys: ['gk', 'cs'],
                          examIds: [],
                          questionIds: [],
                          questionCount: 10,
                          minutes: 5,
                          negativeMarking: 0,
                          shuffle: true,
                          note: '',
                          published: true,
                        },
                        tab: 'bulk',
                        bulkSubjectKey: 'gk',
                        bulkLanguage: 'English',
                        bulkText: '',
                        correctOverrides: {},
                        bankSearch: '',
                      })
                    }
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Add Quiz</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Daily practice set</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTestModal({
                        mode: 'add',
                        item: {
                          id: `tst_${Date.now()}`,
                          type: 'Mock Test',
                          name: '',
                          subjectKeys: ['gk'],
                          examIds: [],
                          questionIds: [],
                          questionCount: 50,
                          minutes: 40,
                          negativeMarking: 0.25,
                          shuffle: false,
                          note: '',
                          published: true,
                        },
                        tab: 'bulk',
                        bulkSubjectKey: 'gk',
                        bulkLanguage: 'English',
                        bulkText: '',
                        correctOverrides: {},
                        bankSearch: '',
                      })
                    }
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <ClipboardList className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Add Mock Test</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Full exam paper</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNewBoxTarget(null);
                      setBulkQbModal({
                        subjectKey: 'gk',
                        language: 'English',
                        published: true,
                        rawText: '',
                        correctOverrides: {},
                        destinationMode: 'bank_only',
                        targetTestId: state.tests[0]?.id || '',
                        newTestName: '',
                        newTestType: 'Daily Quiz',
                        newTestExamIds: [],
                      });
                    }}
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <HelpCircle className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Paste Questions</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Bulk MCQ import</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPdfUploadError(null);
                      setMaterialModal({
                        mode: 'add',
                        item: {
                          id: `mat_${Date.now()}`,
                          title: '',
                          subject: 'General Knowledge',
                          pages: 20,
                          summary: '',
                          published: true,
                        },
                      });
                    }}
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <Upload className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Upload PDF</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Study material note</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setJobModal({
                        mode: 'add',
                        item: {
                          id: `job_${Date.now()}`,
                          tab: 'Vacancies',
                          title: '',
                          organization: '',
                          publishedDate: new Date().toISOString().slice(0, 10),
                          startDate: new Date().toISOString().slice(0, 10),
                          deadline: '2026-12-30',
                          eligibility: '',
                          officialLink: '',
                          published: true,
                        },
                      })
                    }
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <Briefcase className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Add Job Update</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Vacancy / Result</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setVideoModal({
                        mode: 'add',
                        item: {
                          id: `vid_${Date.now()}`,
                          title: '',
                          youtubeUrl: '',
                          youtubeVideoId: '',
                          embedUrl: '',
                          thumbnailUrl: '',
                          isShort: false,
                          category: videoCategoryChoices[0] || 'General Knowledge',
                          description: '',
                          tags: [],
                          duration: '',
                          featured: false,
                          published: true,
                        },
                        tagsText: '',
                        showLivePreview: false,
                        formError: null,
                      })
                    }
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <YouTubePlayBadgeIcon className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Add Video</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">YouTube class / Short</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setAffairModal({
                        mode: 'add',
                        item: {
                          id: `ca_${Date.now()}`,
                          title: '',
                          category: 'Economy',
                          period: 'Daily',
                          date: new Date().toISOString().slice(0, 10),
                          summary: '',
                          published: true,
                        },
                      })
                    }
                    className="flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-[var(--navy)] hover:bg-[var(--soft-tint)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:hover:border-[var(--yellow)]"
                  >
                    <Newspaper className="h-4 w-4 text-[var(--navy)] dark:text-[var(--yellow)]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Current Affair</span>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">Daily GK news</span>
                  </button>
                </div>
              </div>

              {/* Step 2: Live Visitors & Numbers */}
              {(() => {
                const signedInCount = liveVisitors.filter((v) => v.signedIn).length;
                const guestCount = Math.max(0, liveVisitors.length - signedInCount);
                const pageCounts = liveVisitors.reduce<Record<string, number>>((acc, v) => {
                  const key = v.path || '/';
                  acc[key] = (acc[key] || 0) + 1;
                  return acc;
                }, {});
                const topPages = Object.entries(pageCounts)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4);

                return (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-6">
                        <div className="flex items-center gap-3">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20"
                            aria-hidden="true"
                          />
                          <div>
                            <div className="text-xs font-medium text-slate-500 dark:text-[var(--dark-muted)]">
                              Live Visitors Now (last 2 min)
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
                              <span className="font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                                {liveVisitorCount}
                              </span>
                              <span className="font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {liveVisitorsRulePending
                                  ? 'liveVisitors rule pending'
                                  : `${signedInCount} signed-in · ${guestCount} guests`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="border-l border-slate-200 pl-6 dark:border-[var(--dark-line)]">
                          <div className="text-xs font-medium text-slate-500 dark:text-[var(--dark-muted)]">
                            Total Visitors (All Time)
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                            <span className="font-mono-num text-2xl font-extrabold text-[var(--navy)] dark:text-[var(--yellow)]">
                              {totalVisitorCount.toLocaleString()}
                            </span>
                            {totalVisitsRulePending && (
                              <span className="text-[11px] text-amber-600 dark:text-amber-300">
                                siteStats rule pending
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {!liveVisitorsRulePending && topPages.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">
                            Active pages:
                          </span>
                          {topPages.map(([routePath, count]) => (
                            <span key={routePath} className="font-mono-num">
                              {routePath} ({count})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => switchSection('students')}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]"
                >
                  <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Registered Students</div>
                  <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                    {dashboardCounts ? dashboardCounts.studentsTotal : '…'}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                    {dashboardCounts
                      ? `${dashboardCounts.studentsActive} active · ${dashboardCounts.studentsSuspended} suspended`
                      : 'Counting…'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('quizzes')}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]"
                >
                  <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Quizzes &amp; Mocks</div>
                  <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                    {dashboardCounts ? dashboardCounts.testsTotal : '…'}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                    {dashboardCounts ? `${dashboardCounts.testsPublished} published` : 'Counting…'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('qb')}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]"
                >
                  <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">{t.admin.totalQuestions}</div>
                  <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                    {dashboardCounts ? dashboardCounts.questionsTotal : '…'}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                    {dashboardCounts ? `${dashboardCounts.questionsPublished} published` : 'Counting…'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('materials')}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]"
                >
                  <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Study Materials / PDFs</div>
                  <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                    {dashboardCounts ? dashboardCounts.materialsTotal : '…'}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                    {dashboardCounts ? `${dashboardCounts.materialsPublished} published` : 'Counting…'}
                  </div>
                </button>
              </div>

              {/* Step 3: Manage Everything Directory */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                <h2 className="mb-3 font-display text-base font-bold text-slate-900 dark:text-white">
                  Manage Sections — Click to Open
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      key: 'quizzes' as SectionKey,
                      title: 'Quizzes',
                      hint: 'Daily practice sets',
                      stat: `${dailyQuizCount} sets`,
                    },
                    {
                      key: 'mocks' as SectionKey,
                      title: 'Mock Tests',
                      hint: 'Full & sectional exams',
                      stat: `${mockTestCount} tests`,
                    },
                    {
                      key: 'analytics' as SectionKey,
                      title: 'Test Analytics',
                      hint: 'Attempts & missed Qs',
                      stat: analyticsData ? `${analyticsData.totalAttempts} runs` : 'View stats',
                    },
                    {
                      key: 'courses' as SectionKey,
                      title: 'Courses',
                      hint: 'Lesson playlists',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.coursesPublished}/${dashboardCounts.coursesTotal} live`
                          : `${state.courses.length} items`,
                    },
                    {
                      key: 'atlas' as SectionKey,
                      title: 'India Atlas Details',
                      hint: 'Extra info per State & UT',
                      stat: `${(state.atlasStateExtras || []).length} entries`,
                    },
                    {
                      key: 'videos' as SectionKey,
                      title: 'Videos',
                      hint: 'YouTube classes & Shorts',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.videosPublished}/${dashboardCounts.videosTotal} live`
                          : `${state.videos.length} items`,
                    },
                    {
                      key: 'affairs' as SectionKey,
                      title: 'Current Affairs',
                      hint: 'Daily/Monthly GK',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.affairsPublished}/${dashboardCounts.affairsTotal} live`
                          : `${state.affairs.length} items`,
                    },
                    {
                      key: 'jobs' as SectionKey,
                      title: 'Job Updates',
                      hint: 'Vacancies & results',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.jobsPublished}/${dashboardCounts.jobsTotal} live`
                          : `${state.jobs.length} items`,
                    },
                    {
                      key: 'notify' as SectionKey,
                      title: 'Notifications',
                      hint: 'Bell alerts for users',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.notificationsPublished}/${dashboardCounts.notificationsTotal} live`
                          : `${state.notificationsList.length} items`,
                    },
                    {
                      key: 'typing' as SectionKey,
                      title: 'Typing Passages',
                      hint: 'EN / BN / HI tests',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.typingPublished}/${dashboardCounts.typingTotal} live`
                          : `${state.typingPassages.length} items`,
                    },
                    {
                      key: 'banners' as SectionKey,
                      title: 'Banners & Homepage',
                      hint: 'Hero slides & layout',
                      stat:
                        dashboardCounts !== null
                          ? `${dashboardCounts.bannersPublished}/${dashboardCounts.bannersTotal} banners`
                          : `${state.banners.length} banners`,
                    },
                    {
                      key: 'theme' as SectionKey,
                      title: 'Website Theme & Colors',
                      hint: 'Change entire site palette live',
                      stat:
                        SITE_THEME_PRESETS.find((p) => p.id === state.siteTheme.presetId)?.name ||
                        'Custom Colors',
                    },
                    {
                      key: 'exams' as SectionKey,
                      title: 'Exams, Subjects & Categories',
                      hint: 'Catalog lists & syllabus',
                      stat: `${(state.adminTables.exams || []).length} exams`,
                    },
                    ...(isSuperAdmin
                      ? [
                          {
                            key: 'sitesettings' as SectionKey,
                            title: 'Website Settings',
                            hint: 'PDF logo, links & popup',
                            stat: 'Super Admin',
                          },
                          {
                            key: 'logs' as SectionKey,
                            title: 'Activity Logs',
                            hint: 'Append-only audit trail',
                            stat:
                              dashboardCounts !== null
                                ? `${dashboardCounts.logsTotal} entries`
                                : `${(state.adminTables.logs || []).length} entries`,
                          },
                        ]
                      : []),
                  ].map((tile) => (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={() => switchSection(tile.key)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-left transition-colors hover:border-[var(--navy)] hover:bg-slate-50 dark:border-[var(--dark-line)] dark:hover:border-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {tile.title}
                        </div>
                        <div className="truncate text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                          {tile.hint}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-num text-xs font-semibold text-slate-600 dark:text-[var(--yellow)]">
                        {tile.stat}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                  <h2 className="mb-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    Published vs Draft Overview
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardCounts?.chartData || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isDark ? 'var(--dark-surface)' : 'var(--light-surface)',
                            borderColor: gridColor,
                            color: isDark ? '#FDF6EC' : '#0f172a',
                            borderRadius: 12,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar
                          dataKey="published"
                          name="Published"
                          fill={isDark ? 'var(--yellow)' : 'var(--navy)'}
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="draft"
                          name="Draft"
                          fill={isDark ? '#475569' : '#94a3b8'}
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {isSuperAdmin ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        Recent Activity Logs ({dashboardCounts?.logsTotal ?? (state.adminTables.logs || []).length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchSection('logs')}
                        className="text-xs font-semibold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                      >
                        View all
                      </button>
                    </div>
                    {(state.adminTables.logs || []).length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-[var(--dark-muted)]">
                        Activity logs appear here automatically as you add, edit, publish, or delete content.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {(state.adminTables.logs || []).slice(0, 6).map((log) => (
                          <li key={log.id} className="py-3 text-sm">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {String(log.act || '')}
                            </div>
                            <div className="mt-0.5 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {String(log.time || '')} · {String(log.who || '')}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <h2 className="mb-4 font-display text-base font-bold text-slate-900 dark:text-white">
                      Collection Counts Summary
                    </h2>
                    <ul className="divide-y divide-slate-200 text-sm dark:divide-[var(--dark-line)]">
                      {[
                        {
                          label: 'Courses',
                          total: dashboardCounts?.coursesTotal,
                          pub: dashboardCounts?.coursesPublished,
                        },
                        {
                          label: 'Current Affairs',
                          total: dashboardCounts?.affairsTotal,
                          pub: dashboardCounts?.affairsPublished,
                        },
                        {
                          label: 'Job Updates',
                          total: dashboardCounts?.jobsTotal,
                          pub: dashboardCounts?.jobsPublished,
                        },
                        {
                          label: 'Typing Passages',
                          total: dashboardCounts?.typingTotal,
                          pub: dashboardCounts?.typingPublished,
                        },
                        {
                          label: 'Notifications',
                          total: dashboardCounts?.notificationsTotal,
                          pub: dashboardCounts?.notificationsPublished,
                        },
                      ].map((row) => (
                        <li key={row.label} className="flex items-center justify-between py-2.5">
                          <span className="font-medium text-slate-800 dark:text-slate-100">{row.label}</span>
                          <span className="font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                            {row.total !== undefined ? `${row.pub ?? 0} published / ${row.total} total` : '…'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. STUDENTS */}
          {section === 'students' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(genericRows);
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                      publishedLabel="Active"
                      draftLabel="Suspended"
                    />
                  </div>
                </div>
                {slice.length === 0 ? (
                  <EmptyState
                    title="No matching students found"
                    subtitle="Students appear here after signing in, or try clearing filters."
                    onReset={resetFilters}
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Display Name</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3">Target Exam</th>
                          <th className="px-4 py-3">Points</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((row) => {
                          const isSelf = row.id === firebaseUser.uid;
                          const isActive = row.status === 'Active';
                          return (
                            <tr key={row.id}>
                              <td className="px-4 py-3">
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {String(row.name || row.id)}
                                </div>
                                {row.email && (
                                  <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                    {String(row.email)}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {isSuperAdmin ? (
                                  <select
                                    aria-label={`Role for ${String(row.name || row.id)}`}
                                    disabled={isSelf || roleUpdatingUid === row.id}
                                    value={String(row.role || 'student')}
                                    title={isSelf ? 'You cannot change your own role' : 'Change user role'}
                                    onChange={async (e) => {
                                      const nextRole = e.target.value as UserRole;
                                      setRoleUpdatingUid(row.id);
                                      try {
                                        await updateUserRoleDoc(row.id, nextRole);
                                        showToast(`Updated role to ${nextRole}.`);
                                      } catch (err) {
                                        showToast(err instanceof Error ? err.message : 'Failed to update role.');
                                      } finally {
                                        setRoleUpdatingUid(null);
                                      }
                                    }}
                                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-800 disabled:opacity-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                                  >
                                    <option value="student">student</option>
                                    <option value="admin">admin</option>
                                    <option value="super_admin">super_admin</option>
                                  </select>
                                ) : (
                                  <span
                                    className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                                      row.role === 'super_admin'
                                        ? 'bg-[var(--yellow)]/25 text-[var(--accent-ink)] dark:text-[var(--yellow)]'
                                        : row.role === 'admin'
                                          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300'
                                          : 'bg-slate-100 text-slate-600 dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]'
                                    }`}
                                  >
                                    {String(row.role || 'student')}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">
                                {String(row.exam || 'SSC')}
                              </td>
                              <td className="px-4 py-3 font-mono-num text-slate-700 dark:text-slate-200">
                                {String(row.points || '0')}
                              </td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {row.updatedAt || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <PublishToggleButton
                                  published={isActive}
                                  publishedLabel="Active"
                                  draftLabel="Suspended"
                                  onToggle={() =>
                                    void toggleStudentStatusDoc(
                                      row.id,
                                      isActive ? 'Suspended' : 'Active'
                                    )
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 3. QUESTION BANK */}
          {section === 'qb' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(qFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewBoxTarget(null);
                        setBulkQbModal({
                          subjectKey: 'gk',
                          language: 'English',
                          published: true,
                          rawText: '',
                          correctOverrides: {},
                          destinationMode: 'bank_only',
                          targetTestId: state.tests[0]?.id || '',
                          newTestName: '',
                          newTestType: 'Daily Quiz',
                          newTestExamIds: [],
                        });
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-4 text-sm font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Bulk Paste MCQs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setQbModal({
                          mode: 'add',
                          item: {
                            id: `q_${Date.now()}`,
                            subjectKey: 'gk',
                            subjectName: 'General Knowledge',
                            language: 'English',
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                            explanation: '',
                            published: true,
                          },
                        })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Question</span>
                    </button>
                  </div>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Question</th>
                          <th className="px-4 py-3">Subject &amp; Lang</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((q) => (
                          <tr key={q.id}>
                            <td className="max-w-md px-4 py-3 font-medium text-slate-900 dark:text-white">
                              {q.question}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">
                              <div>{q.subjectName}</div>
                              <span className="mt-0.5 inline-block rounded bg-[var(--soft-tint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                {q.language || 'English'}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {q.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={q.published}
                                onToggle={() =>
                                  void saveQuestionDoc(
                                    { ...q, published: !q.published },
                                    q.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() =>
                                  setQbModal({
                                    mode: 'edit',
                                    item: { ...q, language: q.language || 'English' },
                                  })
                                }
                                onDelete={() =>
                                  setDeleteTarget({
                                    kind: 'qb',
                                    id: q.id,
                                    label: q.question,
                                    isPublished: q.published,
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 4. QUIZZES & MOCK TESTS (REAL TEST SET BUILDER) */}
          {(section === 'quizzes' || section === 'mocks') && (() => {
            const list = section === 'quizzes' ? quizFiltered : mockFiltered;
            const { slice, totalPages, safePage, totalCount } = paginate(list);
            const defaultType = section === 'quizzes' ? 'Daily Quiz' : 'Mock Test';
            const activeTimers = state.tests.filter(
              (tItem) =>
                tItem.published !== false &&
                (Boolean(tItem.isMegaMock) || Boolean(tItem.scheduledAt && tItem.scheduledAt.trim()))
            );
            const primaryTimerTest = activeTimers[0] || null;
            const selectableTests = state.tests.filter((tItem) => tItem.published !== false);
            const selectedPickId =
              megaPickerId && selectableTests.some((tItem) => tItem.id === megaPickerId)
                ? megaPickerId
                : (list[0]?.id || selectableTests[0]?.id || '');

            return (
              <div className="space-y-4">
                {/* Admin Countdown Timer ON / OFF Control */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--navy)] text-[var(--yellow)] dark:bg-[var(--dark-soft)]">
                        <CalendarClock className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Mega Mock Countdown Timer (Home &amp; Test Lock)
                          </span>
                          {primaryTimerTest ? (
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              ON
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                              OFF
                            </span>
                          )}
                        </div>
                        {primaryTimerTest ? (
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                            Active on{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {primaryTimerTest.name}
                            </strong>
                            {primaryTimerTest.scheduledAt
                              ? ` · Unlocks ${new Date(primaryTimerTest.scheduledAt).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : ' · Live Now (Banner ON)'}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                            Currently OFF — Homepage countdown banner is hidden and all tests are unlocked.
                          </p>
                        )}
                      </div>
                    </div>

                    {primaryTimerTest ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={savingBusy}
                          onClick={() =>
                            setTestModal({
                              mode: 'edit',
                              item: {
                                ...primaryTimerTest,
                                examIds: primaryTimerTest.examIds || [],
                                questionCount:
                                  primaryTimerTest.questionCount ??
                                  primaryTimerTest.questionLimit ??
                                  50,
                                shuffle: Boolean(primaryTimerTest.shuffle),
                              },
                              tab: 'bulk',
                              bulkSubjectKey: primaryTimerTest.subjectKeys[0] || 'gk',
                              bulkLanguage: 'English',
                              bulkText: '',
                              correctOverrides: {},
                              bankSearch: '',
                            })
                          }
                          className="h-9 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:text-slate-200 dark:hover:bg-[var(--dark-soft)]"
                        >
                          Edit Time
                        </button>
                        <button
                          type="button"
                          disabled={savingBusy}
                          onClick={async () => {
                            setSavingBusy(true);
                            try {
                              await setMegaMockTimerState({ enabled: false });
                              showToast('Countdown Timer turned OFF.');
                            } finally {
                              setSavingBusy(false);
                            }
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Turn Timer OFF</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {selectableTests.length > 0 && (
                          <>
                            <select
                              aria-label="Select test for countdown timer"
                              value={selectedPickId}
                              onChange={(e) => setMegaPickerId(e.target.value)}
                              className="h-9 max-w-[210px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            >
                              {selectableTests.map((tItem) => (
                                <option key={tItem.id} value={tItem.id}>
                                  {tItem.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="datetime-local"
                              aria-label="Timer unlock date and time"
                              value={megaScheduleInput}
                              onChange={(e) => setMegaScheduleInput(e.target.value)}
                              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 font-mono-num text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={savingBusy || !selectedPickId}
                              onClick={async () => {
                                setSavingBusy(true);
                                try {
                                  await setMegaMockTimerState({
                                    enabled: true,
                                    testId: selectedPickId,
                                    scheduledAt: fromDatetimeLocalValue(megaScheduleInput),
                                  });
                                  showToast('Countdown Timer turned ON!');
                                } finally {
                                  setSavingBusy(false);
                                }
                              }}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Turn Timer ON</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTestModal({
                        mode: 'add',
                        item: {
                          id: `tst_${Date.now()}`,
                          type: defaultType,
                          name: '',
                          subjectKeys: section === 'quizzes' ? ['gk', 'cs'] : ['gk'],
                          examIds: [],
                          questionIds: [],
                          questionCount: section === 'quizzes' ? 10 : 50,
                          minutes: section === 'quizzes' ? 5 : 40,
                          negativeMarking: section === 'quizzes' ? 0 : 0.25,
                          shuffle: section === 'quizzes',
                          note: '',
                          published: true,
                        },
                        tab: 'bulk',
                        bulkSubjectKey: 'gk',
                        bulkLanguage: 'English',
                        bulkText: '',
                        correctOverrides: {},
                        bankSearch: '',
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{section === 'quizzes' ? 'Add Quiz' : 'Add Mock Test'}</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Test Title</th>
                          <th className="px-4 py-3">Section &amp; Exams</th>
                          <th className="px-4 py-3">Duration</th>
                          <th className="px-4 py-3">Questions</th>
                          <th className="px-4 py-3">Practice (Today / 7d / Month)</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((tst) => {
                          const defaultCount =
                            tst.type === 'Daily Quiz' ? 10 : tst.type === 'Mock Test' ? 50 : 20;
                          const qCount = tst.questionCount ?? tst.questionLimit ?? defaultCount;
                          const assignedExams = (tst.examIds || [])
                            .map((eid) => examCategories.find((ex) => ex.id === eid)?.name || eid.toUpperCase());
                          const isPub = tst.published !== false;
                          const statSummary = computeTestStatsSummary(testStatsMap[tst.id]);
                          return (
                            <tr key={tst.id}>
                              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                <div>{tst.name}</div>
                                {(tst.isMegaMock || tst.scheduledAt) && (
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    {tst.isMegaMock && (
                                      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-[var(--yellow)]">
                                        MEGA LIVE
                                      </span>
                                    )}
                                    {tst.scheduledAt && (
                                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-slate-700 dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                                        <CalendarClock className="h-3 w-3" />
                                        {new Date(tst.scheduledAt).toLocaleString('en-IN', {
                                          day: '2-digit',
                                          month: 'short',
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">
                                <div className="font-medium text-slate-800 dark:text-slate-100">
                                  {tst.type}
                                </div>
                                {assignedExams.length > 0 ? (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {assignedExams.map((exName) => (
                                      <span
                                        key={exName}
                                        className="rounded-md bg-[var(--soft-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
                                      >
                                        {exName}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400">General / All Exams</span>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono-num text-slate-600 dark:text-[var(--dark-muted)]">
                                {tst.minutes} min
                              </td>
                              <td className="px-4 py-3 font-mono-num text-slate-600 dark:text-[var(--dark-muted)]">
                                {qCount} Qs{tst.shuffle ? ' · Random' : ''}
                              </td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                                <div className="font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                                  {statSummary.todayLearners} / {statSummary.last7DaysLearners} /{' '}
                                  {statSummary.last30DaysLearners} learners
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                                  {statSummary.totalAttempts} total runs
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {tst.updatedAt || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <PublishToggleButton
                                  published={isPub}
                                  onToggle={() =>
                                    void saveTestDoc(
                                      { ...tst, published: !isPub },
                                      isPub ? 'unpublish' : 'publish'
                                    )
                                  }
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  {(() => {
                                    const isRowTimerOn = Boolean(
                                      tst.isMegaMock || (tst.scheduledAt && tst.scheduledAt.trim())
                                    );
                                    return (
                                      <button
                                        type="button"
                                        disabled={savingBusy}
                                        onClick={async () => {
                                          setSavingBusy(true);
                                          try {
                                            if (isRowTimerOn) {
                                              if (!testsSynced) {
                                                await setMegaMockTimerState({ enabled: false });
                                              } else {
                                                await saveTestDoc(
                                                  { ...tst, isMegaMock: false, scheduledAt: undefined },
                                                  'update'
                                                );
                                              }
                                              showToast(`Timer turned OFF for "${tst.name}".`);
                                            } else {
                                              await setMegaMockTimerState({
                                                enabled: true,
                                                testId: tst.id,
                                                scheduledAt:
                                                  fromDatetimeLocalValue(megaScheduleInput) ||
                                                  tst.scheduledAt,
                                              });
                                              showToast(`Timer turned ON for "${tst.name}"!`);
                                            }
                                          } finally {
                                            setSavingBusy(false);
                                          }
                                        }}
                                        title={
                                          isRowTimerOn
                                            ? 'Click to turn Countdown Timer OFF'
                                            : 'Click to turn Countdown Timer ON for this test'
                                        }
                                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                                          isRowTimerOn
                                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]'
                                        }`}
                                      >
                                        <CalendarClock className="h-3.5 w-3.5" />
                                        <span>{isRowTimerOn ? 'Timer ON' : 'Timer OFF'}</span>
                                      </button>
                                    );
                                  })()}
                                  <button
                                    type="button"
                                    disabled={pdfExportBusyId === tst.id}
                                    onClick={() => void handleExportTestPdf(tst)}
                                    title="Download Questions & Answers PDF with Brand Logo"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-[var(--navy)] hover:bg-slate-100 disabled:opacity-50 dark:border-[var(--dark-line)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                      {pdfExportBusyId === tst.id ? 'PDF…' : 'PDF'}
                                    </span>
                                  </button>
                                  <ActionButtons
                                    onEdit={() =>
                                      setTestModal({
                                        mode: 'edit',
                                        item: {
                                          ...tst,
                                          examIds: tst.examIds || [],
                                          questionCount: qCount,
                                          shuffle: Boolean(tst.shuffle),
                                        },
                                        tab: 'bulk',
                                        bulkSubjectKey: tst.subjectKeys[0] || 'gk',
                                        bulkLanguage: 'English',
                                        bulkText: '',
                                        correctOverrides: {},
                                        bankSearch: '',
                                      })
                                    }
                                    onDelete={() =>
                                      setDeleteTarget({
                                        kind: section,
                                        id: tst.id,
                                        label: tst.name,
                                        isPublished: isPub,
                                      })
                                    }
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 4A-2. TEST & QUESTION ANALYTICS */}
          {section === 'analytics' && (() => {
            const q = analyticsSearch.trim().toLowerCase();
            const perTestRows = (analyticsData?.perTest || []).filter(
              (row) =>
                !q ||
                row.testName.toLowerCase().includes(q) ||
                row.testType.toLowerCase().includes(q)
            );
            const missedRows = (analyticsData?.mostMissedQuestions || []).filter(
              (row) =>
                !q ||
                row.questionText.toLowerCase().includes(q) ||
                row.subjectName.toLowerCase().includes(q)
            );
            const topMissRate =
              analyticsData && analyticsData.mostMissedQuestions.length > 0
                ? analyticsData.mostMissedQuestions[0].missRate
                : 0;
            const chartTests = (analyticsData?.perTest || []).slice(0, 8).map((row) => ({
              name: row.testName.length > 20 ? `${row.testName.slice(0, 18)}…` : row.testName,
              attempts: row.attempts,
              avgAccuracy: row.avgAccuracy,
            }));
            const formatDuration = (sec: number) => {
              if (!sec || sec <= 0) return '—';
              const m = Math.floor(sec / 60);
              const s = sec % 60;
              return m > 0 ? `${m}m ${s}s` : `${s}s`;
            };

            return (
              <div className="space-y-5">
                {testStatsRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Public Quiz Stats Rule Pending:</strong> Publish the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        testStats
                      </code>{' '}
                      rule from <code className="font-mono text-[11px]">firestore.rules</code> in Firebase Console so everyone can see real-time Today, 7-Day, Month, and Total practice counts across all devices.
                    </div>
                  </div>
                )}

                {analyticsData?.testAttemptsRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Firestore rule publish pending:</strong> Publish the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        testAttempts
                      </code>{' '}
                      rule in Firebase Console to capture anonymous/guest test runs. Signed-in student attempts are already loaded below from user progress.
                    </div>
                  </div>
                )}

                {/* Top Controls */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar
                      value={analyticsSearch}
                      onChange={setAnalyticsSearch}
                    />
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                      <button
                        type="button"
                        onClick={() => setAnalyticsTab('tests')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                          analyticsTab === 'tests'
                            ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-[var(--dark-muted)] dark:hover:text-white'
                        }`}
                      >
                        Attempts by Test ({perTestRows.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnalyticsTab('questions')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                          analyticsTab === 'questions'
                            ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-[var(--dark-muted)] dark:hover:text-white'
                        }`}
                      >
                        Most Missed Qs ({missedRows.length})
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={statsSyncBusy}
                      onClick={async () => {
                        setStatsSyncBusy(true);
                        try {
                          const synced = await syncHistoricalTestStats();
                          await loadTestAnalytics();
                          showToast(
                            synced > 0
                              ? `Synced public practice stats for ${synced} tests!`
                              : 'No new past attempts found to sync.'
                          );
                        } catch {
                          showToast('Could not sync public stats. Check Firestore rules.');
                        } finally {
                          setStatsSyncBusy(false);
                        }
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-xs font-bold text-white hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{statsSyncBusy ? 'Syncing…' : 'Sync Past Attempts to Public Stats'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={analyticsLoading}
                      onClick={() => void loadTestAnalytics()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[var(--navy)] hover:bg-slate-50 disabled:opacity-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
                      <span>{analyticsLoading ? 'Refreshing…' : 'Refresh Analytics'}</span>
                    </button>
                  </div>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Total Test Attempts</div>
                    <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                      {analyticsLoading && !analyticsData ? '…' : (analyticsData?.totalAttempts ?? 0).toLocaleString()}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                      {analyticsData
                        ? `${analyticsData.cbtAttempts} CBT · ${analyticsData.omrAttempts} OMR`
                        : 'Loading split…'}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Overall Avg Accuracy</div>
                    <div className="mt-1 font-mono-num text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                      {analyticsLoading && !analyticsData ? '…' : `${analyticsData?.avgAccuracy ?? 0}%`}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                      Across {analyticsData?.perTest.length ?? 0} active tests
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Question Responses</div>
                    <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                      {analyticsLoading && !analyticsData
                        ? '…'
                        : (analyticsData?.totalQuestionResponses ?? 0).toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                      Tracked per-question answers
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">Highest Q Miss Rate</div>
                    <div className="mt-1 font-mono-num text-2xl font-extrabold text-rose-700 dark:text-rose-400">
                      {analyticsLoading && !analyticsData ? '…' : `${topMissRate}%`}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                      {analyticsData?.mostMissedQuestions.length ?? 0} tracked questions
                    </div>
                  </div>
                </div>

                {analyticsLoading && !analyticsData ? (
                  <LoadingState message="Aggregating test attempts & question miss rates…" />
                ) : (
                  <>
                    {/* Chart Overview */}
                    {chartTests.length > 0 && analyticsTab === 'tests' && (
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                            Top Tests — Attempts &amp; Avg Accuracy (%)
                          </h2>
                          <span className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                            Top {chartTests.length} tests by attempt volume
                          </span>
                        </div>
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartTests}>
                              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                              <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} />
                              <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 12 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: isDark ? 'var(--dark-surface)' : 'var(--light-surface)',
                                  borderColor: gridColor,
                                  color: isDark ? '#FDF6EC' : '#0f172a',
                                  borderRadius: 12,
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: 12 }} />
                              <Bar
                                dataKey="attempts"
                                name="Attempts"
                                fill={isDark ? 'var(--yellow)' : 'var(--navy)'}
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                dataKey="avgAccuracy"
                                name="Avg Accuracy %"
                                fill={isDark ? '#34d399' : '#15803d'}
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Tab 1: Per-Test Attempt Breakdown */}
                    {analyticsTab === 'tests' && (
                      perTestRows.length === 0 ? (
                        <EmptyState
                          title="No test attempt data found"
                          subtitle="Once students submit Mock Tests, Daily Quizzes, or OMR Sheets, attempt counts and accuracy appear here."
                          onReset={() => setAnalyticsSearch('')}
                        />
                      ) : (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                          <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                              <tr>
                                <th className="px-4 py-3">Test / Quiz Name</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3 text-right">Today</th>
                                <th className="px-4 py-3 text-right">7 Days</th>
                                <th className="px-4 py-3 text-right">Month (30d)</th>
                                <th className="px-4 py-3 text-right">Attempts</th>
                                <th className="px-4 py-3 text-right">OMR Runs</th>
                                <th className="px-4 py-3 text-right">Avg Score</th>
                                <th className="px-4 py-3 text-right">Avg Accuracy</th>
                                <th className="px-4 py-3 text-right">Avg Time</th>
                                <th className="px-4 py-3 text-right">Last Attempt</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                              {perTestRows.map((row) => {
                                const rowStats = computeTestStatsSummary(testStatsMap[row.testId]);
                                return (
                                  <tr key={row.testId}>
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                      {row.testName}
                                    </td>
                                    <td className="px-4 py-3 text-xs font-medium text-slate-600 dark:text-[var(--dark-muted)]">
                                      {row.testType}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-xs text-slate-700 dark:text-slate-200">
                                      {rowStats.todayLearners} ({rowStats.todayAttempts}x)
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-xs text-slate-700 dark:text-slate-200">
                                      {rowStats.last7DaysLearners} ({rowStats.last7DaysAttempts}x)
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-xs text-slate-700 dark:text-slate-200">
                                      {rowStats.last30DaysLearners} ({rowStats.last30DaysAttempts}x)
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                                      {row.attempts}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-slate-600 dark:text-[var(--dark-muted)]">
                                      {row.omrAttempts}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-slate-800 dark:text-slate-100">
                                      {row.avgScore} / {row.avgTotal}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num font-semibold">
                                      <span
                                        className={
                                          row.avgAccuracy >= 65
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : row.avgAccuracy >= 40
                                            ? 'text-amber-700 dark:text-amber-300'
                                            : 'text-rose-700 dark:text-rose-400'
                                        }
                                      >
                                        {row.avgAccuracy}%
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                                      {formatDuration(row.avgTimeSec)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                      {row.lastAttemptIso
                                        ? new Date(row.lastAttemptIso).toLocaleDateString('en-IN', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                          })
                                        : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )
                    )}

                    {/* Tab 2: Most Missed Questions */}
                    {analyticsTab === 'questions' && (
                      missedRows.length === 0 ? (
                        <EmptyState
                          title="No question-level miss stats yet"
                          subtitle="Question miss rates are recorded automatically whenever students complete new tests."
                          onReset={() => setAnalyticsSearch('')}
                        />
                      ) : (
                        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                          <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                              <tr>
                                <th className="px-4 py-3">Question</th>
                                <th className="px-4 py-3">Subject</th>
                                <th className="px-4 py-3 text-right">Attempted</th>
                                <th className="px-4 py-3 text-right">Wrong</th>
                                <th className="px-4 py-3 text-right">Miss Rate</th>
                                <th className="px-4 py-3 text-right">{t.common.actions}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                              {missedRows.map((qStat) => {
                                const matchedQ = state.questions.find((item) => item.id === qStat.questionId);
                                return (
                                  <tr key={qStat.questionId}>
                                    <td className="max-w-md px-4 py-3">
                                      <div className="line-clamp-2 font-medium text-slate-900 dark:text-white">
                                        {qStat.questionText}
                                      </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                                      {qStat.subjectName}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num text-slate-700 dark:text-slate-200">
                                      {qStat.attempts}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num font-bold text-rose-700 dark:text-rose-400">
                                      {qStat.wrongCount}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono-num font-bold">
                                      <span
                                        className={
                                          qStat.missRate >= 65
                                            ? 'text-rose-700 dark:text-rose-400'
                                            : qStat.missRate >= 40
                                            ? 'text-amber-700 dark:text-amber-300'
                                            : 'text-slate-700 dark:text-slate-200'
                                        }
                                      >
                                        {qStat.missRate}%
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      {matchedQ ? (
                                        <button
                                          type="button"
                                          onClick={() => setQbModal({ mode: 'edit', item: { ...matchedQ } })}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[var(--navy)] hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                          <span>Edit Q</span>
                                        </button>
                                      ) : (
                                        <span className="text-xs text-slate-400">—</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )
                    )}
                  </>
                )}
              </div>
            );
          })()}

          {/* 4B. QUICK REVISION FLASHCARDS */}
          {section === 'flashcards' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(flashcardFiltered);
            return (
              <div className="space-y-4">
                {flashcardsRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Firestore rule publish pending:</strong> Publish the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        flashcards
                      </code>{' '}
                      rule in Firebase Console so new flashcards sync for all students. Starter flashcards are active locally in the meantime.
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFlashcardModal({
                        mode: 'add',
                        item: {
                          id: `fc_${Date.now()}`,
                          category: 'Polity',
                          front: '',
                          back: '',
                          hint: '',
                          published: true,
                        },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Flashcard</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Front (Prompt)</th>
                          <th className="px-4 py-3">Back (Answer)</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((fc) => (
                          <tr key={fc.id}>
                            <td className="px-4 py-3">
                              <span className="inline-block rounded-md bg-[var(--soft-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                {fc.category}
                              </span>
                            </td>
                            <td className="max-w-xs px-4 py-3 font-medium text-slate-900 dark:text-white">
                              <div className="line-clamp-2">{fc.front}</div>
                            </td>
                            <td className="max-w-xs px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">
                              <div className="line-clamp-2">{fc.back}</div>
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {fc.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={fc.published}
                                onToggle={() =>
                                  void saveFlashcardDoc(
                                    { ...fc, published: !fc.published },
                                    fc.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => setFlashcardModal({ mode: 'edit', item: { ...fc } })}
                                onDelete={() =>
                                  setDeleteTarget({
                                    kind: 'flashcards',
                                    id: fc.id,
                                    label: fc.front.slice(0, 60),
                                    isPublished: fc.published,
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 4C. INDIA ATLAS EXTRA STATE DETAILS */}
          {section === 'atlas' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(atlasExtraFiltered);
            const defaultSelectedState =
              atlasStateFilter !== 'all'
                ? INDIA_STATES_AND_UTS.find((s) => s.key === atlasStateFilter) || INDIA_STATES_AND_UTS[27]
                : INDIA_STATES_AND_UTS[27]; // West Bengal default
            return (
              <div className="space-y-4">
                {atlasExtrasRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Firestore rule publish pending:</strong> Publish the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        atlasStateExtras
                      </code>{' '}
                      rule in Firebase Console so state details sync across all devices. Saved entries still appear in India Atlas on this browser right now.
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={atlasStateFilter}
                      onChange={(e) => {
                        setAtlasStateFilter(e.target.value);
                        setPage(1);
                      }}
                      className="h-10 max-w-[260px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                    >
                      <option value="all">
                        All 36 States &amp; UTs ({(state.atlasStateExtras || []).length})
                      </option>
                      {INDIA_STATES_AND_UTS.map((st) => {
                        const cnt = atlasExtraCountsByState[st.key] || 0;
                        return (
                          <option key={st.key} value={st.key}>
                            {st.name.en} ({st.code}){cnt > 0 ? ` — ${cnt}` : ''}
                          </option>
                        );
                      })}
                    </select>
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/india-map"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-slate-200 dark:hover:bg-[var(--dark-soft)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Preview Atlas</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setAtlasExtraModal({
                          mode: 'add',
                          item: {
                            id: `ase_${Date.now()}`,
                            stateKey: defaultSelectedState.key,
                            stateCode: defaultSelectedState.code,
                            category: 'extra',
                            title: '',
                            content: '',
                            titleBn: '',
                            titleHi: '',
                            contentBn: '',
                            contentHi: '',
                            linkUrl: '',
                            sortOrder: 100,
                            published: true,
                          },
                          showTranslations: false,
                        })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add State Detail</span>
                    </button>
                  </div>
                </div>

                {slice.length === 0 ? (
                  <EmptyState
                    onReset={
                      searchTerm || statusFilter !== 'all' || atlasStateFilter !== 'all'
                        ? resetFilters
                        : undefined
                    }
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">State / UT</th>
                          <th className="px-4 py-3">Section</th>
                          <th className="px-4 py-3">Title &amp; Details</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((item) => {
                          const secOpt = ATLAS_EXTRA_SECTION_OPTIONS.find(
                            (o) => o.key === item.category
                          );
                          const hasBn = Boolean(item.titleBn || item.contentBn);
                          const hasHi = Boolean(item.titleHi || item.contentHi);
                          return (
                            <tr key={item.id}>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-[var(--soft-tint)] px-1.5 font-mono text-[11px] font-bold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                    {item.stateCode}
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {item.stateKey}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="inline-block rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-slate-200">
                                  {secOpt ? secOpt.label : item.category}
                                </span>
                              </td>
                              <td className="max-w-md px-4 py-3">
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {item.title}
                                </div>
                                <div className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                                  {item.content}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  {item.linkUrl && (
                                    <a
                                      href={item.linkUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-300"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      <span>Link</span>
                                    </a>
                                  )}
                                  {hasBn && (
                                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                      বাং
                                    </span>
                                  )}
                                  {hasHi && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                                      हिं
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {item.updatedAt || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <PublishToggleButton
                                  published={item.published}
                                  onToggle={() =>
                                    void saveAtlasExtraDoc(
                                      { ...item, published: !item.published },
                                      item.published ? 'unpublish' : 'publish'
                                    )
                                  }
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <ActionButtons
                                  onEdit={() =>
                                    setAtlasExtraModal({
                                      mode: 'edit',
                                      item: { ...item },
                                      showTranslations: Boolean(
                                        item.titleBn || item.contentBn || item.titleHi || item.contentHi
                                      ),
                                    })
                                  }
                                  onDelete={() =>
                                    setDeleteTarget({
                                      kind: 'atlas',
                                      id: item.id,
                                      label: `${item.stateKey}: ${item.title.slice(0, 50)}`,
                                      isPublished: item.published,
                                    })
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 5. STUDY MATERIALS + PDF UPLOAD */}
          {section === 'materials' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(matFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPdfUploadError(null);
                      setMaterialModal({
                        mode: 'add',
                        item: {
                          id: `mat_${Date.now()}`,
                          title: '',
                          subject: 'General Knowledge',
                          pages: 20,
                          summary: '',
                          published: true,
                        },
                      });
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Add Material</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Title</th>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">PDF File</th>
                          <th className="px-4 py-3">Views / Downloads</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((m) => (
                          <tr key={m.id}>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                              <div className="flex items-center gap-3">
                                <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-[var(--dark-line)]">
                                  <MaterialThumbnail material={m} compact />
                                </div>
                                <span className="line-clamp-2">{m.title}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">
                              {m.subject}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {m.pdfUrl || m.pdfDataUrl || (m.pdfChunkCount && m.pdfChunkCount > 0) ? (
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {m.fileName || 'PDF Uploaded'}
                                  {m.fileSizeBytes
                                    ? ` · ${
                                        m.fileSizeBytes >= 1024 * 1024
                                          ? `${(m.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                                          : `${Math.round(m.fileSizeBytes / 1024)} KB`
                                      }`
                                    : ''}
                                </span>
                              ) : (
                                <span className="text-slate-400">Summary only</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-700 dark:text-[var(--hero-muted)]">
                              {(m.viewCount || 0).toLocaleString()} views · {(m.downloadCount || 0).toLocaleString()} dl
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {m.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={m.published}
                                onToggle={() =>
                                  void saveMaterialDoc(
                                    { ...m, published: !m.published },
                                    m.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => {
                                  setPdfUploadError(null);
                                  setMaterialModal({ mode: 'edit', item: { ...m } });
                                }}
                                onDelete={() =>
                                  setDeleteTarget({ kind: 'materials', id: m.id, label: m.title })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 6. COURSES */}
          {section === 'courses' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(courseFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCourseModal({
                        mode: 'add',
                        item: {
                          id: `crs_${Date.now()}`,
                          title: '',
                          description: '',
                          lessons: ['01. Introduction'],
                          published: true,
                        },
                        lessonsText: '01. Introduction',
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Course</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Course Title</th>
                          <th className="px-4 py-3">Lessons</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                              {c.title}
                            </td>
                            <td className="px-4 py-3 font-mono-num text-slate-600 dark:text-[var(--dark-muted)]">
                              {c.lessons.length}
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {c.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={c.published}
                                onToggle={() =>
                                  void saveCourseDoc(
                                    { ...c, published: !c.published },
                                    c.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() =>
                                  setCourseModal({
                                    mode: 'edit',
                                    item: { ...c },
                                    lessonsText: c.lessons.join('\n'),
                                  })
                                }
                                onDelete={() =>
                                  setDeleteTarget({
                                    kind: 'courses',
                                    id: c.id,
                                    label: c.title,
                                    isPublished: c.published,
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 6B. YOUTUBE VIDEOS LIBRARY */}
          {section === 'videos' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(videoFiltered);
            return (
              <div className="space-y-4">
                {videosRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Firestore rule publish pending:</strong> Deploy the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        videos
                      </code>{' '}
                      rule in <code className="font-mono text-[11px]">firestore.rules</code> via Firebase Console so published videos sync publicly for all students.
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar
                      value={searchTerm}
                      onChange={(v) => {
                        setSearchTerm(v);
                        setPage(1);
                      }}
                    />
                    <select
                      aria-label="Filter by category"
                      value={videoCategoryFilter}
                      onChange={(e) => {
                        setVideoCategoryFilter(e.target.value);
                        setPage(1);
                      }}
                      className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                    >
                      <option value="all">All Categories</option>
                      {videoCategoryChoices.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => {
                        setStatusFilter(v);
                        setPage(1);
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/videos"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-[var(--navy)] hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Videos Page</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setVideoModal({
                          mode: 'add',
                          item: {
                            id: `vid_${Date.now()}`,
                            title: '',
                            youtubeUrl: '',
                            youtubeVideoId: '',
                            embedUrl: '',
                            thumbnailUrl: '',
                            isShort: false,
                            category: videoCategoryChoices[0] || 'General Knowledge',
                            description: '',
                            tags: [],
                            duration: '',
                            featured: false,
                            published: true,
                          },
                          tagsText: '',
                          showLivePreview: false,
                          formError: null,
                        })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Video</span>
                    </button>
                  </div>
                </div>

                {slice.length === 0 ? (
                  <EmptyState
                    title={state.videos.length === 0 ? 'No YouTube videos added yet' : undefined}
                    subtitle={
                      state.videos.length === 0
                        ? 'Click "Add Video" to publish your first YouTube class or educational Short.'
                        : undefined
                    }
                    onAction={
                      state.videos.length === 0
                        ? () =>
                            setVideoModal({
                              mode: 'add',
                              item: {
                                id: `vid_${Date.now()}`,
                                title: '',
                                youtubeUrl: '',
                                youtubeVideoId: '',
                                embedUrl: '',
                                thumbnailUrl: '',
                                isShort: false,
                                category: videoCategoryChoices[0] || 'General Knowledge',
                                description: '',
                                tags: [],
                                duration: '',
                                featured: false,
                                published: true,
                              },
                              tagsText: '',
                              showLivePreview: false,
                              formError: null,
                            })
                        : undefined
                    }
                    actionLabel={state.videos.length === 0 ? 'Add First Video' : undefined}
                    onReset={state.videos.length > 0 ? resetFilters : undefined}
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Preview</th>
                          <th className="px-4 py-3">Title &amp; YouTube ID</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Featured</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3">Updated</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((vid) => (
                          <tr key={vid.id}>
                            <td className="px-4 py-3">
                              <div className="relative aspect-video w-28 overflow-hidden rounded-lg bg-[var(--navy)]">
                                <YouTubeThumbnail
                                  videoId={vid.youtubeVideoId}
                                  customThumbnailUrl={vid.thumbnailUrl}
                                  title={vid.title}
                                  isShort={vid.isShort}
                                />
                                {vid.isShort && (
                                  <span className="absolute left-1 top-1 rounded bg-[var(--navy)]/90 px-1 py-0.5 text-[9px] font-bold text-[var(--yellow)]">
                                    SHORT
                                  </span>
                                )}
                                {vid.duration && (
                                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 font-mono-num text-[9px] font-bold text-white">
                                    {vid.duration}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="max-w-xs px-4 py-3">
                              <div className="line-clamp-2 font-semibold text-slate-900 dark:text-white">
                                {vid.title}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                                <span>ID: {vid.youtubeVideoId}</span>
                                {vid.tags.slice(0, 3).map((tag) => (
                                  <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-[var(--dark-soft)]">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-block rounded-md bg-[var(--soft-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                {vid.category}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() =>
                                  void saveVideoDoc(
                                    { ...vid, featured: !vid.featured },
                                    'update'
                                  )
                                }
                                title={vid.featured ? 'Remove featured flag' : 'Mark as featured'}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                  vid.featured
                                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]'
                                }`}
                              >
                                <Star className={`h-3.5 w-3.5 ${vid.featured ? 'fill-current' : ''}`} />
                                <span>{vid.featured ? 'Featured' : 'Normal'}</span>
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={vid.published}
                                onToggle={() =>
                                  void saveVideoDoc(
                                    { ...vid, published: !vid.published },
                                    vid.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {vid.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() =>
                                  setVideoModal({
                                    mode: 'edit',
                                    item: { ...vid },
                                    tagsText: (vid.tags || []).join(', '),
                                    showLivePreview: false,
                                    formError: null,
                                  })
                                }
                                onDelete={() =>
                                  setDeleteTarget({
                                    kind: 'videos',
                                    id: vid.id,
                                    label: vid.title,
                                    isPublished: vid.published,
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 7. CURRENT AFFAIRS */}
          {section === 'affairs' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(affairFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAffairModal({
                        mode: 'add',
                        item: {
                          id: `ca_${Date.now()}`,
                          title: '',
                          category: 'Economy',
                          period: 'Daily',
                          date: new Date().toISOString().slice(0, 10),
                          summary: '',
                          published: true,
                        },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Current Affair</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Headline</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Period</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((a) => (
                          <tr key={a.id}>
                            <td className="max-w-md px-4 py-3 font-medium text-slate-900 dark:text-white">
                              {a.title}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{a.category}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{a.period}</td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {a.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={a.published}
                                onToggle={() =>
                                  void saveAffairDoc(
                                    { ...a, published: !a.published },
                                    a.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => setAffairModal({ mode: 'edit', item: { ...a } })}
                                onDelete={() =>
                                  setDeleteTarget({ kind: 'affairs', id: a.id, label: a.title })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 8. JOB UPDATES */}
          {section === 'jobs' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(jobFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setJobModal({
                        mode: 'add',
                        item: {
                          id: `job_${Date.now()}`,
                          tab: 'Vacancies',
                          title: '',
                          organization: '',
                          publishedDate: new Date().toISOString().slice(0, 10),
                          startDate: new Date().toISOString().slice(0, 10),
                          deadline: '2026-12-30',
                          eligibility: '',
                          officialLink: '',
                          published: true,
                        },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Job Update</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Title</th>
                          <th className="px-4 py-3">Tab</th>
                          <th className="px-4 py-3">Deadline</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((j) => (
                          <tr key={j.id}>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{j.title}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{j.tab}</td>
                            <td className="px-4 py-3 font-mono-num text-slate-600 dark:text-[var(--dark-muted)]">{j.deadline}</td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {j.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={j.published}
                                onToggle={() =>
                                  void saveJobDoc(
                                    { ...j, published: !j.published },
                                    j.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => setJobModal({ mode: 'edit', item: { ...j } })}
                                onDelete={() => setDeleteTarget({ kind: 'jobs', id: j.id, label: j.title })}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 9. TYPING PASSAGES */}
          {section === 'typing' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(typingFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTypingModal({
                        mode: 'add',
                        item: {
                          id: `tp_${Date.now()}`,
                          title: '',
                          lang: 'en',
                          langLabel: 'English',
                          text: '',
                          published: true,
                        },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Typing Passage</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Title</th>
                          <th className="px-4 py-3">Language</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((tp) => (
                          <tr key={tp.id}>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{tp.title}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{tp.langLabel}</td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {tp.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={tp.published}
                                onToggle={() =>
                                  void saveTypingPassageDoc(
                                    { ...tp, published: !tp.published },
                                    tp.published ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => setTypingModal({ mode: 'edit', item: { ...tp } })}
                                onDelete={() => setDeleteTarget({ kind: 'typing', id: tp.id, label: tp.title })}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 10. NOTIFICATIONS */}
          {section === 'notify' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(notifFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setNotifModal({
                        mode: 'add',
                        item: {
                          id: Date.now(),
                          docId: `nt_${Date.now()}`,
                          type: 'Announcement',
                          title: '',
                          message: '',
                          audience: 'All students',
                          date: new Date().toISOString().slice(0, 10),
                          published: true,
                        },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Notification</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Title</th>
                          <th className="px-4 py-3">Audience</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((n) => {
                          const docId = n.docId || `nt_${n.id}`;
                          const isPub = n.published !== false;
                          return (
                            <tr key={docId}>
                              <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{n.title}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{n.audience}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{n.type}</td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {n.updatedAt || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <PublishToggleButton
                                  published={isPub}
                                  onToggle={() =>
                                    void saveNotificationDoc(
                                      { ...n, published: !isPub },
                                      isPub ? 'unpublish' : 'publish'
                                    )
                                  }
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <ActionButtons
                                  onEdit={() => setNotifModal({ mode: 'edit', item: { ...n } })}
                                  onDelete={() =>
                                    setDeleteTarget({ kind: 'notify', id: docId, label: n.title })
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 11. BANNERS MANAGER */}
          {section === 'banners' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(bannerFiltered);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void addNewBanner()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Banner</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-5">
                    {slice.length === 0 ? (
                      <EmptyState onReset={resetFilters} />
                    ) : (
                      <>
                        {slice.map((b) => (
                          <div
                            key={b.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 transition-colors ${
                              currentBanner?.id === b.id
                                ? 'border-[var(--navy)] bg-[var(--soft-tint)]/60 dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                                : 'border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBannerId(b.id);
                                setDraftBanner({ ...b });
                              }}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {b.title}
                              </div>
                              <div className="mt-0.5 font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                                Last updated: {b.updatedAt || '—'}
                              </div>
                            </button>
                            <PublishToggleButton
                              published={b.visible}
                              onToggle={() =>
                                void saveBannerDoc(
                                  { ...b, visible: !b.visible },
                                  b.visible ? 'unpublish' : 'publish'
                                )
                              }
                            />
                            {state.banners.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({ kind: 'banners', id: b.id, label: b.title })
                                }
                                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400"
                                aria-label={t.common.delete}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        ))}
                        <PaginationBar
                          page={safePage}
                          totalPages={totalPages}
                          totalCount={totalCount}
                          onPageChange={setPage}
                        />
                      </>
                    )}
                  </div>

                  {currentBanner && (
                    <div className="space-y-5 lg:col-span-7">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[var(--dark-muted)]">
                          {t.admin.bannerPreview}
                        </div>
                        {(() => {
                          const clean = (currentBanner.bgColor || '').replace('#', '').trim();
                          const full =
                            clean.length === 3
                              ? clean.split('').map((c) => c + c).join('')
                              : clean;
                          const isLight =
                            /^[0-9a-fA-F]{6}$/.test(full) &&
                            (0.299 * parseInt(full.slice(0, 2), 16) +
                              0.587 * parseInt(full.slice(2, 4), 16) +
                              0.114 * parseInt(full.slice(4, 6), 16)) /
                              255 >
                              0.62;
                          return (
                            <div
                              className={`rounded-xl p-6 ${
                                isLight ? 'text-[#0f172a]' : 'text-white'
                              } ${
                                currentBanner.align === 'center'
                                  ? 'text-center'
                                  : currentBanner.align === 'right'
                                    ? 'text-right'
                                    : 'text-left'
                              }`}
                              style={{ backgroundColor: currentBanner.bgColor }}
                            >
                              <h3 className="font-display text-xl font-extrabold">{currentBanner.title}</h3>
                              <p
                                className={`mt-1 text-sm ${
                                  isLight ? 'text-slate-800' : 'text-slate-200'
                                }`}
                              >
                                {currentBanner.subtitle}
                              </p>
                              <span
                                className={`mt-4 inline-block rounded-lg px-4 py-2 text-xs font-bold ${
                                  isLight
                                    ? 'bg-[var(--navy)] text-white'
                                    : 'bg-[var(--yellow)] text-[var(--accent-ink)]'
                                }`}
                              >
                                {currentBanner.buttonText}
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Title</label>
                          <input
                            type="text"
                            value={currentBanner.title}
                            onChange={(e) => updateDraftBanner('title', e.target.value)}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Subtitle</label>
                          <input
                            type="text"
                            value={currentBanner.subtitle}
                            onChange={(e) => updateDraftBanner('subtitle', e.target.value)}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-xs font-semibold">Button text</label>
                            <input
                              type="text"
                              value={currentBanner.buttonText}
                              onChange={(e) => updateDraftBanner('buttonText', e.target.value)}
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold">Background</label>
                            <input
                              type="color"
                              value={currentBanner.bgColor}
                              onChange={(e) => updateDraftBanner('bgColor', e.target.value)}
                              className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold">Alignment</label>
                            <select
                              value={currentBanner.align}
                              onChange={(e) =>
                                updateDraftBanner('align', e.target.value as 'left' | 'center' | 'right')
                              }
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <label className="flex items-center gap-2 text-sm font-medium">
                            <input
                              type="checkbox"
                              checked={currentBanner.visible}
                              onChange={(e) => updateDraftBanner('visible', e.target.checked)}
                              className="h-4 w-4 accent-[var(--navy)]"
                            />
                            <span>{t.admin.bannerVisible}</span>
                          </label>
                          <button
                            type="button"
                            disabled={savingBusy}
                            onClick={() => void saveCurrentBanner()}
                            className="rounded-xl bg-[var(--navy)] px-5 py-2 text-sm font-bold text-white hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                          >
                            {savingBusy ? 'Saving…' : 'Save Banner'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 12. HOMEPAGE BUILDER */}
          {section === 'hb' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(hbFiltered);
            return (
              <div className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await saveHomepageSectionsOrder(
                        state.homepageSections,
                        'Published homepage layout'
                      );
                      showToast('Homepage layout published to Firebase!');
                    }}
                    className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    Save &amp; Publish Layout
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Section</th>
                          <th className="px-4 py-3">Heading</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">Order</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((sec) => {
                          const globalIdx = state.homepageSections.findIndex((s) => s.id === sec.id);
                          return (
                            <tr key={sec.id}>
                              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                {sec.name}
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  type="text"
                                  defaultValue={sec.heading}
                                  onBlur={(e) => {
                                    const val = e.target.value.trim();
                                    if (!val || val === sec.heading) return;
                                    const next = state.homepageSections.map((item) =>
                                      item.id === sec.id ? { ...item, heading: val } : item
                                    );
                                    void saveHomepageSectionsOrder(
                                      next,
                                      `Updated homepage section heading: ${sec.name}`
                                    );
                                  }}
                                  className="h-9 w-full min-w-[200px] max-w-md rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                                />
                              </td>
                              <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                {sec.updatedAt || '—'}
                              </td>
                              <td className="px-4 py-3">
                                <PublishToggleButton
                                  published={sec.visible}
                                  onToggle={() => {
                                    const next = state.homepageSections.map((item) =>
                                      item.id === sec.id
                                        ? { ...item, visible: !item.visible }
                                        : item
                                    );
                                    void saveHomepageSectionsOrder(
                                      next,
                                      `${sec.visible ? 'Unpublished' : 'Published'} homepage section: ${sec.name}`
                                    );
                                  }}
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void moveHomepageSection(sec.id, -1)}
                                    disabled={globalIdx <= 0}
                                    aria-label="Move up"
                                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-40 dark:border-[var(--dark-line)] dark:text-slate-200"
                                  >
                                    <ArrowUp className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void moveHomepageSection(sec.id, 1)}
                                    disabled={globalIdx >= state.homepageSections.length - 1}
                                    aria-label="Move down"
                                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-40 dark:border-[var(--dark-line)] dark:text-slate-200"
                                  >
                                    <ArrowDown className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />

                <form onSubmit={(e) => void addHomepageSection(e)} className="flex max-w-md gap-2">
                  <input
                    type="text"
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder={t.admin.newSectionPlaceholder}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Homepage Section</span>
                  </button>
                </form>
              </div>
            );
          })()}

          {/* 12B. WEBSITE THEME & COLORS STUDIO */}
          {section === 'theme' && (() => {
            const previewTokens = computeThemeTokens(themeDraft);
            const activePreset = SITE_THEME_PRESETS.find((p) => p.id === themeDraft.presetId);
            const hasUnsavedChanges =
              normalizeHex(themeDraft.primaryColor, DEFAULT_SITE_THEME.primaryColor) !==
                normalizeHex(state.siteTheme.primaryColor, DEFAULT_SITE_THEME.primaryColor) ||
              normalizeHex(themeDraft.accentColor, DEFAULT_SITE_THEME.accentColor) !==
                normalizeHex(state.siteTheme.accentColor, DEFAULT_SITE_THEME.accentColor) ||
              normalizeHex(themeDraft.lightBgColor, DEFAULT_SITE_THEME.lightBgColor) !==
                normalizeHex(state.siteTheme.lightBgColor, DEFAULT_SITE_THEME.lightBgColor) ||
              normalizeHex(themeDraft.lightSurfaceColor, DEFAULT_SITE_THEME.lightSurfaceColor) !==
                normalizeHex(state.siteTheme.lightSurfaceColor, DEFAULT_SITE_THEME.lightSurfaceColor) ||
              normalizeHex(themeDraft.darkBgColor, DEFAULT_SITE_THEME.darkBgColor) !==
                normalizeHex(state.siteTheme.darkBgColor, DEFAULT_SITE_THEME.darkBgColor);

            const colorFields: Array<{
              key: 'primaryColor' | 'accentColor' | 'lightBgColor' | 'lightSurfaceColor' | 'darkBgColor';
              label: string;
              hint: string;
            }> = [
              {
                key: 'primaryColor',
                label: 'Primary Brand Color',
                hint: 'Navbar, headings, primary buttons, footer & hero slide 1',
              },
              {
                key: 'accentColor',
                label: 'Accent Highlight Color',
                hint: 'CTA buttons, badges, focus rings & active pills',
              },
              {
                key: 'lightBgColor',
                label: 'Light Mode Page Background',
                hint: 'Main backdrop color behind sections in light mode',
              },
              {
                key: 'lightSurfaceColor',
                label: 'Light Mode Card Surface',
                hint: 'Cards, modals, quiz containers & panels in light mode',
              },
              {
                key: 'darkBgColor',
                label: 'Dark Mode Background',
                hint: 'Base background color when users switch to dark mode',
              },
            ];

            return (
              <div className="space-y-6">
                {siteThemeRulePending && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <strong>Firestore rule publish pending:</strong> Deploy the updated{' '}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/50">
                        siteTheme
                      </code>{' '}
                      rule in <code className="font-mono text-[11px]">firestore.rules</code> via Firebase Console so every student &amp; visitor sees your theme changes globally. Right now changes still apply locally in this browser.
                    </div>
                  </div>
                )}

                {/* Preset Palettes Grid */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[var(--dark-line)]">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        1-Click Designer Color Themes
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                        Choose a curated palette to recolor the entire website instantly, or fine-tune individual colors below.
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                      Active: {activePreset ? activePreset.name : 'Custom Palette'}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {SITE_THEME_PRESETS.map((preset) => {
                      const isSelected =
                        normalizeHex(themeDraft.primaryColor, '') === preset.primaryColor &&
                        normalizeHex(themeDraft.accentColor, '') === preset.accentColor &&
                        normalizeHex(themeDraft.lightBgColor, '') === preset.lightBgColor;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setThemeDraft({
                              id: 'main',
                              presetId: preset.id,
                              primaryColor: preset.primaryColor,
                              accentColor: preset.accentColor,
                              lightBgColor: preset.lightBgColor,
                              lightSurfaceColor: preset.lightSurfaceColor,
                              darkBgColor: preset.darkBgColor,
                              published: true,
                            })
                          }
                          className={`group rounded-2xl border p-3.5 text-left transition-all ${
                            isSelected
                              ? 'border-[var(--navy)] bg-[var(--soft)] ring-2 ring-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                              : 'border-slate-200 bg-slate-50/70 hover:border-[var(--navy)]/40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {[
                              preset.primaryColor,
                              preset.accentColor,
                              preset.lightBgColor,
                              preset.darkBgColor,
                            ].map((swatch, idx) => (
                              <span
                                key={`${preset.id}_${idx}`}
                                className="h-6 flex-1 rounded-md border border-black/10"
                                style={{ backgroundColor: swatch }}
                              />
                            ))}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {preset.name}
                            </span>
                            {isSelected && (
                              <Check className="h-4 w-4 shrink-0 text-[var(--navy)] dark:text-[var(--yellow)]" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                            {preset.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Color Pickers + Live Mini Website Preview */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  {/* Left: Color Pickers */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Custom Website Colors
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                      Secondary shades, borders, hover states, and readable text ink are derived automatically with high contrast.
                    </p>

                    <div className="mt-4 space-y-3.5">
                      {colorFields.map((field) => {
                        const val = themeDraft[field.key];
                        return (
                          <div
                            key={field.key}
                            className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[var(--dark-line)]"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white">
                                {field.label}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                                {field.hint}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <input
                                type="color"
                                value={normalizeHex(val, DEFAULT_SITE_THEME[field.key])}
                                onChange={(e) =>
                                  setThemeDraft({
                                    ...themeDraft,
                                    presetId: 'custom',
                                    [field.key]: e.target.value.toUpperCase(),
                                  })
                                }
                                aria-label={field.label}
                                className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]"
                              />
                              <input
                                type="text"
                                maxLength={9}
                                value={val}
                                onChange={(e) =>
                                  setThemeDraft({
                                    ...themeDraft,
                                    presetId: 'custom',
                                    [field.key]: e.target.value.toUpperCase(),
                                  })
                                }
                                className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs font-semibold uppercase dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 pt-4 dark:border-[var(--dark-line)]">
                      <button
                        type="button"
                        disabled={themeSaving}
                        onClick={async () => {
                          setThemeSaving(true);
                          try {
                            setThemeDraft({ ...DEFAULT_SITE_THEME });
                            await resetSiteThemeDoc();
                            showToast('Website colors reset to Royal Maroon + Warm Cream!');
                          } finally {
                            setThemeSaving(false);
                          }
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Default</span>
                      </button>

                      <button
                        type="button"
                        disabled={themeSaving}
                        onClick={async () => {
                          setThemeSaving(true);
                          try {
                            await saveSiteThemeDoc(themeDraft);
                            showToast('Website color theme saved and applied site-wide!');
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Failed to save website theme.'
                            );
                          } finally {
                            setThemeSaving(false);
                          }
                        }}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--navy)] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)] dark:hover:bg-[var(--yellow-hover)]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {themeSaving
                            ? 'Applying…'
                            : hasUnsavedChanges
                              ? 'Apply & Publish Site-Wide'
                              : 'Save Current Theme'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Live Mini Website Preview */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-6 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-[var(--dark-line)]">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          Live Website Preview
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                          Preview navbar, hero banner, cards &amp; buttons before publishing.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setThemePreviewDark((v) => !v)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
                      >
                        {themePreviewDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                        <span>{themePreviewDark ? 'Dark Preview' : 'Light Preview'}</span>
                      </button>
                    </div>

                    <div
                      className="mt-4 overflow-hidden rounded-2xl border shadow-sm transition-colors"
                      style={{
                        backgroundColor: themePreviewDark ? previewTokens.darkBg : previewTokens.lightBg,
                        borderColor: themePreviewDark ? previewTokens.darkLine : previewTokens.lightLine,
                        color: themePreviewDark ? previewTokens.darkText : previewTokens.lightText,
                      }}
                    >
                      {/* Mini Announcement Bar */}
                      <div
                        className="px-4 py-1.5 text-center text-[11px] font-semibold"
                        style={{
                          backgroundColor: previewTokens.brandDeep,
                          color: previewTokens.darkText,
                        }}
                      >
                        100% Free Exam Prep · SSC, Railway, Banking &amp; WBPSC
                      </div>

                      {/* Mini Navbar */}
                      <div
                        className="flex items-center justify-between border-b px-4 py-2.5"
                        style={{
                          backgroundColor: themePreviewDark ? previewTokens.darkBg : previewTokens.lightBg,
                          borderColor: themePreviewDark ? previewTokens.darkLine : previewTokens.lightLine,
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold"
                            style={{
                              backgroundColor: previewTokens.primary,
                              color: previewTokens.accent,
                            }}
                          >
                            TG
                          </span>
                          <span className="font-display text-xs font-extrabold">LEARN WITH TG</span>
                        </div>
                        <span
                          className="rounded-lg px-2.5 py-1 text-[11px] font-bold"
                          style={{
                            backgroundColor: themePreviewDark ? previewTokens.accent : previewTokens.primary,
                            color: themePreviewDark ? previewTokens.accentInk : '#FFFFFF',
                          }}
                        >
                          Sign In
                        </span>
                      </div>

                      {/* Mini Hero Banner */}
                      <div
                        className="p-4"
                        style={{
                          background: `linear-gradient(135deg, ${previewTokens.brandDeep}, ${previewTokens.primary}, ${previewTokens.brandBright})`,
                          color: '#FDF6EC',
                        }}
                      >
                        <span
                          className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: previewTokens.accent,
                            color: previewTokens.accentInk,
                          }}
                        >
                          Featured Hero Banner
                        </span>
                        <h4 className="mt-2 font-editorial text-base font-bold leading-snug text-white">
                          Your Complete Destination for Exam Preparation
                        </h4>
                        <p className="mt-1 text-xs" style={{ color: previewTokens.heroMuted }}>
                          Free mock tests, daily GK quizzes, study PDFs &amp; live battles.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span
                            className="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-bold"
                            style={{
                              backgroundColor: previewTokens.accent,
                              color: previewTokens.accentInk,
                            }}
                          >
                            Start Learning
                          </span>
                          <span className="inline-flex items-center rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                            Explore Mocks
                          </span>
                        </div>
                      </div>

                      {/* Mini Cards Area */}
                      <div className="grid grid-cols-2 gap-3 p-4">
                        <div
                          className="rounded-xl border p-3"
                          style={{
                            backgroundColor: themePreviewDark
                              ? previewTokens.darkSurface
                              : previewTokens.lightSurface,
                            borderColor: themePreviewDark ? previewTokens.darkLine : previewTokens.lightLine,
                          }}
                        >
                          <span
                            className="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: themePreviewDark
                                ? previewTokens.darkSoft
                                : previewTokens.lightSoft,
                              color: themePreviewDark ? previewTokens.accent : previewTokens.primary,
                            }}
                          >
                            Mock Test
                          </span>
                          <div className="mt-1.5 text-xs font-bold">SSC CGL Full Mock</div>
                          <div
                            className="mt-0.5 text-[11px]"
                            style={{
                              color: themePreviewDark ? previewTokens.darkMuted : previewTokens.lightMuted,
                            }}
                          >
                            50 Qs · 45 Mins
                          </div>
                          <div
                            className="mt-2.5 rounded-lg py-1.5 text-center text-[11px] font-bold"
                            style={{
                              backgroundColor: themePreviewDark ? previewTokens.accent : previewTokens.primary,
                              color: themePreviewDark ? previewTokens.accentInk : '#FFFFFF',
                            }}
                          >
                            Start Test
                          </div>
                        </div>

                        <div
                          className="rounded-xl border p-3"
                          style={{
                            backgroundColor: themePreviewDark
                              ? previewTokens.darkSurface
                              : previewTokens.lightSurface,
                            borderColor: themePreviewDark ? previewTokens.darkLine : previewTokens.lightLine,
                          }}
                        >
                          <span
                            className="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: previewTokens.accent,
                              color: previewTokens.accentInk,
                            }}
                          >
                            Daily GK
                          </span>
                          <div className="mt-1.5 text-xs font-bold">Indian Polity Set</div>
                          <div
                            className="mt-0.5 text-[11px]"
                            style={{
                              color: themePreviewDark ? previewTokens.darkMuted : previewTokens.lightMuted,
                            }}
                          >
                            PDF Notes &amp; Quiz
                          </div>
                          <div
                            className="mt-2.5 rounded-lg border py-1.5 text-center text-[11px] font-bold"
                            style={{
                              borderColor: themePreviewDark ? previewTokens.darkLine : previewTokens.lightLine,
                              backgroundColor: themePreviewDark
                                ? previewTokens.darkSoft
                                : previewTokens.lightSoft,
                              color: themePreviewDark ? previewTokens.darkText : previewTokens.primary,
                            }}
                          >
                            Open Notes
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 13. CATALOG TABLES (EXAMS, SUBJECTS, CATEGORIES, WEBSITE SETTINGS) */}
          {(section === 'exams' ||
            section === 'subjects' ||
            section === 'categories' ||
            (section === 'sitesettings' && isSuperAdmin)) && (() => {
            const cols = CATALOG_SCHEMA[section];
            const { slice, totalPages, safePage, totalCount } = paginate(genericRows);
            return (
              <div className="space-y-6">
                {section === 'sitesettings' && isSuperAdmin && (
                  <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    {(
                      [
                        { key: 'pdf', label: '1. PDF Logo & Watermark' },
                        { key: 'social', label: '2. Social Links & Welcome Popup' },
                        { key: 'catalog', label: '3. General Settings & Starter Sync' },
                      ] as const
                    ).map((tabItem) => (
                      <button
                        key={tabItem.key}
                        type="button"
                        onClick={() => setSettingsTab(tabItem.key)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                          settingsTab === tabItem.key
                            ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                            : 'text-slate-600 hover:bg-slate-100 dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]'
                        }`}
                      >
                        {tabItem.label}
                      </button>
                    ))}
                  </div>
                )}

                {section === 'sitesettings' && isSuperAdmin && settingsTab === 'pdf' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[var(--dark-line)]">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          Quiz PDF Header, Logo & Custom Watermark Studio
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                          Customize the header Brand Name, Logo, Color, and Center Watermark (Logo Image + Colored Text) for every Quiz &amp; Mock Test PDF. Short questions auto-arrange into 2 clean columns; detailed Q&amp;As auto-expand when needed.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const sampleTest = state.tests[0];
                            const sampleQs = sampleTest?.questionIds?.length
                              ? sampleTest.questionIds
                                  .map((qid) => state.questions.find((q) => q.id === qid))
                                  .filter((q): q is QuestionItem => Boolean(q))
                              : state.questions.slice(0, 6);
                            if (!sampleQs.length) {
                              showToast('Add at least 1 question to preview a PDF.');
                              return;
                            }
                            try {
                              const { exportQuizToPdf } = await import('../utils/quizPdfExport');
                              await exportQuizToPdf({
                                testName: sampleTest?.name || 'Sample Branded Question Paper',
                                testType: sampleTest?.type || 'Daily Quiz',
                                minutes: sampleTest?.minutes || 5,
                                questions: sampleQs,
                                branding: pdfDraft,
                                includeAnswers: false,
                              });
                              showToast('Downloaded sample Questions-Only PDF!');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'PDF preview failed.');
                            }
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[var(--navy)] hover:bg-slate-100 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Sample Questions Only</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const sampleTest = state.tests[0];
                            const sampleQs = sampleTest?.questionIds?.length
                              ? sampleTest.questionIds
                                  .map((qid) => state.questions.find((q) => q.id === qid))
                                  .filter((q): q is QuestionItem => Boolean(q))
                              : state.questions.slice(0, 6);
                            if (!sampleQs.length) {
                              showToast('Add at least 1 question to preview a PDF.');
                              return;
                            }
                            try {
                              const { exportQuizToPdf } = await import('../utils/quizPdfExport');
                              await exportQuizToPdf({
                                testName: sampleTest?.name || 'Sample Branded Q&A Set',
                                testType: sampleTest?.type || 'Daily Quiz',
                                minutes: sampleTest?.minutes || 5,
                                questions: sampleQs,
                                branding: pdfDraft,
                                includeAnswers: true,
                              });
                              showToast('Downloaded sample With-Answers PDF!');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'PDF preview failed.');
                            }
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--navy)]/20 bg-[var(--soft-tint)] px-3 text-xs font-bold text-[var(--navy)] hover:bg-slate-200 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Sample With Answers</span>
                        </button>
                      </div>
                    </div>

                    {/* Live PDF Header + Center Watermark Preview */}
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[var(--dark-line)]">
                      <div
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white"
                        style={{
                          backgroundColor: /^#[0-9a-fA-F]{3,8}$/.test(pdfDraft.accentColor || '')
                            ? pdfDraft.accentColor
                            : '#6B1224',
                          borderBottom: '3px solid #F3B73F',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={pdfDraft.logoDataUrl || pdfDraft.logoUrl || LOGO_URL}
                            alt="PDF Header Logo Preview"
                            className="h-11 w-11 rounded-full border-2 border-white bg-white object-cover"
                          />
                          <div>
                            <div className="font-display text-base font-extrabold tracking-tight">
                              {pdfDraft.brandName || 'LEARN WITH TG'}
                            </div>
                            <div className="text-xs font-semibold text-[var(--yellow)]">
                              {pdfDraft.tagline || 'Learn Smart, Grow Every Day.'}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
                          Live PDF Page Preview
                        </span>
                      </div>

                      {/* Mini 2-column & Watermark Body Preview */}
                      <div className="relative flex min-h-[140px] items-center justify-center overflow-hidden bg-white px-4 py-4">
                        {(pdfDraft.watermarkMode || 'both') !== 'none' && (
                          <div
                            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 select-none"
                            style={{
                              opacity: Math.max(0.03, Math.min(0.4, pdfDraft.watermarkOpacity ?? 0.08)),
                            }}
                          >
                            {((pdfDraft.watermarkMode || 'both') === 'logo' ||
                              (pdfDraft.watermarkMode || 'both') === 'both') && (
                              <div
                                className="flex h-16 w-16 items-center justify-center rounded-full p-1"
                                style={{
                                  backgroundColor: /^#[0-9a-fA-F]{3,8}$/.test(
                                    pdfDraft.watermarkColor || ''
                                  )
                                    ? pdfDraft.watermarkColor
                                    : pdfDraft.accentColor || '#6B1224',
                                }}
                              >
                                <img
                                  src={
                                    pdfDraft.watermarkLogoDataUrl ||
                                    pdfDraft.watermarkLogoUrl ||
                                    pdfDraft.logoDataUrl ||
                                    pdfDraft.logoUrl ||
                                    LOGO_URL
                                  }
                                  alt="Watermark Logo Preview"
                                  className="h-full w-full rounded-full object-cover"
                                />
                              </div>
                            )}
                            {((pdfDraft.watermarkMode || 'both') === 'text' ||
                              (pdfDraft.watermarkMode || 'both') === 'both') && (
                              <div
                                className={`font-display text-lg font-extrabold tracking-wider uppercase ${
                                  (pdfDraft.watermarkMode || 'both') === 'text' ? '-rotate-12 text-2xl' : ''
                                }`}
                                style={{
                                  color: /^#[0-9a-fA-F]{3,8}$/.test(pdfDraft.watermarkColor || '')
                                    ? pdfDraft.watermarkColor
                                    : pdfDraft.accentColor || '#6B1224',
                                }}
                              >
                                {pdfDraft.watermarkText || pdfDraft.brandName || 'LEARN WITH TG'}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="relative z-10 grid w-full grid-cols-1 gap-3 text-[11px] text-slate-700 sm:grid-cols-2">
                          <div className="rounded-lg border border-slate-200/80 bg-white/60 p-2.5">
                            <p className="font-bold text-slate-900">1. What is the capital of India?</p>
                            <p className="mt-1 text-slate-600">A) Mumbai &nbsp; B) New Delhi</p>
                            <p className="text-slate-600">C) Kolkata &nbsp; D) Chennai</p>
                          </div>
                          <div className="rounded-lg border border-slate-200/80 bg-white/60 p-2.5">
                            <p className="font-bold text-slate-900">2. CPU stands for?</p>
                            <p className="mt-1 text-slate-600">A) Central Processing Unit &nbsp; B) Control Unit</p>
                            <p className="text-slate-600">C) Core Power Unit &nbsp; D) None</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
                        <span>Footer: {pdfDraft.footerNote || pdfDraft.brandName}</span>
                        <span>Page 1 of 1</span>
                      </div>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!pdfDraft.brandName.trim()) {
                          showToast('Brand / Coaching Name cannot be empty.');
                          return;
                        }
                        setPdfBrandSaving(true);
                        try {
                          await savePdfBrandingDoc({
                            ...pdfDraft,
                            brandName: pdfDraft.brandName.trim(),
                            tagline: pdfDraft.tagline.trim(),
                            footerNote: pdfDraft.footerNote.trim(),
                            logoUrl: (pdfDraft.logoUrl || LOGO_URL).trim(),
                            watermarkMode: pdfDraft.watermarkMode || 'both',
                            watermarkText: (pdfDraft.watermarkText ?? pdfDraft.brandName).trim(),
                            watermarkColor: pdfDraft.watermarkColor || pdfDraft.accentColor || '#6B1224',
                            watermarkOpacity: pdfDraft.watermarkOpacity ?? 0.08,
                          });
                          showToast('PDF Brand Name, Logo & Watermark saved to Firebase!');
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Failed to save PDF branding.');
                        } finally {
                          setPdfBrandSaving(false);
                        }
                      }}
                      className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"
                    >
                      <div>
                        <label className="mb-1 block text-xs font-semibold">
                          PDF Header Brand / Coaching Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={pdfDraft.brandName}
                          onChange={(e) => setPdfDraft({ ...pdfDraft, brandName: e.target.value })}
                          placeholder="e.g. LEARN WITH TG"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold">
                          Subtitle / Tagline on PDF Header
                        </label>
                        <input
                          type="text"
                          maxLength={180}
                          value={pdfDraft.tagline}
                          onChange={(e) => setPdfDraft({ ...pdfDraft, tagline: e.target.value })}
                          placeholder="e.g. Learn Smart, Grow Every Day."
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold">
                          PDF Footer Note / Website Link
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={pdfDraft.footerNote}
                          onChange={(e) => setPdfDraft({ ...pdfDraft, footerNote: e.target.value })}
                          placeholder="e.g. LEARN WITH TG • Free Practice Platform"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold">
                          Header Accent Color
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="color"
                            value={pdfDraft.accentColor || '#6B1224'}
                            onChange={(e) => setPdfDraft({ ...pdfDraft, accentColor: e.target.value })}
                            className="h-10 w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]"
                          />
                          {['#6B1224', '#065f46', '#1e1b4b', '#7c2d12', '#0f172a'].map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setPdfDraft({ ...pdfDraft, accentColor: hex })}
                              className={`h-7 w-7 rounded-lg border-2 ${
                                pdfDraft.accentColor === hex
                                  ? 'border-[var(--yellow)] scale-110'
                                  : 'border-slate-300 dark:border-[var(--dark-line)]'
                              }`}
                              style={{ backgroundColor: hex }}
                              aria-label={`Select header color ${hex}`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold">
                          Main PDF Header Logo (Upload PNG / JPG from Device or Paste Logo URL)
                        </label>
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--navy)]/40 bg-[var(--soft-tint)] px-4 text-xs font-bold text-[var(--navy)] hover:bg-slate-200 dark:border-[var(--yellow)]/40 dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                            <Upload className="h-4 w-4" />
                            <span>{logoBusy ? 'Resizing…' : 'Upload Main Logo'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              disabled={logoBusy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleLogoUpload(f);
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>
                          <input
                            type="text"
                            value={pdfDraft.logoUrl || ''}
                            onChange={(e) =>
                              setPdfDraft({
                                ...pdfDraft,
                                logoUrl: e.target.value,
                                logoDataUrl: '',
                              })
                            }
                            placeholder="Or paste Logo URL (e.g. /assets/logo.png)"
                            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPdfDraft({
                                ...DEFAULT_PDF_BRANDING,
                              })
                            }
                            className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]"
                          >
                            Reset Default
                          </button>
                        </div>
                        {pdfDraft.logoDataUrl && (
                          <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            Custom uploaded header logo attached (embedded offline-ready inside every PDF).
                          </p>
                        )}
                      </div>

                      {/* Custom PDF Watermark Controls */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:col-span-2 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          PDF Center Watermark Settings (Logo Image + Custom Color)
                        </h4>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                          Place a soft center watermark using your Logo Image, Text, or Both in your chosen color &amp; opacity.
                        </p>

                        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Watermark Style
                            </label>
                            <select
                              value={pdfDraft.watermarkMode || 'both'}
                              onChange={(e) =>
                                setPdfDraft({
                                  ...pdfDraft,
                                  watermarkMode: e.target.value as PdfBrandingConfig['watermarkMode'],
                                })
                              }
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            >
                              <option value="both">Logo Image + Text</option>
                              <option value="logo">Logo Image Only</option>
                              <option value="text">Text Only</option>
                              <option value="none">No Watermark</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Watermark Text
                            </label>
                            <input
                              type="text"
                              maxLength={100}
                              value={pdfDraft.watermarkText ?? pdfDraft.brandName}
                              onChange={(e) =>
                                setPdfDraft({ ...pdfDraft, watermarkText: e.target.value })
                              }
                              placeholder="e.g. LEARN WITH TG"
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Watermark Color
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-fA-F]{3,8}$/.test(pdfDraft.watermarkColor || '')
                                    ? pdfDraft.watermarkColor
                                    : pdfDraft.accentColor || '#6B1224'
                                }
                                onChange={(e) =>
                                  setPdfDraft({ ...pdfDraft, watermarkColor: e.target.value })
                                }
                                className="h-10 w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]"
                              />
                              {['#6B1224', '#065f46', '#dc2626', '#6d28d9', '#6E5A5E', '#b45309'].map(
                                (hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    onClick={() =>
                                      setPdfDraft({ ...pdfDraft, watermarkColor: hex })
                                    }
                                    className={`h-7 w-7 rounded-lg border-2 ${
                                      pdfDraft.watermarkColor === hex
                                        ? 'border-[var(--yellow)] scale-110'
                                        : 'border-slate-300 dark:border-[var(--dark-line)]'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                    aria-label={`Select watermark color ${hex}`}
                                  />
                                )
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Watermark Opacity ({Math.round((pdfDraft.watermarkOpacity ?? 0.08) * 100)}%)
                            </label>
                            <div className="flex h-10 items-center gap-3">
                              <input
                                type="range"
                                min={0.03}
                                max={0.3}
                                step={0.01}
                                value={pdfDraft.watermarkOpacity ?? 0.08}
                                onChange={(e) =>
                                  setPdfDraft({
                                    ...pdfDraft,
                                    watermarkOpacity: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-[var(--navy)] dark:accent-[var(--yellow)]"
                              />
                            </div>
                          </div>

                          <div className="md:col-span-2">
                            <label className="mb-1.5 block text-xs font-semibold">
                              Dedicated Watermark Logo Image (optional — leaves Main PDF Logo if blank)
                            </label>
                            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--navy)]/40 bg-white px-4 text-xs font-bold text-[var(--navy)] hover:bg-slate-100 dark:border-[var(--yellow)]/40 dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]">
                                <Upload className="h-4 w-4" />
                                <span>{wmLogoBusy ? 'Resizing…' : 'Upload Watermark Logo'}</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                  disabled={wmLogoBusy}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleWatermarkLogoUpload(f);
                                    e.target.value = '';
                                  }}
                                  className="sr-only"
                                />
                              </label>
                              <input
                                type="text"
                                value={pdfDraft.watermarkLogoUrl || ''}
                                onChange={(e) =>
                                  setPdfDraft({
                                    ...pdfDraft,
                                    watermarkLogoUrl: e.target.value,
                                    watermarkLogoDataUrl: '',
                                  })
                                }
                                placeholder="Or paste Watermark Image URL (leave blank to reuse Main Logo)"
                                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                              />
                              {(pdfDraft.watermarkLogoDataUrl || pdfDraft.watermarkLogoUrl) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPdfDraft({
                                      ...pdfDraft,
                                      watermarkLogoUrl: '',
                                      watermarkLogoDataUrl: '',
                                    })
                                  }
                                  className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)]"
                                >
                                  Use Main Logo
                                </button>
                              )}
                            </div>
                            {pdfDraft.watermarkLogoDataUrl && (
                              <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                Custom watermark logo image attached!
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end md:col-span-2">
                        <button
                          type="submit"
                          disabled={pdfBrandSaving}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--navy)] px-5 text-sm font-bold text-white hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{pdfBrandSaving ? 'Saving…' : 'Save PDF Branding'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {section === 'sitesettings' && isSuperAdmin && settingsTab === 'social' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[var(--dark-line)]">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          Social Media Channel Links & Visit Welcome Popup
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                          Set your YouTube, Telegram, Instagram, WhatsApp & other channel URLs for the Footer and automatic Visit Notification Popup. Leave optional URLs blank to hide them.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewCommunityPopup(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[var(--navy)] hover:bg-slate-100 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview Popup</span>
                      </button>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setCommunitySaving(true);
                        try {
                          await saveCommunityConfigDoc(communityDraft);
                          showToast('Social Media Links & Welcome Popup saved to Firebase!');
                        } catch (err) {
                          showToast(
                            err instanceof Error ? err.message : 'Failed to save community settings.'
                          );
                        } finally {
                          setCommunitySaving(false);
                        }
                      }}
                      className="mt-4 space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            YouTube Channel Link (Must)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.youtubeUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, youtubeUrl: e.target.value })
                            }
                            placeholder="https://www.youtube.com/@LearnWith-TG"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            Telegram Channel / Group Link (Must)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.telegramUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, telegramUrl: e.target.value })
                            }
                            placeholder="https://t.me/learnwithtg"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            Instagram Profile Link (Must)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.instagramUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, instagramUrl: e.target.value })
                            }
                            placeholder="https://www.instagram.com/learnwithtg"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            WhatsApp Channel / Group Link (Must)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.whatsappUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, whatsappUrl: e.target.value })
                            }
                            placeholder="https://whatsapp.com/channel/..."
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            Facebook Page Link (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.facebookUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, facebookUrl: e.target.value })
                            }
                            placeholder="https://www.facebook.com/learnwithtg"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            X / Twitter or Other Social Link (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={512}
                            value={communityDraft.twitterUrl}
                            onChange={(e) =>
                              setCommunityDraft({ ...communityDraft, twitterUrl: e.target.value })
                            }
                            placeholder="https://x.com/learnwithtg"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                        <label className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
                          <input
                            type="checkbox"
                            checked={communityDraft.popupEnabled}
                            onChange={(e) =>
                              setCommunityDraft({
                                ...communityDraft,
                                popupEnabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-[var(--navy)]"
                          />
                          <span>
                            Show Welcome Notification & Social Media Popup automatically on website visit
                          </span>
                        </label>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Popup Heading Title
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={160}
                              value={communityDraft.popupTitle}
                              onChange={(e) =>
                                setCommunityDraft({
                                  ...communityDraft,
                                  popupTitle: e.target.value,
                                })
                              }
                              placeholder="Welcome to LEARN WITH TG!"
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold">
                              Popup Subtitle
                            </label>
                            <input
                              type="text"
                              maxLength={300}
                              value={communityDraft.popupSubtitle}
                              onChange={(e) =>
                                setCommunityDraft({
                                  ...communityDraft,
                                  popupSubtitle: e.target.value,
                                })
                              }
                              placeholder="Join our official channels for daily PDFs, free classes & alerts."
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold">
                              Highlight Notice inside Popup
                            </label>
                            <textarea
                              rows={2}
                              maxLength={600}
                              value={communityDraft.popupHighlight}
                              onChange={(e) =>
                                setCommunityDraft({
                                  ...communityDraft,
                                  popupHighlight: e.target.value,
                                })
                              }
                              placeholder="Important announcement shown at top of the visit popup…"
                              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setCommunityDraft({ ...DEFAULT_SITE_COMMUNITY })}
                          className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]"
                        >
                          Reset Defaults
                        </button>
                        <button
                          type="submit"
                          disabled={communitySaving}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--navy)] px-5 text-sm font-bold text-white hover:bg-[var(--navy-soft)] disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {communitySaving ? 'Saving…' : 'Save Social Links & Popup'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {section === 'sitesettings' && isSuperAdmin && settingsTab === 'catalog' && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 shadow-sm dark:border-amber-700/50 dark:bg-amber-950/20">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                          <Database className="h-3.5 w-3.5" />
                          <span>Super Admin Only</span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                          Sync Starter Data to Firestore
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                          Resets and writes starter questions, default quizzes/mock tests, courses, and catalog rows to Firestore. Existing items with matching IDs will be overwritten.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSyncConfirmText('');
                          setSyncConfirmModalOpen(true);
                        }}
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-bold text-white hover:bg-amber-700"
                      >
                        <Database className="h-4 w-4" />
                        <span>Sync Starter Data</span>
                      </button>
                    </div>
                  </div>
                )}

                {(section !== 'sitesettings' || settingsTab === 'catalog') && (
                  <>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                        <StatusFilter
                          value={statusFilter}
                          onChange={(v) => { setStatusFilter(v); setPage(1); }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const blank: GenericRow = { id: `${section}_${Date.now()}`, pub: true };
                          cols.forEach((c) => {
                            blank[c.key] = '';
                          });
                          setCatalogModal({ mode: 'add', kind: section, row: blank });
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{CATALOG_ADD_LABELS[section]}</span>
                      </button>
                    </div>

                    {slice.length === 0 ? (
                      <EmptyState onReset={resetFilters} />
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                            <tr>
                              {cols.map((c) => (
                                <th key={c.key} className="px-4 py-3">{c.label}</th>
                              ))}
                              <th className="px-4 py-3">Last updated</th>
                              <th className="px-4 py-3">{t.common.status}</th>
                              <th className="px-4 py-3 text-right">{t.common.actions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                            {slice.map((row) => (
                              <tr key={row.id}>
                                {cols.map((c) => (
                                  <td key={c.key} className="max-w-xs truncate px-4 py-3 text-slate-800 dark:text-slate-100">
                                    {String(row[c.key] ?? '')}
                                  </td>
                                ))}
                                <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                                  {row.updatedAt || '—'}
                                </td>
                                <td className="px-4 py-3">
                                  <PublishToggleButton
                                    published={Boolean(row.pub)}
                                    onToggle={() =>
                                      void saveCatalogRowDoc(
                                        section,
                                        { ...row, pub: !row.pub },
                                        row.pub ? 'unpublish' : 'publish'
                                      )
                                    }
                                  />
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <ActionButtons
                                    onEdit={() => setCatalogModal({ mode: 'edit', kind: section, row: { ...row } })}
                                    onDelete={() =>
                                      setDeleteTarget({
                                        kind: section,
                                        id: row.id,
                                        label: String(row[cols[0].key] || row.id),
                                      })
                                    }
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
                  </>
                )}
              </div>
            );
          })()}

          {/* 14. REPORTS */}
          {section === 'reports' && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(genericRows);
            return (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                    <StatusFilter
                      value={statusFilter}
                      onChange={(v) => { setStatusFilter(v); setPage(1); }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReportModal({
                        mode: 'add',
                        row: { id: `rp_${Date.now()}`, name: '', period: 'Nov 2026', status: 'Ready', pub: true },
                      })
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-sm font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Report</span>
                  </button>
                </div>

                {slice.length === 0 ? (
                  <EmptyState onReset={resetFilters} />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Report Name</th>
                          <th className="px-4 py-3">Period</th>
                          <th className="px-4 py-3">Report State</th>
                          <th className="px-4 py-3">Last updated</th>
                          <th className="px-4 py-3">{t.common.status}</th>
                          <th className="px-4 py-3 text-right">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((row) => (
                          <tr key={row.id}>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{String(row.name || '')}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{String(row.period || '')}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-[var(--dark-muted)]">{String(row.status || '')}</td>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
                              {row.updatedAt || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <PublishToggleButton
                                published={Boolean(row.pub)}
                                onToggle={() =>
                                  void saveReportDoc(
                                    { ...row, pub: !row.pub },
                                    row.pub ? 'unpublish' : 'publish'
                                  )
                                }
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ActionButtons
                                onEdit={() => setReportModal({ mode: 'edit', row: { ...row } })}
                                onDelete={() =>
                                  setDeleteTarget({ kind: 'reports', id: row.id, label: String(row.name || row.id) })
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}

          {/* 15. ACTIVITY LOGS (SUPER ADMIN ONLY) */}
          {section === 'logs' && isSuperAdmin && (() => {
            const { slice, totalPages, safePage, totalCount } = paginate(genericRows);
            return (
              <div className="space-y-4">
                <SearchBar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} />
                {slice.length === 0 ? (
                  <EmptyState
                    title="No activity logs yet"
                    subtitle="Every admin create, update, publish, or delete records an append-only audit entry here."
                    onReset={resetFilters}
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)]">
                        <tr>
                          <th className="px-4 py-3">Timestamp (Server)</th>
                          <th className="px-4 py-3">Admin</th>
                          <th className="px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[var(--dark-line)]">
                        {slice.map((row) => (
                          <tr key={row.id}>
                            <td className="px-4 py-3 font-mono-num text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                              {String(row.time || '')}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                              {String(row.who || '')}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                              {String(row.act || '')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <PaginationBar page={safePage} totalPages={totalPages} totalCount={totalCount} onPageChange={setPage} />
              </div>
            );
          })()}
          </div>
        </div>
      </div>

      {/* -------------------- MODALS -------------------- */}

      {/* Delete Modal */}
      {deleteTarget && (() => {
        const supportsUnpublishInstead =
          deleteTarget.kind === 'qb' ||
          deleteTarget.kind === 'quizzes' ||
          deleteTarget.kind === 'mocks' ||
          deleteTarget.kind === 'atlas' ||
          deleteTarget.kind === 'courses' ||
          deleteTarget.kind === 'videos';
        return (
          <ModalShell title={t.admin.deleteConfirmTitle} onClose={() => setDeleteTarget(null)}>
            <p className="text-sm text-slate-600 dark:text-[var(--dark-muted)]">
              This permanently removes the entry from Firebase Firestore.
              {supportsUnpublishInstead && deleteTarget.isPublished !== false
                ? ' If you only want to hide it from students, you can unpublish it instead.'
                : ''}
            </p>
            <p className="mt-2 rounded-lg bg-slate-100 p-2.5 text-xs font-semibold text-slate-800 dark:bg-[var(--dark-soft)] dark:text-slate-200">
              {deleteTarget.label}
            </p>
            {supportsUnpublishInstead && deleteTarget.isPublished === false && (
              <p className="mt-2 text-xs font-medium text-slate-500 dark:text-[var(--dark-muted)]">
                This item is already unpublished (Draft).
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-[var(--dark-line)] dark:text-slate-200"
              >
                {t.common.cancel}
              </button>
              {supportsUnpublishInstead && deleteTarget.isPublished !== false && (
                <button
                  type="button"
                  disabled={savingBusy}
                  onClick={() => void unpublishInsteadOfDelete()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60"
                >
                  <EyeOff className="h-4 w-4" />
                  <span>Unpublish instead</span>
                </button>
              )}
              <button
                type="button"
                disabled={savingBusy}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {savingBusy ? 'Deleting…' : t.common.delete}
              </button>
            </div>
          </ModalShell>
        );
      })()}

      {/* Question Bank Modal */}
      {qbModal && (
        <ModalShell
          title={qbModal.mode === 'add' ? t.admin.addQuestion : t.admin.editQuestion}
          onClose={() => setQbModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qbModal.item.question.trim()) return;
              setSavingBusy(true);
              try {
                await saveQuestionDoc(
                  qbModal.item,
                  qbModal.mode === 'add' ? 'create' : 'update'
                );
                setQbModal(null);
                showToast('Question saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Subject</label>
                <select
                  value={qbModal.item.subjectKey}
                  onChange={(e) => {
                    const key = e.target.value;
                    setQbModal({
                      ...qbModal,
                      item: {
                        ...qbModal.item,
                        subjectKey: key,
                        subjectName: getSubjectLabel(key),
                      },
                    });
                  }}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  {subjectOptions.map((sub) => (
                    <option key={sub.key} value={sub.key}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Language</label>
                <select
                  value={qbModal.item.language || 'English'}
                  onChange={(e) =>
                    setQbModal({
                      ...qbModal,
                      item: {
                        ...qbModal.item,
                        language: e.target.value as QuestionLanguage,
                      },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  <option value="English">English</option>
                  <option value="Bengali">Bengali</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Question</label>
              <textarea
                rows={2}
                required
                value={qbModal.item.question}
                onChange={(e) =>
                  setQbModal({ ...qbModal, item: { ...qbModal.item, question: e.target.value } })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {qbModal.item.options.map((opt, idx) => (
                <div key={idx}>
                  <label className="mb-0.5 block text-[11px] font-semibold">
                    Option {String.fromCharCode(65 + idx)}
                  </label>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const nextOpts = [...qbModal.item.options];
                      nextOpts[idx] = e.target.value;
                      setQbModal({ ...qbModal, item: { ...qbModal.item, options: nextOpts } });
                    }}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Correct Option</label>
                <select
                  value={qbModal.item.correctIndex}
                  onChange={(e) =>
                    setQbModal({
                      ...qbModal,
                      item: { ...qbModal.item, correctIndex: Number(e.target.value) },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={qbModal.item.published}
                    onChange={(e) =>
                      setQbModal({
                        ...qbModal,
                        item: { ...qbModal.item, published: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[var(--navy)]"
                  />
                  <span>{t.common.published}</span>
                </label>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Explanation</label>
              <input
                type="text"
                value={qbModal.item.explanation}
                onChange={(e) =>
                  setQbModal({
                    ...qbModal,
                    item: { ...qbModal.item, explanation: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQbModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Bulk Paste MCQs Studio (Split-Pane Publisher) */}
      {bulkQbModal && (
        <ModalShell
          title="Bulk MCQ Publisher"
          subtitle={`${parsedQbBulk.items.length} MCQs · ${getSubjectLabel(
            bulkQbModal.subjectKey
          )} · ${bulkQbModal.language}`}
          onClose={() => {
            setNewBoxTarget(null);
            setNewSubTarget(null);
            setBulkQbModal(null);
          }}
          maxWidthClass="max-w-6xl"
          flushBody
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!parsedQbBulk.items.length) return;
              if (
                bulkQbModal.destinationMode === 'new_test' &&
                bulkQbModal.newTestName.trim().length < 2
              ) {
                showToast('Please enter a name (min 2 characters) for the new Quiz / Mock Test.');
                return;
              }
              if (
                bulkQbModal.destinationMode === 'existing_test' &&
                !bulkQbModal.targetTestId
              ) {
                showToast('Please choose an existing Quiz or Mock Test.');
                return;
              }

              setSavingBusy(true);
              try {
                const now = Date.now();
                const subjectName = getSubjectLabel(bulkQbModal.subjectKey);
                const docsToSave: QuestionItem[] = parsedQbBulk.items.map((item, idx) => ({
                  id: `q_${now}_${idx}`,
                  subjectKey: bulkQbModal.subjectKey,
                  subjectName,
                  language: bulkQbModal.language,
                  question: item.question,
                  options: item.options,
                  correctIndex:
                    bulkQbModal.correctOverrides[idx] !== undefined
                      ? bulkQbModal.correctOverrides[idx]
                      : item.correctIndex,
                  explanation: item.explanation,
                  published: bulkQbModal.published,
                }));
                const savedIds = await saveQuestionsBatchDoc(docsToSave);

                if (bulkQbModal.destinationMode === 'existing_test') {
                  const target = state.tests.find((tItem) => tItem.id === bulkQbModal.targetTestId);
                  if (target) {
                    const mergedIds = Array.from(new Set([...(target.questionIds || []), ...savedIds]));
                    const mergedSubjects = Array.from(
                      new Set([...(target.subjectKeys || ['gk']), bulkQbModal.subjectKey])
                    );
                    await saveTestDoc(
                      {
                        ...target,
                        subjectKeys: mergedSubjects,
                        questionIds: mergedIds,
                        questionCount: Math.max(target.questionCount || 0, mergedIds.length),
                      },
                      'update'
                    );
                    showToast(`Added ${savedIds.length} MCQs to "${target.name}"!`);
                  } else {
                    showToast(`Imported ${savedIds.length} questions to Question Bank!`);
                  }
                } else if (bulkQbModal.destinationMode === 'new_test') {
                  const qCount = savedIds.length;
                  const newType = bulkQbModal.newTestType;
                  const autoMinutes =
                    newType === 'Daily Quiz'
                      ? Math.max(5, Math.min(360, Math.ceil(qCount * 0.6)))
                      : Math.max(10, Math.min(360, Math.ceil(qCount * 0.8)));
                  await saveTestDoc(
                    {
                      id: `tst_${Date.now()}`,
                      type: newType,
                      name: bulkQbModal.newTestName.trim().slice(0, 120),
                      subjectKeys: [bulkQbModal.subjectKey],
                      examIds: bulkQbModal.newTestExamIds,
                      questionIds: savedIds,
                      questionCount: qCount,
                      minutes: autoMinutes,
                      negativeMarking: newType === 'Daily Quiz' ? 0 : 0.25,
                      shuffle: newType === 'Daily Quiz',
                      note: '',
                      published: bulkQbModal.published,
                    },
                    'create'
                  );
                  showToast(
                    `Created "${bulkQbModal.newTestName.trim()}" (${newType}) with ${savedIds.length} MCQs!`
                  );
                } else {
                  showToast(`Imported ${savedIds.length} questions to Question Bank!`);
                }

                setNewBoxTarget(null);
                setNewSubTarget(null);
                setBulkQbModal(null);
              } finally {
                setSavingBusy(false);
              }
            }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
              {/* Left Inspector Sidebar */}
              <div className="divide-y divide-slate-200/80 overflow-y-auto border-b border-slate-200 bg-slate-50/75 p-4 sm:p-5 lg:col-span-4 lg:border-r lg:border-b-0 dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                {/* 1. Where to Publish */}
                <div className="space-y-3 pb-4">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    1. Where to Publish
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-[var(--dark-soft)]">
                    {(
                      [
                        { id: 'bank_only', label: 'Bank Only' },
                        { id: 'existing_test', label: 'Existing Test' },
                        { id: 'new_test', label: 'New Quiz' },
                      ] as const
                    ).map((opt) => {
                      const active = bulkQbModal.destinationMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setBulkQbModal({ ...bulkQbModal, destinationMode: opt.id })
                          }
                          className={`rounded-md px-2 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-white text-[var(--navy)] shadow-xs dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {bulkQbModal.destinationMode === 'existing_test' && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Select Target Quiz / Mock Test
                      </label>
                      <select
                        value={bulkQbModal.targetTestId}
                        onChange={(e) =>
                          setBulkQbModal({ ...bulkQbModal, targetTestId: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                      >
                        {state.tests.length === 0 ? (
                          <option value="">No tests created yet</option>
                        ) : (
                          state.tests.map((tst) => (
                            <option key={tst.id} value={tst.id}>
                              [{tst.type}] {tst.name} ({(tst.questionIds || []).length} Qs)
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}

                  {bulkQbModal.destinationMode === 'new_test' && (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          New Quiz / Test Name
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={bulkQbModal.newTestName}
                          onChange={(e) =>
                            setBulkQbModal({ ...bulkQbModal, newTestName: e.target.value })
                          }
                          placeholder="e.g. WBP Constable GK Set 1"
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Section Type
                        </label>
                        <select
                          value={bulkQbModal.newTestType}
                          onChange={(e) =>
                            setBulkQbModal({
                              ...bulkQbModal,
                              newTestType: e.target.value as TestDefinition['type'],
                            })
                          }
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                        >
                          <option value="Daily Quiz">Daily Quiz</option>
                          <option value="Mock Test">Mock Test</option>
                          <option value="Sectional Test">Sectional Test</option>
                          <option value="Previous-Year Paper">Previous-Year Paper</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Exam Box (Police, SSC, WBCS…)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Select Exam Box"
                            value=""
                            onChange={(e) => {
                              const eid = e.target.value;
                              if (!eid) return;
                              if (!bulkQbModal.newTestExamIds.includes(eid)) {
                                setBulkQbModal({
                                  ...bulkQbModal,
                                  newTestExamIds: [...bulkQbModal.newTestExamIds, eid],
                                });
                              }
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                          >
                            <option value="">Select Exam Box…</option>
                            {examCategories.map((ex) => (
                              <option key={ex.id} value={ex.id}>
                                {ex.name} ({ex.group})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setNewBoxName('');
                              setNewBoxDesc('');
                              setNewBoxGroup('State & WB');
                              setNewBoxTarget((prev) => (prev === 'qb' ? null : 'qb'));
                            }}
                            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[var(--navy)] bg-white px-2.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--yellow)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>New Box</span>
                          </button>
                        </div>

                        {bulkQbModal.newTestExamIds.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {bulkQbModal.newTestExamIds.map((eid) => {
                              const label = examCategories.find((x) => x.id === eid)?.name || eid;
                              return (
                                <button
                                  key={eid}
                                  type="button"
                                  onClick={() =>
                                    setBulkQbModal({
                                      ...bulkQbModal,
                                      newTestExamIds: bulkQbModal.newTestExamIds.filter(
                                        (x) => x !== eid
                                      ),
                                    })
                                  }
                                  title={`Remove ${label}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-[var(--navy)]/25 bg-[var(--navy)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--navy)] hover:bg-rose-50 hover:text-rose-700 dark:border-[var(--yellow)]/30 dark:bg-[var(--yellow)]/15 dark:text-[var(--yellow)]"
                                >
                                  <span>{label}</span>
                                  <X className="h-3 w-3" />
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {newBoxTarget === 'qb' && (
                          <div className="mt-2 space-y-2 border-t border-slate-200 pt-2.5 dark:border-[var(--dark-line)]">
                            <input
                              type="text"
                              value={newBoxName}
                              onChange={(e) => setNewBoxName(e.target.value)}
                              placeholder="New Exam Box Name (e.g. Kolkata Police)"
                              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                            />
                            <div className="flex items-center gap-1.5">
                              <select
                                value={newBoxGroup}
                                onChange={(e) =>
                                  setNewBoxGroup(
                                    e.target.value as 'All India' | 'State & WB' | 'Computer'
                                  )
                                }
                                className="h-8 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                              >
                                <option value="State & WB">State &amp; WB</option>
                                <option value="All India">All India</option>
                                <option value="Computer">Computer</option>
                              </select>
                              <button
                                type="button"
                                disabled={newBoxBusy || newBoxName.trim().length < 2}
                                onClick={async () => {
                                  setNewBoxBusy(true);
                                  try {
                                    const created = await createCustomExamBox({
                                      name: newBoxName,
                                      group: newBoxGroup,
                                      description: newBoxDesc,
                                    });
                                    if (!bulkQbModal.newTestExamIds.includes(created.id)) {
                                      setBulkQbModal({
                                        ...bulkQbModal,
                                        newTestExamIds: [...bulkQbModal.newTestExamIds, created.id],
                                      });
                                    }
                                    setNewBoxTarget(null);
                                    setNewBoxName('');
                                    showToast(`Created exam box "${created.name}" & selected it!`);
                                  } finally {
                                    setNewBoxBusy(false);
                                  }
                                }}
                                className="h-8 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {newBoxBusy ? 'Saving…' : 'Create'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setNewBoxTarget(null)}
                                className="h-8 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-600 dark:border-[var(--dark-line)] dark:text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Subject, Language & Status */}
                <div className="space-y-3 pt-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                        Subject
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setNewSubName('');
                          setNewSubTarget((prev) => (prev === 'qb' ? null : 'qb'));
                        }}
                        className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>New Subject</span>
                      </button>
                    </div>
                    <select
                      value={bulkQbModal.subjectKey}
                      onChange={(e) =>
                        setBulkQbModal({
                          ...bulkQbModal,
                          subjectKey: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                    >
                      {subjectOptions.map((sub) => (
                        <option key={sub.key} value={sub.key}>
                          {sub.name}
                        </option>
                      ))}
                    </select>

                    {newSubTarget === 'qb' && (
                      <div className="mt-2 flex items-center gap-1.5 border-t border-slate-200 pt-2 dark:border-[var(--dark-line)]">
                        <input
                          type="text"
                          value={newSubName}
                          onChange={(e) => setNewSubName(e.target.value)}
                          placeholder="e.g. Biology, Bengali Grammar"
                          className="h-8 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={newSubBusy || newSubName.trim().length < 2}
                          onClick={async () => {
                            setNewSubBusy(true);
                            try {
                              const created = await createCustomSubject({ name: newSubName });
                              setBulkQbModal({
                                ...bulkQbModal,
                                subjectKey: created.key,
                              });
                              setNewSubTarget(null);
                              setNewSubName('');
                              showToast(`Added subject "${created.name}" & selected it!`);
                            } finally {
                              setNewSubBusy(false);
                            }
                          }}
                          className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {newSubBusy ? 'Adding…' : 'Add'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewSubTarget(null)}
                          className="h-8 shrink-0 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-600 dark:border-[var(--dark-line)] dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                      Language
                    </label>
                    <select
                      value={bulkQbModal.language}
                      onChange={(e) =>
                        setBulkQbModal({
                          ...bulkQbModal,
                          language: e.target.value as QuestionLanguage,
                        })
                      }
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                    >
                      <option value="English">English</option>
                      <option value="Bengali">Bengali</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <span>Publish immediately on website</span>
                    <input
                      type="checkbox"
                      checked={bulkQbModal.published}
                      onChange={(e) =>
                        setBulkQbModal({ ...bulkQbModal, published: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--navy)]"
                    />
                  </label>
                </div>
              </div>

              {/* Right Full-Height Dual Editor + Live Preview */}
              <div className="flex min-h-0 flex-col overflow-hidden bg-white lg:col-span-8 dark:bg-[var(--dark-surface)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-[var(--dark-line)]">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Paste formatted questions on the left · Preview updates automatically
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setBulkQbModal({
                          ...bulkQbModal,
                          rawText: SAMPLE_BULK_MCQ_TEXT,
                          correctOverrides: {},
                        })
                      }
                      className="rounded-md border border-emerald-600/35 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      Load Sample
                    </button>
                    {bulkQbModal.rawText && (
                      <button
                        type="button"
                        onClick={() =>
                          setBulkQbModal({ ...bulkQbModal, rawText: '', correctOverrides: {} })
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-slate-300 dark:hover:bg-[var(--dark-soft)]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-hidden">
                  <BulkMcqStudioEditor
                    rawText={bulkQbModal.rawText}
                    onChangeRawText={(rawText) =>
                      setBulkQbModal({ ...bulkQbModal, rawText, correctOverrides: {} })
                    }
                    parsed={parsedQbBulk}
                    correctOverrides={bulkQbModal.correctOverrides}
                    onSelectCorrect={(qIdx, optIdx) =>
                      setBulkQbModal({
                        ...bulkQbModal,
                        correctOverrides: { ...bulkQbModal.correctOverrides, [qIdx]: optIdx },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Pinned Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <div className="font-mono-num text-xs font-medium text-slate-600 dark:text-[var(--dark-muted)]">
                {parsedQbBulk.items.length} question{parsedQbBulk.items.length === 1 ? '' : 's'} ready
                {bulkQbModal.destinationMode === 'new_test' &&
                  ` · New ${bulkQbModal.newTestType}`}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewBoxTarget(null);
                    setNewSubTarget(null);
                    setBulkQbModal(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-slate-200"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingBusy || parsedQbBulk.items.length === 0}
                  className="rounded-lg bg-[var(--navy)] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                >
                  {savingBusy
                    ? 'Saving…'
                    : bulkQbModal.destinationMode === 'new_test'
                      ? `Publish ${parsedQbBulk.items.length} MCQs as ${bulkQbModal.newTestType}`
                      : bulkQbModal.destinationMode === 'existing_test'
                        ? `Add ${parsedQbBulk.items.length} MCQs to Test`
                        : `Import ${parsedQbBulk.items.length} Question${
                            parsedQbBulk.items.length === 1 ? '' : 's'
                          }`}
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Split-Pane Quiz & Mock Test Studio */}
      {testModal && (() => {
        const linkedPlusParsedCount =
          (testModal.item.questionIds || []).length + parsedTestBulk.items.length;
        const autoQCount =
          linkedPlusParsedCount > 0
            ? linkedPlusParsedCount
            : testModal.item.type === 'Daily Quiz'
              ? 10
              : testModal.item.type === 'Mock Test'
                ? 50
                : 20;
        const modalQCount = Math.max(
          1,
          testModal.timingEdited
            ? testModal.item.questionCount ?? autoQCount
            : linkedPlusParsedCount > 0
              ? linkedPlusParsedCount
              : testModal.item.questionCount ?? autoQCount
        );
        const suggestedMinutes =
          testModal.item.type === 'Daily Quiz'
            ? Math.max(5, Math.min(360, Math.ceil(modalQCount * 0.6)))
            : Math.max(10, Math.min(360, Math.ceil(modalQCount * 0.8)));
        const modalMinutes = Math.max(
          1,
          testModal.timingEdited
            ? Number(testModal.item.minutes) || suggestedMinutes
            : linkedPlusParsedCount > 0
              ? suggestedMinutes
              : Number(testModal.item.minutes) || suggestedMinutes
        );
        const modalSecondsPerQ = (modalMinutes * 60) / modalQCount;
        const minRecommendedMinutes = Math.ceil((modalQCount * 30) / 60);
        const advOpen = Boolean(
          testModal.showAdvanced ||
            (testModal.mode === 'edit' && (testModal.item.isMegaMock || testModal.item.scheduledAt))
        );

        return (
          <ModalShell
            title={
              testModal.mode === 'add'
                ? 'Quiz & Mock Test Studio'
                : 'Edit Quiz / Mock Test'
            }
            subtitle={`${modalQCount} Qs · ${modalMinutes} min · ${getSubjectLabel(
              testModal.bulkSubjectKey
            )} · ${testModal.bulkLanguage}`}
            onClose={() => {
              setNewBoxTarget(null);
              setNewSubTarget(null);
              setTestModal(null);
            }}
            maxWidthClass="max-w-6xl"
            flushBody
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!testModal.item.name.trim()) return;
                setSavingBusy(true);
                try {
                  let newlySavedIds: string[] = [];
                  if (parsedTestBulk.items.length > 0) {
                    const now = Date.now();
                    const subjectName = getSubjectLabel(testModal.bulkSubjectKey);
                    const docsToSave: QuestionItem[] = parsedTestBulk.items.map((item, idx) => ({
                      id: `q_${now}_${idx}`,
                      subjectKey: testModal.bulkSubjectKey,
                      subjectName,
                      language: testModal.bulkLanguage,
                      question: item.question,
                      options: item.options,
                      correctIndex:
                        testModal.correctOverrides[idx] !== undefined
                          ? testModal.correctOverrides[idx]
                          : item.correctIndex,
                      explanation: item.explanation,
                      published: testModal.item.published !== false,
                    }));
                    newlySavedIds = await saveQuestionsBatchDoc(docsToSave);
                  }

                  const existingIds = testModal.item.questionIds || [];
                  const mergedIds = Array.from(new Set([...existingIds, ...newlySavedIds]));
                  const mergedSubjects = Array.from(
                    new Set(
                      newlySavedIds.length > 0
                        ? [...testModal.item.subjectKeys, testModal.bulkSubjectKey]
                        : testModal.item.subjectKeys.length
                          ? testModal.item.subjectKeys
                          : [testModal.bulkSubjectKey]
                    )
                  );

                  const finalQCount =
                    !testModal.timingEdited && mergedIds.length > 0
                      ? mergedIds.length
                      : testModal.item.questionCount ?? (mergedIds.length || modalQCount);
                  const finalMinutes =
                    !testModal.timingEdited && mergedIds.length > 0
                      ? testModal.item.type === 'Daily Quiz'
                        ? Math.max(5, Math.min(360, Math.ceil(finalQCount * 0.6)))
                        : Math.max(10, Math.min(360, Math.ceil(finalQCount * 0.8)))
                      : modalMinutes;

                  await saveTestDoc(
                    {
                      ...testModal.item,
                      questionCount: finalQCount,
                      minutes: finalMinutes,
                      subjectKeys: mergedSubjects.length ? mergedSubjects : [testModal.bulkSubjectKey || 'gk'],
                      questionIds: mergedIds,
                    },
                    testModal.mode === 'add' ? 'create' : 'update'
                  );
                  setNewBoxTarget(null);
                  setNewSubTarget(null);
                  setTestModal(null);
                  showToast(
                    newlySavedIds.length > 0
                      ? `Published "${testModal.item.name.trim()}" with ${newlySavedIds.length} MCQ(s)!`
                      : 'Test saved to Firebase!'
                  );
                } finally {
                  setSavingBusy(false);
                }
              }}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
                {/* Left Setup Inspector Rail */}
                <div className="divide-y divide-slate-200/80 overflow-y-auto border-b border-slate-200 bg-slate-50/75 p-4 sm:p-5 lg:col-span-4 lg:border-r lg:border-b-0 dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                  {/* Block 1: 3-Field Core Setup */}
                  <div className="space-y-3 pb-4">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                        1. Quiz / Test Name
                      </label>
                      <input
                        type="text"
                        required
                        value={testModal.item.name}
                        onChange={(e) =>
                          setTestModal({
                            ...testModal,
                            item: { ...testModal.item, name: e.target.value },
                          })
                        }
                        placeholder="e.g. WBCS History Practice Set 1"
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                        2. Where to Publish
                      </label>
                      <select
                        value={testModal.item.type}
                        onChange={(e) => {
                          const nextType = e.target.value as TestDefinition['type'];
                          setTestModal({
                            ...testModal,
                            item: {
                              ...testModal.item,
                              type: nextType,
                              ...(testModal.mode === 'add' && !testModal.timingEdited
                                ? nextType === 'Daily Quiz'
                                  ? {
                                      questionCount: 10,
                                      minutes: 5,
                                      negativeMarking: 0,
                                      shuffle: true,
                                    }
                                  : nextType === 'Mock Test'
                                    ? {
                                        questionCount: 50,
                                        minutes: 40,
                                        negativeMarking: 0.25,
                                        shuffle: false,
                                      }
                                    : {
                                        questionCount: 20,
                                        minutes: 15,
                                        negativeMarking: 0.25,
                                      }
                                : {}),
                            },
                          });
                        }}
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-900 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                      >
                        <option value="Daily Quiz">Daily Quiz</option>
                        <option value="Mock Test">Mock Test</option>
                        <option value="Sectional Test">Sectional Test</option>
                        <option value="Previous-Year Paper">Previous-Year Paper</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                        3. Exam Box (Police, SSC, WBCS…)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Assign Exam Box"
                          value=""
                          onChange={(e) => {
                            const eid = e.target.value;
                            if (!eid) return;
                            const prev = testModal.item.examIds || [];
                            if (!prev.includes(eid)) {
                              setTestModal({
                                ...testModal,
                                item: { ...testModal.item, examIds: [...prev, eid] },
                              });
                            }
                          }}
                          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                        >
                          <option value="">Select Exam Box…</option>
                          {examCategories.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.name} ({ex.group})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setNewBoxName('');
                            setNewBoxDesc('');
                            setNewBoxGroup('State & WB');
                            setNewBoxTarget((prev) => (prev === 'test' ? null : 'test'));
                          }}
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[var(--navy)] bg-white px-2.5 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--yellow)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>New Box</span>
                        </button>
                      </div>

                      {(testModal.item.examIds || []).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(testModal.item.examIds || []).map((eid) => {
                            const label = examCategories.find((x) => x.id === eid)?.name || eid;
                            return (
                              <button
                                key={eid}
                                type="button"
                                onClick={() =>
                                  setTestModal({
                                    ...testModal,
                                    item: {
                                      ...testModal.item,
                                      examIds: (testModal.item.examIds || []).filter(
                                        (id) => id !== eid
                                      ),
                                    },
                                  })
                                }
                                title={`Remove ${label}`}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--navy)]/25 bg-[var(--navy)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--navy)] hover:bg-rose-50 hover:text-rose-700 dark:border-[var(--yellow)]/30 dark:bg-[var(--yellow)]/15 dark:text-[var(--yellow)]"
                              >
                                <span>{label}</span>
                                <X className="h-3 w-3" />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {newBoxTarget === 'test' && (
                        <div className="mt-2 space-y-2 border-t border-slate-200 pt-2.5 dark:border-[var(--dark-line)]">
                          <input
                            type="text"
                            value={newBoxName}
                            onChange={(e) => setNewBoxName(e.target.value)}
                            placeholder="New Exam Box Name (e.g. Kolkata Police)"
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                          />
                          <div className="flex items-center gap-1.5">
                            <select
                              value={newBoxGroup}
                              onChange={(e) =>
                                setNewBoxGroup(
                                  e.target.value as 'All India' | 'State & WB' | 'Computer'
                                )
                              }
                              className="h-8 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                            >
                              <option value="State & WB">State &amp; WB</option>
                              <option value="All India">All India</option>
                              <option value="Computer">Computer</option>
                            </select>
                            <button
                              type="button"
                              disabled={newBoxBusy || newBoxName.trim().length < 2}
                              onClick={async () => {
                                setNewBoxBusy(true);
                                try {
                                  const created = await createCustomExamBox({
                                    name: newBoxName,
                                    group: newBoxGroup,
                                    description: newBoxDesc,
                                  });
                                  const prev = testModal.item.examIds || [];
                                  if (!prev.includes(created.id)) {
                                    setTestModal({
                                      ...testModal,
                                      item: { ...testModal.item, examIds: [...prev, created.id] },
                                    });
                                  }
                                  setNewBoxTarget(null);
                                  setNewBoxName('');
                                  showToast(`Created exam box "${created.name}" & selected it!`);
                                } finally {
                                  setNewBoxBusy(false);
                                }
                              }}
                              className="h-8 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {newBoxBusy ? 'Saving…' : 'Create'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setNewBoxTarget(null)}
                              className="h-8 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-600 dark:border-[var(--dark-line)] dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Block 2: Subject, Language & Live Status */}
                  <div className="space-y-3 py-4">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                          Subject
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setNewSubName('');
                            setNewSubTarget((prev) => (prev === 'test' ? null : 'test'));
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                        >
                          <Plus className="h-3 w-3" />
                          <span>New Subject</span>
                        </button>
                      </div>
                      <select
                        aria-label="Bulk Subject"
                        value={testModal.bulkSubjectKey}
                        onChange={(e) => {
                          const nextSub = e.target.value;
                          setTestModal({
                            ...testModal,
                            bulkSubjectKey: nextSub,
                            item:
                              testModal.mode === 'add' &&
                              (testModal.item.questionIds || []).length === 0
                                ? { ...testModal.item, subjectKeys: [nextSub] }
                                : testModal.item,
                          });
                        }}
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                      >
                        {subjectOptions.map((sub) => (
                          <option key={sub.key} value={sub.key}>
                            {sub.name}
                          </option>
                        ))}
                      </select>

                      {newSubTarget === 'test' && (
                        <div className="mt-2 flex items-center gap-1.5 border-t border-slate-200 pt-2 dark:border-[var(--dark-line)]">
                          <input
                            type="text"
                            value={newSubName}
                            onChange={(e) => setNewSubName(e.target.value)}
                            placeholder="e.g. Biology, Bengali Grammar"
                            className="h-8 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                          />
                          <button
                            type="button"
                            disabled={newSubBusy || newSubName.trim().length < 2}
                            onClick={async () => {
                              setNewSubBusy(true);
                              try {
                                const created = await createCustomSubject({ name: newSubName });
                                setTestModal({
                                  ...testModal,
                                  bulkSubjectKey: created.key,
                                  item: {
                                    ...testModal.item,
                                    subjectKeys: Array.from(
                                      new Set([...(testModal.item.subjectKeys || []), created.key])
                                    ),
                                  },
                                });
                                setNewSubTarget(null);
                                setNewSubName('');
                                showToast(`Added subject "${created.name}" & selected it!`);
                              } finally {
                                setNewSubBusy(false);
                              }
                            }}
                            className="h-8 shrink-0 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {newSubBusy ? 'Adding…' : 'Add'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewSubTarget(null)}
                            className="h-8 shrink-0 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-600 dark:border-[var(--dark-line)] dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                        Language
                      </label>
                      <select
                        aria-label="Bulk MCQ Language"
                        value={testModal.bulkLanguage}
                        onChange={(e) =>
                          setTestModal({
                            ...testModal,
                            bulkLanguage: e.target.value as QuestionLanguage,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                      >
                        <option value="English">English</option>
                        <option value="Bengali">Bengali</option>
                        <option value="Hindi">Hindi</option>
                      </select>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                      <span>{t.common.published}</span>
                      <input
                        type="checkbox"
                        checked={testModal.item.published !== false}
                        onChange={(e) =>
                          setTestModal({
                            ...testModal,
                            item: { ...testModal.item, published: e.target.checked },
                          })
                        }
                        className="h-4 w-4 accent-[var(--navy)]"
                      />
                    </label>
                  </div>

                  {/* Block 3: Collapsible Advanced Settings */}
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => setTestModal({ ...testModal, showAdvanced: !advOpen })}
                      aria-expanded={advOpen}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                        <Sliders className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />
                        <span>Advanced Settings</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] font-semibold text-slate-500 dark:text-[var(--dark-muted)]">
                        <span>
                          {modalQCount}Q · {modalMinutes}m · -{testModal.item.negativeMarking}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${advOpen ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>

                    {advOpen && (
                      <div className="mt-3 space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                              Questions
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={500}
                              value={modalQCount}
                              onChange={(e) =>
                                setTestModal({
                                  ...testModal,
                                  timingEdited: true,
                                  item: {
                                    ...testModal.item,
                                    questionCount: Math.max(
                                      1,
                                      Math.min(500, Number(e.target.value) || 10)
                                    ),
                                  },
                                })
                              }
                              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 font-mono-num text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                              Minutes
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={360}
                              value={modalMinutes}
                              onChange={(e) =>
                                setTestModal({
                                  ...testModal,
                                  timingEdited: true,
                                  item: {
                                    ...testModal.item,
                                    minutes: Math.max(1, Math.min(360, Number(e.target.value) || 5)),
                                  },
                                })
                              }
                              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 font-mono-num text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                              Neg. Mark
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={5}
                              step={0.25}
                              value={testModal.item.negativeMarking}
                              onChange={(e) =>
                                setTestModal({
                                  ...testModal,
                                  item: {
                                    ...testModal.item,
                                    negativeMarking: Number(e.target.value) || 0,
                                  },
                                })
                              }
                              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 font-mono-num text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                            />
                          </div>
                        </div>

                        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                          <span>Shuffle Questions</span>
                          <input
                            type="checkbox"
                            checked={Boolean(testModal.item.shuffle)}
                            onChange={(e) =>
                              setTestModal({
                                ...testModal,
                                item: { ...testModal.item, shuffle: e.target.checked },
                              })
                            }
                            className="h-4 w-4 accent-[var(--navy)]"
                          />
                        </label>

                        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[var(--navy)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]">
                          <span>Mega Live Mock (Home Countdown)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(testModal.item.isMegaMock)}
                            onChange={(e) =>
                              setTestModal({
                                ...testModal,
                                item: { ...testModal.item, isMegaMock: e.target.checked },
                              })
                            }
                            className="h-4 w-4 accent-[var(--navy)]"
                          />
                        </label>

                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                              <CalendarClock className="h-3.5 w-3.5" />
                              <span>Schedule Unlock (Optional)</span>
                            </span>
                            {testModal.item.scheduledAt && (
                              <button
                                type="button"
                                onClick={() =>
                                  setTestModal({
                                    ...testModal,
                                    item: { ...testModal.item, scheduledAt: undefined },
                                  })
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <input
                            type="datetime-local"
                            value={toDatetimeLocalValue(testModal.item.scheduledAt)}
                            onChange={(e) =>
                              setTestModal({
                                ...testModal,
                                item: {
                                  ...testModal.item,
                                  scheduledAt: fromDatetimeLocalValue(e.target.value),
                                },
                              })
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 font-mono-num text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
                          />
                        </div>

                        {modalSecondsPerQ < 30 && (
                          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span>
                              Low time: {Math.round(modalSecondsPerQ)}s/Q. Recommend{' '}
                              {minRecommendedMinutes}+ min.
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Main MCQ Workbench */}
                <div className="flex min-h-0 flex-col overflow-hidden bg-white lg:col-span-8 dark:bg-[var(--dark-surface)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-[var(--dark-line)]">
                    <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[var(--dark-soft)]">
                      <button
                        type="button"
                        onClick={() => setTestModal({ ...testModal, tab: 'bulk' })}
                        className={`rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                          testModal.tab === 'bulk'
                            ? 'bg-white text-[var(--navy)] shadow-xs dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                        }`}
                      >
                        Paste Bulk MCQs ({parsedTestBulk.items.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTestModal({ ...testModal, tab: 'bank' })}
                        className={`rounded-md px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                          testModal.tab === 'bank'
                            ? 'bg-white text-[var(--navy)] shadow-xs dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                        }`}
                      >
                        Question Bank ({(testModal.item.questionIds || []).length})
                      </button>
                    </div>

                    {testModal.tab === 'bulk' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setTestModal({
                              ...testModal,
                              tab: 'bulk',
                              bulkText: SAMPLE_BULK_MCQ_TEXT,
                              correctOverrides: {},
                            })
                          }
                          className="rounded-md border border-emerald-600/35 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          Load Sample
                        </button>
                        {testModal.bulkText && (
                          <button
                            type="button"
                            onClick={() =>
                              setTestModal({
                                ...testModal,
                                bulkText: '',
                                correctOverrides: {},
                              })
                            }
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[var(--dark-line)] dark:text-slate-300"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-h-0 flex-1 overflow-hidden">
                    {testModal.tab === 'bulk' ? (
                      <BulkMcqStudioEditor
                        rawText={testModal.bulkText}
                        onChangeRawText={(bulkText) =>
                          setTestModal({ ...testModal, bulkText, correctOverrides: {} })
                        }
                        parsed={parsedTestBulk}
                        correctOverrides={testModal.correctOverrides}
                        onSelectCorrect={(qIdx, optIdx) =>
                          setTestModal({
                            ...testModal,
                            correctOverrides: { ...testModal.correctOverrides, [qIdx]: optIdx },
                          })
                        }
                      />
                    ) : (
                      <div className="flex h-full flex-col gap-3 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="font-semibold text-slate-600 dark:text-[var(--dark-muted)]">
                              Auto-include subjects:
                            </span>
                            {subjectOptions.map((sub) => {
                              const checked = testModal.item.subjectKeys.includes(sub.key);
                              return (
                                <label key={sub.key} className="flex items-center gap-1.5 font-medium">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const next = e.target.checked
                                        ? [...testModal.item.subjectKeys, sub.key]
                                        : testModal.item.subjectKeys.filter((x) => x !== sub.key);
                                      setTestModal({
                                        ...testModal,
                                        item: {
                                          ...testModal.item,
                                          subjectKeys: next.length ? next : [sub.key],
                                        },
                                      });
                                    }}
                                    className="h-3.5 w-3.5 accent-[var(--navy)]"
                                  />
                                  <span>{sub.name}</span>
                                </label>
                              );
                            })}
                          </div>
                          <input
                            type="search"
                            value={testModal.bankSearch}
                            onChange={(e) =>
                              setTestModal({ ...testModal, bankSearch: e.target.value })
                            }
                            placeholder="Filter questions…"
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs sm:w-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                          />
                        </div>

                        <div className="min-h-[260px] flex-1 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)]">
                          {state.questions
                            .filter(
                              (q) =>
                                !testModal.bankSearch.trim() ||
                                q.question
                                  .toLowerCase()
                                  .includes(testModal.bankSearch.trim().toLowerCase())
                            )
                            .map((q) => {
                              const selected = (testModal.item.questionIds || []).includes(q.id);
                              return (
                                <label
                                  key={q.id}
                                  className="flex cursor-pointer items-start gap-2.5 px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-[var(--dark-soft)]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={(e) => {
                                      const prevIds = testModal.item.questionIds || [];
                                      const nextIds = e.target.checked
                                        ? [...prevIds, q.id]
                                        : prevIds.filter((id) => id !== q.id);
                                      setTestModal({
                                        ...testModal,
                                        item: { ...testModal.item, questionIds: nextIds },
                                      });
                                    }}
                                    className="mt-0.5 h-3.5 w-3.5 accent-[var(--navy)]"
                                  />
                                  <span className="text-slate-700 dark:text-slate-200">
                                    <strong className="text-[var(--navy)] dark:text-[var(--yellow)]">
                                      [{q.subjectName || getSubjectLabel(q.subjectKey)}]
                                    </strong>{' '}
                                    {q.question}
                                  </span>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                <div className="font-mono-num text-xs text-slate-600 dark:text-[var(--dark-muted)]">
                  Linked questions after save:{' '}
                  <strong className="text-slate-900 dark:text-white">{linkedPlusParsedCount}</strong>
                  {linkedPlusParsedCount === 0 && ' · Auto-picks by subject'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewBoxTarget(null);
                      setNewSubTarget(null);
                      setTestModal(null);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-slate-200"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={savingBusy}
                    className="rounded-lg bg-[var(--navy)] px-5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    {savingBusy
                      ? 'Saving…'
                      : parsedTestBulk.items.length > 0
                        ? `Publish ${testModal.item.type} (${parsedTestBulk.items.length} MCQs)`
                        : t.common.save}
                  </button>
                </div>
              </div>
            </form>
          </ModalShell>
        );
      })()}

      {/* Quick Revision Flashcard Modal */}
      {flashcardModal && (
        <ModalShell
          title={flashcardModal.mode === 'add' ? 'Add Flashcard' : 'Edit Flashcard'}
          onClose={() => setFlashcardModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!flashcardModal.item.front.trim() || !flashcardModal.item.back.trim()) return;
              setSavingBusy(true);
              try {
                await saveFlashcardDoc(
                  flashcardModal.item,
                  flashcardModal.mode === 'add' ? 'create' : 'update'
                );
                setFlashcardModal(null);
                showToast('Flashcard saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Category</label>
              <input
                type="text"
                required
                placeholder="e.g. Polity, History, WB GK, Computer, Science"
                value={flashcardModal.item.category}
                onChange={(e) =>
                  setFlashcardModal({
                    ...flashcardModal,
                    item: { ...flashcardModal.item, category: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Front (Question / Concept)</label>
              <textarea
                rows={3}
                required
                value={flashcardModal.item.front}
                onChange={(e) =>
                  setFlashcardModal({
                    ...flashcardModal,
                    item: { ...flashcardModal.item, front: e.target.value },
                  })
                }
                placeholder="Enter the short question or memory trigger..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Back (One-Liner Answer / Fact)</label>
              <textarea
                rows={3}
                required
                value={flashcardModal.item.back}
                onChange={(e) =>
                  setFlashcardModal({
                    ...flashcardModal,
                    item: { ...flashcardModal.item, back: e.target.value },
                  })
                }
                placeholder="Enter the crisp answer students see when they flip..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Exam Tip / Memory Hint (Optional)</label>
              <input
                type="text"
                value={flashcardModal.item.hint || ''}
                onChange={(e) =>
                  setFlashcardModal({
                    ...flashcardModal,
                    item: { ...flashcardModal.item, hint: e.target.value },
                  })
                }
                placeholder="e.g. Asked in WBCS Prelims & SSC CGL 2024"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={flashcardModal.item.published}
                onChange={(e) =>
                  setFlashcardModal({
                    ...flashcardModal,
                    item: { ...flashcardModal.item, published: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[var(--navy)]"
              />
              <span>{t.common.published}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFlashcardModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* India Atlas State Extra Details Modal */}
      {atlasExtraModal && (
        <ModalShell
          title={
            atlasExtraModal.mode === 'add'
              ? 'Add State / UT Extra Detail'
              : 'Edit State / UT Extra Detail'
          }
          onClose={() => setAtlasExtraModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!atlasExtraModal.item.title.trim() || !atlasExtraModal.item.content.trim()) return;
              setSavingBusy(true);
              try {
                await saveAtlasExtraDoc(
                  atlasExtraModal.item,
                  atlasExtraModal.mode === 'add' ? 'create' : 'update'
                );
                setAtlasExtraModal(null);
                showToast('State extra detail saved!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">State / Union Territory *</label>
                <select
                  value={atlasExtraModal.item.stateKey}
                  onChange={(e) => {
                    const st = INDIA_STATES_AND_UTS.find((s) => s.key === e.target.value);
                    setAtlasExtraModal({
                      ...atlasExtraModal,
                      item: {
                        ...atlasExtraModal.item,
                        stateKey: e.target.value,
                        stateCode: st ? st.code : atlasExtraModal.item.stateCode,
                      },
                    });
                  }}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  {INDIA_STATES_AND_UTS.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.name.en} ({st.code}) · {st.type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Atlas Section *</label>
                <select
                  value={atlasExtraModal.item.category}
                  onChange={(e) =>
                    setAtlasExtraModal({
                      ...atlasExtraModal,
                      item: {
                        ...atlasExtraModal.item,
                        category: e.target.value as AtlasExtraSectionKey,
                      },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  {ATLAS_EXTRA_SECTION_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Heading / Label *</label>
              <input
                type="text"
                required
                maxLength={160}
                placeholder="e.g. WBCS Special Scheme / New Airport / GI Tag 2026"
                value={atlasExtraModal.item.title}
                onChange={(e) =>
                  setAtlasExtraModal({
                    ...atlasExtraModal,
                    item: { ...atlasExtraModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Details / Information *</label>
              <textarea
                rows={4}
                required
                maxLength={1200}
                placeholder="Write important exam facts, extra notes, statistics, or updates for students..."
                value={atlasExtraModal.item.content}
                onChange={(e) =>
                  setAtlasExtraModal({
                    ...atlasExtraModal,
                    item: { ...atlasExtraModal.item, content: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  Reference / Official Link (Optional)
                </label>
                <input
                  type="url"
                  maxLength={512}
                  placeholder="https://wb.gov.in/..."
                  value={atlasExtraModal.item.linkUrl || ''}
                  onChange={(e) =>
                    setAtlasExtraModal({
                      ...atlasExtraModal,
                      item: { ...atlasExtraModal.item, linkUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Display Order</label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={atlasExtraModal.item.sortOrder ?? 100}
                  onChange={(e) =>
                    setAtlasExtraModal({
                      ...atlasExtraModal,
                      item: {
                        ...atlasExtraModal.item,
                        sortOrder: Number(e.target.value || 100),
                      },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]/40">
              <button
                type="button"
                onClick={() =>
                  setAtlasExtraModal({
                    ...atlasExtraModal,
                    showTranslations: !atlasExtraModal.showTranslations,
                  })
                }
                className="flex w-full items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <span>বাংলা ও हिन्दी অনুবাদ (ঐচ্ছিক / Optional Translations)</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    atlasExtraModal.showTranslations ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {atlasExtraModal.showTranslations && (
                <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-2.5 dark:border-[var(--dark-line)]">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">
                      বাংলা শিরোনাম (Bengali Title)
                    </label>
                    <input
                      type="text"
                      maxLength={180}
                      value={atlasExtraModal.item.titleBn || ''}
                      onChange={(e) =>
                        setAtlasExtraModal({
                          ...atlasExtraModal,
                          item: { ...atlasExtraModal.item, titleBn: e.target.value },
                        })
                      }
                      placeholder="বাংলা শিরোনাম লিখুন (খালি রাখলে ইংরেজি দেখাবে)"
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">
                      বাংলা বিবরণ (Bengali Details)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={1200}
                      value={atlasExtraModal.item.contentBn || ''}
                      onChange={(e) =>
                        setAtlasExtraModal({
                          ...atlasExtraModal,
                          item: { ...atlasExtraModal.item, contentBn: e.target.value },
                        })
                      }
                      placeholder="বাংলায় অতিরিক্ত তথ্য লিখুন..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">
                      हिन्दी शीर्षक (Hindi Title)
                    </label>
                    <input
                      type="text"
                      maxLength={180}
                      value={atlasExtraModal.item.titleHi || ''}
                      onChange={(e) =>
                        setAtlasExtraModal({
                          ...atlasExtraModal,
                          item: { ...atlasExtraModal.item, titleHi: e.target.value },
                        })
                      }
                      placeholder="हिन्दी शीर्षक दर्ज करें (खाली छोड़ने पर अंग्रेज़ी दिखेगा)"
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold">
                      हिन्दी विवरण (Hindi Details)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={1200}
                      value={atlasExtraModal.item.contentHi || ''}
                      onChange={(e) =>
                        setAtlasExtraModal({
                          ...atlasExtraModal,
                          item: { ...atlasExtraModal.item, contentHi: e.target.value },
                        })
                      }
                      placeholder="हिन्दी में अतिरिक्त जानकारी लिखें..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={atlasExtraModal.item.published}
                onChange={(e) =>
                  setAtlasExtraModal({
                    ...atlasExtraModal,
                    item: { ...atlasExtraModal.item, published: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[var(--navy)]"
              />
              <span>{t.common.published}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAtlasExtraModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Study Material + PDF Upload Modal */}
      {materialModal && (
        <ModalShell
          title={materialModal.mode === 'add' ? 'Upload PDF / Add Study Material' : 'Edit Study Material'}
          onClose={() => setMaterialModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!materialModal.item.title.trim()) return;
              setPdfUploadError(null);
              setSavingBusy(true);
              try {
                await saveMaterialDoc(
                  materialModal.item,
                  materialModal.mode === 'add' ? 'create' : 'update'
                );
                setMaterialModal(null);
                showToast('Study material saved to Firebase!');
              } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
                  setPdfUploadError(
                    'Permission denied: Deploy the updated firestore.rules in Firebase Console to save 2 MB chunked PDFs.'
                  );
                } else {
                  setPdfUploadError('Could not save study material. Check your connection and try again.');
                }
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <input
                type="text"
                required
                value={materialModal.item.title}
                onChange={(e) =>
                  setMaterialModal({
                    ...materialModal,
                    item: { ...materialModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Subject</label>
                <input
                  type="text"
                  required
                  value={materialModal.item.subject}
                  onChange={(e) =>
                    setMaterialModal({
                      ...materialModal,
                      item: { ...materialModal.item, subject: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Pages</label>
                <input
                  type="number"
                  min={1}
                  value={materialModal.item.pages}
                  onChange={(e) =>
                    setMaterialModal({
                      ...materialModal,
                      item: { ...materialModal.item, pages: Number(e.target.value) || 1 },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>

            {/* Real PDF File Picker (up to 2 MB, lossless) */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]">
              <label className="mb-1 block text-xs font-semibold text-slate-800 dark:text-slate-100">
                Upload PDF File (.pdf · up to 2 MB)
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={pdfUploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setPdfUploadError(null);
                  setPdfUploading(true);
                  try {
                    const uploaded = await uploadMaterialPdf(materialModal.item.id, file);
                    const hasExistingThumb = Boolean(
                      materialModal.item.thumbnailDataUrl || materialModal.item.thumbnailUrl
                    );
                    const autoThumb = !hasExistingThumb
                      ? await generatePdfFirstPageThumbnail({ file })
                      : null;
                    setMaterialModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            item: {
                              ...prev.item,
                              fileName: uploaded.fileName,
                              fileSizeBytes: uploaded.fileSizeBytes,
                              pdfUrl: uploaded.pdfUrl,
                              pdfDataUrl: uploaded.pdfDataUrl,
                              pdfChunkCount: uploaded.pdfChunks ? uploaded.pdfChunks.length : undefined,
                              pendingPdfChunks: uploaded.pdfChunks,
                              thumbnailDataUrl: prev.item.thumbnailDataUrl || autoThumb || undefined,
                            },
                          }
                        : null
                    );
                    showToast(
                      autoThumb
                        ? `PDF "${uploaded.fileName}" & cover thumbnail attached!`
                        : `PDF "${uploaded.fileName}" attached!`
                    );
                  } catch (err) {
                    setPdfUploadError(
                      err instanceof Error ? err.message : 'PDF upload failed.'
                    );
                  } finally {
                    setPdfUploading(false);
                  }
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--navy)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:text-[var(--dark-muted)] dark:file:bg-[var(--yellow)] dark:file:text-[var(--accent-ink)]"
              />
              {pdfUploading && (
                <p className="mt-1.5 text-xs font-medium text-[var(--navy)] dark:text-[var(--yellow)]">
                  Preparing PDF for Firebase…
                </p>
              )}
              {pdfUploadError && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {pdfUploadError}
                </p>
              )}
              {(materialModal.item.pdfUrl ||
                materialModal.item.pdfDataUrl ||
                (materialModal.item.pdfChunkCount && materialModal.item.pdfChunkCount > 0)) &&
                !pdfUploading && (
                  <div className="mt-2 flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                    <span>
                      Attached: <strong>{materialModal.item.fileName || 'Document.pdf'}</strong>
                      {materialModal.item.fileSizeBytes
                        ? ` (${
                            materialModal.item.fileSizeBytes >= 1024 * 1024
                              ? `${(materialModal.item.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                              : `${Math.round(materialModal.item.fileSizeBytes / 1024)} KB`
                          })`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMaterialModal({
                          ...materialModal,
                          item: {
                            ...materialModal.item,
                            fileName: undefined,
                            fileSizeBytes: undefined,
                            pdfUrl: undefined,
                            pdfDataUrl: undefined,
                            pdfChunkCount: undefined,
                            pendingPdfChunks: undefined,
                          },
                        })
                      }
                      className="font-semibold text-red-600 hover:underline dark:text-red-400"
                    >
                      Remove PDF
                    </button>
                  </div>
                )}
            </div>

            {/* YouTube-Style 16:9 Thumbnail Upload / Auto-Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  YouTube-Style Card Thumbnail (16:9)
                </label>
                <div className="flex items-center gap-2">
                  {(materialModal.item.pdfUrl ||
                    materialModal.item.pdfDataUrl ||
                    (materialModal.item.pdfChunkCount && materialModal.item.pdfChunkCount > 0)) && (
                    <button
                      type="button"
                      disabled={thumbGenerating}
                      onClick={async () => {
                        setThumbGenerating(true);
                        try {
                          const payload = await resolveMaterialPdfPayload(materialModal.item);
                          const generated = payload
                            ? await generatePdfFirstPageThumbnail({
                                bytes: payload.bytes,
                                url: payload.bytes ? undefined : payload.src,
                              })
                            : null;
                          if (!generated) {
                            showToast('Could not extract cover from PDF. Upload a custom image instead.');
                            return;
                          }
                          setMaterialModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  item: {
                                    ...prev.item,
                                    thumbnailDataUrl: generated,
                                    thumbnailUrl: undefined,
                                  },
                                }
                              : null
                          );
                          showToast('Generated 16:9 cover from PDF Page 1!');
                        } finally {
                          setThumbGenerating(false);
                        }
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--navy)] hover:bg-slate-100 disabled:opacity-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--yellow)]"
                    >
                      {thumbGenerating ? 'Extracting…' : 'Use PDF Page 1'}
                    </button>
                  )}
                  {(materialModal.item.thumbnailDataUrl || materialModal.item.thumbnailUrl) && (
                    <button
                      type="button"
                      onClick={() =>
                        setMaterialModal({
                          ...materialModal,
                          item: {
                            ...materialModal.item,
                            thumbnailDataUrl: undefined,
                            thumbnailUrl: undefined,
                          },
                        })
                      }
                      className="text-[11px] font-semibold text-red-600 hover:underline dark:text-red-400"
                    >
                      Reset Cover
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
                <div className="overflow-hidden rounded-xl border border-slate-200 sm:col-span-5 dark:border-[var(--dark-line)]">
                  <MaterialThumbnail material={materialModal.item} />
                </div>
                <div className="space-y-2 sm:col-span-7">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                    onChange={async (e) => {
                      const imgFile = e.target.files?.[0];
                      if (!imgFile) return;
                      try {
                        const dataUrl = await compressThumbnailImageFile(imgFile);
                        setMaterialModal((prev) =>
                          prev
                            ? {
                                ...prev,
                                item: {
                                  ...prev.item,
                                  thumbnailDataUrl: dataUrl,
                                  thumbnailUrl: undefined,
                                },
                              }
                            : null
                        );
                        showToast('Custom thumbnail image attached!');
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Invalid image file.');
                      }
                    }}
                    className="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-[var(--navy)] file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:text-[var(--dark-muted)] dark:file:bg-[var(--yellow)] dark:file:text-[var(--accent-ink)]"
                  />
                  <input
                    type="url"
                    value={materialModal.item.thumbnailUrl || ''}
                    onChange={(e) =>
                      setMaterialModal({
                        ...materialModal,
                        item: {
                          ...materialModal.item,
                          thumbnailUrl: e.target.value || undefined,
                          thumbnailDataUrl: e.target.value
                            ? undefined
                            : materialModal.item.thumbnailDataUrl,
                        },
                      })
                    }
                    placeholder="Or paste Thumbnail Image URL (https://...)"
                    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Or External PDF Link (optional)
              </label>
              <input
                type="url"
                value={materialModal.item.pdfUrl || ''}
                onChange={(e) =>
                  setMaterialModal({
                    ...materialModal,
                    item: { ...materialModal.item, pdfUrl: e.target.value || undefined },
                  })
                }
                placeholder="https://..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Summary</label>
              <textarea
                rows={2}
                value={materialModal.item.summary}
                onChange={(e) =>
                  setMaterialModal({
                    ...materialModal,
                    item: { ...materialModal.item, summary: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMaterialModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy || pdfUploading}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Course Modal */}
      {courseModal && (
        <ModalShell
          title={courseModal.mode === 'add' ? 'Add Course' : 'Edit Course'}
          onClose={() => setCourseModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!courseModal.item.title.trim()) return;
              const lessons = courseModal.lessonsText
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
              setSavingBusy(true);
              try {
                await saveCourseDoc(
                  { ...courseModal.item, lessons },
                  courseModal.mode === 'add' ? 'create' : 'update'
                );
                setCourseModal(null);
                showToast('Course saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Course Title</label>
              <input
                type="text"
                required
                value={courseModal.item.title}
                onChange={(e) =>
                  setCourseModal({
                    ...courseModal,
                    item: { ...courseModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Description</label>
              <textarea
                rows={2}
                value={courseModal.item.description}
                onChange={(e) =>
                  setCourseModal({
                    ...courseModal,
                    item: { ...courseModal.item, description: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Lessons (one per line)
              </label>
              <textarea
                rows={4}
                value={courseModal.lessonsText}
                onChange={(e) =>
                  setCourseModal({ ...courseModal, lessonsText: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCourseModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* YouTube Video Modal (Add / Edit with Live URL Parsing & Preview) */}
      {videoModal && (
        <ModalShell
          title={videoModal.mode === 'add' ? 'Add YouTube Video' : 'Edit YouTube Video'}
          onClose={() => setVideoModal(null)}
          maxWidthClass="max-w-4xl"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const parsed = parseYouTubeUrl(videoModal.item.youtubeUrl);
              if (!parsed.valid) {
                setVideoModal({ ...videoModal, formError: parsed.error });
                return;
              }
              if (videoModal.item.title.trim().length < 2) {
                setVideoModal({
                  ...videoModal,
                  formError: 'Video title must be at least 2 characters.',
                });
                return;
              }
              const customThumb = (videoModal.item.thumbnailUrl || '').trim();
              if (customThumb && !isValidHttpsUrl(customThumb)) {
                setVideoModal({
                  ...videoModal,
                  formError: 'Custom thumbnail URL must start with https://',
                });
                return;
              }

              const tags = videoModal.tagsText
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
                .slice(0, 15);

              setSavingBusy(true);
              try {
                await saveVideoDoc(
                  {
                    ...videoModal.item,
                    youtubeUrl: parsed.normalizedUrl,
                    youtubeVideoId: parsed.videoId,
                    embedUrl: parsed.embedUrl,
                    isShort: parsed.isShort,
                    thumbnailUrl: customThumb,
                    tags,
                  },
                  videoModal.mode === 'add' ? 'create' : 'update'
                );
                setVideoModal(null);
                showToast('Video saved to Firebase!');
              } catch (err) {
                setVideoModal({
                  ...videoModal,
                  formError: err instanceof Error ? err.message : 'Unable to save video.',
                });
              } finally {
                setSavingBusy(false);
              }
            }}
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            {/* Left Form Inputs */}
            <div className="space-y-3 lg:col-span-7">
              {videoModal.formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{videoModal.formError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Video Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={180}
                  placeholder="e.g. Indian Polity Complete Constitution Class 1"
                  value={videoModal.item.title}
                  onChange={(e) =>
                    setVideoModal({
                      ...videoModal,
                      formError: null,
                      item: { ...videoModal.item, title: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  YouTube Video URL <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://www.youtube.com/watch?v=... or youtu.be/... or /shorts/..."
                  value={videoModal.item.youtubeUrl}
                  onChange={(e) =>
                    setVideoModal({
                      ...videoModal,
                      formError: null,
                      showLivePreview: false,
                      item: { ...videoModal.item, youtubeUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                  Supports <code className="font-mono">watch?v=</code>,{' '}
                  <code className="font-mono">youtu.be/</code>,{' '}
                  <code className="font-mono">shorts/</code>,{' '}
                  <code className="font-mono">embed/</code>, and{' '}
                  <code className="font-mono">live/</code> links.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={videoModal.item.category}
                    onChange={(e) =>
                      setVideoModal({
                        ...videoModal,
                        item: { ...videoModal.item, category: e.target.value },
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                  >
                    {videoCategoryChoices.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Duration (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="e.g. 18:45"
                    value={videoModal.item.duration || ''}
                    onChange={(e) =>
                      setVideoModal({
                        ...videoModal,
                        item: { ...videoModal.item, duration: e.target.value },
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Description</label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  placeholder="Short summary of what students will learn in this class..."
                  value={videoModal.item.description}
                  onChange={(e) =>
                    setVideoModal({
                      ...videoModal,
                      item: { ...videoModal.item, description: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tags / Keywords (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SSC CGL, WBCS, Polity, Marathon"
                  value={videoModal.tagsText}
                  onChange={(e) =>
                    setVideoModal({ ...videoModal, tagsText: e.target.value })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Custom Thumbnail URL (Optional https:// override)
                </label>
                <input
                  type="url"
                  maxLength={1024}
                  placeholder="Leave blank to auto-fetch YouTube HD thumbnail"
                  value={videoModal.item.thumbnailUrl || ''}
                  onChange={(e) =>
                    setVideoModal({
                      ...videoModal,
                      formError: null,
                      item: { ...videoModal.item, thumbnailUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={videoModal.item.featured}
                    onChange={(e) =>
                      setVideoModal({
                        ...videoModal,
                        item: { ...videoModal.item, featured: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[var(--navy)]"
                  />
                  <span>Featured Video</span>
                </label>

                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={videoModal.item.published}
                    onChange={(e) =>
                      setVideoModal({
                        ...videoModal,
                        item: { ...videoModal.item, published: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[var(--navy)]"
                  />
                  <span>
                    {videoModal.item.published ? 'Published (Visible to students)' : 'Draft (Hidden)'}
                  </span>
                </label>
              </div>
            </div>

            {/* Right Automatic Live Preview Column */}
            <div className="flex flex-col justify-between space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 lg:col-span-5 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--navy)] dark:text-[var(--yellow)]">
                    Automatic YouTube Preview
                  </span>
                  {parsedVideoPreview?.valid && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Check className="h-3 w-3" />
                      {parsedVideoPreview.isShort ? 'Short (9:16)' : '16:9 HD'}
                    </span>
                  )}
                </div>

                {parsedVideoPreview?.valid ? (
                  <>
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-[var(--navy)] dark:border-[var(--dark-line)]">
                      {videoModal.showLivePreview ? (
                        <div className="aspect-video w-full bg-black">
                          <iframe
                            src={`${parsedVideoPreview.embedUrl}?rel=0`}
                            title="YouTube video preview"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <div className="relative aspect-video w-full">
                          <YouTubeThumbnail
                            videoId={parsedVideoPreview.videoId}
                            customThumbnailUrl={videoModal.item.thumbnailUrl}
                            title={videoModal.item.title || 'YouTube preview'}
                            isShort={parsedVideoPreview.isShort}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setVideoModal({ ...videoModal, showLivePreview: true })
                            }
                            className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/30 text-white transition-colors hover:bg-black/45"
                          >
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--yellow)] text-[var(--accent-ink)] shadow-md">
                              <Play className="ml-0.5 h-5 w-5 fill-current" />
                            </span>
                            <span className="rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold">
                              Test Embedded Player
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-[var(--dark-muted)]">Video ID</span>
                        <code className="font-mono-num font-bold text-slate-900 dark:text-white">
                          {parsedVideoPreview.videoId}
                        </code>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-[var(--dark-muted)]">Format</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {parsedVideoPreview.isShort ? 'YouTube Short' : 'Standard YouTube Video'}
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                        Embed: {parsedVideoPreview.embedUrl}
                      </div>
                    </div>

                    {duplicateVideoMatch && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <strong>Duplicate Video ID detected:</strong> This YouTube video is already saved as{' '}
                          <span className="font-semibold">"{duplicateVideoMatch.title}"</span>.
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
                    <Film className="mb-2 h-8 w-8 text-slate-400" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Paste a YouTube link to preview
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
                      {videoModal.item.youtubeUrl.trim()
                        ? parsedVideoPreview?.error
                        : 'Video ID, thumbnail, and Shorts detection appear automatically.'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-[var(--dark-line)]">
                <button
                  type="button"
                  onClick={() => setVideoModal(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingBusy}
                  className="rounded-xl bg-[var(--navy)] px-5 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                >
                  {savingBusy ? 'Saving…' : t.common.save}
                </button>
              </div>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Current Affairs Modal */}
      {affairModal && (
        <ModalShell
          title={affairModal.mode === 'add' ? 'Add Current Affair' : 'Edit Current Affair'}
          onClose={() => setAffairModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!affairModal.item.title.trim()) return;
              setSavingBusy(true);
              try {
                await saveAffairDoc(
                  affairModal.item,
                  affairModal.mode === 'add' ? 'create' : 'update'
                );
                setAffairModal(null);
                showToast('Current affair saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Headline</label>
              <input
                type="text"
                required
                value={affairModal.item.title}
                onChange={(e) =>
                  setAffairModal({
                    ...affairModal,
                    item: { ...affairModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Category</label>
                <input
                  type="text"
                  value={affairModal.item.category}
                  onChange={(e) =>
                    setAffairModal({
                      ...affairModal,
                      item: { ...affairModal.item, category: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Period</label>
                <select
                  value={affairModal.item.period}
                  onChange={(e) =>
                    setAffairModal({
                      ...affairModal,
                      item: {
                        ...affairModal.item,
                        period: e.target.value as 'Daily' | 'Weekly' | 'Monthly',
                      },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Date</label>
                <input
                  type="text"
                  value={affairModal.item.date}
                  onChange={(e) =>
                    setAffairModal({
                      ...affairModal,
                      item: { ...affairModal.item, date: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Summary</label>
              <textarea
                rows={2}
                value={affairModal.item.summary}
                onChange={(e) =>
                  setAffairModal({
                    ...affairModal,
                    item: { ...affairModal.item, summary: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAffairModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Job Update Modal */}
      {jobModal && (
        <ModalShell
          title={jobModal.mode === 'add' ? 'Add Job Update' : 'Edit Job Update'}
          onClose={() => setJobModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!jobModal.item.title.trim()) return;
              setSavingBusy(true);
              try {
                await saveJobDoc(
                  jobModal.item,
                  jobModal.mode === 'add' ? 'create' : 'update'
                );
                setJobModal(null);
                showToast('Job update saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <input
                type="text"
                required
                value={jobModal.item.title}
                onChange={(e) =>
                  setJobModal({ ...jobModal, item: { ...jobModal.item, title: e.target.value } })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Tab</label>
                <select
                  value={jobModal.item.tab}
                  onChange={(e) =>
                    setJobModal({
                      ...jobModal,
                      item: { ...jobModal.item, tab: e.target.value as JobUpdateItem['tab'] },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                >
                  <option value="Vacancies">Vacancies</option>
                  <option value="Admit Cards">Admit Cards</option>
                  <option value="Results">Results</option>
                  <option value="Answer Keys">Answer Keys</option>
                  <option value="Exam Dates">Exam Dates</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Deadline</label>
                <input
                  type="text"
                  value={jobModal.item.deadline}
                  onChange={(e) =>
                    setJobModal({
                      ...jobModal,
                      item: { ...jobModal.item, deadline: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Organization</label>
              <input
                type="text"
                value={jobModal.item.organization}
                onChange={(e) =>
                  setJobModal({
                    ...jobModal,
                    item: { ...jobModal.item, organization: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Eligibility</label>
              <input
                type="text"
                value={jobModal.item.eligibility}
                onChange={(e) =>
                  setJobModal({
                    ...jobModal,
                    item: { ...jobModal.item, eligibility: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setJobModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Typing Passage Modal */}
      {typingModal && (
        <ModalShell
          title={typingModal.mode === 'add' ? 'Add Typing Passage' : 'Edit Typing Passage'}
          onClose={() => setTypingModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!typingModal.item.title.trim() || typingModal.item.text.trim().length < 10) {
                showToast('Passage must be at least 10 characters.');
                return;
              }
              setSavingBusy(true);
              try {
                await saveTypingPassageDoc(
                  typingModal.item,
                  typingModal.mode === 'add' ? 'create' : 'update'
                );
                setTypingModal(null);
                showToast('Typing passage saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <input
                type="text"
                required
                value={typingModal.item.title}
                onChange={(e) =>
                  setTypingModal({
                    ...typingModal,
                    item: { ...typingModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Language</label>
              <select
                value={typingModal.item.lang}
                onChange={(e) => {
                  const lang = e.target.value as 'en' | 'bn' | 'hi';
                  const langLabel = lang === 'en' ? 'English' : lang === 'bn' ? 'Bengali' : 'Hindi';
                  setTypingModal({
                    ...typingModal,
                    item: { ...typingModal.item, lang, langLabel },
                  });
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              >
                <option value="en">English</option>
                <option value="bn">Bengali (বাংলা)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Passage Text (min 10 chars)</label>
              <textarea
                rows={4}
                required
                value={typingModal.item.text}
                onChange={(e) =>
                  setTypingModal({
                    ...typingModal,
                    item: { ...typingModal.item, text: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTypingModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Notification Modal */}
      {notifModal && (
        <ModalShell
          title={notifModal.mode === 'add' ? 'Send Notification' : 'Edit Notification'}
          onClose={() => setNotifModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!notifModal.item.title.trim()) return;
              setSavingBusy(true);
              try {
                await saveNotificationDoc(
                  notifModal.item,
                  notifModal.mode === 'add' ? 'create' : 'update'
                );
                setNotifModal(null);
                showToast('Notification saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <input
                type="text"
                required
                value={notifModal.item.title}
                onChange={(e) =>
                  setNotifModal({
                    ...notifModal,
                    item: { ...notifModal.item, title: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Type</label>
                <input
                  type="text"
                  value={notifModal.item.type}
                  onChange={(e) =>
                    setNotifModal({
                      ...notifModal,
                      item: { ...notifModal.item, type: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Audience</label>
                <input
                  type="text"
                  value={notifModal.item.audience}
                  onChange={(e) =>
                    setNotifModal({
                      ...notifModal,
                      item: { ...notifModal.item, audience: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Message</label>
              <textarea
                rows={3}
                value={notifModal.item.message}
                onChange={(e) =>
                  setNotifModal({
                    ...notifModal,
                    item: { ...notifModal.item, message: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNotifModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Catalog Modal (Exams, Subjects, Categories, Site Settings) */}
      {catalogModal && (
        <ModalShell
          title={CATALOG_MODAL_LABELS[catalogModal.kind][catalogModal.mode]}
          onClose={() => setCatalogModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingBusy(true);
              try {
                await saveCatalogRowDoc(
                  catalogModal.kind,
                  catalogModal.row,
                  catalogModal.mode === 'add' ? 'create' : 'update'
                );
                setCatalogModal(null);
                showToast('Saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            {CATALOG_SCHEMA[catalogModal.kind].map((col) => (
              <div key={col.key}>
                <label className="mb-1 block text-xs font-semibold">{col.label}</label>
                <input
                  type="text"
                  required={Boolean(col.required)}
                  value={String(catalogModal.row[col.key] ?? '')}
                  onChange={(e) =>
                    setCatalogModal({
                      ...catalogModal,
                      row: { ...catalogModal.row, [col.key]: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatalogModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Report Modal */}
      {reportModal && (
        <ModalShell
          title={reportModal.mode === 'add' ? 'Add Report' : 'Edit Report'}
          onClose={() => setReportModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingBusy(true);
              try {
                await saveReportDoc(
                  reportModal.row,
                  reportModal.mode === 'add' ? 'create' : 'update'
                );
                setReportModal(null);
                showToast('Report saved to Firebase!');
              } finally {
                setSavingBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold">Report Name</label>
              <input
                type="text"
                required
                value={String(reportModal.row.name ?? '')}
                onChange={(e) =>
                  setReportModal({
                    ...reportModal,
                    row: { ...reportModal.row, name: e.target.value },
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Period</label>
                <input
                  type="text"
                  value={String(reportModal.row.period ?? '')}
                  onChange={(e) =>
                    setReportModal({
                      ...reportModal,
                      row: { ...reportModal.row, period: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Status</label>
                <input
                  type="text"
                  value={String(reportModal.row.status ?? '')}
                  onChange={(e) =>
                    setReportModal({
                      ...reportModal,
                      row: { ...reportModal.row, status: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={savingBusy}
                className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60 dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
              >
                {savingBusy ? 'Saving…' : t.common.save}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Super Admin Starter Data Sync Confirmation Modal */}
      {syncConfirmModalOpen && isSuperAdmin && (
        <ModalShell
          title="Confirm Sync Starter Data"
          onClose={() => {
            if (!syncBusy) setSyncConfirmModalOpen(false);
          }}
        >
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                This will write starter questions, default tests, courses, and settings into Firestore and overwrite starter document IDs. Type <strong>SYNC</strong> below to confirm.
              </span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Type <code>SYNC</code> to continue
              </label>
              <input
                type="text"
                autoFocus
                value={syncConfirmText}
                onChange={(e) => setSyncConfirmText(e.target.value)}
                placeholder="SYNC"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono-num text-sm font-bold uppercase dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={syncBusy}
                onClick={() => setSyncConfirmModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-[var(--dark-line)]"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={syncConfirmText.trim() !== 'SYNC' || syncBusy}
                onClick={async () => {
                  setSyncBusy(true);
                  try {
                    await seedFirestoreCatalog(false);
                    setSyncConfirmModalOpen(false);
                    setSyncConfirmText('');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Starter data sync failed.');
                  } finally {
                    setSyncBusy(false);
                  }
                }}
                className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {syncBusy ? 'Syncing…' : 'Confirm SYNC'}
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      <WelcomeNotificationPopup
        open={previewCommunityPopup}
        onClose={() => setPreviewCommunityPopup(false)}
        configOverride={communityDraft}
      />
    </div>
  );
};

const SearchBar: React.FC<{ value: string; onChange: (val: string) => void }> = ({
  value,
  onChange,
}) => {
  const { t } = useApp();
  return (
    <div className="relative w-full sm:w-80">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t.common.search}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white"
      />
    </div>
  );
};

const StatusFilter: React.FC<{
  value: 'all' | 'published' | 'draft';
  onChange: (next: 'all' | 'published' | 'draft') => void;
  publishedLabel?: string;
  draftLabel?: string;
}> = ({ value, onChange, publishedLabel = 'Published', draftLabel = 'Draft' }) => (
  <div
    role="group"
    aria-label="Filter by status"
    className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white p-1 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
  >
    {(
      [
        { key: 'all', label: 'All' },
        { key: 'draft', label: draftLabel },
        { key: 'published', label: publishedLabel },
      ] as const
    ).map((opt) => {
      const active = value === opt.key;
      return (
        <button
          key={opt.key}
          type="button"
          onClick={() => onChange(opt.key)}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
            active
              ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
              : 'text-slate-600 hover:bg-slate-100 dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)]'
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

const PublishToggleButton: React.FC<{
  published: boolean;
  onToggle: () => void;
  publishedLabel?: string;
  draftLabel?: string;
}> = ({ published, onToggle, publishedLabel = 'Published', draftLabel = 'Draft' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={published}
    onClick={onToggle}
    title={published ? `Click to switch to ${draftLabel}` : `Click to ${publishedLabel}`}
    className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
      published
        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/80'
        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[var(--dark-soft)] dark:text-[var(--dark-muted)] dark:hover:bg-[#1d345c]'
    }`}
  >
    <span
      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
        published ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
      }`}
    >
      <span
        className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
          published ? 'translate-x-3.5' : 'translate-x-0.5'
        }`}
      />
    </span>
    <span>{published ? publishedLabel : draftLabel}</span>
  </button>
);

const ActionButtons: React.FC<{ onEdit: () => void; onDelete: () => void }> = ({
  onEdit,
  onDelete,
}) => {
  const { t } = useApp();
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={onEdit}
        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[var(--dark-soft)]"
        aria-label={t.common.edit}
      >
        <Edit3 className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
        aria-label={t.common.delete}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
};

const PaginationBar: React.FC<{
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (next: number) => void;
}> = ({ page, totalPages, totalCount, onPageChange }) => {
  const { t } = useApp();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-[var(--dark-muted)]">
      <span>{t.common.entriesCount.replace('{count}', String(totalCount))}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
        >
          {t.common.previous}
        </button>
        <span className="font-mono-num">
          {t.common.pageOf
            .replace('{page}', String(page))
            .replace('{total}', String(totalPages))}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
        >
          {t.common.next}
        </button>
      </div>
    </div>
  );
};

const BulkMcqStudioEditor: React.FC<{
  rawText: string;
  onChangeRawText: (next: string) => void;
  parsed: ReturnType<typeof parseBulkMcqs>;
  correctOverrides: Record<number, number>;
  onSelectCorrect: (qIdx: number, optIdx: number) => void;
}> = ({ rawText, onChangeRawText, parsed, correctOverrides, onSelectCorrect }) => {
  return (
    <div className="grid h-full min-h-[380px] grid-cols-1 divide-y divide-slate-200 xl:grid-cols-2 xl:divide-x xl:divide-y-0 dark:divide-[var(--dark-line)]">
      {/* Left Pane: Distraction-Free MCQ Input */}
      <div className="flex min-h-[260px] flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Write or Paste MCQs
          </span>
          <span className="font-mono-num text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
            Mark [Correct] or *
          </span>
        </div>

        <textarea
          value={rawText}
          onChange={(e) => onChangeRawText(e.target.value)}
          placeholder={`1. Battle of Khanwa was fought between?\nA) Babur and Rana Sanga [Correct]\nB) Humayun and Sher Khan\nC) Akbar and Rana Pratap\nD) Lodi and Rana Sanga\nExplanation: This landmark battle was fought in 1527.\n\n2. Next question...\nA) Option 1\nB) Option 2 *\nC) Option 3\nD) Option 4`}
          className="min-h-[220px] w-full flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50/70 p-3 font-mono-num text-xs leading-relaxed text-slate-900 transition-colors focus:border-[var(--navy)] focus:bg-white focus:outline-none dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-slate-100 dark:focus:border-[var(--yellow)]"
        />

        <p className="mt-2 text-[11px] text-slate-500 dark:text-[var(--dark-muted)]">
          Separate questions by numbering (<code className="font-mono-num font-semibold">1.</code>,{' '}
          <code className="font-mono-num font-semibold">2.</code>) or blank lines · Use{' '}
          <code className="font-mono-num font-semibold">[Correct]</code>,{' '}
          <code className="font-mono-num font-semibold">*</code>, or{' '}
          <code className="font-mono-num font-semibold">Answer: A</code> · Add{' '}
          <code className="font-mono-num font-semibold">Explanation:</code> below options.
        </p>
      </div>

      {/* Right Pane: Clean Auto-Separated Live Preview */}
      <div className="flex min-h-[260px] flex-col overflow-hidden p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Live Auto-Separated Preview
          </span>
          <span className="font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {parsed.items.length} ready
          </span>
        </div>

        <div className="min-h-0 flex-1 divide-y divide-slate-200/80 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/40 dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
          {parsed.items.length === 0 && parsed.warnings.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-[var(--dark-muted)]">
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                Paste 5, 20, or 100 MCQs on the left
              </p>
              <p className="mt-1 max-w-xs">
                Questions, options A–D, correct answers, and explanations appear here automatically.
              </p>
            </div>
          ) : (
            <>
              {parsed.warnings.map((w, idx) => (
                <div
                  key={`warn-${idx}`}
                  className="flex items-start gap-2 bg-amber-50/80 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <div>
                    <strong className="font-mono-num">Q{w.index}:</strong> {w.message}
                  </div>
                </div>
              ))}

              {parsed.items.map((item, qIdx) => {
                const activeCorrect =
                  correctOverrides[qIdx] !== undefined
                    ? correctOverrides[qIdx]
                    : item.correctIndex;
                return (
                  <div key={item.tempId} className="p-3 text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      <span className="mr-1.5 font-mono-num font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                        Q{qIdx + 1}.
                      </span>
                      {item.question}
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {item.options.map((opt, oIdx) => {
                        const isRight = oIdx === activeCorrect;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => onSelectCorrect(qIdx, oIdx)}
                            title="Click to mark as correct answer"
                            className={`flex items-center justify-between gap-1.5 rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                              isRight
                                ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-slate-200'
                            }`}
                          >
                            <span className="min-w-0 truncate">
                              <strong className="font-mono-num">{'ABCDEF'[oIdx]}.</strong> {opt}
                            </span>
                            {isRight && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                          </button>
                        );
                      })}
                    </div>
                    {item.explanation && (
                      <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-700 dark:text-slate-200">Explanation:</strong>{' '}
                        {item.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  flushBody?: boolean;
}> = ({ title, subtitle, onClose, children, maxWidthClass = 'max-w-lg', flushBody = false }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
    <div className="fixed inset-0 bg-slate-950/60" onClick={onClose} aria-hidden="true" />
    <div
      className={`relative z-10 flex w-full flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] ${maxWidthClass} ${
        flushBody
          ? 'h-[92vh] max-h-[92vh] overflow-hidden'
          : 'max-h-[92vh] overflow-y-auto p-4 sm:p-6'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 ${
          flushBody
            ? 'shrink-0 border-b border-slate-200 px-5 py-3.5 dark:border-[var(--dark-line)]'
            : 'mb-4'
        }`}
      >
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 truncate font-mono-num text-xs text-slate-500 dark:text-[var(--dark-muted)]">
              {subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[var(--dark-soft)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);
