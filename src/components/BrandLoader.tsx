import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export interface BrandLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  sublabel?: string;
  showTrack?: boolean;
  className?: string;
}

export const BrandLoader: React.FC<BrandLoaderProps> = ({
  size = 'md',
  label,
  sublabel,
  showTrack = false,
  className = '',
}) => {
  const iconBox =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${className}`}
    >
      <div className={`relative grid place-items-center ${iconBox}`}>
        <svg
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          {/* Outer subtle track ring */}
          <circle
            cx="40"
            cy="40"
            r="35"
            className="stroke-[var(--light-line)] dark:stroke-[var(--dark-line)]"
            strokeWidth="2"
          />

          {/* Primary sweeping arc (Maroon / Gold) */}
          <circle
            cx="40"
            cy="40"
            r="35"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeDasharray="68 152"
            className="animate-tg-orbit-cw stroke-[var(--navy)] dark:stroke-[var(--yellow)]"
          />

          {/* Inner counter-rotating accent arc */}
          <circle
            cx="40"
            cy="40"
            r="28.5"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray="36 145"
            className="animate-tg-orbit-ccw stroke-[var(--yellow)] dark:stroke-[var(--hero-muted)]"
          />

          {/* Rising knowledge spark */}
          <path
            d="M40 16.5L41.6 20.4L45.5 22L41.6 23.6L40 27.5L38.4 23.6L34.5 22L38.4 20.4L40 16.5Z"
            className="animate-tg-float-spark fill-[var(--yellow)]"
          />

          {/* Open Book Base */}
          <path
            d="M23 33.5C23 31.8 24.3 30.6 26 30.8C30.8 31.2 35.6 32.8 40 35.4C44.4 32.8 49.2 31.2 54 30.8C55.7 30.6 57 31.8 57 33.5V49.2C57 50.6 55.9 51.7 54.5 51.9C49.6 52.5 44.7 54.1 40 56.5C35.3 54.1 30.4 52.5 25.5 51.9C24.1 51.7 23 50.6 23 49.2V33.5Z"
            className="fill-white stroke-[var(--navy)] dark:fill-[var(--dark-surface)] dark:stroke-[var(--yellow)]"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Center Spine */}
          <line
            x1="40"
            y1="35.4"
            x2="40"
            y2="56.5"
            className="stroke-[var(--navy)] dark:stroke-[var(--yellow)]"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Animated Turning Inner Pages */}
          <path
            d="M28 36.8C31.5 37.3 34.8 38.4 37.6 40.1M28 42.4C31.5 42.9 34.8 44 37.6 45.7M52 36.8C48.5 37.3 45.2 38.4 42.4 40.1M52 42.4C48.5 42.9 45.2 44 42.4 45.7"
            className="animate-tg-page-turn stroke-[var(--navy)]/60 dark:stroke-[var(--yellow)]/75"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {(label || sublabel) && (
        <div className={size === 'lg' ? 'mt-4 space-y-1' : 'mt-2.5 space-y-0.5'}>
          {label && (
            <div
              className={`font-editorial font-bold tracking-tight text-[var(--navy)] dark:text-white ${
                size === 'lg' ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
              }`}
            >
              {label}
            </div>
          )}
          {sublabel && (
            <p className="text-xs font-medium text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
              {sublabel}
            </p>
          )}
        </div>
      )}

      {showTrack && (
        <div
          aria-hidden="true"
          className={`relative mt-4 overflow-hidden rounded-full bg-[var(--light-line)]/80 dark:bg-[var(--dark-line)] ${
            size === 'lg' ? 'h-1.5 w-48' : 'h-1 w-36'
          }`}
        >
          <div className="animate-tg-progress-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-[var(--navy)] via-[var(--yellow)] to-[var(--navy)] dark:from-[var(--yellow)] dark:via-amber-200 dark:to-[var(--yellow)]" />
        </div>
      )}
    </div>
  );
};

export const AppPreloader: React.FC = () => {
  const { t } = useApp();
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>(() => {
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return 'done';
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') return;
    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 520);
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 830);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden={phase === 'fading'}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--light-bg)] px-6 transition-all duration-300 ease-out dark:bg-[var(--dark-bg)] ${
        phase === 'fading' ? 'pointer-events-none scale-[1.015] opacity-0' : 'opacity-100'
      }`}
    >
      <BrandLoader
        size="lg"
        label={t.brand.name}
        sublabel={t.brand.tagline}
        showTrack
      />
    </div>
  );
};

export const NavigationProgressBar: React.FC = () => {
  const location = useLocation();
  const [navKey, setNavKey] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    setNavKey((prev) => prev + 1);
    setActive(true);
    const timer = window.setTimeout(() => {
      setActive(false);
    }, 430);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  if (!active) return null;

  return (
    <div
      key={navKey}
      aria-hidden="true"
      className="animate-tg-nav-ribbon pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2.5px] bg-gradient-to-r from-[var(--navy)] via-[var(--yellow)] to-[var(--navy)] dark:from-[var(--yellow)] dark:via-amber-200 dark:to-[var(--yellow)]"
    />
  );
};
