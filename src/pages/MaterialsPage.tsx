import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Download, Eye, FileText, Loader2, Search } from 'lucide-react';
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
    <div className="mx-auto max-w-[1220px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      {/* Atmospheric Hero Header */}
      <header className="pb-4 sm:pb-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0B63F6] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(11,99,246,0.28)] sm:text-[13px]">
              <FileText className="h-3.5 w-3.5 text-[#FFC928]" />
              <span>PDF Study Notes &amp; Revision Capsules</span>
            </div>
            <h1 className="mt-4 font-editorial text-[2.3rem] font-bold leading-[1.06] tracking-tight text-[#06285C] sm:text-[3.1rem] dark:text-white">
              {t.hub.materialsTitle}
            </h1>
            <p className="mt-2 text-[15px] font-semibold text-[#06285C]/90 sm:text-[17px] dark:text-[#D8E4F8]">
              {t.hub.materialsSub}
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A628A]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={t.hub.searchMaterials}
              aria-label={t.hub.searchMaterials}
              className="h-11 w-full rounded-full border border-[#D4E4FC] bg-white/95 pl-10 pr-4 text-sm text-[#06285C] placeholder:text-[#4A628A] shadow-[0_6px_16px_rgba(6,40,92,0.08)] backdrop-blur-xs focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:text-white dark:placeholder:text-[var(--dark-muted)]"
            />
          </div>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full flex-nowrap gap-2 overflow-x-auto pb-1 sm:inline-flex sm:flex-wrap">
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => {
                setSubjectFilter(sub);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                subjectFilter === sub
                  ? 'bg-[#06285C] text-white shadow-[0_4px_12px_rgba(6,40,92,0.18)] dark:bg-[#FFC928] dark:text-[#06285C]'
                  : 'border border-[#E1E8F5] bg-white text-[#4A628A] hover:border-[#0B5ED7]/40 hover:text-[#06285C] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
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
          className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
            savedOnly
              ? 'border-[#06285C] bg-[#06285C] text-[#FFC928] dark:border-[#FFC928] dark:bg-[#FFC928] dark:text-[#06285C]'
              : 'border-[#E1E8F5] bg-white text-[#06285C] hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-white dark:hover:bg-[var(--dark-soft)]'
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
                    className="flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#E1E8F5] bg-white shadow-[0_6px_18px_rgba(6,40,92,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 hover:shadow-[0_12px_28px_rgba(6,40,92,0.12)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[#FFC928]/50"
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
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#FFC928] px-4 text-xs font-bold text-[#06285C] transition-all hover:bg-[#eab308] active:scale-[0.98] disabled:opacity-70 sm:h-9"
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
                          className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E1E8F5] bg-[#EAF1FD] px-3.5 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#06285C] hover:text-white disabled:opacity-70 sm:h-9 sm:min-w-0 dark:border-[var(--dark-line)] dark:bg-[var(--dark-soft)] dark:text-white dark:hover:bg-[var(--dark-soft-hover)]"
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
                        className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors sm:h-9 ${
                          isSaved
                            ? 'border-[#06285C] bg-[#06285C] text-[#FFC928] dark:border-[#FFC928] dark:bg-[var(--dark-soft)]'
                            : 'border-[#E1E8F5] bg-white text-[#06285C] hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)] dark:hover:bg-[var(--dark-soft)]'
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
                  className="h-10 rounded-full border border-[#E1E8F5] bg-white px-6 text-sm font-bold text-[#06285C] shadow-xs transition-colors hover:bg-[#EAF1FD] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#FFC928] dark:hover:bg-[var(--dark-soft)]"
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
