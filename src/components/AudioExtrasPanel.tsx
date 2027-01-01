import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Download,
  Heart,
  Loader2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { ActiveAudioTrack } from '../types';
import {
  FEATURED_ISLAMIC_SHOWS,
  ItunesPodcastShow,
  LivePodcastEpisode,
  markPodcastSubscriptionSeen,
  PODCAST_CATEGORIES,
  PodcastCategoryId,
  PodcastSubscription,
  resolveAndFetchShowEpisodes,
  searchItunesPodcasts,
} from '../utils/podcastApi';
import {
  deleteDownloadedAudio,
  downloadAndStoreAudio,
  formatBytesArabic,
  getAllDownloadedAudio,
  OfflineAudioRecord,
} from '../utils/audioOfflineDb';

interface AudioExtrasPanelProps {
  mode: 'podcast_encyclopedia' | 'downloads' | 'favorites';
  favoriteReciterIds: string[];
  subscriptions: Record<string, PodcastSubscription>;
  initialOpenShow?: ItunesPodcastShow | null;
  onConsumeInitialShow?: () => void;
  onToggleSubscribeShow: (show: ItunesPodcastShow) => void;
  onUpdateSubscriptions: (
    updater: (
      prev: Record<string, PodcastSubscription>
    ) => Record<string, PodcastSubscription>
  ) => void;
  onOpenSubscribedShow: (show: ItunesPodcastShow) => void;
  reciterLookup: Map<string, { name: string; style: string }>;
  onSelectFavoriteReciter: (reciterId: string) => void;
  onPlayExternalAudio: (track: ActiveAudioTrack) => void;
  onNotify?: (msg: string) => void;
}

export function AudioExtrasPanel({
  mode,
  favoriteReciterIds,
  subscriptions,
  initialOpenShow,
  onConsumeInitialShow,
  onToggleSubscribeShow,
  onUpdateSubscriptions,
  onOpenSubscribedShow,
  reciterLookup,
  onSelectFavoriteReciter,
  onPlayExternalAudio,
  onNotify,
}: AudioExtrasPanelProps) {
  // Live Podcast Encyclopedia state
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PodcastCategoryId>('all');
  const [shows, setShows] = useState<ItunesPodcastShow[]>(FEATURED_ISLAMIC_SHOWS);
  const [searchingShows, setSearchingShows] = useState(false);
  const [selectedShow, setSelectedShow] = useState<ItunesPodcastShow | null>(null);
  const [episodes, setEpisodes] = useState<LivePodcastEpisode[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);

  // Offline Downloads state
  const [downloads, setDownloads] = useState<OfflineAudioRecord[]>([]);

  const refreshDownloads = () => {
    void getAllDownloadedAudio().then(setDownloads);
  };

  useEffect(() => {
    refreshDownloads();
  }, [mode]);

  // Open a show jumped from Favorites tab
  useEffect(() => {
    if (mode === 'podcast_encyclopedia' && initialOpenShow) {
      void handleOpenShow(initialOpenShow);
      onConsumeInitialShow?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, initialOpenShow?.id]);

  const handleOpenShow = async (show: ItunesPodcastShow) => {
    setSelectedShow(show);
    setEpisodes([]);
    setLoadingEpisodes(true);
    try {
      const { feedUrl, episodes: eps } = await resolveAndFetchShowEpisodes(show);
      const enrichedShow: ItunesPodcastShow = feedUrl ? { ...show, feedUrl } : show;
      setSelectedShow(enrichedShow);
      setEpisodes(eps);
      onUpdateSubscriptions((prev) =>
        markPodcastSubscriptionSeen(prev, enrichedShow, eps[0])
      );
    } catch {
      onNotify?.('تعذّر جلب الحلقات الجديدة الآن — تأكد من الاتصال بالإنترنت.');
    } finally {
      setLoadingEpisodes(false);
    }
  };

  const handleSearchShows = async (term: string, categoryOverride?: PodcastCategoryId) => {
    setQuery(term);
    if (categoryOverride !== undefined) {
      setActiveCategory(categoryOverride);
    }
    const clean = term.trim();
    if (!clean) {
      const cat = categoryOverride ?? activeCategory;
      setShows(
        cat === 'all'
          ? FEATURED_ISLAMIC_SHOWS
          : FEATURED_ISLAMIC_SHOWS.filter((s) => s.category === cat)
      );
      return;
    }

    setSearchingShows(true);
    try {
      const results = await searchItunesPodcasts(clean, { limit: 25 });
      if (results.length > 0) {
        setShows(results);
      } else {
        setShows([]);
      }
    } catch {
      onNotify?.('تعذّر البحث العالمي حالياً، تم عرض البودكاستات المحفوظة محلياً.');
      setShows(
        FEATURED_ISLAMIC_SHOWS.filter(
          (s) =>
            s.title.includes(clean) ||
            s.author.includes(clean) ||
            (s.description ?? '').includes(clean)
        )
      );
    } finally {
      setSearchingShows(false);
    }
  };

  const handleSelectCategory = async (catId: PodcastCategoryId) => {
    setActiveCategory(catId);
    if (catId === 'all') {
      setQuery('');
      setShows(FEATURED_ISLAMIC_SHOWS);
      return;
    }
    const option = PODCAST_CATEGORIES.find((c) => c.id === catId);
    const localMatches = FEATURED_ISLAMIC_SHOWS.filter((s) => s.category === catId);
    setShows(localMatches.length > 0 ? localMatches : FEATURED_ISLAMIC_SHOWS);
    if (!option?.searchTerm) return;

    setQuery('');
    setSearchingShows(true);
    try {
      const remote = await searchItunesPodcasts(option.searchTerm, { limit: 20 });
      if (remote.length > 0) {
        // Put matching curated shows first, followed by fresh global results
        const seenTitles = new Set(localMatches.map((s) => s.title.trim()));
        const uniqueRemote = remote.filter((r) => !seenTitles.has(r.title.trim()));
        setShows([...localMatches, ...uniqueRemote]);
      }
    } catch {
      // Keep local matches quietly when offline
    } finally {
      setSearchingShows(false);
    }
  };

  const checkSubscriptionsForNewEpisodes = async (force = false) => {
    const subsList = Object.values(subscriptions);
    if (subsList.length === 0 || checkingUpdates) return;
    const now = Date.now();
    const staleSubs = subsList
      .filter((sub) => force || !sub.lastCheckedMs || now - sub.lastCheckedMs > 120_000)
      .slice(0, 6);
    if (staleSubs.length === 0) return;

    setCheckingUpdates(true);
    try {
      const outcomes = await Promise.allSettled(
        staleSubs.map(async (sub) => {
          const { feedUrl, episodes: eps } = await resolveAndFetchShowEpisodes(sub.show);
          return { showId: sub.show.id, feedUrl, latest: eps[0] };
        })
      );

      let foundNewCount = 0;
      onUpdateSubscriptions((prev) => {
        const next = { ...prev };
        for (const outcome of outcomes) {
          if (outcome.status !== 'fulfilled') continue;
          const { showId, feedUrl, latest } = outcome.value;
          const current = next[showId];
          if (!current) continue;
          if (!latest) {
            next[showId] = {
              ...current,
              show: feedUrl ? { ...current.show, feedUrl } : current.show,
              lastCheckedMs: Date.now(),
            };
            continue;
          }
          const isNew =
            Boolean(current.lastSeenEpisodeId) &&
            current.lastSeenEpisodeId !== latest.id;
          if (isNew && !current.hasNewEpisode) foundNewCount++;
          next[showId] = {
            ...current,
            show: feedUrl ? { ...current.show, feedUrl } : current.show,
            // First check seeds lastSeenEpisodeId so only subsequent releases badge as new
            lastSeenEpisodeId: current.lastSeenEpisodeId ?? latest.id,
            latestEpisodeId: latest.id,
            latestEpisodeTitle: latest.title,
            latestEpisodeDate: latest.pubDate,
            hasNewEpisode: isNew || Boolean(current.hasNewEpisode && current.lastSeenEpisodeId !== latest.id),
            lastCheckedMs: Date.now(),
          };
        }
        return next;
      });

      if (foundNewCount > 0) {
        onNotify?.(`توفّرت حلقات جديدة في ${foundNewCount} من البودكاستات المتابَعة`);
      } else if (force) {
        onNotify?.('جميع البودكاستات المتابَعة محدّثة لأحدث حلقة');
      }
    } finally {
      setCheckingUpdates(false);
    }
  };

  // Auto-check subscriptions on mount when viewing encyclopedia or favorites
  useEffect(() => {
    if (mode === 'podcast_encyclopedia' || mode === 'favorites') {
      void checkSubscriptionsForNewEpisodes(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleDownloadEpisode = async (showTitle: string, ep: LivePodcastEpisode) => {
    if (!ep.audioUrl) {
      onNotify?.('رابط الصوت المباشر غير متوفر لهذه الحلقة.');
      return;
    }
    setDownloadingId(ep.id);
    try {
      const { storedBlob } = await downloadAndStoreAudio({
        id: `pod-${ep.id}`,
        kind: 'podcast',
        title: ep.title,
        subtitle: showTitle,
        audioUrl: ep.audioUrl,
        durationSec: ep.durationSec,
      });
      refreshDownloads();
      onNotify?.(
        storedBlob
          ? 'تم تنزيل الحلقة بنجاح في قسم التنزيلات للعمل بدون إنترنت'
          : 'أُضيفت الحلقة إلى قائمة التنزيلات'
      );
    } catch {
      onNotify?.('تعذّر تنزيل الحلقة حالياً.');
    } finally {
      setDownloadingId(null);
    }
  };

  /* ───── MODE 1: Global Live Podcast Encyclopedia (iTunes + RSS) ───── */
  if (mode === 'podcast_encyclopedia') {
    if (selectedShow) {
      const isSubscribed = Boolean(subscriptions[selectedShow.id]);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedShow(null)}
              className="flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#0d4f3c] shadow-sm"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <span>كل البودكاستات</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSubscribeShow(selectedShow)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                isSubscribed
                  ? 'bg-[#e6f5ee] text-[#0d4f3c] ring-1 ring-[#146c53]/25'
                  : 'bg-[#0d4f3c] text-white'
              }`}
            >
              {isSubscribed ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مشترك</span>
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>متابعة / اشتراك</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-3 rounded-3xl bg-white p-3.5 shadow-sm ring-1 ring-[#e2ebe7]">
            <img
              src={selectedShow.artworkUrl}
              alt={selectedShow.title}
              referrerPolicy="no-referrer"
              className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              onError={(e) => {
                e.currentTarget.src =
                  '/src/assets/images/podcast_fahem_1798642708955.jpg';
              }}
            />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-bold text-[#0d4f3c]">
                {selectedShow.title}
              </h3>
              <p className="mt-0.5 truncate text-[11px] text-[#5e736b]">
                {selectedShow.author}
              </p>
              {selectedShow.description && (
                <p className="mt-1 line-clamp-2 text-[10.5px] text-[#6d827a]">
                  {selectedShow.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-[#566b63]">
              الحلقات مرتّبة من الأحدث للأقدم
            </span>
            <button
              type="button"
              disabled={loadingEpisodes}
              onClick={() => void handleOpenShow(selectedShow)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-[#146c53] hover:bg-[#eef6f2]"
            >
              <RefreshCw
                className={`h-3 w-3 ${loadingEpisodes ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث</span>
            </button>
          </div>

          {loadingEpisodes ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-8 text-xs font-semibold text-[#0d4f3c]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>جارٍ جلب أحدث الحلقات عبر RSS تلقائياً...</span>
            </div>
          ) : episodes.length === 0 ? (
            <p className="rounded-2xl bg-[#faf4e4] p-4 text-center text-xs text-[#735512]">
              لم تتوفر حلقات RSS قابلة للعرض حالياً — تأكد من الاتصال بالإنترنت أو ابحث باسم البودكاست من جديد.
            </p>
          ) : (
            <div className="space-y-2">
              {episodes.map((ep, idx) => (
                <article
                  key={ep.id}
                  className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e4ece8]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {idx === 0 && (
                          <span className="shrink-0 rounded-md bg-[#fdeceb] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b42318]">
                            الأحدث
                          </span>
                        )}
                        <p className="truncate text-xs font-bold leading-snug text-[#0d4f3c]">
                          {ep.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-[#6a7f77] tabular-nums">
                        {ep.pubDate ? `${ep.pubDate} · ` : ''}
                        {ep.durationLabel}
                      </p>
                      {ep.description && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-[#546962]">
                          {ep.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onPlayExternalAudio({
                          id: `pod-${ep.id}`,
                          kind: 'podcast',
                          title: ep.title,
                          subtitle: selectedShow.title,
                          durationSec: ep.durationSec,
                          thumbnail: selectedShow.artworkUrl,
                          audioUrl: ep.audioUrl,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0d4f3c] px-3 py-1.5 text-[11px] font-bold text-white active:scale-95"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>تشغيل</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingId === ep.id}
                      onClick={() => void handleDownloadEpisode(selectedShow.title, ep)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#eef5f2] px-3 py-1.5 text-[11px] font-bold text-[#0d4f3c] active:scale-95 disabled:opacity-60"
                    >
                      {downloadingId === ep.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <Download className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>تنزيل</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      );
    }

    const subscribedCount = Object.keys(subscriptions).length;

    return (
      <div className="space-y-3">
        {/* Global iTunes Search Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a7f77]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSearchShows(query);
              }}
              placeholder="ابحث عالمياً عن أي بودكاست ديني أو شيخ..."
              className="h-10 w-full rounded-2xl bg-white pr-9 pl-3 text-xs text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSearchShows(query)}
            disabled={searchingShows}
            className="flex h-10 shrink-0 items-center justify-center rounded-2xl bg-[#0d4f3c] px-3.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {searchingShows ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              'بحث'
            )}
          </button>
        </div>

        {/* Category Quick Filter Buttons */}
        <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
          {PODCAST_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id && !query.trim();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => void handleSelectCategory(cat.id)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0d4f3c] text-white shadow-sm'
                    : 'bg-[#faf4e4] text-[#7c5c12] ring-1 ring-[#e6d5a3] hover:bg-[#f2e5bf]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Subscribed Updates Check Strip */}
        {subscribedCount > 0 && (
          <div className="flex items-center justify-between rounded-2xl bg-[#eef6f2] px-3 py-2 text-[11px] text-[#0d4f3c]">
            <span className="font-semibold">
              تتابع {subscribedCount} {subscribedCount === 1 ? 'برنامجاً' : 'برامج'} · تتحدث الحلقات تلقائياً
            </span>
            <button
              type="button"
              disabled={checkingUpdates}
              onClick={() => void checkSubscriptionsForNewEpisodes(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10.5px] font-bold text-[#146c53] shadow-sm disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${checkingUpdates ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>فحص الجديد</span>
            </button>
          </div>
        )}

        {/* Shows List */}
        {shows.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-[#e4ece8]">
            <p className="text-xs font-bold text-[#0d4f3c]">
              لم نجد بودكاستات مطابقة لهذا البحث
            </p>
            <p className="mt-1 text-[11px] text-[#60766e]">
              جرّب كتابة اسم برنامج أو شيخ أو اختيار أحد التصنيفات السريعة بالأعلى.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {shows.map((show) => {
              const sub = subscriptions[show.id];
              const isSubscribed = Boolean(sub);
              const hasNew = Boolean(sub?.hasNewEpisode);
              return (
                <div
                  key={show.id}
                  className="flex items-center gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e4ece8]"
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenShow(show)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-right"
                  >
                    <img
                      src={show.artworkUrl}
                      alt={show.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          '/src/assets/images/podcast_fahem_1798642708955.jpg';
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-xs font-bold text-[#0d4f3c]">
                          {show.title}
                        </p>
                        {hasNew && (
                          <span className="shrink-0 rounded-md bg-[#fdeceb] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b42318]">
                            حلقة جديدة 🔴
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10.5px] text-[#5e736b]">
                        {show.author}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#146c53]">
                        <Radio className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {show.feedUrl
                            ? 'بث RSS مباشر · متجدد تلقائياً'
                            : 'عرض الحلقات المحدثة تلقائياً'}
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSubscribeShow(show)}
                    className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-[10.5px] font-bold transition-colors ${
                      isSubscribed
                        ? 'bg-[#e6f5ee] text-[#0d4f3c] ring-1 ring-[#146c53]/25'
                        : 'bg-[#f2f6f4] text-[#455e55] hover:bg-[#e5f0eb]'
                    }`}
                  >
                    {isSubscribed ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>مشترك</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>متابعة</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ───── MODE 2: Offline Downloads (IndexedDB) ───── */
  if (mode === 'downloads') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-2xl bg-[#eef6f2] px-3.5 py-2.5 text-xs text-[#0d4f3c]">
          <span className="flex items-center gap-1.5 font-bold">
            <WifiOff className="h-4 w-4 text-[#c49a3a]" aria-hidden="true" />
            <span>التنزيلات المحفوظة بدون إنترنت</span>
          </span>
          <span className="tabular-nums font-bold">{downloads.length}</span>
        </div>

        {downloads.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-[#e4ece8]">
            <Download className="mx-auto h-7 w-7 text-[#8ea19a]" aria-hidden="true" />
            <p className="mt-2 text-xs font-bold text-[#0d4f3c]">
              لا توجد تنزيلات محفوظة بعد
            </p>
            <p className="mt-1 text-[11px] text-[#60766e]">
              اضغط على زر التنزيل بجانب أي سورة أو حلقة بودكاست للاستماع لها لاحقاً بدون إنترنت.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {downloads.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e4ece8]"
              >
                <button
                  type="button"
                  onClick={() => {
                    const playbackUrl = item.blob
                      ? URL.createObjectURL(item.blob)
                      : item.audioUrl;
                    onPlayExternalAudio({
                      id: item.id,
                      kind: item.kind,
                      title: item.title,
                      subtitle: `${item.subtitle} · أوفلاين`,
                      durationSec: item.durationSec,
                      audioUrl: playbackUrl,
                    });
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d4f3c] text-white">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0d4f3c]">
                      {item.title}
                    </p>
                    <p className="truncate text-[10.5px] text-[#60766e]">
                      {item.subtitle} · {formatBytesArabic(item.sizeBytes)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void deleteDownloadedAudio(item.id).then(() => {
                      refreshDownloads();
                      onNotify?.('تم حذف الملف من التنزيلات');
                    });
                  }}
                  aria-label="حذف التنزيل"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fff3f1] text-[#b42318]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ───── MODE 3: Favorites (Reciters & Subscribed Podcasts with New Episode Badge) ───── */
  const subscribedItems = Object.values(subscriptions).sort(
    (a, b) => Number(b.hasNewEpisode) - Number(a.hasNewEpisode) || b.subscribedAtMs - a.subscribedAtMs
  );

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e4ece8]">
        <h3 className="text-xs font-bold text-[#0d4f3c]">
          القراء المفضلون ({favoriteReciterIds.length})
        </h3>
        {favoriteReciterIds.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-[#60766e]">
            أضف قارئاً إلى المفضلة للوصول السريع إلى تلاواته.
          </p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {favoriteReciterIds.map((rid) => {
              const meta = reciterLookup.get(rid);
              if (!meta) return null;
              return (
                <button
                  key={rid}
                  type="button"
                  onClick={() => onSelectFavoriteReciter(rid)}
                  className="flex w-full items-center justify-between rounded-xl bg-[#f4f9f6] px-3 py-2 text-right"
                >
                  <div>
                    <p className="text-xs font-bold text-[#0d4f3c]">{meta.name}</p>
                    <p className="text-[10.5px] text-[#60766e]">{meta.style}</p>
                  </div>
                  <Heart className="h-4 w-4 fill-current text-[#b42318]" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e4ece8]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#0d4f3c]">
            البودكاستات المتابَعة ({subscribedItems.length})
          </h3>
          {subscribedItems.length > 0 && (
            <button
              type="button"
              disabled={checkingUpdates}
              onClick={() => void checkSubscriptionsForNewEpisodes(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#eef6f2] px-2 py-1 text-[10.5px] font-bold text-[#146c53] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${checkingUpdates ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث</span>
            </button>
          )}
        </div>

        {subscribedItems.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-[#60766e]">
            اضغط على زر «متابعة» بجانب أي بودكاست في الموسوعة لتصلك إشارة عند نزول حلقات جديدة.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2">
            {subscribedItems.map((sub) => (
              <div
                key={sub.show.id}
                className="flex items-center gap-2.5 rounded-2xl bg-[#faf4e4]/60 p-2.5 ring-1 ring-[#e6d5a3]"
              >
                <button
                  type="button"
                  onClick={() => onOpenSubscribedShow(sub.show)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-right"
                >
                  <img
                    src={sub.show.artworkUrl}
                    alt={sub.show.title}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        '/src/assets/images/podcast_fahem_1798642708955.jpg';
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[#7c5c12]">
                        {sub.show.title}
                      </span>
                      {sub.hasNewEpisode && (
                        <span className="shrink-0 rounded-md bg-[#fdeceb] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b42318]">
                          حلقة جديدة 🔴
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[10.5px] text-[#6a5b32]">
                      {sub.latestEpisodeTitle
                        ? `الأحدث: ${sub.latestEpisodeTitle}`
                        : 'اضغط لعرض الحلقات المحدثة'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="إلغاء المتابعة"
                  onClick={() => onToggleSubscribeShow(sub.show)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#b42318]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
