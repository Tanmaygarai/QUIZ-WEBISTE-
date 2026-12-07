import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Download, Eye, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/CommonUI';
import { MaterialThumbnail } from '../components/MaterialThumbnail';
import { type StudyMaterialItem } from '../data/demoData';
import { resolveMaterialPdfPayload, resolveMaterialPdfSrc } from '../firebase';

const PdfViewerModal = lazy(() =>
  import('../components/PdfViewerModal').then((m) => ({ default: m.PdfViewerModal }))
);

const PAGE_SIZE = 9;

const hasAttachedPdf = (mat: StudyMaterialItem): boolean =>
  Boolean(mat.pdfUrl || mat.pdfDataUrl || (mat.pdfChunkCount && mat.pdfChunkCount > 0));

export const MaterialsPage: React.FC = () => {
  const { state, t, toggleSaveMaterial, trackMaterialEngagement, showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loadingPdfId, setLoadingPdfId] = useState<string | null>(null);
  const openedParamRef = useRef<string | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{
    mat: StudyMaterialItem;
    title: string;
    src: string;
    bytes?: Uint8Array;
  } | null>(null);

  const publishedMaterials = useMemo(
    () => state.materials.filter((m) => m.published),
    [state.materials]
  );

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(publishedMaterials.map((m) => m.subject)))],
    [publishedMaterials]
  );

  const savedCount = useMemo(
    () => publishedMaterials.filter((m) => state.savedMaterials.includes(m.id)).length,
    [publishedMaterials, state.savedMaterials]
  );

  const filtered = publishedMaterials.filter((m) => {
    if (savedOnly && !state.savedMaterials.includes(m.id)) return false;
    const matchSub = subjectFilter === 'All' || m.subject === subjectFilter;
    const matchQ =
      !query.trim() ||
      m.title.toLowerCase().includes(query.toLowerCase()) ||
      m.subject.toLowerCase().includes(query.toLowerCase());
    return matchSub && matchQ;
  });

  const shownMaterials = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  const handleDownload = async (mat: StudyMaterialItem) => {
    if (hasAttachedPdf(mat)) {
      setLoadingPdfId(mat.id);
      try {
        const pdfSrc = await resolveMaterialPdfSrc(mat);
        if (pdfSrc) {
          const a = document.createElement('a');
          a.href = pdfSrc;
          a.download = mat.fileName || `${mat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          void trackMaterialEngagement(mat.id, 'download');
          showToast(`Downloading ${mat.fileName || mat.title}…`);
          return;
        }
      } catch {
        showToast('Could not download the PDF right now. Please try again.');
        return;
      } finally {
        setLoadingPdfId(null);
      }
    }

    const content = `LEARN WITH TG - Study Material Summary\nTitle: ${mat.title}\nSubject: ${mat.subject}\n\nSummary:\n${mat.summary}\n\nNote: Sample summary. Admin can upload the full PDF file from Admin Panel.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-summary.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    void trackMaterialEngagement(mat.id, 'download');
    showToast(t.hub.downloadToast.replace('{title}', mat.title));
  };

  const handlePreview = async (mat: StudyMaterialItem) => {
    setLoadingPdfId(mat.id);
    try {
      const payload = await resolveMaterialPdfPayload(mat);
      if (!payload) {
        showToast('PDF file could not be loaded.');
        return;
      }
      setPreviewPdf({ mat, title: mat.title, src: payload.src, bytes: payload.bytes });
      void trackMaterialEngagement(mat.id, 'view');
    } catch {
      showToast('Could not open PDF preview right now.');
    } finally {
      setLoadingPdfId(null);
    }
  };

  useEffect(() => {
    const targetId = searchParams.get('mat');
    if (!targetId || openedParamRef.current === targetId) return;
    const match = publishedMaterials.find((m) => m.id === targetId);
    if (!match) return;
    openedParamRef.current = targetId;
    if (hasAttachedPdf(match)) {
      void handlePreview(match);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('mat');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, publishedMaterials]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setQuery(q);
      setVisibleCount(PAGE_SIZE);
    }
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--navy-soft)] bg-[var(--navy)] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-bold text-[var(--yellow)]">
              PDF Study Notes &amp; Revision Capsules
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t.hub.materialsTitle}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--hero-muted)]">{t.hub.materialsSub}</p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder={t.hub.searchMaterials}
            aria-label={t.hub.searchMaterials}
            className="h-11 w-full rounded-xl border border-[var(--dark-line)] bg-white px-3.5 text-sm text-[var(--light-text)] placeholder:text-[var(--light-muted)] focus:border-[var(--yellow)] focus:outline-none sm:h-10 sm:w-72"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full flex-nowrap gap-1.5 overflow-x-auto rounded-xl border border-[var(--light-line)] bg-white p-1.5 sm:inline-flex sm:flex-wrap dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => {
                setSubjectFilter(sub);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[36px] sm:text-sm ${
                subjectFilter === sub
                  ? 'bg-[var(--navy)] text-white dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
                  : 'text-[var(--light-muted)] hover:bg-[var(--light-soft)] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
              }`}
            >
              {sub === 'All' ? t.common.all : sub}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSavedOnly((prev) => !prev);
            setVisibleCount(PAGE_SIZE);
          }}
          aria-pressed={savedOnly}
          className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:text-sm ${
            savedOnly
              ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--yellow)] dark:text-[var(--accent-ink)]'
              : 'border-[var(--light-line)] bg-white text-[var(--navy)] hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
          <span>Saved</span>
          <span className="font-mono-num">({savedCount})</span>
        </button>
      </div>

      <div className="mt-6">
        {filtered.length === 0 ? (
          <EmptyState onReset={() => { setQuery(''); setSubjectFilter('All'); setSavedOnly(false); setVisibleCount(PAGE_SIZE); }} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shownMaterials.map((mat) => {
                const isSaved = state.savedMaterials.includes(mat.id);
                const pdfAttached = hasAttachedPdf(mat);
                const isBusy = loadingPdfId === mat.id;
                return (
                  <article
                    key={mat.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white shadow-xs transition-all hover:border-[var(--navy)]/40 hover:shadow-md dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[var(--yellow)]/50"
                  >
                    <div>
                      <MaterialThumbnail
                        material={mat}
                        isBusy={isBusy}
                        onClick={() => {
                          if (pdfAttached) {
                            void handlePreview(mat);
                          } else {
                            void handleDownload(mat);
                          }
                        }}
                      />

                      <div className="p-4 sm:p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          <span className="truncate text-[var(--navy)] dark:text-[var(--yellow)]">
                            {mat.subject}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0 font-mono-num">
                            {mat.pages} {t.common.pages}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0 font-semibold text-[#16A36A]">
                            {pdfAttached ? 'PDF' : t.common.demo}
                          </span>
                        </div>

                        <h2 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug text-[var(--navy)] sm:text-lg dark:text-white">
                          {mat.title}
                        </h2>

                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--light-muted)] sm:text-sm dark:text-[var(--hero-muted)]">
                          {mat.summary}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                          <span className="inline-flex items-center gap-1" title="Unique views">
                            <Eye className="h-3.5 w-3.5 text-[var(--navy)] dark:text-[var(--yellow)]" />
                            <span className="font-mono-num text-[var(--navy)] dark:text-white">
                              {(mat.viewCount || 0).toLocaleString()}
                            </span>
                            <span>views</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1" title="Unique downloads">
                            <Download className="h-3.5 w-3.5 text-[#16A36A]" />
                            <span className="font-mono-num text-[var(--navy)] dark:text-white">
                              {(mat.downloadCount || 0).toLocaleString()}
                            </span>
                            <span>downloads</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-5 sm:pb-5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDownload(mat)}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--yellow)] px-3 text-xs font-bold text-[var(--accent-ink)] transition-transform active:scale-[0.98] hover:bg-[var(--yellow-hover)] disabled:opacity-70 sm:h-9"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{isBusy ? 'Loading…' : t.hub.download}</span>
                      </button>
                      {pdfAttached && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handlePreview(mat)}
                          aria-label={`Preview ${mat.title}`}
                          className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--light-line)] bg-[var(--light-soft)] px-3 text-xs font-bold text-[var(--navy)] hover:bg-[var(--light-line)] disabled:opacity-70 sm:h-9 sm:min-w-0 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Read</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSaveMaterial(mat.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? t.hub.savedBtn : t.hub.saveBtn}
                        className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors sm:h-9 ${
                          isSaved
                            ? 'border-[var(--navy)] bg-[var(--navy)] text-[var(--yellow)] dark:border-[var(--yellow)] dark:bg-[var(--dark-soft)]'
                            : 'border-[var(--light-line)] bg-white text-[var(--light-text)] hover:bg-[var(--light-bg)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? t.hub.savedBtn : t.hub.saveBtn}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="h-10 rounded-xl border border-[var(--light-line)] bg-white px-6 text-sm font-bold text-[var(--navy)] transition-colors hover:bg-[var(--light-soft)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--yellow)] dark:hover:bg-[var(--dark-soft)]"
                >
                  Load More Materials ({filtered.length - shownMaterials.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Embedded PDF.js Reader Modal */}
      {previewPdf && (
        <Suspense fallback={null}>
          <PdfViewerModal
            title={previewPdf.title}
            src={previewPdf.src}
            bytes={previewPdf.bytes}
            closeLabel={t.nav.close}
            onDownload={() => void handleDownload(previewPdf.mat)}
            onClose={() => setPreviewPdf(null)}
          />
        </Suspense>
      )}
    </div>
  );
};
