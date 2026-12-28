import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Bookmark,
  Calendar,
  Clock,
  Film,
  History,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_VIDEO_CATEGORIES, type VideoItem } from '../data/demoData';
import { EmptyState, ErrorState } from '../components/CommonUI';
import {
  VideoPlayerModal,
  YouTubePlayBadgeIcon,
  YouTubeThumbnail,
} from '../components/YouTubeMedia';

type DiscoveryFilter = 'all' | 'latest' | 'featured' | 'favorites' | 'recent';
type SortOption = 'newest' | 'oldest' | 'alpha';

const PAGE_SIZE = 12;

export const VideosPage: React.FC = () => {
  const {
    state,
    isAdmin,
    videosLoading,
    videosError,
    videosRulePending,
    toggleFavoriteVideo,
    recordVideoWatch,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryText, setQueryText] = useState(() => searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All Videos'
  );
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  const publishedVideos = useMemo(
    () => state.videos.filter((v) => v.published && v.youtubeVideoId),
    [state.videos]
  );

  // Sync deep-linked ?v=videoId once videos arrive
  useEffect(() => {
    const paramId = searchParams.get('v');
    if (!paramId || activeVideo) return;
    const found = publishedVideos.find((v) => v.id === paramId || v.youtubeVideoId === paramId);
    if (found) {
      setActiveVideo(found);
      recordVideoWatch(found.id);
    }
  }, [searchParams, publishedVideos, activeVideo, recordVideoWatch]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setQueryText(q);
    }
  }, [searchParams]);

  // Dynamic categories managed via Admin Studio + Video Categories + Published Video categories
  const categoryOptions = useMemo(() => {
    const seen = new Map<string, string>();
    const addCat = (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    };

    (state.adminTables.categories || [])
      .filter((row) => row.pub !== false)
      .forEach((row) => addCat(String(row.name || '')));

    DEFAULT_VIDEO_CATEGORIES.forEach(addCat);
    publishedVideos.forEach((v) => addCat(v.category));

    return ['All Videos', ...Array.from(seen.values())];
  }, [state.adminTables.categories, publishedVideos]);

  const recentWeekCount = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return publishedVideos.filter((v) => (v.createdAtMs || 0) >= cutoff).length;
  }, [publishedVideos]);

  const favoriteSet = useMemo(() => new Set(state.favoriteVideos || []), [state.favoriteVideos]);
  const recentOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    (state.recentVideos || []).forEach((id, idx) => map.set(id, idx));
    return map;
  }, [state.recentVideos]);

  const filteredVideos = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const catLower = selectedCategory.toLowerCase();

    const list = publishedVideos.filter((v) => {
      if (selectedCategory !== 'All Videos' && v.category.toLowerCase() !== catLower) {
        return false;
      }
      if (discoveryFilter === 'featured' && !v.featured) {
        return false;
      }
      if (discoveryFilter === 'favorites' && !favoriteSet.has(v.id)) {
        return false;
      }
      if (discoveryFilter === 'recent' && !recentOrderMap.has(v.id)) {
        return false;
      }
      if (q) {
        const hay = [v.title, v.category, v.description, ...(v.tags || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (discoveryFilter === 'recent') {
      return [...list].sort(
        (a, b) => (recentOrderMap.get(a.id) ?? 9999) - (recentOrderMap.get(b.id) ?? 9999)
      );
    }

    if (discoveryFilter === 'latest') {
      return [...list].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'oldest') {
        return (a.createdAtMs || 0) - (b.createdAtMs || 0);
      }
      // newest first; keep featured pinned gently only when viewing 'all' with no active search
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [
    publishedVideos,
    selectedCategory,
    discoveryFilter,
    favoriteSet,
    recentOrderMap,
    queryText,
    sortBy,
  ]);

  const visibleVideos = useMemo(
    () => filteredVideos.slice(0, visibleLimit),
    [filteredVideos, visibleLimit]
  );

  const hasMore = visibleVideos.length < filteredVideos.length;

  const relatedVideos = useMemo(() => {
    if (!activeVideo) return [];
    const activeTags = new Set(activeVideo.tags.map((t) => t.toLowerCase()));
    return publishedVideos
      .filter((v) => v.id !== activeVideo.id)
      .map((v) => {
        let score = 0;
        if (v.category.toLowerCase() === activeVideo.category.toLowerCase()) score += 4;
        v.tags.forEach((t) => {
          if (activeTags.has(t.toLowerCase())) score += 2;
        });
        if (v.featured) score += 1;
        return { video: v, score };
      })
      .sort((a, b) => b.score - a.score || (b.video.createdAtMs || 0) - (a.video.createdAtMs || 0))
      .slice(0, 3)
      .map((entry) => entry.video);
  }, [activeVideo, publishedVideos]);

  const openVideoPlayer = (video: VideoItem) => {
    setActiveVideo(video);
    recordVideoWatch(video.id);
    const next = new URLSearchParams(searchParams);
    next.set('v', video.id);
    setSearchParams(next, { replace: true });
  };

  const closeVideoPlayer = () => {
    setActiveVideo(null);
    if (searchParams.has('v')) {
      const next = new URLSearchParams(searchParams);
      next.delete('v');
      setSearchParams(next, { replace: true });
    }
  };

  const resetFilters = () => {
    setQueryText('');
    setSelectedCategory('All Videos');
    setDiscoveryFilter('all');
    setSortBy('newest');
    setVisibleLimit(PAGE_SIZE);
  };

  return (
    <div className="mx-auto max-w-[1220px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      {/* Atmospheric Hero Header */}
      <header className="pb-4 sm:pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#0B63F6] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(11,99,246,0.28)] sm:text-[13px]">
              <YouTubePlayBadgeIcon className="h-4 w-4" />
              <span>Free Educational Video Library</span>
            </div>
            <h1 className="mt-4 font-editorial text-[2.3rem] font-bold leading-[1.06] tracking-tight text-[#06285C] sm:text-[3.1rem] dark:text-white">
              Learn With TG <em className="italic text-[#0B63F6] dark:text-[#FFC928]">Videos</em>
            </h1>
            <p className="mt-2 text-[15px] font-semibold text-[#06285C]/90 sm:text-[17px] dark:text-[#D8E4F8]">
              Watch. Learn. Practice. Grow.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#06285C] dark:text-[#D8E4F8]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E4FC] bg-white/90 px-3.5 py-1.5 font-mono-num shadow-xs dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/90">
                <Film className="h-3.5 w-3.5 text-[#0B63F6] dark:text-[#FFC928]" />
                <span>{publishedVideos.length} Published Videos</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E4FC] bg-white/90 px-3.5 py-1.5 font-mono-num shadow-xs dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/90">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>
                  {recentWeekCount > 0
                    ? `${recentWeekCount} Added This Week`
                    : `${publishedVideos.filter((v) => v.featured).length} Featured Classes`}
                </span>
              </span>
              {isAdmin && (
                <Link
                  to="/admin/videos"
                  className="inline-flex items-center gap-1 rounded-full bg-[#FFC928] px-3.5 py-1.5 text-xs font-bold text-[#06285C] shadow-xs hover:bg-[#eab308]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Manage Videos</span>
                </Link>
              )}
            </div>
          </div>

          {/* Inline Glass Search Field */}
          <div className="w-full lg:max-w-sm">
            <label htmlFor="video-library-search" className="sr-only">
              Search videos
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A628A]" />
              <input
                id="video-library-search"
                type="search"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                placeholder="Search classes, topics, GK, Java…"
                className="h-11 w-full rounded-full border border-[#D4E4FC] bg-white/95 pl-10 pr-10 text-sm text-[#06285C] placeholder:text-[#4A628A] shadow-[0_6px_16px_rgba(6,40,92,0.08)] backdrop-blur-xs focus:border-[#0B63F6] focus:outline-none dark:border-[var(--dark-line)] dark:bg-[#0D1F3C]/95 dark:text-white dark:placeholder:text-[var(--dark-muted)]"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={() => setQueryText('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#4A628A] hover:bg-[#EAF1FD] hover:text-[#06285C]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {videosRulePending && isAdmin && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
          Firestore rule publish pending for the <code className="font-mono font-bold">videos</code>{' '}
          collection. Deploy the updated <code className="font-mono font-bold">firestore.rules</code>{' '}
          in Firebase Console to enable live public video streaming.
        </div>
      )}

      {/* Dynamic Category Filter Strip */}
      <div className="mt-5">
        <div
          role="tablist"
          aria-label="Video categories"
          className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          {categoryOptions.map((category) => {
            const active = selectedCategory.toLowerCase() === category.toLowerCase();
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedCategory(category);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-bold transition-all ${
                  active
                    ? 'border-[#06285C] bg-[#06285C] text-white shadow-[0_4px_12px_rgba(6,40,92,0.18)] dark:border-[#FFC928] dark:bg-[#FFC928] dark:text-[#06285C]'
                    : 'border-[#E1E8F5] bg-white text-[#4A628A] hover:border-[#0B5ED7]/40 hover:text-[#06285C] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:text-[#D8E4F8] dark:hover:border-[#FFC928]/50'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Discovery Tabs & Sort Controls */}
      <div className="mt-4 flex flex-col gap-3 rounded-[16px] border border-[#E1E8F5] bg-white p-3.5 shadow-[0_6px_18px_rgba(6,40,92,0.06)] sm:flex-row sm:items-center sm:justify-between dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {(
            [
              { key: 'all', label: 'All Videos', icon: Film },
              { key: 'latest', label: 'Latest Videos', icon: Clock },
              { key: 'featured', label: 'Featured Videos', icon: Star },
              {
                key: 'favorites',
                label: `Favorites (${(state.favoriteVideos || []).filter((id) => publishedVideos.some((v) => v.id === id)).length})`,
                icon: Bookmark,
              },
              {
                key: 'recent',
                label: `History (${(state.recentVideos || []).filter((id) => publishedVideos.some((v) => v.id === id)).length})`,
                icon: History,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = discoveryFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setDiscoveryFilter(tab.key);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[var(--light-soft)] text-[var(--navy)] dark:bg-[var(--dark-soft)] dark:text-[var(--yellow)]'
                    : 'text-[var(--light-muted)] hover:bg-[#F8FAFC] hover:text-[var(--navy)] dark:text-[var(--dark-muted)] dark:hover:bg-[var(--dark-soft)] dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <span className="font-mono-num text-xs font-semibold text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
            {filteredVideos.length} result{filteredVideos.length === 1 ? '' : 's'}
          </span>
          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--light-muted)] dark:text-[var(--dark-muted)]" />
            <select
              aria-label="Sort videos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              disabled={discoveryFilter === 'recent'}
              className="h-9 cursor-pointer rounded-xl border border-[var(--light-line)] bg-[#F8FAFC] pl-8 pr-3 text-xs font-bold text-[var(--navy)] disabled:opacity-60 dark:border-[var(--dark-line)] dark:bg-[var(--dark-bg)] dark:text-white"
            >
              <option value="newest">Recently Added</option>
              <option value="oldest">Oldest First</option>
              <option value="alpha">Alphabetical Order</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area: Loading / Error / Empty / Grid */}
      <div className="mt-6">
        {videosLoading && publishedVideos.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-[var(--light-line)] bg-white dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)]"
              >
                <div className="aspect-video w-full bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-24 rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                  <div className="h-5 w-4/5 rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                  <div className="h-3.5 w-full rounded bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                  <div className="h-9 w-full rounded-xl bg-[var(--light-soft)] dark:bg-[var(--dark-soft)]" />
                </div>
              </div>
            ))}
          </div>
        ) : videosError && publishedVideos.length === 0 ? (
          <ErrorState message={videosError} />
        ) : filteredVideos.length === 0 ? (
          publishedVideos.length === 0 ? (
            <EmptyState
              title="Video classes are coming soon"
              subtitle="No published YouTube classes are live yet. Check back shortly for free GK, Computer, Science, and exam preparation lessons."
              actionLabel={isAdmin ? 'Add First Video in Admin' : undefined}
              onAction={
                isAdmin
                  ? () => {
                      window.location.assign('/admin/videos');
                    }
                  : undefined
              }
            />
          ) : (
            <EmptyState
              title="No matching videos found"
              subtitle="Try a different keyword, switch category, or reset your active filters."
              onReset={resetFilters}
            />
          )
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleVideos.map((video) => {
                const isFav = favoriteSet.has(video.id);
                return (
                  <article
                    key={video.id}
                    className="group flex flex-col overflow-hidden rounded-[16px] border border-[#E1E8F5] bg-white shadow-[0_6px_18px_rgba(6,40,92,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5ED7]/45 hover:shadow-[0_12px_28px_rgba(6,40,92,0.12)] dark:border-[var(--dark-line)] dark:bg-[var(--dark-surface)] dark:hover:border-[#FFC928]/50"
                  >
                    {/* Lazy-loaded Thumbnail Container (zero iframe until clicked) */}
                    <div className="relative aspect-video w-full overflow-hidden bg-[var(--navy)]">
                      <button
                        type="button"
                        onClick={() => openVideoPlayer(video)}
                        aria-label={`Play ${video.title}`}
                        className="block h-full w-full text-left focus:outline-none"
                      >
                        <YouTubeThumbnail
                          videoId={video.youtubeVideoId}
                          customThumbnailUrl={video.thumbnailUrl}
                          title={video.title}
                          isShort={video.isShort}
                          className="transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yellow)] text-[var(--accent-ink)] shadow-lg transition-transform group-hover:scale-110">
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          </span>
                        </div>
                      </button>

                      {/* Top Badges */}
                      <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                        {video.isShort && (
                          <span className="rounded-md bg-[var(--navy)]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--yellow)]">
                            Short
                          </span>
                        )}
                        {video.featured && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--yellow)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--accent-ink)] shadow-xs">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Featured
                          </span>
                        )}
                      </div>

                      {/* Favorite Bookmark Toggle */}
                      <button
                        type="button"
                        onClick={() => toggleFavoriteVideo(video.id)}
                        aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                        className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                          isFav
                            ? 'bg-[var(--yellow)] text-[var(--accent-ink)] shadow-sm'
                            : 'bg-[var(--dark-bg)]/75 text-white hover:bg-[var(--navy)]'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>

                      {/* Duration Chip */}
                      {video.duration && (
                        <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                          {video.duration}
                        </span>
                      )}
                    </div>

                    {/* Card Details */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-[var(--navy)] dark:text-[var(--yellow)]">
                            {video.category}
                          </span>
                          {video.updatedAt && video.updatedAt !== '—' && (
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[11px] text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                              <Calendar className="h-3 w-3" />
                              {video.updatedAt.slice(0, 10)}
                            </span>
                          )}
                        </div>

                        <h2
                          onClick={() => openVideoPlayer(video)}
                          className="mt-1.5 line-clamp-2 cursor-pointer font-display text-base font-bold leading-snug text-[var(--light-text)] hover:text-[var(--navy)] dark:text-white dark:hover:text-[var(--yellow)]"
                        >
                          {video.title}
                        </h2>

                        {video.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--light-muted)] dark:text-[var(--dark-muted)]">
                            {video.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-1">
                        <button
                          type="button"
                          onClick={() => openVideoPlayer(video)}
                          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#FFC928] px-4 text-xs font-bold text-[#06285C] transition-colors hover:bg-[#eab308]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Play Video</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E1E8F5] bg-white px-6 text-sm font-bold text-[#06285C] shadow-xs transition-colors hover:bg-[#EAF1FD] dark:border-[#FFC928] dark:bg-[var(--dark-surface)] dark:text-[#FFC928] dark:hover:bg-[var(--dark-soft)]"
                >
                  Load More ({filteredVideos.length - visibleVideos.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {activeVideo && (
        <VideoPlayerModal
          video={activeVideo}
          relatedVideos={relatedVideos}
          isFavorite={favoriteSet.has(activeVideo.id)}
          onToggleFavorite={toggleFavoriteVideo}
          onSelectVideo={openVideoPlayer}
          onClose={closeVideoPlayer}
        />
      )}
    </div>
  );
};
