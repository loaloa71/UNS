import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpenText,
  ChevronRight,
  Clock,
  Loader2,
  Minus,
  Plus,
  Search,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  STORIES_DATA,
  STORY_CATEGORIES,
  StoryCategory,
  StoryItem,
} from '../data/storiesData';
import {
  CachedBiography,
  getAllCachedBiographies,
  getCachedBiography,
  saveCachedBiography,
} from '../utils/storiesIndexedDb';
import { resolveApiUrl } from '../utils/apiBase';

interface StoriesLibraryViewProps {
  onNotify?: (msg: string) => void;
}

const BOOKMARKS_KEY = 'uns_stories_bookmarks_v1';
const FONT_SIZE_KEY = 'uns_stories_font_size_v1';

interface StoryBookmarkState {
  storyId: string;
  paragraphIndex: number;
  savedAt: string;
}

interface ActiveReaderState {
  id: string;
  name: string;
  categoryLabel: string;
  title: string;
  era: string;
  readTime: string;
  upbringing?: string[];
  keyMoments?: string[];
  paragraphs: string[];
  lessons: string[];
  sources?: string;
  isOfflineCached: boolean;
}

function readBookmarks(): Record<string, StoryBookmarkState> {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, StoryBookmarkState>;
  } catch {
    return {};
  }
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

function customIdForName(name: string): string {
  return `custom-${normalizeArabic(name).replace(/\s+/g, '-').slice(0, 60)}`;
}

export function StoriesLibraryView({ onNotify }: StoriesLibraryViewProps) {
  const [category, setCategory] = useState<StoryCategory>('prophets');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReader, setActiveReader] = useState<ActiveReaderState | null>(null);
  const [loadingBio, setLoadingBio] = useState<string | null>(null);
  const [cachedMap, setCachedMap] = useState<Record<string, CachedBiography>>({});
  const [bookmarks, setBookmarks] =
    useState<Record<string, StoryBookmarkState>>(() => readBookmarks());
  const [readerFontPx, setReaderFontPx] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(FONT_SIZE_KEY));
      return Number.isFinite(saved) && saved >= 14 && saved <= 24 ? saved : 16;
    } catch {
      return 16;
    }
  });

  // Load previously cached biographies from IndexedDB so badges show offline availability
  useEffect(() => {
    void getAllCachedBiographies().then((items) => {
      const map: Record<string, CachedBiography> = {};
      for (const item of items) {
        map[item.id] = item;
      }
      setCachedMap(map);
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_SIZE_KEY, String(readerFontPx));
    } catch {
      // Ignore quota errors
    }
  }, [readerFontPx]);

  const handleSavePosition = (storyId: string, paragraphIndex: number) => {
    setBookmarks((prev) => ({
      ...prev,
      [storyId]: {
        storyId,
        paragraphIndex,
        savedAt: new Date().toLocaleDateString('ar-EG'),
      },
    }));
    onNotify?.('تم حفظ مكان القراءة بنجاح للعودة إليه بدون إنترنت');
  };

  const openFromCached = (cached: CachedBiography) => {
    setActiveReader({
      id: cached.id,
      name: cached.name,
      categoryLabel: cached.categoryLabel,
      title: cached.title,
      era: cached.era,
      readTime: 'سيرة مفصّلة',
      upbringing: cached.upbringing,
      keyMoments: cached.keyMoments,
      paragraphs: [],
      lessons: cached.lessons,
      sources: cached.sources,
      isOfflineCached: true,
    });
  };

  const fetchAndCacheBiography = async (opts: {
    id: string;
    name: string;
    categoryLabel: string;
    eraHint?: string;
    isCustomSearch?: boolean;
    fallbackSeed?: StoryItem;
  }) => {
    // 1) Check IndexedDB first — zero latency & works completely offline
    const existing = cachedMap[opts.id] ?? (await getCachedBiography(opts.id));
    if (existing) {
      openFromCached(existing);
      return;
    }

    // 2) If curated entry already has rich pre-written offline paragraphs, open immediately offline
    if (opts.fallbackSeed && opts.fallbackSeed.paragraphs.length > 0) {
      setActiveReader({
        id: opts.fallbackSeed.id,
        name: opts.fallbackSeed.name,
        categoryLabel: opts.categoryLabel,
        title: opts.fallbackSeed.title,
        era: opts.fallbackSeed.era,
        readTime: opts.fallbackSeed.readTime,
        paragraphs: opts.fallbackSeed.paragraphs,
        lessons: opts.fallbackSeed.lessons,
        isOfflineCached: true,
      });
      return;
    }

    // 3) Otherwise generate rich structured biography via server Gemini API & save to IndexedDB
    setLoadingBio(opts.name);
    try {
      const res = await fetch(resolveApiUrl('/api/library/biography'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: opts.name,
          categoryLabel: opts.categoryLabel,
          eraHint: opts.eraHint,
        }),
      });
      const data = (await res.json()) as {
        title?: string;
        era?: string;
        upbringing?: string[];
        keyMoments?: string[];
        lessons?: string[];
        sources?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'تعذر جلب السيرة حالياً');
      }

      const bio: CachedBiography = {
        id: opts.id,
        name: opts.name,
        categoryLabel: opts.categoryLabel,
        title: data.title || `سيرة ${opts.name}`,
        era: data.era || opts.eraHint || opts.categoryLabel,
        upbringing: Array.isArray(data.upbringing) ? data.upbringing : [],
        keyMoments: Array.isArray(data.keyMoments) ? data.keyMoments : [],
        lessons: Array.isArray(data.lessons) ? data.lessons : [],
        sources: data.sources || 'مصادر السيرة والتراجم الإسلامية المعتبرة',
        savedAtMs: Date.now(),
        isCustomSearch: opts.isCustomSearch,
      };
      await saveCachedBiography(bio);
      setCachedMap((prev) => ({ ...prev, [bio.id]: bio }));
      openFromCached(bio);
      onNotify?.('تم حفظ السيرة في جهازك لتعمل دائماً بدون إنترنت');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'تعذر جلب السيرة الآن — تحقق من اتصال الإنترنت.';
      onNotify?.(msg);
    } finally {
      setLoadingBio(null);
    }
  };

  const qNorm = normalizeArabic(searchQuery);

  const visibleEntries = useMemo(() => {
    if (!qNorm) {
      return STORIES_DATA.filter((s) => s.category === category);
    }
    return STORIES_DATA.filter(
      (s) =>
        normalizeArabic(s.name).includes(qNorm) ||
        normalizeArabic(s.title).includes(qNorm) ||
        normalizeArabic(s.summary).includes(qNorm) ||
        normalizeArabic(s.groupLabel ?? '').includes(qNorm)
    );
  }, [category, qNorm]);

  const savedCustomBios = useMemo(
    () =>
      Object.values(cachedMap)
        .filter((b) => b.isCustomSearch)
        .sort((a, b) => b.savedAtMs - a.savedAtMs),
    [cachedMap]
  );

  // ──────────────── FULL READER VIEW ────────────────
  if (activeReader) {
    const saved = bookmarks[activeReader.id];
    const isStructured =
      Boolean(activeReader.upbringing?.length) ||
      Boolean(activeReader.keyMoments?.length);

    return (
      <article className="space-y-3">
        {/* Eye-comforting Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-[#e2ebe7]">
          <button
            type="button"
            onClick={() => setActiveReader(null)}
            className="flex items-center gap-1 rounded-xl bg-[#eef5f2] px-3 py-1.5 text-xs font-bold text-[#0d4f3c]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة للموسوعة</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReaderFontPx((p) => Math.max(14, p - 1))}
              aria-label="تصغير خط القراءة"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f1f6f4] text-[#0d4f3c]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[34px] text-center text-[11px] font-bold tabular-nums text-[#0d4f3c]">
              أ {readerFontPx}
            </span>
            <button
              type="button"
              onClick={() => setReaderFontPx((p) => Math.min(24, p + 1))}
              aria-label="تكبير خط القراءة"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d4f3c] text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Reading Surface */}
        <div className="rounded-3xl bg-[#fbf8f1] p-5 shadow-sm ring-1 ring-[#eadfbe]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-bold text-[#8c6918]">
                  {activeReader.era} · {activeReader.readTime}
                </p>
                {activeReader.isOfflineCached && (
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                    <WifiOff className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>محفوظة بدون نت</span>
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-quran text-xl font-bold text-[#0d4f3c]">
                {activeReader.name}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#5f5337]">
                {activeReader.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleSavePosition(activeReader.id, saved?.paragraphIndex ?? 0)
              }
              className="flex shrink-0 items-center gap-1 rounded-xl bg-[#0d4f3c] px-2.5 py-1.5 text-[10.5px] font-bold text-[#f3dc9a]"
            >
              {saved ? (
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{saved ? 'محفوظ' : 'حفظ الموضع'}</span>
            </button>
          </div>

          {isStructured ? (
            <div className="mt-4 space-y-4">
              {/* Section 1: نشأته */}
              {activeReader.upbringing && activeReader.upbringing.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#8c6918]">
                    <span className="h-2 w-2 rounded-full bg-[#c49a3a]" />
                    <span>نشأته وبداياته</span>
                  </h3>
                  {activeReader.upbringing.map((para, idx) => (
                    <div key={`up-${idx}`} className="rounded-2xl bg-white/80 p-3.5">
                      <p
                        className="leading-[2.05] text-[#1c2f28]"
                        style={{ fontSize: `${readerFontPx}px` }}
                      >
                        {para}
                      </p>
                    </div>
                  ))}
                </section>
              )}

              {/* Section 2: أبرز مواقفه */}
              {activeReader.keyMoments && activeReader.keyMoments.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
                    <span className="h-2 w-2 rounded-full bg-[#146c53]" />
                    <span>أبرز مواقفه ومآثره</span>
                  </h3>
                  {activeReader.keyMoments.map((para, idx) => (
                    <div key={`km-${idx}`} className="rounded-2xl bg-white/80 p-3.5">
                      <p
                        className="leading-[2.05] text-[#1c2f28]"
                        style={{ fontSize: `${readerFontPx}px` }}
                      >
                        {para}
                      </p>
                    </div>
                  ))}
                </section>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {activeReader.paragraphs.map((para, idx) => {
                const isBookmarkedHere = saved?.paragraphIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`relative rounded-2xl p-3.5 transition-colors ${
                      isBookmarkedHere
                        ? 'bg-[#eaf4ef] ring-1 ring-[#146c53]/40'
                        : 'bg-white/75'
                    }`}
                  >
                    <p
                      className="leading-[2.05] text-[#1c2f28]"
                      style={{ fontSize: `${readerFontPx}px` }}
                    >
                      {para}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#6d7d77]">
                      <span>الفقرة {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleSavePosition(activeReader.id, idx)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold text-[#0d4f3c] hover:bg-[#e1eee8]"
                      >
                        <Bookmark className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {isBookmarkedHere ? 'موضع قراءتك المحفوظ' : 'قف هنا'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Section 3: الدروس المستفادة */}
          {activeReader.lessons.length > 0 && (
            <div className="mt-5 rounded-2xl bg-[#edf6f2] p-4 ring-1 ring-[#cbe3d8]">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#0d4f3c]">
                <Sparkles className="h-4 w-4 text-[#c49a3a]" aria-hidden="true" />
                <span>الدروس المستفادة من السيرة</span>
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#224136]">
                {activeReader.lessons.map((lesson, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#146c53]"
                    />
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeReader.sources && (
            <p className="mt-3 text-center text-[10.5px] text-[#6c6042]">
              المصادر: {activeReader.sources}
            </p>
          )}
        </div>
      </article>
    );
  }

  // ──────────────── LOADING OVERLAY WHEN FETCHING FIRST TIME ────────────────
  if (loadingBio) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-[#e2ebe7]">
        <Loader2 className="h-8 w-8 animate-spin text-[#146c53]" aria-hidden="true" />
        <p className="text-sm font-bold text-[#0d4f3c]">
          جارٍ إعداد سيرة «{loadingBio}»...
        </p>
        <p className="text-[11px] text-[#566b63]">
          تُحفظ السيرة فوراً في جهازك لتقرأها لاحقاً في أي وقت بدون إنترنت.
        </p>
      </div>
    );
  }

  const activeCategoryMeta =
    STORY_CATEGORIES.find((c) => c.id === category) ?? STORY_CATEGORIES[0];

  return (
    <section className="space-y-3">
      {/* Offline Banner */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-bl from-[#0d4f3c] to-[#146c53] px-4 py-3 text-white shadow-sm">
        <div>
          <h2 className="text-sm font-bold">موسوعة القصص والسير الكاملة</h2>
          <p className="mt-0.5 text-[11px] text-white/85">
            الـ 25 نبياً · أمهات المؤمنين · الصحابة · السلف الصالح
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1 text-[10px] font-bold text-[#f3dc9a]">
          <WifiOff className="h-3 w-3" aria-hidden="true" />
          <span>حفظ أوفلاين</span>
        </span>
      </div>

      {/* Search ANY Islamic figure */}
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
            placeholder="ابحث عن أي نبي، صحابي، عالم، أو شخصية إسلامية..."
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

        {/* Smart AI search button for ANY figure */}
        {searchQuery.trim().length >= 2 && (
          <button
            type="button"
            onClick={() => {
              const clean = searchQuery.trim();
              void fetchAndCacheBiography({
                id: customIdForName(clean),
                name: clean,
                categoryLabel: 'شخصية إسلامية',
                isCustomSearch: true,
              });
            }}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-l from-[#0d4f3c] to-[#146c53] px-4 py-3 text-right text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.99]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#f3dc9a]" aria-hidden="true" />
              <span className="truncate">
                بحث وعرض قصة &quot;{searchQuery.trim()}&quot; بالذكاء الاصطناعي
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] text-[#f3dc9a]">
              يُحفظ أوفلاين
            </span>
          </button>
        )}
      </div>

      {/* 4 Main Tabs */}
      {!qNorm && (
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#e9f0ed] p-1">
          {STORY_CATEGORIES.map((cat) => {
            const active = cat.id === category;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[42px] rounded-xl px-1 py-1.5 text-[10.5px] font-bold leading-tight transition-colors ${
                  active
                    ? 'bg-white text-[#0d4f3c] shadow-sm'
                    : 'text-[#556b63] hover:text-[#0d4f3c]'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {!qNorm && (
        <p className="px-1 text-[11px] font-medium text-[#566b63]">
          {activeCategoryMeta.subtitle} ({visibleEntries.length})
        </p>
      )}

      {/* Custom Saved Searches (always accessible offline after fetching) */}
      {!qNorm && savedCustomBios.length > 0 && (
        <div className="space-y-2">
          <p className="px-1 text-[11px] font-bold text-[#8c6918]">
            شخصيات أضفتها بالبحث الذكي (تعمل أوفلاين)
          </p>
          {savedCustomBios.map((bio) => (
            <button
              key={bio.id}
              type="button"
              onClick={() => openFromCached(bio)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl bg-[#faf4e4]/70 px-3.5 py-2.5 text-right ring-1 ring-[#e6d5a3]"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0d4f3c]">{bio.name}</p>
                <p className="truncate text-[10.5px] text-[#6d6040]">{bio.title}</p>
              </div>
              <span className="shrink-0 rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                بدون نت
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Search Matches from Custom Cached Biographies */}
      {qNorm &&
        savedCustomBios
          .filter(
            (bio) =>
              normalizeArabic(bio.name).includes(qNorm) ||
              normalizeArabic(bio.title).includes(qNorm)
          )
          .map((bio) => (
            <button
              key={`match-${bio.id}`}
              type="button"
              onClick={() => openFromCached(bio)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl bg-[#faf4e4]/80 px-3.5 py-2.5 text-right ring-1 ring-[#e6d5a3]"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#0d4f3c]">{bio.name}</p>
                <p className="truncate text-[10.5px] text-[#6d6040]">{bio.title}</p>
              </div>
              <span className="shrink-0 rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                أوفلاين
              </span>
            </button>
          ))}

      {/* Empty curated state when searching an unlisted figure */}
      {qNorm && visibleEntries.length === 0 && (
        <div className="rounded-2xl bg-[#faf4e4]/65 p-5 text-center ring-1 ring-[#e6d5a3]">
          <Sparkles className="mx-auto h-6 w-6 text-[#c49a3a]" aria-hidden="true" />
          <p className="mt-2 text-xs font-bold text-[#0d4f3c]">
            «{searchQuery.trim()}» غير موجود في القائمة الأساسية
          </p>
          <p className="mt-1 text-[11px] text-[#60563c]">
            اضغط الزر بالأعلى لإحضار السيرة الكاملة وحفظها في جهازك للعمل بدون إنترنت لاحقاً.
          </p>
        </div>
      )}

      {/* Ordered List of Figures */}
      <div className="space-y-2.5">
        {visibleEntries.map((story, idx) => {
          const saved = bookmarks[story.id];
          const isCachedOffline =
            Boolean(cachedMap[story.id]) || story.paragraphs.length > 0;
          const catLabel =
            STORY_CATEGORIES.find((c) => c.id === story.category)?.label ??
            'شخصية إسلامية';

          return (
            <button
              key={story.id}
              type="button"
              onClick={() =>
                void fetchAndCacheBiography({
                  id: story.id,
                  name: story.name,
                  categoryLabel: story.groupLabel || catLabel,
                  eraHint: story.era,
                  fallbackSeed: story,
                })
              }
              className="block w-full rounded-2xl bg-white p-3.5 text-right shadow-sm ring-1 ring-[#e4ece8] transition-colors hover:bg-[#f4faf7]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {story.category === 'prophets' && !qNorm && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#eef5f2] text-[10px] font-bold tabular-nums text-[#0d4f3c]">
                        {idx + 1}
                      </span>
                    )}
                    <h3 className="text-sm font-bold text-[#0d4f3c]">
                      {story.name}
                    </h3>
                    {story.groupLabel && (
                      <span className="rounded-md bg-[#eef6f2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#146c53]">
                        {story.groupLabel}
                      </span>
                    )}
                    {isCachedOffline && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#e6f5ee] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0c5d41]">
                        <WifiOff className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>أوفلاين</span>
                      </span>
                    )}
                    {saved && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-[#faf4e4] px-1.5 py-0.5 text-[9.5px] font-bold text-[#7c5c12]">
                        <BookmarkCheck className="h-3 w-3" aria-hidden="true" />
                        <span>فقرة {saved.paragraphIndex + 1}</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[#8c6918]">
                    {story.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#546962]">
                    {story.summary}
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef5f2] text-[#146c53]">
                  <BookOpenText className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-2 flex items-center gap-3 text-[10.5px] text-[#6d827a]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>{story.readTime}</span>
                </span>
                <span>{story.era}</span>
                <span className="mr-auto font-bold text-[#146c53]">
                  {isCachedOffline ? 'اقرأ الآن ←' : 'افتح واحفظ ←'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
