import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowRight, Bell, ChevronRight, ExternalLink, Megaphone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOGO_URL, type SiteCommunityConfig } from '../data/demoData';

export const SESSION_POPUP_KEY = 'ltg_visit_popup_seen_v1';

export function sanitizeExternalUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return '';
}

export interface SocialChannelItem {
  key: 'youtube' | 'telegram' | 'instagram' | 'whatsapp' | 'facebook' | 'twitter';
  label: string;
  cta: string;
  href: string;
  pillBg: string;
  cardBorder: string;
  iconBg: string;
  icon: React.ReactNode;
}

const YouTubeSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.14A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
  </svg>
);

const TelegramSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0Zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635Z" />
  </svg>
);

const InstagramSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
  </svg>
);

const WhatsAppSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M12.04 2a9.93 9.93 0 0 0-8.46 15.13L2 22l5.02-1.52A9.93 9.93 0 1 0 12.04 2Zm5.8 14.07c-.24.68-1.4 1.3-1.94 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.38-5.15-4.58-.15-.2-1.23-1.64-1.23-3.12 0-1.48.77-2.21 1.05-2.51.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.3.32-.13.62.17.3.78 1.28 1.67 2.08 1.15 1.02 2.12 1.34 2.42 1.49.3.15.47.12.65-.08.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.07.12.07.72-.17 1.4Z" />
  </svg>
);

const FacebookSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.95c-.28-.04-1.23-.12-2.34-.12-2.32 0-3.91 1.42-3.91 4.02V11H7.7v3h2.65v8h3.15Z" />
  </svg>
);

const TwitterSvg = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
  </svg>
);

export function buildSocialChannels(cfg: SiteCommunityConfig): SocialChannelItem[] {
  const candidates: Array<SocialChannelItem | null> = [
    sanitizeExternalUrl(cfg.youtubeUrl)
      ? {
          key: 'youtube',
          label: 'YouTube',
          cta: 'Subscribe for Free Classes',
          href: sanitizeExternalUrl(cfg.youtubeUrl),
          pillBg: 'bg-[#dc2626] text-white hover:bg-[#b91c1c]',
          cardBorder: 'border-red-200 hover:border-red-400 dark:border-red-900/50',
          iconBg: 'bg-[#dc2626] text-white',
          icon: <YouTubeSvg />,
        }
      : null,
    sanitizeExternalUrl(cfg.telegramUrl)
      ? {
          key: 'telegram',
          label: 'Telegram',
          cta: 'Join for Daily PDFs & Quiz',
          href: sanitizeExternalUrl(cfg.telegramUrl),
          pillBg: 'bg-[#0284c7] text-white hover:bg-[#0369a1]',
          cardBorder: 'border-sky-200 hover:border-sky-400 dark:border-sky-900/50',
          iconBg: 'bg-[#0284c7] text-white',
          icon: <TelegramSvg />,
        }
      : null,
    sanitizeExternalUrl(cfg.instagramUrl)
      ? {
          key: 'instagram',
          label: 'Instagram',
          cta: 'Follow for GK Reels & Tips',
          href: sanitizeExternalUrl(cfg.instagramUrl),
          pillBg: 'bg-gradient-to-r from-[#d946ef] to-[#f97316] text-white hover:brightness-95',
          cardBorder: 'border-pink-200 hover:border-pink-400 dark:border-pink-900/50',
          iconBg: 'bg-gradient-to-br from-[#d946ef] to-[#f97316] text-white',
          icon: <InstagramSvg />,
        }
      : null,
    sanitizeExternalUrl(cfg.whatsappUrl)
      ? {
          key: 'whatsapp',
          label: 'WhatsApp',
          cta: 'Join WhatsApp Channel',
          href: sanitizeExternalUrl(cfg.whatsappUrl),
          pillBg: 'bg-[#16A36A] text-white hover:bg-[#128454]',
          cardBorder: 'border-emerald-200 hover:border-emerald-400 dark:border-emerald-900/50',
          iconBg: 'bg-[#16A36A] text-white',
          icon: <WhatsAppSvg />,
        }
      : null,
    sanitizeExternalUrl(cfg.facebookUrl)
      ? {
          key: 'facebook',
          label: 'Facebook',
          cta: 'Follow Community Page',
          href: sanitizeExternalUrl(cfg.facebookUrl),
          pillBg: 'bg-[var(--navy-soft)] text-white hover:bg-[var(--navy)]',
          cardBorder: 'border-[var(--light-line)] hover:border-[var(--navy)] dark:border-[var(--dark-line)]',
          iconBg: 'bg-[var(--navy-soft)] text-white',
          icon: <FacebookSvg />,
        }
      : null,
    sanitizeExternalUrl(cfg.twitterUrl)
      ? {
          key: 'twitter',
          label: 'X / Twitter',
          cta: 'Follow Exam Updates',
          href: sanitizeExternalUrl(cfg.twitterUrl),
          pillBg: 'bg-[var(--dark-soft)] text-white hover:bg-[var(--dark-bg)]',
          cardBorder: 'border-[var(--light-line)] hover:border-[var(--dark-muted)] dark:border-[var(--dark-line)]',
          iconBg: 'bg-[var(--dark-soft)] text-white',
          icon: <TwitterSvg />,
        }
      : null,
  ];
  return candidates.filter((item): item is SocialChannelItem => item !== null);
}

export const FooterSocialLinks: React.FC<{ onOpenPopup: () => void }> = ({ onOpenPopup }) => {
  const { state } = useApp();
  const channels = useMemo(() => buildSocialChannels(state.communityConfig), [state.communityConfig]);

  return (
    <div className="mt-5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">
          Official Channels
        </span>
        <button
          type="button"
          onClick={onOpenPopup}
          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-[var(--yellow)] underline-offset-2 hover:underline"
        >
          <Bell className="h-3 w-3" />
          <span>Alerts &amp; Links</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {channels.map((ch) => (
          <a
            key={ch.key}
            href={ch.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ch.label}
            title={`${ch.label} — ${ch.cta}`}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5 hover:opacity-95 ${ch.pillBg}`}
          >
            {ch.icon}
            <span>{ch.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
};

function getNoticeAccent(type: string): { bar: string; badge: string; dot: string } {
  const t = (type || '').toLowerCase();
  if (t.includes('exam') || t.includes('job') || t.includes('alert') || t.includes('urgent')) {
    return {
      bar: 'bg-[#0B63F6]',
      badge: 'bg-[#EAF3FF] text-[#0B63F6] dark:bg-[#0B63F6]/20 dark:text-[#7BB4FF]',
      dot: 'bg-[#0B63F6]',
    };
  }
  if (t.includes('quiz') || t.includes('test') || t.includes('mock')) {
    return {
      bar: 'bg-[#0D9488]',
      badge: 'bg-[#ECFDF8] text-[#0F766E] dark:bg-[#0D9488]/20 dark:text-[#5EEAD4]',
      dot: 'bg-[#0D9488]',
    };
  }
  if (t.includes('pdf') || t.includes('note') || t.includes('material')) {
    return {
      bar: 'bg-[#D97706]',
      badge: 'bg-[#FFF7E6] text-[#B45309] dark:bg-[#FFC928]/15 dark:text-[#FFC928]',
      dot: 'bg-[#FFC928]',
    };
  }
  return {
    bar: 'bg-[#06285C] dark:bg-[#FFC928]',
    badge: 'bg-[#EEF3FB] text-[#06285C] dark:bg-white/10 dark:text-[#E2ECFF]',
    dot: 'bg-[#06285C] dark:bg-[#FFC928]',
  };
}

export const WelcomeNotificationPopup: React.FC<{
  open: boolean;
  onClose: () => void;
  configOverride?: SiteCommunityConfig;
}> = ({ open, onClose, configOverride }) => {
  const { state, unreadNotificationsCount } = useApp();
  const cfg = configOverride || state.communityConfig;

  const channels = useMemo(() => buildSocialChannels(cfg), [cfg]);
  const latestNotices = useMemo(
    () => state.notificationsList.filter((n) => n.published !== false).slice(0, 3),
    [state.notificationsList]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const rawTitle = (cfg.popupTitle || 'Welcome to LearnWith TG!').trim();
  const titleWords = rawTitle.split(/\s+/);
  const titleLead = titleWords.length > 2 ? titleWords.slice(0, -1).join(' ') : rawTitle;
  const titleAccent = titleWords.length > 2 ? titleWords[titleWords.length - 1] : '';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-popup-title"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-[#04142E]/70 backdrop-blur-sm"
              onClick={onClose}
              aria-hidden="true"
            />

            {/* Split Editorial Notification Bulletin Card */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-[#CFE1FC] bg-white shadow-[0_28px_70px_rgba(4,20,46,0.42)] sm:rounded-[28px] md:grid md:max-h-[88vh] md:grid-cols-12 dark:border-[#1E3B6E] dark:bg-[#0D1F3C]"
            >
              {/* Mobile Drag Handle Indicator */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-1 w-10 -translate-x-1/2 rounded-full bg-white/40 md:hidden"
              />

              {/* Floating Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close popup"
                className="absolute right-3.5 top-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#06285C]/50 text-white backdrop-blur-xs transition-all hover:rotate-90 hover:bg-[#06285C]/80 active:scale-95 md:border-[#D4E4FC] md:bg-[#F4F8FF] md:text-[#06285C] md:hover:bg-[#E6F0FF] dark:md:border-[#24477F] dark:md:bg-[#0A1932] dark:md:text-white dark:md:hover:bg-[#132C52]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Left Showcase Rail — Royal Navy, Sky Glow & Gold */}
              <div className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(155deg,#041A3E_0%,#06285C_52%,#0B63F6_100%)] px-5 pb-5 pt-7 text-white md:col-span-5 md:p-6">
                {/* Ambient radial glow & Ashoka-inspired concentric lines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(255,201,40,0.28),transparent_68%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.28),transparent_70%)]"
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 200"
                  className="pointer-events-none absolute -bottom-12 -right-12 h-48 w-48 text-white opacity-[0.09]"
                  fill="none"
                >
                  <circle cx="100" cy="100" r="82" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 7" />
                  <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="100" cy="100" r="38" stroke="currentColor" strokeWidth="1" />
                </svg>

                {/* Top Brand + Heading */}
                <div className="relative z-10 pr-8 md:pr-0">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <motion.div
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                        className="rounded-full border-2 border-[#FFC928]/80 bg-white p-1 shadow-[0_6px_20px_rgba(0,0,0,0.28)]"
                      >
                        <img
                          src={state.pdfBranding.logoDataUrl || state.pdfBranding.logoUrl || LOGO_URL}
                          alt="LEARN WITH TG"
                          className="h-12 w-12 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </motion.div>
                      <motion.span
                        initial={{ rotate: 0 }}
                        animate={{ rotate: [0, -16, 16, -10, 10, 0] }}
                        transition={{ duration: 0.75, delay: 0.25, ease: 'easeInOut' }}
                        aria-hidden="true"
                        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#06285C] bg-[#FFC928] text-[#06285C] shadow-sm"
                      >
                        <Bell className="h-3 w-3" />
                      </motion.span>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-bold tracking-wide text-[#FFC928]">
                        LEARN WITH TG
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-white/85">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
                        <span>
                          {unreadNotificationsCount > 0
                            ? `${unreadNotificationsCount} Unread Alerts`
                            : 'Live Updates Bulletin'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <h2
                    id="welcome-popup-title"
                    className="mt-4 font-editorial text-2xl font-bold leading-[1.15] tracking-tight text-white text-balance md:mt-5 md:text-[26px]"
                  >
                    {titleLead}
                    {titleAccent && (
                      <>
                        {' '}
                        <em className="italic text-[#FFC928]">{titleAccent}</em>
                      </>
                    )}
                  </h2>

                  {cfg.popupSubtitle && (
                    <p className="mt-2 text-xs leading-relaxed text-[#DCEAFF] sm:text-[13px]">
                      {cfg.popupSubtitle}
                    </p>
                  )}

                  {/* Highlight Announcement Glass Card */}
                  {cfg.popupHighlight && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#FFC928]/45 bg-white/10 p-3 text-xs text-white backdrop-blur-xs"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFC928] text-[#06285C]">
                        <Megaphone className="h-3.5 w-3.5" />
                      </span>
                      <p className="font-medium leading-relaxed text-[#FFF9E6]">
                        {cfg.popupHighlight}
                      </p>
                    </motion.div>
                  )}
                </div>

                {/* Desktop Footer Guarantee Strip inside Navy Rail */}
                <div className="relative z-10 mt-5 hidden items-center justify-between border-t border-white/15 pt-3.5 text-[11px] font-medium text-[#CFE1FC] md:flex">
                  <span>100% Free Preparation</span>
                  <span className="font-semibold text-[#FFC928]">EN · বাংলা · हिन्दी</span>
                </div>
              </div>

              {/* Right Content Panel — Crisp White Updates & Channels */}
              <div className="flex min-h-0 flex-1 flex-col bg-[#F8FBFF] md:col-span-7 dark:bg-[#0B1B34]">
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 md:pr-6">
                  {/* Latest Notifications Section */}
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2 md:pr-10">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#0B63F6] dark:bg-[#0B63F6]/20 dark:text-[#7BB4FF]">
                          <Bell className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <div className="text-xs font-extrabold tracking-tight text-[#06285C] sm:text-sm dark:text-white">
                            Latest Alerts
                          </div>
                        </div>
                      </div>
                      <Link
                        to="/notifications"
                        onClick={onClose}
                        className="group inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#D4E4FC] bg-white px-3 py-1 text-[11px] font-bold text-[#0B63F6] transition-colors hover:border-[#0B63F6] hover:bg-[#EAF3FF] dark:border-[#24477F] dark:bg-[#0D1F3C] dark:text-[#FFC928] dark:hover:bg-[#132C52]"
                      >
                        <span>View all</span>
                        <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </Link>
                    </div>

                    {latestNotices.length > 0 ? (
                      <div className="space-y-2">
                        {latestNotices.map((n, idx) => {
                          const accent = getNoticeAccent(n.type);
                          return (
                            <motion.div
                              key={n.id}
                              initial={{ opacity: 0, x: 10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                duration: 0.28,
                                delay: 0.08 + idx * 0.05,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                            >
                              <Link
                                to="/notifications"
                                onClick={onClose}
                                className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[#DCE8FA] bg-white py-2.5 pl-4 pr-3 shadow-[0_2px_10px_rgba(6,40,92,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0B63F6]/45 hover:shadow-[0_8px_20px_rgba(11,99,246,0.1)] dark:border-[#1E3B6E] dark:bg-[#0F2445] dark:hover:border-[#38BDF8]/50"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`absolute inset-y-2.5 left-1.5 w-1 rounded-full ${accent.bar}`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-bold ${accent.badge}`}>
                                      <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                                      {n.type}
                                    </span>
                                    <span className="font-mono-num font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                                      {n.date}
                                    </span>
                                  </div>
                                  <div className="mt-1 truncate text-xs font-bold text-[#06285C] sm:text-[13px] dark:text-white">
                                    {n.title}
                                  </div>
                                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#526581] dark:text-[#A3B8D8]">
                                    {n.message}
                                  </p>
                                </div>
                                <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0B63F6] dark:group-hover:text-[#FFC928]" />
                              </Link>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[#CBDDF7] bg-white px-4 py-4 text-center text-xs text-[#526581] dark:border-[#24477F] dark:bg-[#0F2445] dark:text-[#A3B8D8]">
                        Stay tuned for daily quiz alerts, PDFs, and exam updates!
                      </div>
                    )}
                  </div>

                  {/* Official Social Media Channels */}
                  {channels.length > 0 && (
                    <div>
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#526581] dark:text-[#94A3B8]">
                          Join Official Channels
                        </span>
                        <span className="text-[11px] font-semibold text-[#0D9488] dark:text-[#5EEAD4]">
                          Free PDFs &amp; Daily Quiz
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {channels.map((ch, idx) => (
                          <motion.a
                            key={ch.key}
                            href={ch.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            transition={{
                              duration: 0.24,
                              delay: 0.16 + idx * 0.04,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className={`group flex items-center justify-between gap-2 rounded-2xl border bg-white p-2.5 shadow-[0_2px_8px_rgba(6,40,92,0.03)] transition-all duration-150 hover:shadow-[0_6px_16px_rgba(6,40,92,0.08)] dark:bg-[#0F2445] dark:hover:bg-[#152F58] ${ch.cardBorder}`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-xs transition-transform duration-150 group-hover:scale-105 ${ch.iconBg}`}
                              >
                                {ch.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-[#06285C] dark:text-white">
                                  {ch.label}
                                </div>
                                <div className="truncate text-[10.5px] text-[#526581] dark:text-[#94A3B8]">
                                  {ch.cta}
                                </div>
                              </div>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0B63F6] dark:group-hover:text-[#FFC928]" />
                          </motion.a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Sticky Action Footer */}
                <div className="flex items-center justify-between gap-3 border-t border-[#DCE8FA] bg-white px-4 py-3.5 sm:px-6 dark:border-[#1E3B6E] dark:bg-[#0D1F3C]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-semibold text-[#526581] transition-colors hover:text-[#06285C] dark:text-[#94A3B8] dark:hover:text-white"
                  >
                    Maybe later
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FFC928]/80 bg-[linear-gradient(135deg,#0B63F6_0%,#06285C_100%)] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(11,99,246,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] sm:text-[13px]"
                  >
                    <span>Continue to Website</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#FFC928] transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
