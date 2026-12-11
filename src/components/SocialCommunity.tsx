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

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-popup-title"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[var(--dark-bg)]/75 backdrop-blur-xs"
              onClick={onClose}
              aria-hidden="true"
            />

            {/* Architectural Popup Card */}
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[var(--light-line)] bg-[var(--light-surface)] shadow-2xl ring-1 ring-[var(--yellow)]/25 dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
            >
              {/* Crown Hairline Accent */}
              <div className="h-1 w-full bg-gradient-to-r from-[var(--yellow)] via-[#fde047] to-[var(--yellow)]" />

              {/* Layered Maroon & Gold Header */}
              <div className="relative overflow-hidden border-b border-[var(--dark-line)] bg-gradient-to-br from-[var(--brand-deep)] via-[var(--navy)] to-[#8B1D34] px-5 py-5 text-white sm:px-6">
                {/* Ambient radial light & geometric emblem rings */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(243,183,63,0.22),transparent_70%)]"
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 180 180"
                  className="pointer-events-none absolute -bottom-10 right-2 h-36 w-36 text-[var(--yellow)] opacity-15"
                  fill="none"
                >
                  <circle cx="90" cy="90" r="72" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
                  <circle cx="90" cy="90" r="52" stroke="currentColor" strokeWidth="1" />
                  <circle cx="90" cy="90" r="30" stroke="currentColor" strokeWidth="0.75" />
                </svg>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close popup"
                  className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-all hover:rotate-90 hover:bg-white/20 active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="relative flex items-start gap-3.5 pr-11">
                  {/* Framed Brand Emblem with Animated Bell Chime Badge */}
                  <div className="relative shrink-0">
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="rounded-2xl border border-[var(--yellow)]/50 bg-white/10 p-1 shadow-inner"
                    >
                      <img
                        src={state.pdfBranding.logoDataUrl || state.pdfBranding.logoUrl || LOGO_URL}
                        alt="LEARN WITH TG"
                        className="h-12 w-12 rounded-xl bg-white object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </motion.div>
                    <motion.span
                      initial={{ rotate: 0 }}
                      animate={{ rotate: [0, -14, 14, -9, 9, 0] }}
                      transition={{ duration: 0.7, delay: 0.2, ease: 'easeInOut' }}
                      aria-hidden="true"
                      className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--brand-deep)] bg-[var(--yellow)] text-[var(--accent-ink)] shadow-sm"
                    >
                      <Bell className="h-3.5 w-3.5" />
                    </motion.span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--yellow)]">
                      <span>Updates &amp; Community</span>
                      {unreadNotificationsCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num tabular-nums">
                            {unreadNotificationsCount} Unread
                          </span>
                        </>
                      )}
                    </div>
                    <h2
                      id="welcome-popup-title"
                      className="mt-1 font-display text-lg font-extrabold leading-tight text-balance sm:text-xl"
                    >
                      {cfg.popupTitle || 'Welcome to LEARN WITH TG!'}
                    </h2>
                    {cfg.popupSubtitle && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--hero-muted)] sm:text-sm">
                        {cfg.popupSubtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                {/* Highlight Announcement */}
                {cfg.popupHighlight && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-start gap-3 rounded-2xl border border-[var(--yellow)]/45 bg-[var(--light-soft)]/75 p-3.5 text-xs text-[var(--light-text)] dark:border-[var(--yellow)]/30 dark:bg-[var(--dark-soft)] dark:text-[#FEF08A]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--yellow)] text-[var(--accent-ink)]">
                      <Megaphone className="h-3.5 w-3.5" />
                    </span>
                    <p className="leading-relaxed font-medium">{cfg.popupHighlight}</p>
                  </motion.div>
                )}

                {/* Latest Notifications */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                      <Bell className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />
                      <span>Latest Notifications</span>
                      {unreadNotificationsCount > 0 && (
                        <span className="font-mono-num text-[11px] font-semibold text-[var(--navy)] tabular-nums dark:text-[var(--yellow)]">
                          · {unreadNotificationsCount} new
                        </span>
                      )}
                    </div>
                    <Link
                      to="/notifications"
                      onClick={onClose}
                      className="group inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-[var(--navy)] hover:underline dark:text-[var(--yellow)]"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  </div>

                  {latestNotices.length > 0 ? (
                    <div className="divide-y divide-[var(--light-line)] overflow-hidden rounded-2xl border border-[var(--light-line)] bg-[var(--light-bg)] dark:divide-[var(--dark-line)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)]">
                      {latestNotices.map((n, idx) => (
                        <motion.div
                          key={n.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.28,
                            delay: 0.12 + idx * 0.05,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                        >
                          <Link
                            to="/notifications"
                            onClick={onClose}
                            className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-white dark:hover:bg-[var(--dark-soft)]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                <span className="font-semibold text-[var(--navy)] dark:text-[var(--yellow)]">
                                  {n.type}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num tabular-nums">{n.date}</span>
                              </div>
                              <div className="mt-0.5 truncate text-xs font-bold text-[var(--light-text)] sm:text-sm dark:text-[var(--dark-text)]">
                                {n.title}
                              </div>
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                {n.message}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--light-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:group-hover:text-[var(--yellow)]" />
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[var(--light-line)] bg-[var(--light-bg)] px-4 py-3 text-xs text-[var(--light-muted)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-muted)]">
                      Stay tuned for daily quiz alerts, PDFs, and exam updates!
                    </div>
                  )}
                </div>

                {/* Official Social Media Channels */}
                {channels.length > 0 && (
                  <div>
                    <div className="mb-2.5 text-xs font-bold text-[var(--light-text)] dark:text-[var(--dark-text)]">
                      Official Channels · Free Notes, Videos &amp; Daily Alerts
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {channels.map((ch, idx) => (
                        <motion.a
                          key={ch.key}
                          href={ch.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.985 }}
                          transition={{
                            duration: 0.26,
                            delay: 0.18 + idx * 0.04,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`group flex items-center justify-between gap-2.5 rounded-2xl border bg-white p-2.5 transition-colors duration-150 hover:bg-[var(--light-bg)] dark:bg-[var(--dark-bg)] dark:hover:bg-[var(--dark-soft)] ${ch.cardBorder}`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${ch.iconBg}`}
                            >
                              {ch.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[var(--light-text)] sm:text-sm dark:text-[var(--dark-text)]">
                                {ch.label}
                              </div>
                              <div className="truncate text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                                {ch.cta}
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--light-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-[var(--dark-muted)]" />
                        </motion.a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--light-line)] pt-3.5 dark:border-[var(--dark-line)]">
                  <span className="text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                    100% Free preparation platform
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="group inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[var(--yellow)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--yellow-hover)] active:scale-[0.98] sm:text-sm"
                  >
                    <span>Continue to Website</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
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
