import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Map as MapIcon, Maximize2, Minimize2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLoader } from '../components/BrandLoader';

export const IndiaMapPage: React.FC = () => {
  const { state } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const retriedSwBypassRef = useRef(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isInsideAtlasIframe =
    typeof window !== 'undefined' &&
    (window.name === 'tg-india-map-frame' ||
      (window.frameElement instanceof Element &&
        window.frameElement.getAttribute('data-tg-atlas-frame') === '1'));

  const initialSrcRef = useRef(`/india-map.html?v=20261227a&theme=${state.theme}&lang=${state.language}`);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage({ type: 'tg-theme', theme: state.theme }, '*');
    } catch {
      // Ignore cross-window messaging restrictions
    }
  }, [state.theme]);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage({ type: 'tg-lang', lang: state.language }, '*');
    } catch {
      // Ignore cross-window messaging restrictions
    }
  }, [state.language]);

  useEffect(() => {
    const publishedExtras = (state.atlasStateExtras || []).filter((x) => x.published);
    try {
      localStorage.setItem('tg_atlas_state_extras_v1', JSON.stringify(publishedExtras));
    } catch {
      // Ignore storage quota errors
    }
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage({ type: 'tg-state-extras', extras: publishedExtras }, '*');
    } catch {
      // Ignore cross-window messaging restrictions
    }
  }, [state.atlasStateExtras]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      try {
        iframeRef.current?.contentWindow?.postMessage({ type: 'tg-fullscreen', fullscreen: active }, '*');
      } catch {
        // Ignore cross-window messaging restrictions
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  if (isInsideAtlasIframe) {
    return null;
  }

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser/iframe permissions
    }
  };

  const handleRetryMap = () => {
    setLoadError(false);
    setIframeLoaded(false);
    retriedSwBypassRef.current = false;
    if (iframeRef.current) {
      iframeRef.current.src = `/india-map.html?v=20261227a-${Date.now()}&theme=${state.theme}&lang=${state.language}`;
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-0 py-0 sm:px-6 sm:py-5 lg:px-8">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--light-line)] bg-[var(--light-surface)] px-3 py-1.5 sm:mb-3 sm:gap-3 sm:rounded-2xl sm:border sm:px-4 sm:py-3 sm:shadow-xs dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--navy)] text-white sm:h-10 sm:w-10 dark:bg-[var(--yellow)] dark:text-[var(--dark-bg)]">
            <MapIcon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-editorial text-sm font-bold tracking-tight text-[var(--navy)] sm:text-xl dark:text-white">
              India Interactive Atlas
            </h1>
            <p className="hidden truncate text-xs text-[var(--light-muted)] sm:block dark:text-[var(--dark-muted)]">
              28 States &amp; 8 Union Territories · State GK, Education, Compare &amp; Map Quiz
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-2.5 text-xs font-semibold text-[var(--light-text)] transition-colors hover:bg-[var(--light-soft)] sm:h-9 sm:px-3 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>

          <a
            href={`/india-map.html?v=20261227a&theme=${state.theme}&lang=${state.language}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open atlas in full tab"
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 sm:h-9 sm:px-3 dark:bg-[var(--yellow)] dark:text-[var(--dark-bg)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Full Tab</span>
          </a>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`relative overflow-hidden bg-[var(--light-surface)] dark:bg-[var(--dark-surface)] ${
          isFullscreen
            ? 'h-screen w-screen rounded-none border-0'
            : 'rounded-none border-0 sm:rounded-2xl sm:border sm:border-[var(--light-line)] sm:shadow-sm dark:sm:border-[var(--dark-line)]'
        }`}
      >
        {!iframeLoaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--light-surface)]/95 dark:bg-[var(--dark-surface)]/95">
            <BrandLoader
              size="md"
              label="Loading India Atlas…"
              sublabel="28 States & 8 Union Territories"
              showTrack
            />
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[var(--light-surface)] p-6 text-center dark:bg-[var(--dark-surface)]">
            <MapIcon className="h-10 w-10 text-[var(--navy)] dark:text-[var(--yellow)]" />
            <p className="max-w-md text-sm font-semibold text-[var(--light-text)] dark:text-[var(--dark-text)]">
              India Interactive Atlas failed to initialize inside the frame.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRetryMap}
                className="inline-flex h-9 items-center rounded-xl bg-[var(--navy)] px-4 text-xs font-semibold text-white dark:bg-[var(--yellow)] dark:text-[var(--dark-bg)]"
              >
                Reload Map
              </button>
              <a
                href={`/india-map.html?v=20261227a&theme=${state.theme}&lang=${state.language}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-white px-4 text-xs font-semibold text-[var(--light-text)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Full Tab</span>
              </a>
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          name="tg-india-map-frame"
          data-tg-atlas-frame="1"
          src={initialSrcRef.current}
          title="India Interactive Atlas — Learn With TG"
          onLoad={() => {
            let doc: Document | null = null;
            try {
              doc = iframeRef.current?.contentDocument || null;
            } catch {
              doc = null;
            }
            const servedSpaFallback = Boolean(
              doc && doc.getElementById('root') && !doc.getElementById('india-map')
            );
            if (servedSpaFallback) {
              if (!retriedSwBypassRef.current) {
                retriedSwBypassRef.current = true;
                void (async () => {
                  try {
                    if ('serviceWorker' in navigator) {
                      const regs = await navigator.serviceWorker.getRegistrations();
                      await Promise.all(regs.map((r) => r.unregister()));
                    }
                  } catch {
                    // Ignore SW cleanup restrictions
                  }
                  if (iframeRef.current) {
                    iframeRef.current.src = `/india-map.html?v=20261227a-${Date.now()}&theme=${state.theme}&lang=${state.language}`;
                  }
                })();
                return;
              }
              setLoadError(true);
              setIframeLoaded(true);
              return;
            }

            setLoadError(false);
            setIframeLoaded(true);
            try {
              const win = iframeRef.current?.contentWindow;
              win?.postMessage({ type: 'tg-theme', theme: state.theme }, '*');
              win?.postMessage({ type: 'tg-lang', lang: state.language }, '*');
              win?.postMessage({ type: 'tg-fullscreen', fullscreen: Boolean(document.fullscreenElement) }, '*');
              win?.postMessage(
                {
                  type: 'tg-state-extras',
                  extras: (state.atlasStateExtras || []).filter((x) => x.published),
                },
                '*'
              );
            } catch {
              // Ignore cross-window messaging restrictions
            }
          }}
          className={`block w-full border-0 ${
            isFullscreen
              ? 'h-screen w-screen'
              : 'h-[calc(100dvh-158px)] min-h-[380px] sm:h-[calc(100vh-215px)] sm:min-h-[660px]'
          }`}
          allowFullScreen
        />
      </div>
    </div>
  );
};
