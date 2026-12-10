import React, { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  Download,
  ExternalLink,
  FileWarning,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

let pdfjsLoaderPromise: Promise<typeof import('pdfjs-dist')> | null = null;
async function loadPdfJs() {
  if (!pdfjsLoaderPromise) {
    pdfjsLoaderPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, workerMod]) => {
      lib.GlobalWorkerOptions.workerSrc = workerMod.default;
      return lib;
    });
  }
  return pdfjsLoaderPromise;
}

interface PdfViewerModalProps {
  title: string;
  src: string;
  bytes?: Uint8Array;
  onDownload?: () => void;
  onClose: () => void;
  closeLabel?: string;
}

function getGoogleDrivePreviewUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('drive.google.com')) return null;
    const pathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const id = pathMatch?.[1] || parsed.searchParams.get('id');
    if (!id) return null;
    return `https://drive.google.com/file/d/${id}/preview`;
  } catch {
    return null;
  }
}

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  scrollRoot: HTMLDivElement | null;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  scrollRoot,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 3);
  const [rendered, setRendered] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number>(1.414);

  useEffect(() => {
    if (shouldRender) return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { root: scrollRoot, rootMargin: '500px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldRender, scrollRoot]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.height / Math.max(1, baseViewport.width));

        const targetWidth = Math.max(260, containerWidth) * zoom;
        const cssScale = targetWidth / Math.max(1, baseViewport.width);
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: cssScale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);
        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        await renderTask.promise;
        if (!cancelled) {
          setRendered(true);
        }
      } catch (err) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          err.name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, shouldRender]);

  const placeholderWidth = Math.floor(Math.max(260, containerWidth) * zoom);
  const placeholderHeight = Math.floor(placeholderWidth * aspectRatio);

  return (
    <div
      ref={wrapperRef}
      className="relative flex flex-col items-center overflow-hidden rounded-lg border border-[var(--light-line)] bg-white shadow-sm dark:border-[var(--dark-line)]"
      style={
        rendered
          ? undefined
          : { width: `${placeholderWidth}px`, minHeight: `${placeholderHeight}px` }
      }
    >
      <canvas ref={canvasRef} className="block max-w-none bg-white" />
      {!rendered && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/80 text-xs font-semibold text-[var(--light-muted)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--navy)]" />
          Loading page {pageNumber}…
        </div>
      )}
      <div className="w-full border-t border-[var(--light-line)] bg-[#F8FAFC] px-3 py-1 text-right font-mono-num text-[11px] font-semibold text-[var(--light-muted)]">
        Page {pageNumber} / {pdfDoc.numPages}
      </div>
    </div>
  );
};

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  title,
  src,
  bytes,
  onDownload,
  onClose,
  closeLabel = 'Close',
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(760);
  const [zoom, setZoom] = useState<number>(1);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [fallbackMode, setFallbackMode] = useState<'none' | 'gdrive' | 'external'>('none');
  const [gDriveUrl, setGDriveUrl] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const available = el.clientWidth - 32;
      if (available > 180) {
        setContainerWidth(Math.min(860, available));
      }
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeDoc: pdfjsLib.PDFDocumentProxy | null = null;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    setLoading(true);
    setPdfDoc(null);
    setNumPages(0);
    setFallbackMode('none');
    setGDriveUrl(null);

    const drivePreview = !bytes ? getGoogleDrivePreviewUrl(src) : null;
    if (drivePreview) {
      setGDriveUrl(drivePreview);
      setFallbackMode('gdrive');
      setLoading(false);
      return;
    }

    const loadPdf = async () => {
      try {
        const pdfjs = await loadPdfJs();
        if (cancelled) return;
        loadingTask = bytes
          ? pdfjs.getDocument({ data: bytes.slice() })
          : pdfjs.getDocument({ url: src });
        const docProxy = await loadingTask.promise;
        if (cancelled) {
          void docProxy.cleanup();
          return;
        }
        activeDoc = docProxy;
        setPdfDoc(docProxy);
        setNumPages(docProxy.numPages);
        setLoading(false);
      } catch {
        if (cancelled) return;
        setFallbackMode('external');
        setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      if (activeDoc) {
        try {
          void activeDoc.cleanup();
        } catch {
          // Ignore cleanup errors
        }
      }
      if (loadingTask) {
        try {
          void loadingTask.destroy();
        } catch {
          // Ignore destroy errors
        }
      }
    };
  }, [src, bytes]);

  const isExternalHttpUrl = /^https?:\/\//i.test(src);

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-[var(--dark-bg)]/80 backdrop-blur-xs"
          onClick={onClose}
          aria-hidden="true"
        />
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-2xl dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
        >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--navy-soft)] bg-[var(--navy)] px-4 py-3 text-white sm:px-5">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-sm font-bold sm:text-base">{title}</h3>
            {numPages > 0 && (
              <p className="font-mono-num text-[11px] font-semibold text-[var(--yellow)]">
                {numPages} {numPages === 1 ? 'page' : 'pages'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pdfDoc && (
              <div className="flex items-center gap-1 rounded-lg bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out"
                  className="rounded-md p-1.5 text-white hover:bg-white/15"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center font-mono-num text-xs font-bold">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in"
                  className="rounded-md p-1.5 text-white hover:bg-white/15"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>
            )}

            {onDownload && (
              <button
                type="button"
                onClick={onDownload}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--yellow)] px-3 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--yellow-hover)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </button>
            )}

            {isExternalHttpUrl && (
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Open Tab</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-auto bg-[var(--light-soft)] p-4 dark:bg-[var(--dark-bg)]"
        >
          {loading && (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-sm font-semibold text-[var(--navy)] dark:text-white">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--navy)] dark:text-[var(--yellow)]" />
              <span>Rendering PDF pages…</span>
            </div>
          )}

          {!loading && fallbackMode === 'gdrive' && gDriveUrl && (
            <iframe
              title={title}
              src={gDriveUrl}
              className="h-full min-h-[65vh] w-full rounded-xl border border-[var(--light-line)] bg-white dark:border-[var(--dark-line)]"
              allow="autoplay"
            />
          )}

          {!loading && fallbackMode === 'external' && (
            <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-[var(--light-line)] bg-white p-6 text-center shadow-sm dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
              <FileWarning className="h-10 w-10 text-[#F59E0B]" />
              <h4 className="mt-3 font-display text-base font-bold text-[var(--navy)] dark:text-white">
                External PDF cannot be embedded here
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--light-muted)] dark:text-[var(--hero-muted)]">
                This external PDF link blocks in-page preview. You can open it directly or download
                it below.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                {isExternalHttpUrl && (
                  <a
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--navy)] px-4 text-xs font-bold text-white hover:bg-[var(--navy-soft)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open PDF</span>
                  </a>
                )}
                {onDownload && (
                  <button
                    type="button"
                    onClick={onDownload}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--yellow)] px-4 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--yellow-hover)]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download PDF</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {!loading && pdfDoc && numPages > 0 && (
            <div className="flex flex-col items-center gap-4 pb-6">
              {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
                <PdfPageCanvas
                  key={`${pageNum}-${zoom}`}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  containerWidth={containerWidth}
                  zoom={zoom}
                  scrollRoot={scrollContainerRef.current}
                />
              ))}
            </div>
          )}
        </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
};
