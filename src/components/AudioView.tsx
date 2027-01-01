import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  Film,
  Headphones,
  Heart,
  Loader2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ActiveAudioTrack,
  AudioSurahItem,
  PodcastEpisode,
  ReciterItem,
  RiwayaOption,
} from '../types';
import { formatDuration } from '../data/islamicData';
import {
  buildDynamicRiwayat,
  fetchMp3QuranReciters,
  mergeReciters,
  normalizeArabic,
} from '../utils/mp3quranApi';
import { AudioExtrasPanel } from './AudioExtrasPanel';
import { downloadAndStoreAudio } from '../utils/audioOfflineDb';
import {
  FEATURED_ISLAMIC_SHOWS,
  ItunesPodcastShow,
  loadPodcastSubscriptions,
  PodcastSubscription,
  savePodcastSubscriptions,
  togglePodcastSubscription,
} from '../utils/podcastApi';

interface AudioViewProps {
  reciters: ReciterItem[];
  riwayat: RiwayaOption[];
  surahs: AudioSurahItem[];
  podcasts: PodcastEpisode[];
  activeTrack: ActiveAudioTrack | null;
  isPlaying: boolean;
  onPlayQuran: (reciter: ReciterItem, surah: AudioSurahItem) => void;
  onPlayPodcast: (episode: PodcastEpisode) => void;
  onPlayExternalAudio?: (track: ActiveAudioTrack) => void;
  onOpenReels: () => void;
  onNotify?: (msg: string) => void;
}

const PAGE_STEP = 35;

export function AudioView({
  reciters: pinnedReciters,
  riwayat: baseRiwayat,
  surahs,
  podcasts,
  activeTrack,
  isPlaying,
  onPlayQuran,
  onPlayPodcast,
  onPlayExternalAudio,
  onOpenReels,
  onNotify,
}: AudioViewProps) {
  const [subTab, setSubTab] = useState<
    'quran' | 'podcast' | 'downloads' | 'favorites'
  >('quran');
  const [favoriteReciterIds, setFavoriteReciterIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('uns_fav_reciters_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [subscriptions, setSubscriptions] = useState<
    Record<string, PodcastSubscription>
  >(() => {
    const existing = loadPodcastSubscriptions();
    if (Object.keys(existing).length > 0) return existing;
    // Migrate legacy favoriteShowIds cleanly if present
    try {
      const raw = window.localStorage.getItem('uns_fav_shows_v1');
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      if (ids.length === 0) return existing;
      const migrated: Record<string, PodcastSubscription> = {};
      for (const show of FEATURED_ISLAMIC_SHOWS) {
        if (ids.includes(show.id)) {
          migrated[show.id] = {
            show,
            hasNewEpisode: false,
            subscribedAtMs: Date.now(),
          };
        }
      }
      savePodcastSubscriptions(migrated);
      return migrated;
    } catch {
      return existing;
    }
  });
  const [pendingOpenShow, setPendingOpenShow] = useState<ItunesPodcastShow | null>(null);
  const [downloadingSurahKey, setDownloadingSurahKey] = useState<string | null>(null);
  const [allReciters, setAllReciters] = useState<ReciterItem[]>(pinnedReciters);
  const [apiStatus, setApiStatus] = useState<'idle' | 'loading' | 'loaded' | 'fallback'>('idle');
  const [selectedReciterId, setSelectedReciterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRiwayaId, setSelectedRiwayaId] = useState<string>('all');
  const [styleFilter, setStyleFilter] = useState<'all' | 'murattal' | 'mujawwad'>('all');
  const [riwayaSheetOpen, setRiwayaSheetOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const loadCatalog = async (forceRefresh = false) => {
    setApiStatus('loading');
    try {
      const { reciters: apiReciters } = await fetchMp3QuranReciters(forceRefresh);
      const merged = mergeReciters(pinnedReciters, apiReciters);
      setAllReciters(merged);
      setApiStatus('loaded');
    } catch {
      setAllReciters(pinnedReciters);
      setApiStatus('fallback');
    }
  };

  useEffect(() => {
    void loadCatalog(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset pagination when filters or search change
  useEffect(() => {
    setVisibleCount(PAGE_STEP);
  }, [searchQuery, selectedRiwayaId, styleFilter]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'uns_fav_reciters_v1',
        JSON.stringify(favoriteReciterIds)
      );
    } catch {
      // Ignore quota errors
    }
  }, [favoriteReciterIds]);

  const hasAnyNewPodcastEpisode = useMemo(
    () => Object.values(subscriptions).some((s) => s.hasNewEpisode),
    [subscriptions]
  );

  const toggleFavoriteReciter = (id: string) => {
    setFavoriteReciterIds((prev) => {
      const exists = prev.includes(id);
      onNotify?.(
        exists ? 'تمت الإزالة من المفضلة' : 'تم حفظ القارئ في المفضلة'
      );
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const handleToggleSubscribeShow = (show: ItunesPodcastShow) => {
    setSubscriptions((prev) => {
      const { next, subscribed } = togglePodcastSubscription(prev, show);
      onNotify?.(
        subscribed
          ? `تمت متابعة «${show.title}» — ستظهر شارة عند نزول حلقات جديدة`
          : `تم إلغاء متابعة «${show.title}»`
      );
      return next;
    });
  };

  const handleDownloadSurah = async (
    reciter: ReciterItem,
    surah: AudioSurahItem
  ) => {
    const key = `quran-${reciter.id}-${surah.number}`;
    const padded = String(surah.number).padStart(3, '0');
    const url = reciter.serverUrl
      ? `${reciter.serverUrl.replace(/\/+$/, '')}/${padded}.mp3`
      : reciter.audioSlug
        ? `https://download.quranicaudio.com/quran/${reciter.audioSlug}/${padded}.mp3`
        : '';
    if (!url) {
      onNotify?.('رابط السورة غير متوفر للتنزيل حالياً.');
      return;
    }
    setDownloadingSurahKey(key);
    try {
      const { storedBlob } = await downloadAndStoreAudio({
        id: key,
        kind: 'quran',
        title: surah.name,
        subtitle: reciter.name,
        audioUrl: url,
        durationSec: surah.durationSec,
      });
      onNotify?.(
        storedBlob
          ? `تم تنزيل ${surah.name} للاستماع بدون إنترنت`
          : `حُفظت ${surah.name} في قائمة التنزيلات`
      );
    } catch {
      onNotify?.('تعذّر تنزيل السورة حالياً.');
    } finally {
      setDownloadingSurahKey(null);
    }
  };

  const reciterLookup = useMemo(() => {
    const map = new Map<string, { name: string; style: string }>();
    for (const r of allReciters) {
      map.set(r.id, { name: r.name, style: r.riwayaLabel });
    }
    return map;
  }, [allReciters]);

  const dynamicRiwayat = useMemo(
    () => buildDynamicRiwayat(baseRiwayat, allReciters),
    [baseRiwayat, allReciters]
  );

  const selectedReciter =
    allReciters.find((r) => r.id === selectedReciterId) ?? null;

  const qNorm = normalizeArabic(searchQuery);

  // Filtered reciters across the entire merged catalog (pinned + MP3Quran API)
  const filteredReciters = useMemo(() => {
    return allReciters.filter((r) => {
      const matchRiwaya =
        selectedRiwayaId === 'all' || r.riwayaId === selectedRiwayaId;
      const matchStyle =
        styleFilter === 'all' || r.recitationType === styleFilter;
      if (!matchRiwaya || !matchStyle) return false;
      if (!qNorm) return true;
      return (
        normalizeArabic(r.name).includes(qNorm) ||
        normalizeArabic(r.riwayaLabel).includes(qNorm) ||
        normalizeArabic(r.origin).includes(qNorm) ||
        normalizeArabic(r.style).includes(qNorm)
      );
    });
  }, [allReciters, selectedRiwayaId, styleFilter, qNorm]);

  const visibleReciters = filteredReciters.slice(0, visibleCount);
  const hasMoreReciters = filteredReciters.length > visibleCount;

  // Surahs available for the selected reciter (respecting MP3Quran surah_list when present)
  const reciterSurahs = useMemo(() => {
    if (!selectedReciter?.availableSurahNumbers?.length) return surahs;
    const allowed = new Set(selectedReciter.availableSurahNumbers);
    return surahs.filter((s) => allowed.has(s.number));
  }, [selectedReciter, surahs]);

  const filteredSurahs = useMemo(() => {
    if (!qNorm) return reciterSurahs;
    return reciterSurahs.filter(
      (s) =>
        normalizeArabic(s.name).includes(qNorm) ||
        String(s.number).includes(qNorm)
    );
  }, [reciterSurahs, qNorm]);

  // Quick Surah matches when searching from the main reciters screen
  const allSurahMatches = useMemo(() => {
    if (!qNorm || qNorm.length < 2) return [];
    return surahs.filter(
      (s) =>
        normalizeArabic(s.name).includes(qNorm) ||
        String(s.number) === qNorm
    );
  }, [surahs, qNorm]);

  const defaultQuickReciter = filteredReciters[0] ?? allReciters[0];
  const showQuickSurahMatches =
    !selectedReciter &&
    qNorm.length >= 2 &&
    allSurahMatches.length > 0 &&
    allSurahMatches.length <= 10;

  const activeRiwayaObj =
    dynamicRiwayat.find((item) => item.id === selectedRiwayaId) ??
    dynamicRiwayat[0];

  const filteredPodcasts = podcasts.filter((ep) => {
    if (!qNorm) return true;
    return (
      normalizeArabic(ep.title).includes(qNorm) ||
      normalizeArabic(ep.show).includes(qNorm) ||
      normalizeArabic(ep.host).includes(qNorm) ||
      normalizeArabic(ep.description).includes(qNorm)
    );
  });

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#172621]">الصوتيات</h2>
          <p className="mt-0.5 text-xs text-[#566b63]">
            مكتبة القراء (MP3Quran) · بودكاست · تلاوات مرئية
          </p>
        </div>

        {subTab === 'quran' && !selectedReciter && (
          <button
            type="button"
            onClick={() => void loadCatalog(true)}
            disabled={apiStatus === 'loading'}
            aria-label="تحديث قائمة القراء من MP3Quran"
            title="تحديث قائمة القراء"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#146c53] shadow-sm ring-1 ring-[#e2ebe7] transition-colors hover:bg-[#eef6f2] disabled:opacity-50"
          >
            {apiStatus === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Top Scrollable Segmented Tabs: Quran | Podcast Encyclopedia | Downloads | Favorites | Video Reels */}
      <div className="flex gap-1 overflow-x-auto mobile-scroll rounded-2xl bg-[#e9f0ed] p-1">
        <button
          type="button"
          onClick={() => setSubTab('quran')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'quran'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>القرآن الصوتي</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('podcast')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'podcast'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>موسوعة البودكاست</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('downloads')}
          className={`flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'downloads'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>التنزيلات</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('favorites')}
          className={`relative flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'favorites'
              ? 'bg-white text-[#0d4f3c] shadow-sm'
              : 'text-[#566b63] hover:text-[#172621]'
          }`}
        >
          <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>المفضلة</span>
          {hasAnyNewPodcastEpisode && (
            <span
              className="h-2 w-2 rounded-full bg-[#e11d48]"
              aria-label="توجد حلقات جديدة"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenReels}
          className="flex min-h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl bg-[#faf4e4] px-3 text-[11px] font-bold text-[#7d5d14] ring-1 ring-[#e6d5a3] transition-colors hover:bg-[#f2e5bf] whitespace-nowrap"
        >
          <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>تلاوات مرئية</span>
        </button>
      </div>

      {/* Podcast Encyclopedia (Global iTunes/RSS), Downloads (Offline), Favorites */}
      {(subTab === 'podcast' || subTab === 'downloads' || subTab === 'favorites') && (
        <AudioExtrasPanel
          mode={
            subTab === 'podcast'
              ? 'podcast_encyclopedia'
              : subTab === 'downloads'
                ? 'downloads'
                : 'favorites'
          }
          favoriteReciterIds={favoriteReciterIds}
          subscriptions={subscriptions}
          initialOpenShow={pendingOpenShow}
          onConsumeInitialShow={() => setPendingOpenShow(null)}
          onToggleSubscribeShow={handleToggleSubscribeShow}
          onUpdateSubscriptions={setSubscriptions}
          onOpenSubscribedShow={(show) => {
            setPendingOpenShow(show);
            setSubTab('podcast');
          }}
          reciterLookup={reciterLookup}
          onSelectFavoriteReciter={(rid) => {
            setSelectedReciterId(rid);
            setSubTab('quran');
          }}
          onPlayExternalAudio={(track) => {
            if (onPlayExternalAudio) {
              onPlayExternalAudio(track);
            } else {
              onPlayPodcast({
                id: track.id,
                show: track.subtitle,
                title: track.title,
                description: '',
                durationSec: track.durationSec,
                durationLabel: formatDuration(track.durationSec),
                thumbnail:
                  track.thumbnail ??
                  '/src/assets/images/podcast_fahem_1798642708955.jpg',
                host: track.subtitle,
              });
            }
          }}
          onNotify={onNotify}
        />
      )}

      {/* Fast Instant Search Bar (Quran Audio Tab Only) */}
      {subTab === 'quran' && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6d827a]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              selectedReciter
                ? 'ابحث باسم السورة أو رقمها...'
                : 'ابحث باسم أي شيخ (مثل: سلمان المطيري)...'
            }
            className="h-11 w-full rounded-2xl bg-white pr-10 pl-9 text-sm text-[#172621] shadow-sm placeholder:text-[#8ea19a] focus:outline-none focus:ring-2 focus:ring-[#146c53]/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6a7f77] hover:bg-[#f2f6f4]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Tab 1: Quran Audio Library */}
      {subTab === 'quran' && (
        selectedReciter ? (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedReciterId(null);
                  setSearchQuery('');
                }}
                className="flex min-h-[38px] items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-[#172621] shadow-sm hover:bg-[#eef4f1]"
              >
                <ChevronRight
                  className="h-4 w-4 text-[#146c53]"
                  aria-hidden="true"
                />
                <span>كل القراء</span>
              </button>

              <span className="text-xs font-medium text-[#566b63] tabular-nums">
                {filteredSurahs.length} سورة
              </span>
            </div>

            {/* Active Reciter Banner */}
            <div className="rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#177258] p-4 text-white shadow-[0_8px_22px_-10px_rgba(13,79,60,0.35)]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 font-quran text-2xl font-bold text-[#f2dfaa]">
                  {selectedReciter.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-white">
                    {selectedReciter.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-white/80">
                    {selectedReciter.riwayaLabel} · {selectedReciter.style}
                  </p>
                </div>
              </div>
            </div>

            {/* Surahs List */}
            {filteredSurahs.length === 0 ? (
              <div className="rounded-3xl bg-white px-6 py-8 text-center shadow-sm">
                <p className="text-sm font-semibold text-[#172621]">
                  لم يتم العثور على سورة مطابقة
                </p>
                <p className="mt-1 text-xs text-[#566b63]">
                  جرّب كتابة اسم السورة دون «سورة» أو اكتب رقمها.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
                <ul className="divide-y divide-[#eef3f0]">
                  {filteredSurahs.map((surah) => {
                    const trackId = `quran-${selectedReciter.id}-${surah.number}`;
                    const isCurrent = activeTrack?.id === trackId;
                    const playingNow = isCurrent && isPlaying;

                    return (
                      <li key={surah.number}>
                        <div
                          className={`flex w-full items-center justify-between gap-2 px-4 transition-colors ${
                            isCurrent
                              ? 'bg-[#f1f8f5]'
                              : 'hover:bg-[#f7faf8] active:bg-[#edf5f1]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onPlayQuran(selectedReciter, surah)}
                            className="flex min-w-0 flex-1 items-center gap-3 py-3 text-right"
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                                isCurrent
                                  ? 'bg-[#faf4e4] text-[#8c6a1c]'
                                  : 'bg-[#e9f3ef] text-[#0d4f3c]'
                              }`}
                            >
                              {surah.number}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`font-quran text-lg font-bold leading-snug ${
                                  isCurrent ? 'text-[#0d4f3c]' : 'text-[#172621]'
                                }`}
                              >
                                {surah.name}
                              </p>
                              <p className="text-[11px] text-[#566b63] tabular-nums">
                                {surah.revelationType} · {surah.versesCount} آية ·{' '}
                                {formatDuration(surah.durationSec)}
                              </p>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1.5 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                void handleDownloadSurah(selectedReciter, surah)
                              }
                              disabled={downloadingSurahKey === trackId}
                              aria-label={`تنزيل ${surah.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eef5f2] text-[#0d4f3c] transition-colors hover:bg-[#dcece5] disabled:opacity-60"
                            >
                              {downloadingSurahKey === trackId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onPlayQuran(selectedReciter, surah)}
                              aria-label={
                                playingNow
                                  ? `إيقاف ${surah.name}`
                                  : `تشغيل ${surah.name}`
                              }
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                                playingNow
                                  ? 'bg-[#146c53] text-white'
                                  : isCurrent
                                    ? 'bg-[#d9ebe4] text-[#0d4f3c]'
                                    : 'bg-[#f1f6f3] text-[#146c53]'
                              }`}
                            >
                              {playingNow ? (
                                <Pause className="h-4 w-4 fill-current" />
                              ) : (
                                <Play className="h-4 w-4 fill-current translate-x-[-1px]" />
                              )}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Riwaya / Qira'a Filter Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRiwayaSheetOpen(true)}
                className="flex min-h-[40px] flex-1 items-center justify-between gap-2 rounded-2xl bg-white px-3.5 text-xs font-semibold text-[#0d4f3c] shadow-sm ring-1 ring-[#dfe9e4] transition-colors hover:bg-[#f4f9f7]"
              >
                <span className="truncate">
                  الرواية: {activeRiwayaObj.label}
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[#566b63]"
                  aria-hidden="true"
                />
              </button>

              <div className="flex shrink-0 items-center rounded-2xl bg-[#e9f0ed] p-0.5">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'murattal', label: 'مرتل' },
                    { id: 'mujawwad', label: 'مجود' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStyleFilter(st.id)}
                    className={`min-h-[34px] rounded-xl px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      styleFilter === st.id
                        ? 'bg-white text-[#0d4f3c] shadow-sm'
                        : 'text-[#566b63] hover:text-[#172621]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Riwaya Horizontal Scroll */}
            <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
              {dynamicRiwayat.slice(0, 7).map((rw) => {
                const active = selectedRiwayaId === rw.id;
                return (
                  <button
                    key={rw.id}
                    type="button"
                    onClick={() => setSelectedRiwayaId(rw.id)}
                    className={`min-h-[34px] shrink-0 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#146c53] text-white'
                        : 'bg-white text-[#415950] shadow-sm hover:bg-[#eef4f1]'
                    }`}
                  >
                    {rw.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Quick Surah Search Matches */}
            {showQuickSurahMatches && (
              <div className="space-y-2">
                <p className="px-0.5 text-xs font-semibold text-[#8c6a1c]">
                  نتائج السور المطابقة · بصوت {defaultQuickReciter.name}
                </p>
                <div className="overflow-hidden rounded-3xl bg-[#fffdf7] shadow-sm ring-1 ring-[#eadcb6]">
                  <ul className="divide-y divide-[#f1e7cc]">
                    {allSurahMatches.slice(0, 4).map((surah) => (
                      <li key={surah.number}>
                        <button
                          type="button"
                          onClick={() => onPlayQuran(defaultQuickReciter, surah)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right hover:bg-[#faf3e0]"
                        >
                          <div>
                            <p className="font-quran text-base font-bold text-[#0d4f3c]">
                              {surah.name}
                            </p>
                            <p className="text-[11px] text-[#6d7a74] tabular-nums">
                              {defaultQuickReciter.riwayaLabel} ·{' '}
                              {surah.versesCount} آية
                            </p>
                          </div>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#146c53] text-white">
                            <Play
                              className="h-3.5 w-3.5 fill-current translate-x-[-1px]"
                              aria-hidden="true"
                            />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Catalog Count + Sync State */}
            <div className="flex items-center justify-between gap-2 px-0.5 text-xs text-[#566b63]">
              <span className="tabular-nums">
                {apiStatus === 'loading'
                  ? `جاري جلب المزيد من القراء... (${filteredReciters.length})`
                  : `${filteredReciters.length} قارئ متاح${
                      apiStatus === 'loaded' ? ' · متصل بـ MP3Quran' : ''
                    }`}
              </span>
              {selectedRiwayaId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedRiwayaId('all')}
                  className="font-semibold text-[#146c53]"
                >
                  عرض الكل
                </button>
              )}
            </div>

            {/* Reciters List */}
            {filteredReciters.length === 0 ? (
              <div className="rounded-3xl bg-white px-6 py-8 text-center shadow-sm">
                <p className="text-sm font-semibold text-[#172621]">
                  لا يوجد قارئ مطابق لهذه التصفية
                </p>
                <p className="mt-1 text-xs text-[#566b63]">
                  جرّب اختيار «الكل» في نوع التلاوة أو تعديل كلمة البحث.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-hidden rounded-3xl bg-white shadow-[0_6px_22px_-10px_rgba(13,79,60,0.12)]">
                  <ul className="divide-y divide-[#eef3f0]">
                    {visibleReciters.map((reciter) => {
                      const isReciterActive = activeTrack?.id.startsWith(
                        `quran-${reciter.id}-`
                      );

                      return (
                        <li key={reciter.id}>
                          <div
                            className={`flex w-full items-center justify-between gap-2 px-4 transition-colors ${
                              isReciterActive
                                ? 'bg-[#f2f8f5]'
                                : 'hover:bg-[#f7faf8] active:bg-[#edf5f1]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedReciterId(reciter.id);
                                setSearchQuery('');
                              }}
                              className="flex min-w-0 flex-1 items-center gap-3 py-3.5 text-right"
                            >
                              <span
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-quran text-xl font-bold ${
                                  isReciterActive
                                    ? 'bg-[#146c53] text-[#f5e3b0]'
                                    : 'bg-[#e9f3ef] text-[#0d4f3c]'
                                }`}
                              >
                                {reciter.initials}
                              </span>
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-bold text-[#172621]">
                                  {reciter.name}
                                </h3>
                                <p className="mt-0.5 truncate text-[11px] text-[#566b63] tabular-nums">
                                  {reciter.riwayaLabel} ·{' '}
                                  {reciter.recitationType === 'mujawwad'
                                    ? 'مجود'
                                    : 'مرتل'}
                                  {reciter.surahsTotal
                                    ? ` · ${reciter.surahsTotal} سورة`
                                    : ''}
                                </p>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-1.5 py-3.5">
                              <button
                                type="button"
                                onClick={() => toggleFavoriteReciter(reciter.id)}
                                aria-label="حفظ القارئ في المفضلة"
                                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                                  favoriteReciterIds.includes(reciter.id)
                                    ? 'bg-[#fdeceb] text-[#b42318]'
                                    : 'bg-[#f2f6f4] text-[#7a8e86]'
                                }`}
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${
                                    favoriteReciterIds.includes(reciter.id)
                                      ? 'fill-current'
                                      : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedReciterId(reciter.id);
                                  setSearchQuery('');
                                }}
                                className="text-xs font-semibold text-[#146c53]"
                              >
                                السور
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {hasMoreReciters && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 40)}
                    className="flex h-11 w-full items-center justify-center rounded-2xl bg-white text-xs font-semibold text-[#0d4f3c] shadow-sm ring-1 ring-[#dfe9e4] transition-colors hover:bg-[#eef6f2] tabular-nums"
                  >
                    عرض المزيد من القراء ({filteredReciters.length - visibleCount}{' '}
                    متبقٍ)
                  </button>
                )}
              </>
            )}
          </div>
        )
      )}

      {/* Full Ten Qira'at / Riwayat Selector Bottom Sheet */}
      {riwayaSheetOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#0a2920]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="اختيار القراءة أو الرواية"
          onClick={() => setRiwayaSheetOpen(false)}
        >
          <div
            className="animate-sheet-up flex max-h-[78%] w-full flex-col rounded-t-[28px] bg-white px-5 pb-6 pt-3 shadow-[0_-12px_40px_-10px_rgba(13,79,60,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 shrink-0 rounded-full bg-[#d4dfd9]" />

            <div className="flex shrink-0 items-center justify-between">
              <h3 className="text-base font-bold text-[#172621]">
                اختر القراءة أو الرواية
              </h3>
              <button
                type="button"
                onClick={() => setRiwayaSheetOpen(false)}
                aria-label="إغلاق القائمة"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#566b63] hover:bg-[#f2f6f4]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ul className="mobile-scroll mt-3 divide-y divide-[#eef3f0] overflow-y-auto">
              {dynamicRiwayat.map((rw) => {
                const active = selectedRiwayaId === rw.id;
                const countForRiwaya =
                  rw.id === 'all'
                    ? allReciters.length
                    : allReciters.filter((r) => r.riwayaId === rw.id).length;

                return (
                  <li key={rw.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRiwayaId(rw.id);
                        setRiwayaSheetOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-2 py-3 text-right transition-colors ${
                        active
                          ? 'text-[#0d4f3c]'
                          : 'text-[#172621] hover:bg-[#f6faf8]'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-sm ${
                            active ? 'font-bold' : 'font-medium'
                          }`}
                        >
                          {rw.label}
                        </p>
                        <p className="text-[11px] text-[#788c84]">
                          {rw.qiraaGroup === 'الكل'
                            ? 'جميع القراءات العشر المتواترة'
                            : `قراءة ${rw.qiraaGroup}`}
                        </p>
                      </div>
                      <span
                        className={`text-xs tabular-nums ${
                          active ? 'font-bold text-[#c49a3a]' : 'text-[#566b63]'
                        }`}
                      >
                        {countForRiwaya} {countForRiwaya === 1 ? 'قارئ' : 'قراء'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
