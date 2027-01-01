import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Link2,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ScrollText,
  Search,
  Sparkles,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import {
  extractYouTubeId,
  MatnItem,
  MatnVerseGroup,
  TAJWEED_MUTOON,
} from '../data/mutoonData';
import { formatDuration } from '../data/islamicData';
import { getAllCachedMutoon, saveCachedMatn } from '../utils/mutoonIndexedDb';
import { resolveApiUrl } from '../utils/apiBase';

type MatnTab = 'text' | 'audio' | 'video';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

interface MutoonTajweedViewProps {
  onNotify?: (msg: string) => void;
}

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
    .toLowerCase();
}

export function MutoonTajweedView({ onNotify }: MutoonTajweedViewProps) {
  const [selectedMatnId, setSelectedMatnId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MatnTab>('text');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedMutoon, setSavedMutoon] = useState<MatnItem[]>([]);
  const [loadingMatnName, setLoadingMatnName] = useState<string | null>(null);
  const [expandingFullId, setExpandingFullId] = useState<string | null>(null);
  const [verseFontPx, setVerseFontPx] = useState<number>(19);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [previewFallback, setPreviewFallback] = useState(false);
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [audioUrlOpen, setAudioUrlOpen] = useState(false);

  // Video player state
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [customYoutubeInput, setCustomYoutubeInput] = useState('');
  const [appliedCustomYoutubeId, setAppliedCustomYoutubeId] = useState<
    string | null
  >(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    void getAllCachedMutoon().then((records) => {
      setSavedMutoon(records.map((r) => r.item));
    });
  }, []);

  const allMutoon = useMemo(() => {
    const map = new Map<string, MatnItem>();
    for (const m of TAJWEED_MUTOON) map.set(m.id, m);
    for (const m of savedMutoon) map.set(m.id, m);
    return Array.from(map.values());
  }, [savedMutoon]);

  const qNorm = normalizeArabic(searchQuery);
  const filteredMutoon = useMemo(() => {
    if (!qNorm) return allMutoon;
    return allMutoon.filter(
      (m) =>
        normalizeArabic(m.title).includes(qNorm) ||
        normalizeArabic(m.fullTitle).includes(qNorm) ||
        normalizeArabic(m.author).includes(qNorm) ||
        normalizeArabic(m.summary).includes(qNorm)
    );
  }, [allMutoon, qNorm]);

  const selectedMatn: MatnItem | null =
    allMutoon.find((m) => m.id === selectedMatnId) ?? null;

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setIsPlaying(false);
    setPreviewFallback(false);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Preview fallback timer when external audio URL is empty or blocked
  useEffect(() => {
    if (!isPlaying || !previewFallback) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return prev + 1;
      });
    }, Math.max(400, 1000 / playbackRate));
    return () => window.clearInterval(timer);
  }, [isPlaying, previewFallback, duration, playbackRate]);

  // Apply playbackRate to HTML5 audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const handleOpenMatn = (matn: MatnItem) => {
    stopAudio();
    setSelectedMatnId(matn.id);
    setActiveTab('text');
    const firstTrack = matn.audioTracks[0];
    setSelectedTrackId(firstTrack?.id ?? null);
    setCurrentTime(0);
    setDuration(firstTrack?.durationSec ?? 0);
    setCustomAudioUrl('');
    setAudioUrlOpen(false);
    setSelectedVideoId(matn.videos[0]?.id ?? null);
    setCustomYoutubeInput('');
    setAppliedCustomYoutubeId(null);
    setVideoError(null);
    // Persist opened matn in IndexedDB for offline access after first open
    void saveCachedMatn({
      id: matn.id,
      item: matn,
      savedAtMs: Date.now(),
    });
  };

  const handleBackToList = () => {
    stopAudio();
    setSelectedMatnId(null);
  };

  const handleExpandFullChapters = async (matn: MatnItem) => {
    setExpandingFullId(matn.id);
    try {
      const res = await fetch(resolveApiUrl('/api/library/matn'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: matn.fullTitle || matn.title,
          authorHint: matn.author,
          fullChapters: true,
        }),
      });
      const data = (await res.json()) as {
        groups?: MatnVerseGroup[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'تعذّر تحميل الأبواب الكاملة الآن');
      }
      const nextGroups = Array.isArray(data.groups) ? data.groups : [];
      if (nextGroups.length === 0) {
        throw new Error('لم تتوفر أبواب إضافية لهذا المتن حالياً.');
      }
      const totalVersesLoaded = nextGroups.reduce(
        (sum, g) => sum + g.verses.length,
        0
      );
      const upgraded: MatnItem = {
        ...matn,
        groups: nextGroups,
        includedLabel: `${nextGroups.length} أبواب · ${totalVersesLoaded} بيتاً (أوفلاين)`,
      };
      await saveCachedMatn({
        id: upgraded.id,
        item: upgraded,
        savedAtMs: Date.now(),
      });
      setSavedMutoon((prev) => [
        upgraded,
        ...prev.filter((m) => m.id !== upgraded.id),
      ]);
      onNotify?.(
        `تم تحميل ${nextGroups.length} أبواب من «${matn.title}» وحفظها بدون إنترنت`
      );
    } catch (err) {
      onNotify?.(
        err instanceof Error
          ? err.message
          : 'تحقق من اتصال الإنترنت لتحميل الأبواب الكاملة.'
      );
    } finally {
      setExpandingFullId(null);
    }
  };

  const handleFetchCustomMatn = async (titleInput: string) => {
    const clean = titleInput.trim();
    if (clean.length < 2) return;
    setLoadingMatnName(clean);
    try {
      const res = await fetch(resolveApiUrl('/api/library/matn'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: clean }),
      });
      const data = (await res.json()) as {
        title?: string;
        fullTitle?: string;
        author?: string;
        era?: string;
        totalVersesLabel?: string;
        summary?: string;
        groups?: MatnVerseGroup[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'تعذّر جلب المتن حالياً');
      }
      const slug = normalizeArabic(clean).replace(/\s+/g, '-').slice(0, 48);
      const id = `custom-matn-${slug || Date.now()}`;
      const newMatn: MatnItem = {
        id,
        title: data.title || clean,
        fullTitle: data.fullTitle || clean,
        author: data.author || 'من أعلام القراءات والتجويد',
        era: data.era || 'تراث القراءات والتجويد',
        totalVersesLabel: data.totalVersesLabel || 'متن منظوم',
        includedLabel: 'مختارات مشكّلة مع الشرح · أوفلاين',
        summary: data.summary || 'منظومة محفوظة في جهازك للقراءة بدون إنترنت.',
        groups: data.groups ?? [],
        audioTracks: [
          {
            id: `${id}-audio`,
            label: `قراءة ${data.title || clean}`,
            speaker: 'أضف رابط MP3 مخصص في تبويب الصوت',
            durationSec: 360,
            url: '',
          },
        ],
        videos: [
          {
            id: `${id}-vid`,
            title: `شرح ${data.title || clean}`,
            speaker: 'أضف رابط فيديو يوتيوب أدناه للمشاهدة المدمجة',
          },
        ],
      };
      await saveCachedMatn({
        id,
        item: newMatn,
        savedAtMs: Date.now(),
        isCustomSearch: true,
      });
      setSavedMutoon((prev) => [newMatn, ...prev.filter((m) => m.id !== id)]);
      handleOpenMatn(newMatn);
      onNotify?.(`تم جلب متن «${newMatn.title}» وحفظه للعمل بدون إنترنت`);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'تعذّر جلب المتن حالياً.'
      );
    } finally {
      setLoadingMatnName(null);
    }
  };

  // ──────────────────────────────────────────────────────────────
  // Screen 1: List of Tajweed & Qira'at Mutoon
  // ──────────────────────────────────────────────────────────────
  if (!selectedMatn) {
    return (
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e6ede9]">
          <div>
            <h3 className="text-sm font-bold text-[#0d4f3c]">
              متون التجويد والقراءات وشرحها ({allMutoon.length})
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#566b63]">
              تشمل تحفة الأطفال والجزرية والسلسبيل الشافي ونونية السخاوي
              والخاقانية والمفيد ولآلئ البيان وبهجة اللحاظ والشاطبية والدرة وطيبة
              النشر — كلها محفوظة أوفلاين.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#e6f5ee] px-2 py-1 text-[10px] font-bold text-[#0c5d41]">
            <WifiOff className="h-3 w-3" aria-hidden="true" />
            <span>أوفلاين</span>
          </span>
        </div>

        {/* Search any Matn */}
        <div className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a7f77]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن أي متن في التجويد أو القراءات..."
              className="h-10 w-full rounded-2xl bg-white pr-9 pl-9 text-xs text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] focus:outline-none focus:ring-2 focus:ring-[#146c53]/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6a7f77]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {searchQuery.trim().length >= 2 && (
            <button
              type="button"
              disabled={Boolean(loadingMatnName)}
              onClick={() => void handleFetchCustomMatn(searchQuery)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-l from-[#0d4f3c] to-[#146c53] px-4 py-2.5 text-right text-xs font-bold text-white shadow-sm disabled:opacity-60"
            >
              <span className="flex min-w-0 items-center gap-2">
                {loadingMatnName ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#f3dc9a]" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
                )}
                <span className="truncate">
                  {loadingMatnName
                    ? `جارٍ جلب أبيات «${loadingMatnName}» وحفظها أوفلاين...`
                    : `بحث وعرض متن «${searchQuery.trim()}» مع الشرح`}
                </span>
              </span>
              <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] text-[#f3dc9a]">
                حفظ أوفلاين
              </span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {filteredMutoon.length === 0 ? (
            <div className="rounded-3xl bg-[#faf4e4]/70 p-6 text-center ring-1 ring-[#e6d5a3]">
              <p className="text-xs font-bold text-[#0d4f3c]">
                لم يُعثر على «{searchQuery.trim()}» في المتون المثبتة
              </p>
              <p className="mt-1 text-[11px] text-[#60563c]">
                اضغط الزر بالأعلى لجلب الأبيات المشكّلة مع الشرح وحفظها في جهازك للعمل بدون نت.
              </p>
            </div>
          ) : (
            filteredMutoon.map((matn) => (
              <button
                key={matn.id}
                type="button"
                onClick={() => handleOpenMatn(matn)}
                className="group flex w-full items-start gap-3.5 rounded-3xl bg-white p-4 text-right shadow-[0_6px_22px_-12px_rgba(13,79,60,0.14)] ring-1 ring-[#e6ede9] transition-all hover:bg-[#f8fbf9] active:scale-[0.99]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e9f3ef] text-[#0d4f3c]">
                  <ScrollText className="h-5.5 w-5.5" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-uthmani text-lg font-bold text-[#0d4f3c]">
                      {matn.title}
                    </h4>
                    <span className="rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[10px] font-bold text-[#8c6a1c]">
                      {matn.totalVersesLabel}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-lg bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                      <WifiOff className="h-2.5 w-2.5" aria-hidden="true" />
                      أوفلاين
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#146c53]">
                    {matn.author}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#566b63]">
                    {matn.summary}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#eef6f2] px-2 py-0.5 text-[#0d4f3c]">
                      <BookOpen className="h-3 w-3" aria-hidden="true" />
                      نص مشكّل وشرح
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf4e4] px-2 py-0.5 text-[#8c6a1c]">
                      <Headphones className="h-3 w-3" aria-hidden="true" />
                      صوت
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#fdeceb] px-2 py-0.5 text-[#b42318]">
                      <Video className="h-3 w-3" aria-hidden="true" />
                      فيديو
                    </span>
                  </div>
                </div>

                <ChevronLeft
                  className="mt-3 h-4.5 w-4.5 shrink-0 text-[#8ea19a] transition-transform group-hover:-translate-x-0.5 group-hover:text-[#146c53]"
                  aria-hidden="true"
                />
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // Screen 2: Selected Matn Detail with 3 Tabs
  // ──────────────────────────────────────────────────────────────
  const activeTrack =
    selectedMatn.audioTracks.find((t) => t.id === selectedTrackId) ??
    selectedMatn.audioTracks[0];
  const activeTrackUrl = customAudioUrl.trim() || activeTrack?.url || '';

  const activeVideo =
    selectedMatn.videos.find((v) => v.id === selectedVideoId) ??
    selectedMatn.videos[0];
  const resolvedYoutubeId =
    appliedCustomYoutubeId ?? activeVideo?.youtubeId ?? null;

  const togglePlayTrack = () => {
    if (!activeTrack) return;
    if (isPlaying) {
      if (!previewFallback && audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      return;
    }

    if (currentTime >= duration) {
      setCurrentTime(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
    }

    if (activeTrackUrl && audioRef.current) {
      if (audioRef.current.src !== activeTrackUrl) {
        audioRef.current.src = activeTrackUrl;
      }
      audioRef.current.playbackRate = playbackRate;
      setPreviewFallback(false);
      audioRef.current.play().catch(() => {
        setPreviewFallback(true);
      });
      setIsPlaying(true);
    } else {
      setPreviewFallback(true);
      setIsPlaying(true);
    }
  };

  const handleSelectTrack = (trackId: string) => {
    const next = selectedMatn.audioTracks.find((t) => t.id === trackId);
    if (!next) return;
    stopAudio();
    setSelectedTrackId(next.id);
    setCurrentTime(0);
    setDuration(next.durationSec);
  };

  const handleSeekBy = (delta: number) => {
    const nextTime = Math.min(duration, Math.max(0, currentTime + delta));
    setCurrentTime(nextTime);
    if (!previewFallback && audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const handleApplyYoutube = () => {
    const id = extractYouTubeId(customYoutubeInput);
    if (!id) {
      setVideoError('الرجاء إدخال رابط يوتيوب صحيح (مثال: youtu.be/... أو watch?v=...)');
      return;
    }
    setVideoError(null);
    setAppliedCustomYoutubeId(id);
  };

  return (
    <div className="space-y-3.5">
      <audio
        ref={audioRef}
        preload="none"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(Math.floor(d));
        }}
        onTimeUpdate={(e) => {
          if (!previewFallback) setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          if (isPlaying) setPreviewFallback(true);
        }}
      />

      {/* Top Back Bar & Title */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBackToList}
          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-[#172621] shadow-sm hover:bg-[#eef4f1]"
        >
          <ChevronRight className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
          <span>المتون</span>
        </button>

        <span className="rounded-xl bg-[#faf4e4] px-2.5 py-1 text-[10.5px] font-bold text-[#8c6a1c]">
          {selectedMatn.includedLabel}
        </span>
      </div>

      <header className="rounded-3xl bg-gradient-to-bl from-[#0d4f3c] to-[#166e55] p-4 text-white shadow-[0_8px_24px_-12px_rgba(13,79,60,0.35)]">
        <h2 className="font-uthmani text-2xl font-bold leading-tight">
          {selectedMatn.fullTitle}
        </h2>
        <p className="mt-1 text-xs text-white/85">
          {selectedMatn.author} · {selectedMatn.era}
        </p>
      </header>

      {/* 3 Dedicated Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#e9f0ed] p-1">
        {(
          [
            { id: 'text', label: 'النص والشرح', icon: BookOpen },
            { id: 'audio', label: 'الصوت', icon: Headphones },
            { id: 'video', label: 'شرح الفيديو', icon: Video },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0d4f3c] shadow-sm'
                  : 'text-[#566b63] hover:text-[#172621]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: Vocalized Matn Text + Written Explanation ─── */}
      {activeTab === 'text' && (
        <div className="space-y-3.5">
          {/* Font zoom strip */}
          <div className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-[#e6ede9]">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0c5d41]">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>محفوظ بدون نت</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVerseFontPx((p) => Math.max(15, p - 1))}
                aria-label="تصغير خط الأبيات"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f1f6f4] text-[#0d4f3c]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[30px] text-center text-[11px] font-bold tabular-nums text-[#0d4f3c]">
                أ {verseFontPx}
              </span>
              <button
                type="button"
                onClick={() => setVerseFontPx((p) => Math.min(26, p + 1))}
                aria-label="تكبير خط الأبيات"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0d4f3c] text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Full Chapters Load & Offline Cache CTA */}
          <button
            type="button"
            disabled={expandingFullId === selectedMatn.id}
            onClick={() => void handleExpandFullChapters(selectedMatn)}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-l from-[#0d4f3c] to-[#146c53] px-4 py-2.5 text-right text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.99] disabled:opacity-65"
          >
            <span className="flex min-w-0 items-center gap-2">
              {expandingFullId === selectedMatn.id ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#f3dc9a]" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
              )}
              <span className="truncate">
                {expandingFullId === selectedMatn.id
                  ? 'جارٍ تحميل الأبواب المشكّلة مع الشرح وحفظها أوفلاين...'
                  : selectedMatn.groups.length >= 3
                    ? 'تحديث وتوسيع أبواب المتن مع الشرح'
                    : 'تحميل وعرض أبواب المتن الكاملة مع الشرح'}
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] text-[#f3dc9a]">
              حفظ أوفلاين
            </span>
          </button>

          {/* Chapter Jump Pills when multiple chapters are present */}
          {selectedMatn.groups.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
              {selectedMatn.groups.map((grp, idx) => (
                <button
                  key={`jump-${grp.id}`}
                  type="button"
                  onClick={() => {
                    document
                      .getElementById(`matn-chapter-${grp.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="shrink-0 rounded-xl bg-[#faf4e4] px-2.5 py-1.5 text-[10.5px] font-bold text-[#7c5c12] ring-1 ring-[#e6d5a3] whitespace-nowrap hover:bg-[#f2e5bf]"
                >
                  {idx + 1}. {grp.heading.split('(')[0].trim()}
                </button>
              ))}
            </div>
          )}

          {selectedMatn.groups.map((group) => (
            <article
              key={group.id}
              id={`matn-chapter-${group.id}`}
              className="scroll-mt-4 overflow-hidden rounded-3xl bg-white p-4 shadow-[0_6px_22px_-12px_rgba(13,79,60,0.14)] ring-1 ring-[#e6ede9]"
            >
              <h3 className="text-xs font-bold text-[#8c6a1c]">
                {group.heading}
              </h3>

              {/* Poetic Verses */}
              <div className="mt-3 space-y-2.5 rounded-2xl bg-[#fffdf7] p-3.5 ring-1 ring-[#e8dfca]">
                {group.verses.map((verse) => (
                  <div
                    key={verse.number}
                    className="border-b border-[#efe6d0] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f6ebd0] font-sans text-[10.5px] font-bold text-[#8c6a1c] tabular-nums">
                        {verse.number}
                      </span>
                      <div
                        dir="rtl"
                        style={{ fontSize: `${verseFontPx}px` }}
                        className="flex-1 space-y-0.5 text-center font-uthmani font-bold leading-[1.95] text-[#0d4f3c]"
                      >
                        <p>{verse.firstHalf}</p>
                        <p>{verse.secondHalf}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Written Explanation beneath verse group */}
              <div className="mt-3 rounded-2xl bg-[#f3f8f6] px-3.5 py-3 text-right ring-1 ring-[#dfebe5]">
                <p className="text-[11px] font-bold text-[#146c53]">
                  الشرح الكتابي:
                </p>
                <p className="mt-1 text-xs leading-[1.85] text-[#283c35]">
                  {group.explanation}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ─── TAB 2: Audio Player (External Audio Link + Controls) ─── */}
      {activeTab === 'audio' && activeTrack && (
        <div className="space-y-3">
          {/* Track Switcher */}
          <div className="grid grid-cols-2 gap-2">
            {selectedMatn.audioTracks.map((track) => {
              const active = track.id === activeTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track.id)}
                  className={`rounded-2xl p-3 text-right text-xs transition-colors ${
                    active
                      ? 'bg-[#146c53] text-white shadow-sm'
                      : 'bg-white text-[#172621] shadow-sm ring-1 ring-[#e2ebe7] hover:bg-[#f3f8f6]'
                  }`}
                >
                  <p className="font-bold leading-snug">{track.label}</p>
                  <p
                    className={`mt-0.5 text-[10px] ${
                      active ? 'text-white/80' : 'text-[#566b63]'
                    }`}
                  >
                    {formatDuration(track.durationSec)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Main Audio Control Card */}
          <section className="rounded-3xl bg-white p-5 text-center shadow-[0_8px_24px_-12px_rgba(13,79,60,0.18)] ring-1 ring-[#e2ebe7]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e9f3ef] text-[#0d4f3c]">
              <Headphones className="h-7 w-7" aria-hidden="true" />
            </span>

            <h3 className="mt-3 text-sm font-bold text-[#0d4f3c]">
              {activeTrack.label}
            </h3>
            <p className="mt-0.5 text-[11px] text-[#566b63]">
              {activeTrack.speaker}
            </p>
            {previewFallback && isPlaying && (
              <p className="mt-1.5 inline-block rounded-lg bg-[#faf4e4] px-2.5 py-0.5 text-[10px] font-bold text-[#8c6a1c]">
                وضع المعاينة التفاعلي — يمكنك لصق رابط MP3 خارجي بالأسفل
              </p>
            )}

            {/* Progress Scrubber */}
            <div className="mt-5 space-y-1.5">
              <input
                type="range"
                min={0}
                max={Math.max(1, duration)}
                value={Math.min(currentTime, duration)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTime(val);
                  if (!previewFallback && audioRef.current) {
                    audioRef.current.currentTime = val;
                  }
                }}
                aria-label="شريط التقدم الصوتي"
                className="h-1.5 w-full cursor-pointer accent-[#146c53]"
              />
              <div className="flex items-center justify-between text-[11px] font-medium text-[#566b63] tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Playback Buttons */}
            <div className="mt-4 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => handleSeekBy(10)}
                aria-label="تقديم 10 ثوانٍ"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f3f8f6] text-[#0d4f3c] hover:bg-[#e5f0ec]"
              >
                <RotateCw className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={togglePlayTrack}
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الصوت'}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[#146c53] text-white shadow-[0_10px_22px_-8px_rgba(20,108,83,0.5)] transition-transform active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
                ) : (
                  <Play
                    className="h-7 w-7 fill-current translate-x-[-1px]"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSeekBy(-10)}
                aria-label="إرجاع 10 ثوانٍ"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f3f8f6] text-[#0d4f3c] hover:bg-[#e5f0ec]"
              >
                <RotateCcw className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Speed Switcher */}
            <div className="mt-4 flex items-center justify-center gap-1.5">
              {SPEED_OPTIONS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setPlaybackRate(sp)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold tabular-nums transition-colors ${
                    playbackRate === sp
                      ? 'bg-[#c49a3a] text-white'
                      : 'bg-[#f3f7f5] text-[#566b63] hover:bg-[#e5eeea]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </section>

          {/* Optional External Audio Link Field */}
          <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e2ebe7]">
            <button
              type="button"
              onClick={() => setAudioUrlOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-xs font-bold text-[#0d4f3c]"
            >
              <span className="flex items-center gap-1.5">
                <Link2 className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
                <span>تشغيل رابط صوتي خارجي (MP3)</span>
              </span>
              <span className="text-[11px] font-medium text-[#566b63]">
                {audioUrlOpen ? 'إخفاء' : 'إضافة رابط'}
              </span>
            </button>

            {audioUrlOpen && (
              <div className="mt-2.5 space-y-2">
                <input
                  type="text"
                  dir="ltr"
                  value={customAudioUrl}
                  onChange={(e) => setCustomAudioUrl(e.target.value)}
                  placeholder="https://example.com/tuhfah.mp3"
                  className="h-10 w-full rounded-xl bg-[#f7faf8] px-3 text-xs text-[#172621] ring-1 ring-[#dce6e1] focus:outline-none focus:ring-2 focus:ring-[#146c53]/30"
                />
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setCurrentTime(0);
                    togglePlayTrack();
                  }}
                  className="h-9 w-full rounded-xl bg-[#146c53] text-xs font-bold text-white hover:bg-[#0f5a44]"
                >
                  تشغيل الرابط الآن
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 3: Embedded YouTube Video Player ─── */}
      {activeTab === 'video' && (
        <div className="space-y-3">
          {/* Lesson Switcher when multiple videos exist */}
          {selectedMatn.videos.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto mobile-scroll pb-0.5">
              {selectedMatn.videos.map((vid) => {
                const active =
                  !appliedCustomYoutubeId && vid.id === activeVideo?.id;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      setSelectedVideoId(vid.id);
                      setAppliedCustomYoutubeId(null);
                      setVideoError(null);
                    }}
                    className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#146c53] text-white'
                        : 'bg-white text-[#415950] shadow-sm hover:bg-[#edf4f1]'
                    }`}
                  >
                    {vid.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Embedded 16:9 YouTube Player */}
          <section className="overflow-hidden rounded-3xl bg-white p-3 shadow-[0_8px_24px_-12px_rgba(13,79,60,0.16)] ring-1 ring-[#e2ebe7]">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0e261f]">
              {resolvedYoutubeId ? (
                <iframe
                  title={activeVideo?.title ?? selectedMatn.title}
                  src={`https://www.youtube-nocookie.com/embed/${resolvedYoutubeId}?rel=0`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-5 text-center text-white">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-[#f3dc9a]">
                    <Video className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-xs font-bold">
                    مشغل يوتيوب مدمج جاهز للتشغيل
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/75">
                    الصق رابط فيديو شرح «{selectedMatn.title}» من يوتيوب في
                    الخانة أدناه ليعرض هنا مباشرة
                  </p>
                </div>
              )}
            </div>

            {activeVideo && (
              <div className="mt-3 px-1">
                <h3 className="text-xs font-bold text-[#0d4f3c]">
                  {appliedCustomYoutubeId ? 'فيديو مخصص من يوتيوب' : activeVideo.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#566b63]">
                  {appliedCustomYoutubeId
                    ? `معرّف الفيديو: ${appliedCustomYoutubeId}`
                    : activeVideo.speaker}
                </p>
              </div>
            )}
          </section>

          {/* Custom YouTube URL Input */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-[#e2ebe7]">
            <label
              htmlFor="mutoon-yt-input"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]"
            >
              <Link2 className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
              <span>تضمين رابط يوتيوب لشرح المتن</span>
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="mutoon-yt-input"
                type="text"
                dir="ltr"
                value={customYoutubeInput}
                onChange={(e) => {
                  setCustomYoutubeInput(e.target.value);
                  if (videoError) setVideoError(null);
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="h-10 min-w-0 flex-1 rounded-xl bg-[#f7faf8] px-3 text-xs text-[#172621] ring-1 ring-[#dce6e1] focus:outline-none focus:ring-2 focus:ring-[#146c53]/30"
              />
              <button
                type="button"
                onClick={handleApplyYoutube}
                className="h-10 shrink-0 rounded-xl bg-[#146c53] px-3.5 text-xs font-bold text-white hover:bg-[#0f5a44] whitespace-nowrap"
              >
                عرض
              </button>
            </div>
            {videoError && (
              <p className="mt-1.5 text-[11px] font-medium text-[#b42318]">
                {videoError}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
