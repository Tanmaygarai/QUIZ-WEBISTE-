import React, { useEffect, useState } from 'react';
import { Eye, FileText, Loader2 } from 'lucide-react';
import { type StudyMaterialItem } from '../data/demoData';

interface SubjectPalette {
  bg: string;
  accent: string;
  glow: string;
}

const SUBJECT_PALETTES: SubjectPalette[] = [
  { bg: 'from-[#0D3B2E] via-[#135241] to-[#0B2B22]', accent: '#F59E0B', glow: 'rgba(245,158,11,0.22)' },
  { bg: 'from-[#172554] via-[#1E3A8A] to-[#0F172A]', accent: '#FACC15', glow: 'rgba(250,204,21,0.2)' },
  { bg: 'from-[#3B1D3B] via-[#581C5C] to-[#1E1024]', accent: '#FBBF24', glow: 'rgba(251,191,36,0.2)' },
  { bg: 'from-[#0F3D4C] via-[#155E75] to-[#082F3B]', accent: '#38BDF8', glow: 'rgba(56,189,248,0.2)' },
  { bg: 'from-[#2A2E1A] via-[#3F4A22] to-[#1A1D10]', accent: '#FDE047', glow: 'rgba(253,224,71,0.2)' },
];

const getPaletteForSubject = (subject: string): SubjectPalette => {
  let hash = 0;
  for (let i = 0; i < subject.length; i++) {
    hash = (hash * 31 + subject.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_PALETTES[hash % SUBJECT_PALETTES.length];
};

interface MaterialThumbnailProps {
  material: StudyMaterialItem;
  onClick?: () => void;
  isBusy?: boolean;
  compact?: boolean;
  className?: string;
}

export const MaterialThumbnail: React.FC<MaterialThumbnailProps> = ({
  material,
  onClick,
  isBusy = false,
  compact = false,
  className = '',
}) => {
  const customSrc = material.thumbnailDataUrl || material.thumbnailUrl || '';
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [customSrc]);

  const hasImage = Boolean(customSrc && !imgError);
  const hasPdf = Boolean(
    material.pdfUrl ||
      material.pdfDataUrl ||
      (material.pdfChunkCount && material.pdfChunkCount > 0)
  );
  const palette = getPaletteForSubject(material.subject || material.title || 'Notes');

  const content = (
    <>
      {hasImage ? (
        <img
          src={customSrc}
          alt={`${material.title} cover thumbnail`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br ${palette.bg} ${
            compact ? 'p-2' : 'p-4'
          }`}
        >
          {/* Subtle academic blueprint dot grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: compact ? '10px 10px' : '16px 16px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full blur-2xl"
            style={{ backgroundColor: palette.glow }}
          />

          {/* Mini PDF page silhouette on right (hidden in tiny compact thumbnails) */}
          {!compact && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 right-3 flex h-[78%] w-[28%] rotate-[4deg] flex-col justify-between rounded-t-lg border border-white/25 bg-white/95 p-2 shadow-lg transition-transform duration-300 group-hover:translate-y-[-3px] group-hover:rotate-[2deg]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#DC2626] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold tracking-wide text-white">
                    PDF
                  </span>
                  <span className="h-1.5 w-5 rounded-full bg-slate-200" />
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800/80" />
                <div className="h-1.5 w-4/5 rounded-full bg-slate-300" />
                <div className="h-1.5 w-full rounded-full bg-slate-200" />
                <div className="h-1.5 w-3/4 rounded-full bg-slate-200" />
              </div>
              <div className="space-y-1">
                <div className="h-1 w-full rounded-full bg-slate-200" />
                <div className="h-1 w-2/3 rounded-full bg-slate-200" />
              </div>
            </div>
          )}

          {/* Thumbnail Typography */}
          <div className={`relative z-10 ${compact ? '' : 'max-w-[70%] pr-1'}`}>
            <div
              className={`truncate font-bold uppercase tracking-wider ${
                compact ? 'text-[8px]' : 'text-[11px]'
              }`}
              style={{ color: palette.accent }}
            >
              {material.subject || 'Study Notes'}
            </div>
            <div
              className={`mt-1 line-clamp-2 font-display font-extrabold leading-snug text-white drop-shadow-xs ${
                compact ? 'text-[10px]' : 'text-base sm:text-[17px]'
              }`}
            >
              {material.title || 'Study Material PDF'}
            </div>
          </div>

          {!compact && (
            <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
              <FileText className="h-3.5 w-3.5 shrink-0" style={{ color: palette.accent }} />
              <span className="truncate">
                {hasPdf ? material.fileName || 'Free PDF Note' : 'Revision Summary'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Measured contrast scrim for bottom metadata & hover action */}
      {!compact && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
        />
      )}

      {/* YouTube-style bottom-right format / page count badge */}
      {!compact && (
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 rounded-md bg-black/80 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white backdrop-blur-[2px]">
          {hasPdf ? `PDF · ${material.pages || 1}p` : `Note · ${material.pages || 1}p`}
        </span>
      )}

      {/* Centered hover preview indicator (YouTube play overlay equivalent) */}
      {!compact && onClick && (
        <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition-opacity duration-200 group-hover:bg-black/25 group-hover:opacity-100">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-black/80 px-4 text-xs font-bold text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs">
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin text-[var(--yellow)]" />
            ) : (
              <Eye className="h-4 w-4 text-[var(--yellow)]" />
            )}
            <span>{isBusy ? 'Opening…' : hasPdf ? 'Read PDF' : 'Download Note'}</span>
          </span>
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={isBusy}
        aria-label={`Open ${material.title}`}
        className={`group relative block aspect-video w-full overflow-hidden bg-[var(--navy)] text-left focus-visible:outline-2 focus-visible:outline-[var(--yellow)] disabled:opacity-80 ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`group relative aspect-video w-full overflow-hidden bg-[var(--navy)] ${className}`}
    >
      {content}
    </div>
  );
};
